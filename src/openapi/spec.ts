/**
 * OpenAPI 3.1 스펙 생성
 *
 * 경로 표(routes.ts)와 도구 입력 스키마에서 만들어 내므로 도구가 바뀌면 스펙도 함께 바뀐다.
 * ChatGPT GPTs Actions 등에서 /openapi.json 으로 가져다 쓴다.
 */

import { type ZodTypeAny } from "zod";
import { type ToolRunner } from "../services/tool-runner.js";
import { VERSION } from "../version.js";
import { ROUTES, pathParamNames, type RouteDef, type RouteProfile } from "./routes.js";

interface ParamDef {
  readonly name: string;
  readonly in: "query" | "path";
  readonly description: string;
  readonly required?: boolean;
  readonly schema: Record<string, unknown>;
}

const KEY_PARAM: ParamDef = {
  name: "key",
  in: "query",
  description: "열린국회정보 인증키 (선택). 헤더 apikey로 보내는 것을 권장. 없으면 체험 모드(호출당 5건).",
  schema: { type: "string" },
};

const PROFILE_PARAM: ParamDef = {
  name: "profile",
  in: "query",
  description: "lite(기본) 또는 full. Full 전용 경로는 profile=full이 필요하다.",
  schema: { type: "string", enum: ["lite", "full"] },
};

/** optional 등으로 감싼 enum에서 허용 값을 꺼낸다. enum이 아니면 undefined. */
function enumOptions(field: ZodTypeAny): readonly string[] | undefined {
  let current: unknown = field;
  for (let depth = 0; depth < 4 && current && typeof current === "object"; depth += 1) {
    const options = (current as { options?: unknown }).options;
    if (Array.isArray(options) && options.every((o) => typeof o === "string")) return options as string[];
    const unwrap = (current as { unwrap?: () => unknown }).unwrap;
    if (typeof unwrap !== "function") return undefined;
    current = unwrap.call(current);
  }
  return undefined;
}

/** 스키마가 어떤 값을 받는지 시험해 JSON Schema 타입을 정한다. */
function jsonSchemaFor(field: ZodTypeAny): Record<string, unknown> {
  if (field.safeParse("x").success) return { type: "string" };
  if (field.safeParse(1).success) return { type: "integer" };
  if (field.safeParse(true).success) return { type: "boolean" };
  if (field.safeParse([]).success) {
    return { type: "string", description: "쉼표로 구분한 목록" };
  }
  // 정해진 값만 받는 문자열(enum)
  const options = enumOptions(field);
  return options ? { type: "string", enum: options } : { type: "string" };
}

function toolParams(runner: ToolRunner, route: RouteDef): readonly ParamDef[] {
  const schema = runner.schema(route.tool) ?? {};
  const inPath = new Set(pathParamNames(route.path));
  const fixed = new Set(Object.keys(route.fixed ?? {}));

  const pathParams = [...inPath].map((name): ParamDef => ({
    name,
    in: "path",
    required: true,
    description: schema[name]?.description ?? name,
    schema: { type: "string" },
  }));
  const queryParams = Object.entries(schema)
    .filter(([name]) => !inPath.has(name) && !fixed.has(name) && !(route.passthroughParams && name === "params"))
    .map(([name, field]): ParamDef => ({
      name,
      in: "query",
      required: !field.safeParse(undefined).success,
      description: field.description ?? name,
      schema: jsonSchemaFor(field),
    }));
  return [...pathParams, ...queryParams, KEY_PARAM, PROFILE_PARAM];
}

const RESPONSES = {
  "200": {
    description: "조회 결과. data.status가 OK / NOT_FOUND / LIMITED / TRUNCATED / INCOMPLETE 중 하나다.",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            data: {
              type: "object",
              description: "도구 응답. status, total, returned, items 등과 안내(notice, hint, next)를 담는다.",
              properties: {
                status: { type: "string" },
                total: { type: "integer" },
                returned: { type: "integer" },
              },
              additionalProperties: true,
            },
          },
        },
      },
    },
  },
  default: {
    description: "오류. status에 오류 종류(MISSING_PARAMETER, AUTH_ERROR, UPSTREAM_ERROR 등), hint에 해결 방법.",
    content: {
      "application/json": {
        schema: {
          type: "object",
          properties: {
            success: { type: "boolean" },
            status: { type: "string" },
            error: { type: "string" },
            hint: { type: "string" },
          },
        },
      },
    },
  },
} as const;

/** 자주 나오는 오류 상태는 따로 적어 둔다 (본문 형식은 default와 같다) */
const OPERATION_RESPONSES = {
  ...RESPONSES,
  "400": { ...RESPONSES.default, description: "인자가 빠졌거나 올바르지 않음 (MISSING_PARAMETER, INVALID_PARAMETER)." },
  "429": { ...RESPONSES.default, description: "요청이 너무 많음 (RATE_LIMITED). Retry-After 헤더의 초만큼 기다린 뒤 다시 호출한다." },
} as const;

export function generateOpenApiSpec(
  baseUrl: string,
  profile: RouteProfile,
  runner: ToolRunner,
): Record<string, unknown> {
  const visible = ROUTES.filter((route) => profile === "full" || route.profile === "lite");
  const paths = Object.fromEntries(
    visible.map((route) => [
      route.path,
      {
        get: {
          summary: route.summary,
          description: `${route.summary}. MCP 도구 ${route.tool}와 같은 결과를 돌려준다.`,
          operationId: route.operationId,
          parameters: toolParams(runner, route),
          responses: OPERATION_RESPONSES,
          security: [{}, { apiKeyHeader: [] }],
        },
      },
    ]),
  );

  return {
    openapi: "3.1.0",
    info: {
      title: "대한민국 국회 API",
      description:
        "대한민국 국회 열린국회정보 API — 국회의원, 의안, 일정, 회의록, 표결, 청원 등 국회 데이터를 REST API로 제공합니다. 인증키 없이도 체험 모드(호출당 5건)로 쓸 수 있습니다.",
      version: VERSION,
      contact: { name: "assembly-api-mcp", url: "https://github.com/hollobit/assembly-api-mcp" },
    },
    servers: [{ url: baseUrl, description: "국회 API 서버" }],
    paths,
    components: {
      securitySchemes: {
        apiKeyHeader: { type: "apiKey", in: "header", name: "apikey", description: "열린국회정보 인증키 (선택)" },
      },
    },
  };
}
