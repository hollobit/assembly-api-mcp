/**
 * MCP 서버 초기화 및 도구 등록
 *
 * McpServer 인스턴스를 생성하고, 모든 국회 API 도구를 등록합니다.
 * config.server.transport 설정에 따라 stdio 또는 HTTP 전송을 사용합니다.
 */

import {
  createServer as createHttpServer,
  type IncomingMessage,
  type ServerResponse,
} from "node:http";
import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { type AppConfig, hasAssemblyKey, httpConfig, overrideConfigFromParams } from "./config.js";
import { BODY_TIMEOUT_MS, BodyError, readJsonBody } from "./http/body.js";
import { clientIp } from "./http/client-ip.js";
import { createIpRateLimiter, type IpRateLimiter } from "./http/rate-limit.js";
import { createSessionStore, type SessionStore } from "./http/sessions.js";
import { handleRestRequest } from "./openapi/router.js";
import { getLandingPageHtml } from "./pages/landing.js";
import { createApiClient } from "./api/client.js";
import { registerResources } from "./resources/static-data.js";
import { registerPrompts } from "./prompts/templates.js";
import { VERSION } from "./version.js";
import { parseSessionParams } from "./request-params.js";
import { registerAllTools } from "./tools/register-all.js";
import { buildInstructions } from "./instructions.js";

// ---------------------------------------------------------------------------
// MCP Server factory (transport-agnostic)
// ---------------------------------------------------------------------------

function buildMcpServer(config: AppConfig): McpServer {
  const server = new McpServer(
    { name: "assembly-api-mcp", version: VERSION },
    { instructions: buildInstructions(config.profile, { sharedKey: config.usingSharedKey === true }) },
  );

  // 도구 등록 — Lite 6개, Full이면 5개 추가
  registerAllTools(server, config);

  // 리소스 등록
  registerResources(server, config);

  // 프롬프트 등록
  registerPrompts(server);

  return server;
}

// ---------------------------------------------------------------------------
// Stdio transport
// ---------------------------------------------------------------------------

async function startStdioTransport(config: AppConfig): Promise<McpServer> {
  const server = buildMcpServer(config);
  const transport = new StdioServerTransport();
  await server.connect(transport);
  return server;
}

// ---------------------------------------------------------------------------
// Streamable HTTP transport
// ---------------------------------------------------------------------------

const MCP_ENDPOINT = "/mcp";

/** Session TTL: 30 minutes */
const SESSION_TTL_MS = 30 * 60 * 1000;

/** Session cleanup interval: 5 minutes */
const SESSION_CLEANUP_INTERVAL_MS = 5 * 60 * 1000;

type Sessions = SessionStore<StreamableHTTPServerTransport>;

function log(message: string): void {
  process.stderr.write(`[assembly-api-mcp] ${message}\n`);
}

