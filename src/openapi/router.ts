/**
 * OpenAPI REST 라우터
 *
 * HTTP 요청 URL을 파싱하여 적절한 핸들러로 라우팅합니다.
 * 기존 MCP HTTP 서버에 /api/* 경로를 추가합니다.
 */

import { type IncomingMessage, type ServerResponse } from "node:http";
import { gzip } from "node:zlib";
import { promisify } from "node:util";
import { type AppConfig, overrideConfigFromParams } from "../config.js";

const gzipAsync = promisify(gzip);

/** gzip 압축하여 응답 전송. Accept-Encoding에 gzip이 없으면 비압축 전송. */
async function sendJson(
  req: IncomingMessage,
  res: ServerResponse,
  statusCode: number,
  body: unknown,
  extraHeaders: Record<string, string> = {},
): Promise<void> {
  const json = JSON.stringify(body);
  const acceptEncoding = req.headers["accept-encoding"] ?? "";

  if (acceptEncoding.includes("gzip") && json.length > 1024) {
    try {
      const compressed = await gzipAsync(Buffer.from(json, "utf-8"));
      res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Encoding": "gzip",
        ...extraHeaders,
      });
      res.end(compressed);
    } catch {
      // gzip 실패 시 비압축 전송
      res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        ...extraHeaders,
      });
      res.end(json);
    }
  } else {
    res.writeHead(statusCode, {
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    });
    res.end(json);
  }
}
import { parseSessionParams } from "../request-params.js";
import { createToolRunner, type ToolRunner } from "../services/tool-runner.js";
import { generateOpenApiSpec } from "./spec.js";
import { ROUTES, httpStatusFor, pathParamNames, pathPattern, type RouteDef } from "./routes.js";

interface CompiledRoute {
  readonly def: RouteDef;
  readonly pattern: RegExp;
  readonly params: readonly string[];
}

const COMPILED: readonly CompiledRoute[] = ROUTES.map((def) => ({
  def,
  pattern: pathPattern(def.path),
  params: pathParamNames(def.path),
}));

/** 세션 설정용 쿼리 인자 — 도구 인자로 넘기지 않는다 */
const SESSION_PARAMS: ReadonlySet<string> = new Set(["key", "profile", "lawmakingOc"]);

type QueryParams = Record<string, string | undefined>;

function parseUrl(raw: string): { pathname: string; queryParams: QueryParams } {
  const idx = raw.indexOf("?");
  const pathname = idx === -1 ? raw : raw.slice(0, idx);
  const searchParams = new URLSearchParams(idx === -1 ? "" : raw.slice(idx + 1));
  return { pathname, queryParams: Object.fromEntries(searchParams) };
}

// 인증키별 도구 실행기 캐시 (실행기가 API 클라이언트와 응답 캐시를 갖고 있다)
const runnerCache = new Map<string, { runner: ToolRunner; lastUsed: number }>();
const RUNNER_CACHE_TTL_MS = 30 * 60 * 1000;
const RUNNER_CACHE_MAX = 50;

function getRunner(config: AppConfig): ToolRunner {
  const cacheKey = JSON.stringify([config.profile, config.apiKeys.assemblyApiKey, config.apiKeys.lawmakingOc ?? ""]);
  const now = Date.now();
  const entry = runnerCache.get(cacheKey);
  if (entry) {
    runnerCache.set(cacheKey, { runner: entry.runner, lastUsed: now });
    return entry.runner;
  }
  for (const [key, value] of runnerCache) {
    if (now - value.lastUsed > RUNNER_CACHE_TTL_MS || runnerCache.size >= RUNNER_CACHE_MAX) runnerCache.delete(key);
  }
  const runner = createToolRunner(config);
  runnerCache.set(cacheKey, { runner, lastUsed: now });
  return runner;
}

/** 경로 인자를 디코딩한다. 인코딩이 깨졌으면 undefined. */
function decodePathParams(names: readonly string[], match: RegExpMatchArray): Record<string, string> | undefined {
  try {
    return Object.fromEntries(names.map((name, i) => [name, decodeURIComponent(match[i + 1])]));
  } catch {
    return undefined;
  }
}

