/**
 * 도구 등록 래퍼
 *
 * 모든 도구에 같은 규칙을 적용한다:
 *   1) 입력 정규화 (정당·위원회 약칭, 날짜 표기 등)
 *   2) 예외를 오류 응답으로 변환
 *   3) 응답 봉투 (status, 안내, 다음 단계, 길이 제한)
 *   4) 읽기 전용 annotation
 */

import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type ZodRawShape } from "zod";
import { type AppConfig, hasAssemblyKey } from "../../config.js";
import { runWithRequestNotes, type RequestLogSender } from "../../api/request-context.js";
import { type Shortfall } from "../../api/request-context.js";
import { trackArgs, withUnusedArgs } from "./unused-args.js";
import { withNextStep } from "./next-step.js";
import { formatToolError } from "../helpers.js";
import { wrapError, wrapSuccess, type Payload } from "./envelope.js";
import { hintsFor } from "./hints.js";
import { normalizeArgs } from "./normalize.js";

export interface ToolMeta {
  readonly name: string;
  /** 사람이 읽는 짧은 제목 */
  readonly title: string;
  readonly description: string;
  /** 열린국회정보 키 유무와 무관한 도구(내장 카탈로그, 다른 기관 API)는 false */
  readonly usesAssemblyKey?: boolean;
  /** page 인자로 쪽을 넘기는 도구인지. 등록할 때 스키마에서 알아낸다. */
  readonly paged?: boolean;
  /** 핸들러와 안내 계산이 같은 값을 보도록 인자를 한 번 정리한다. 잘못된 값이면 예외를 던진다. */
  readonly prepare?: (args: Readonly<Record<string, unknown>>) => Readonly<Record<string, unknown>>;
  /**
   * 봉투까지 만든 응답을 마지막으로 맞춘다. 응답이 길어 목록이 줄면, 그 목록에 딸린 값(부가 자료 등)은
   * 도구가 만들 때의 목록을 가리킨 채로 남는다. 줄어든 목록에 다시 맞출 것이 있는 도구가 준다.
   */
  readonly finish?: (payload: Record<string, unknown>) => Record<string, unknown>;
  /**
   * 응답에서 page/page_size로 이어 받는 목록의 위치("items", "budget.items" 꼴). 주지 않으면 최상위 items 하나다.
   * 쪽 목록이 여럿이거나 items가 아닌 도구가 준다. 빠뜨리면 그 목록은 줄어도 이어받을 위치가 안내되지 않는다.
   */
  readonly pagedLists?: (payload: Record<string, unknown>) => readonly string[];
  /**
   * 쪽 목록의 이어받을 위치를 도구가 직접 싣는다 (목록마다 위치가 다른 도구: finish가 next_args를 다시 쓴다).
   * 봉투는 목록을 길이에 맞게 줄이기만 하고 page/page_size 안내는 만들지 않는다.
   */
  readonly ownResume?: boolean;
}

interface TextResult {
  // MCP SDK의 CallToolResult와 맞추기 위한 인덱스 시그니처
  [key: string]: unknown;
  content: { type: "text"; text: string }[];
  isError?: boolean;
}

function parsePayload(result: TextResult): Payload | undefined {
  const text = result.content[0]?.text;
  if (typeof text !== "string") return undefined;
  try {
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Payload) : undefined;
  } catch {
    return undefined;
  }
}

function toResult(payload: Payload, isError: boolean): TextResult {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload) }],
    ...(isError ? { isError: true } : {}),
  };
}

const SHORTFALL_NOTICE =
  "이 결과를 만드는 데 쓴 원자료를 다 받지 못했습니다(coverage의 upstream.* 항목). 합계·명단·목록에 빠진 것이 있을 수 있으니 조건을 좁혀 다시 조회하세요.";

/**
 * 전체가 필요한 목록을 일부만 받은 호출을 coverage에 옮긴다 (같은 API는 합친다).
 * 핸들러가 건수를 비교하지 않았더라도 응답이 OK로 나가지 않게 하는 안전망이다.
 */
export function withShortfalls(payload: Payload, shortfalls: readonly Shortfall[]): Payload {
  if (shortfalls.length === 0) return payload;
  const merged = new Map<string, { total: number; returned: number }>();
  for (const { code, total, returned } of shortfalls) {
    const prev = merged.get(code) ?? { total: 0, returned: 0 };
    merged.set(code, { total: prev.total + total, returned: prev.returned + returned });
  }
  const own = payload.coverage && typeof payload.coverage === "object" && !Array.isArray(payload.coverage)
    ? (payload.coverage as Record<string, unknown>)
    : {};
  const notice = [payload.notice, SHORTFALL_NOTICE].filter((n): n is string => typeof n === "string" && n !== "").join(" ");
  return {
    ...payload,
    coverage: { ...own, ...Object.fromEntries([...merged].map(([code, entry]) => [`upstream.${code}`, entry])) },
    notice,
  };
}