function sendJson(res: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}): void {
  res.writeHead(status, { "Content-Type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}

function serveRest(req: IncomingMessage, res: ServerResponse, config: AppConfig): void {
  void handleRestRequest(req, res, config)
    .then((handled) => {
      if (!handled) sendJson(res, 404, { error: "Not found" });
    })
    .catch((err: unknown) => {
      if (!res.headersSent) {
        sendJson(res, 500, { success: false, error: err instanceof Error ? err.message : String(err) });
      }
    });
}

/** 요청 한 건을 경로에 따라 나눈다. */
/**
 * 브라우저에서 직접 접속하는 MCP 클라이언트(웹 MCP Inspector 등)를 위한 CORS 헤더.
 * 쿠키를 쓰지 않고 인증키는 요청마다 헤더로 받으므로 출처를 가리지 않는다.
 * 세션 ID는 응답 헤더로 나가므로 브라우저가 읽을 수 있게 노출한다.
 */
const MCP_CORS_HEADERS: Readonly<Record<string, string>> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, apikey, x-api-key, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, Retry-After",
  "Access-Control-Max-Age": "86400",
};

function setMcpCors(res: ServerResponse): void {
  for (const [name, value] of Object.entries(MCP_CORS_HEADERS)) res.setHeader(name, value);
}

function route(
  req: IncomingMessage,
  res: ServerResponse,
  config: AppConfig,
  sessions: Sessions,
  limiter: IpRateLimiter,
): void {
  const url = req.url ?? "/";

  if (url === "/" && req.method === "GET") {
    const baseUrl = `${String(req.headers["x-forwarded-proto"] ?? "http")}://${req.headers.host ?? "localhost:" + String(config.server.port)}`;
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(getLandingPageHtml(baseUrl));
    return;
  }
  if (url === "/health" && req.method === "GET") {
    sendJson(res, 200, { status: "ok", version: VERSION, sessions: sessions.size() });
    return;
  }

  const isRest = url.startsWith("/api/") || url.startsWith("/openapi.json");
  const isMcp = url === MCP_ENDPOINT || url.startsWith(MCP_ENDPOINT + "?");
  if (!isRest && !isMcp) {
    sendJson(res, 404, { error: "Not found" });
    return;
  }

  if (isMcp) {
    setMcpCors(res);
    // 사전 요청은 자료를 조회하지 않으므로 요청 수로 세지 않는다
    if (req.method === "OPTIONS") {
      res.writeHead(204);
      res.end();
      return;
    }
  }

  // 자료를 조회하는 경로에만 주소별 요청 수 제한을 건다
  const ip = clientIp(req, httpConfig(config).trustProxy);
  const decision = limiter.check(ip);
  if (!decision.allowed) {
    tooManyRequests(res, decision.retryAfterSeconds);
    return;
  }

  if (isRest) serveRest(req, res, config);
  else void handleMcpRequest(req, res, config, sessions, limiter, ip);
}

export interface HttpApp {
  /** node:http 서버에 그대로 넘기는 요청 처리기 */
  readonly handle: (req: IncomingMessage, res: ServerResponse) => void;
  readonly sessionCount: () => number;
  /** 정리 타이머를 멈추고 모든 세션을 닫는다 */
  readonly close: () => Promise<void>;
}

/** 요청 처리기와 그 상태(세션, 주소별 요청 수)를 만든다. 포트는 열지 않는다. */
export function createHttpApp(config: AppConfig): HttpApp {
  const limits = httpConfig(config);
  const sessions: Sessions = createSessionStore({
    maxSessions: limits.maxSessions,
    maxSessionsPerIp: limits.maxSessionsPerIp,
    ttlMs: SESSION_TTL_MS,
  });
  const limiter = createIpRateLimiter(limits.requestsPerMinute);

  const cleanupTimer = setInterval(() => {
    const expired = sessions.sweep();
    if (expired.length > 0) log(`만료된 세션 ${String(expired.length)}개를 정리했습니다.`);
  }, SESSION_CLEANUP_INTERVAL_MS);
  cleanupTimer.unref();

  return {
    handle: (req, res) => { route(req, res, config, sessions, limiter); },
    sessionCount: () => sessions.size(),
    close: async () => {
      clearInterval(cleanupTimer);
      await sessions.closeAll();
    },
  };
}

async function startHttpTransport(config: AppConfig): Promise<McpServer> {
  const app = createHttpApp(config);
  const httpServer = createHttpServer(app.handle);
  // 헤더나 본문을 천천히 보내며 연결을 붙잡는 요청을 끊는다
  httpServer.headersTimeout = BODY_TIMEOUT_MS;
  httpServer.requestTimeout = BODY_TIMEOUT_MS * 2;

  const { port } = config.server;
  await new Promise<void>((resolve, reject) => {
    httpServer.on("error", reject);
    httpServer.listen(port, () => {
      log(`HTTP 서버가 포트 ${String(port)}에서 시작되었습니다. (엔드포인트: ${MCP_ENDPOINT})`);
      resolve();
    });
  });

  // 캐시 Warm-up + 주기 갱신 (백그라운드, 실패해도 서버 가동에 영향 없음)
  if (hasAssemblyKey(config)) {
    const warmClient = createApiClient(config);
    void warmClient.warmUp();
    warmClient.startPeriodicRefresh(); // 30분마다 정적 API 리프레시
  }

  const shutdown = async (): Promise<void> => {
    log("서버를 종료합니다...");
    await app.close();
    httpServer.close();
  };
  process.on("SIGINT", () => { void shutdown(); });
  process.on("SIGTERM", () => { void shutdown(); });

  // Return a "template" server instance (not bound to any session)
  return buildMcpServer(config);
}

/** JSON-RPC 묶음 한 번에 담을 수 있는 메시지 수 */
const MAX_BATCH_MESSAGES = 20;

function tooManyRequests(res: ServerResponse, retryAfterSeconds: number): void {
  sendJson(
    res,
    429,
    {
      success: false,
      status: "RATE_LIMITED",
      code: "RATE_LIMITED",
      error: "요청이 너무 많습니다. 잠시 후 다시 시도하세요.",
      hint: `${String(retryAfterSeconds)}초 뒤에 다시 호출하세요.`,
    },
    { "Retry-After": String(retryAfterSeconds) },
  );
}

async function openSession(
  req: IncomingMessage,
  res: ServerResponse,
  config: AppConfig,
  sessions: Sessions,
  ip: string,
  body: unknown,
): Promise<void> {
  // 접속마다의 설정: 인증키(헤더 또는 ?key=), 프로필, 입법센터 OC
  const sessionConfig = overrideConfigFromParams(config, parseSessionParams(req));
  const id = randomUUID();
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: () => id });

  // 기다리기 전에 자리부터 잡는다. 나중에 넣으면 동시에 온 접속들이 모두 상한 검사를 통과한다.
  sessions.add(id, transport, ip);
  transport.onclose = () => { sessions.forget(id); };

  try {
    await buildMcpServer(sessionConfig).connect(transport);
    await transport.handleRequest(req, res, body);
  } catch (err: unknown) {
    sessions.discard(id);
    throw err;
  }
  // 초기화 요청이 아니었으면 세션이 만들어지지 않는다. 잡아 둔 자리를 돌려준다.
  if (!transport.sessionId) sessions.discard(id);
}