/** 쿼리·경로 인자를 도구 인자로 만든다. 고정 인자가 가장 우선한다. */
export function buildToolArgs(
  runner: ToolRunner,
  route: RouteDef,
  queryParams: QueryParams,
  pathParams: Readonly<Record<string, string>>,
): Record<string, unknown> {
  const query = Object.fromEntries(Object.entries(queryParams).filter(([key]) => !SESSION_PARAMS.has(key)));
  const schema = runner.schema(route.tool) ?? {};
  const extra = route.passthroughParams
    ? { params: Object.fromEntries(Object.entries(query).filter(([key, value]) => !Object.hasOwn(schema, key) && value !== undefined)) }
    : {};
  return { ...runner.coerce(route.tool, { ...query, ...pathParams }), ...extra, ...route.fixed };
}

function setCorsHeaders(res: ServerResponse): void {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, apikey, x-api-key");
}

// ---------------------------------------------------------------------------
// Public router
// ---------------------------------------------------------------------------

/**
 * /api/* 또는 /openapi.json 요청을 처리합니다.
 * 해당 경로가 아니면 false를 반환하여 기존 MCP 핸들러로 넘깁니다.
 */
export async function handleRestRequest(
  req: IncomingMessage,
  res: ServerResponse,
  config: AppConfig,
): Promise<boolean> {
  const url = req.url ?? "/";
  const { pathname, queryParams } = parseUrl(url);

  // CORS preflight
  if (req.method === "OPTIONS" && (pathname.startsWith("/api/") || pathname === "/openapi.json")) {
    setCorsHeaders(res);
    res.writeHead(204);
    res.end();
    return true;
  }

  // OpenAPI spec endpoint
  if (pathname === "/openapi.json" && req.method === "GET") {
    setCorsHeaders(res);
    const profile = (queryParams.profile === "full") ? "full" : "lite";
    const proto = req.headers["x-forwarded-proto"] ?? "http";
    const host = req.headers.host ?? "localhost:3000";
    const baseUrl = `${proto}://${host}`;
    const spec = generateOpenApiSpec(baseUrl, profile, getRunner({ ...config, profile }));
    await sendJson(req, res, 200, spec, { "Cache-Control": "public, max-age=86400" });
    return true;
  }

  // REST API endpoints
  if (!pathname.startsWith("/api/")) return false;
  if (req.method !== "GET") {
    setCorsHeaders(res);
    res.writeHead(405, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ success: false, error: "Method not allowed" }));
    return true;
  }

  // 세션 설정: 인증키는 헤더(apikey, x-api-key, Authorization: Bearer) 우선, 없으면 key 쿼리
  const session = parseSessionParams(req);
  const sessionConfig = overrideConfigFromParams(config, session);

  for (const route of COMPILED) {
    const match = pathname.match(route.pattern);
    if (!match) continue;

    setCorsHeaders(res);
    if (route.def.profile === "full" && sessionConfig.profile !== "full") {
      await sendJson(req, res, 403, {
        success: false,
        status: "PROFILE_REQUIRED",
        error: "이 엔드포인트는 Full 프로필에서만 사용할 수 있습니다. URL에 profile=full을 추가하세요.",
      });
      return true;
    }

    const pathParams = decodePathParams(route.params, match);
    if (!pathParams) {
      await sendJson(req, res, 400, { success: false, status: "INVALID_PARAMETER", error: "경로의 URL 인코딩이 올바르지 않습니다." });
      return true;
    }

    try {
      const runner = getRunner(sessionConfig);
      const result = await runner.run(route.def.tool, buildToolArgs(runner, route.def, queryParams, pathParams));
      const status = httpStatusFor(result.payload.status, result.isError);
      // 인증키를 쓴 응답은 공유 캐시에 남기지 않는다
      const cacheHeader = session.key || session.lawmakingOc
        ? "private, no-store, no-cache"
        : route.def.cacheMaxAge > 0 && status === 200
          ? `public, max-age=${route.def.cacheMaxAge}`
          : "no-cache";
      const body = result.isError
        ? { success: false, ...result.payload }
        : { success: true, data: result.payload };
      await sendJson(req, res, status, body, {
        "Cache-Control": cacheHeader,
        // 인증키 유무에 따라 응답이 달라지므로 공유 캐시가 섞어 쓰지 않게 한다
        "Vary": "apikey, x-api-key, Authorization, Accept-Encoding",
      });
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : String(e);
      process.stderr.write(`[assembly-api-mcp] REST 처리 오류 ${pathname}: ${message}\n`);
      await sendJson(req, res, 500, { success: false, status: "UNKNOWN", error: "요청을 처리하지 못했습니다." });
    }
    return true;
  }

  // No matching route
  setCorsHeaders(res);
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ success: false, error: "API endpoint not found" }));
  return true;
}