/** 핸들러 결과를 봉투로 감싼다. JSON 객체가 아니면 그대로 돌려준다. */
export function finalize(
  meta: ToolMeta,
  config: AppConfig,
  args: Readonly<Record<string, unknown>>,
  result: TextResult,
  truncated: boolean = false,
  shortfalls: readonly Shortfall[] = [],
  unused: readonly string[] = [],
): TextResult {
  const parsed = parsePayload(result);
  if (!parsed) return result;
  if (result.isError) return toResult(wrapError(parsed), true);

  const keyless = (meta.usesAssemblyKey ?? true) && !hasAssemblyKey(config);
  // 체험 모드의 부족분은 표본 한도 때문이므로 LIMITED로 알린다. 그 밖에는 coverage로 옮겨 TRUNCATED가 된다.
  const noted = withUnusedArgs(parsed, unused);
  const payload = keyless ? noted : withShortfalls(noted, shortfalls);
  return toResult(
    withNextStep(wrapSuccess(payload, {
      keyless,
      truncated: truncated || (keyless && shortfalls.length > 0),
      hints: hintsFor(meta.name, args, payload, config.profile),
      ...(meta.finish ? { finish: meta.finish } : {}),
      ...(meta.pagedLists ? { pagedLists: meta.pagedLists } : {}),
      ...(meta.ownResume ? { ownResume: true } : {}),
      // page 인자가 없는 도구(discover_apis 등)는 이어받을 쪽이 없다
      ...(meta.paged
        ? {
            paging: {
              page: typeof args.page === "number" ? args.page : undefined,
              pageSize: typeof args.page_size === "number"
                ? Math.min(args.page_size, config.apiResponse.maxPageSize)
                : undefined,
            },
          }
        : {}),
    }), args),
    false,
  );
}

/**
 * 세션마다 McpServer를 새로 만들기 때문에 도구 스키마도 세션 수만큼 생긴다.
 * zod 스키마는 인자 하나가 수십 KB라 Full 프로필 한 세션에 3MB를 넘겼고,
 * 256MB 서버가 세션 수십 개에서 메모리 부족으로 죽었다. 스키마는 바뀌지 않는 값이므로
 * 같은 도구·같은 설명이면 처음 만든 것을 모든 세션이 함께 쓴다.
 */
const schemaCache = new Map<string, ZodRawShape>();

function sharedSchema<Shape extends ZodRawShape>(name: string, schema: Shape): Shape {
  // 설명에 설정값(최대 쪽 크기 등)이 들어가므로 설명까지 같아야 같은 스키마로 본다
  const signature = `${name}|${Object.entries(schema)
    .map(([key, field]) => `${key}:${(field as { description?: string }).description ?? ""}`)
    .join("|")}`;
  const cached = schemaCache.get(signature);
  if (cached) return cached as Shape;
  schemaCache.set(signature, schema);
  return schema;
}

/** 이 서버(세션)의 클라이언트에게 로그를 보내는 함수. REST처럼 클라이언트가 없으면 undefined. */
function logSender(server: McpServer): RequestLogSender | undefined {
  if (typeof server.sendLoggingMessage !== "function") return undefined;
  return (params) => server.sendLoggingMessage(params as Parameters<McpServer["sendLoggingMessage"]>[0]);
}

export function registerAssemblyTool<Shape extends ZodRawShape>(
  server: McpServer,
  config: AppConfig,
  givenMeta: ToolMeta,
  givenSchema: Shape,
  // SDK가 추론한 인자 타입을 그대로 받기 위해 느슨하게 둔다
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  handler: (args: any, extra: any) => Promise<TextResult>,
): void {
  const schema = sharedSchema(givenMeta.name, givenSchema);
  server.registerTool(
    givenMeta.name,
    {
      title: givenMeta.title,
      description: givenMeta.description,
      inputSchema: schema,
      annotations: {
        title: givenMeta.title,
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: true,
      },
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (async (rawArgs: Record<string, unknown>, extra: unknown) => {
      const normalized = normalizeArgs(rawArgs);
      const meta: ToolMeta = { ...givenMeta, paged: "page" in schema };
      let args: Readonly<Record<string, unknown>> = normalized;
      try {
        args = givenMeta.prepare ? givenMeta.prepare(normalized) : normalized;
        const tracked = trackArgs(args);
        const noted = await runWithRequestNotes(() => handler(tracked.args, extra), logSender(server));
        return finalize(meta, config, args, noted.result, noted.truncated, noted.shortfalls, [...new Set([...noted.ignored, ...tracked.unused()])]);
      } catch (err: unknown) {
        return finalize(meta, config, args, formatToolError(err));
      }
    }) as any,
  );
}