async function handleMcpRequest(
  req: IncomingMessage,
  res: ServerResponse,
  config: AppConfig,
  sessions: Sessions,
  limiter: IpRateLimiter,
  ip: string,
): Promise<void> {
  const header = req.headers["mcp-session-id"];
  const sessionId = Array.isArray(header) ? header[0] : header;

  try {
    // POST는 본문을 먼저 읽는다. 묶음(배열)은 메시지 수만큼 요청 수로 센다.
    const body = req.method === "POST" ? await readJsonBody(req) : undefined;
    if (Array.isArray(body)) {
      if (body.length > MAX_BATCH_MESSAGES) {
        sendJson(res, 400, { error: `한 번에 보낼 수 있는 메시지는 ${String(MAX_BATCH_MESSAGES)}개까지입니다.` });
        return;
      }
      // 요청 1건은 이미 셌으므로 나머지 메시지만 더 센다
      const extra = body.length - 1;
      const decision = extra > 0 ? limiter.check(ip, Date.now(), extra) : undefined;
      if (decision && !decision.allowed) {
        tooManyRequests(res, decision.retryAfterSeconds);
        return;
      }
    }

    const existing = sessionId ? sessions.touch(sessionId) : undefined;
    if (existing) {
      await existing.handleRequest(req, res, body);
      return;
    }
    // 새 세션은 세션 ID 없이 온 POST(초기화)로만 만든다
    if (!sessionId && req.method === "POST") {
      await openSession(req, res, config, sessions, ip, body);
      return;
    }
  } catch (err: unknown) {
    if (err instanceof BodyError) {
      // 본문을 다 읽지 않았으므로 연결을 이어 쓰지 않는다. 응답을 보낸 뒤 끊는다.
      res.once("finish", () => { req.destroy(); });
      if (!res.headersSent) sendJson(res, err.status, { error: err.message }, { Connection: "close" });
      return;
    }
    log(`MCP 요청 처리 실패: ${err instanceof Error ? err.message : String(err)}`);
    if (!res.headersSent) sendJson(res, 500, { error: "Internal error" });
    return;
  }

  // 모르는 세션 ID는 404 (MCP 규격: 클라이언트가 새로 초기화한다). 세션 ID 없이 온 비초기화 요청은 400.
  sendJson(res, sessionId ? 404 : 400, { error: sessionId ? "Session not found. Re-initialize." : "Missing session ID" });
}

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

export async function createServer(config: AppConfig): Promise<McpServer> {
  if (config.server.transport === "http") {
    return startHttpTransport(config);
  }
  return startStdioTransport(config);
}
