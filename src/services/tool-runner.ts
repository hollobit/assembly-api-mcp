/**
 * 도구 실행기 — MCP 연결 없이 도구를 직접 부른다.
 *
 * REST API가 MCP 도구와 같은 핸들러·정규화·응답 봉투를 쓰도록
 * 도구 등록 함수를 그대로 실행해 핸들러를 모아 둔다.
 */

import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type ZodTypeAny } from "zod";
import { type AppConfig } from "../config.js";
import { registerAllTools } from "../tools/register-all.js";

type Shape = Readonly<Record<string, ZodTypeAny>>;
type Payload = Record<string, unknown>;

interface ToolResultLike {
  readonly content: readonly { readonly text?: string }[];
  readonly isError?: boolean;
}

interface CollectedTool {
  readonly title: string;
  readonly description: string;
  readonly schema: Shape;
  readonly callback: (args: Payload, extra: Payload) => Promise<ToolResultLike>;
}

export interface ToolRunResult {
  readonly payload: Payload;
  readonly isError: boolean;
}

export interface ToolSummary {
  readonly name: string;
  readonly title: string;
  readonly description: string;
}

export interface ToolRunner {
  /** 등록된 도구 목록 (등록 순서) */
  list(): readonly ToolSummary[];
  has(name: string): boolean;
  schema(name: string): Shape | undefined;
  /** 문자열 인자(쿼리스트링)를 도구 스키마에 맞게 바꾼다. 스키마에 없는 이름은 버린다. */
  coerce(name: string, raw: Readonly<Record<string, string | undefined>>): Payload;
  run(name: string, args: Payload): Promise<ToolRunResult>;
}

/** 문자열 하나를 스키마가 받는 값으로 바꾼다: 그대로 → 숫자 → 불리언 → 쉼표 목록 순으로 시도. */
export function coerceValue(schema: ZodTypeAny, raw: string): unknown {
  const candidates: unknown[] = [raw];
  if (raw.trim() !== "" && Number.isFinite(Number(raw))) candidates.push(Number(raw));
  if (raw === "true" || raw === "false") candidates.push(raw === "true");
  candidates.push(raw.split(",").map((part) => part.trim()).filter((part) => part.length > 0));

  for (const candidate of candidates) {
    const parsed = schema.safeParse(candidate);
    if (parsed.success) return parsed.data;
  }
  // 어느 것도 맞지 않으면 원문을 넘겨 실행 단계에서 검증 오류가 나게 한다
  return raw;
}

function collectTools(config: AppConfig): ReadonlyMap<string, CollectedTool> {
  const tools = new Map<string, CollectedTool>();
  // 등록 함수가 쓰는 registerTool 만 흉내 낸다
  const collector = {
    registerTool(
      name: string,
      meta: { title?: string; description?: string; inputSchema?: Shape },
      callback: CollectedTool["callback"],
    ): void {
      tools.set(name, {
        title: meta.title ?? name,
        description: meta.description ?? "",
        schema: meta.inputSchema ?? {},
        callback,
      });
    },
  };
  registerAllTools(collector as unknown as McpServer, config);
  return tools;
}

function validationError(name: string, issues: readonly string[]): ToolRunResult {
  return {
    isError: true,
    payload: {
      status: "INVALID_PARAMETER",
      error: `인자가 올바르지 않습니다: ${issues.join("; ")}`,
      tool: name,
    },
  };
}

interface Validated {
  readonly issues: readonly string[];
  /** 스키마 기본값이 채워진 인자 (MCP SDK가 핸들러에 넘기는 것과 같다) */
  readonly args: Payload;
}

function validate(schema: Shape, args: Payload): Validated {
  const results = Object.entries(schema).map(([key, field]) => ({ key, parsed: field.safeParse(args[key]) }));
  const issues = results
    .filter(({ parsed }) => !parsed.success)
    .map(({ key, parsed }) => `${key}: ${parsed.error?.issues[0]?.message ?? "형식 오류"}`);
  const parsedArgs = Object.fromEntries(
    results.filter(({ parsed }) => parsed.success && parsed.data !== undefined).map(({ key, parsed }) => [key, parsed.data]),
  );
  return { issues, args: parsedArgs };
}

export function createToolRunner(config: AppConfig): ToolRunner {
  const tools = collectTools(config);

  return {
    list: () => [...tools].map(([name, tool]) => ({ name, title: tool.title, description: tool.description })),
    has: (name) => tools.has(name),
    schema: (name) => tools.get(name)?.schema,

    coerce(name, raw) {
      const schema = tools.get(name)?.schema ?? {};
      const entries = Object.entries(raw)
        .filter((entry): entry is [string, string] => entry[1] !== undefined && Object.hasOwn(schema, entry[0]))
        .map(([key, value]): [string, unknown] => [key, coerceValue(schema[key], value)]);
      return Object.fromEntries(entries);
    },

    async run(name, args) {
      const tool = tools.get(name);
      if (!tool) {
        return { isError: true, payload: { status: "UNKNOWN_TOOL", error: `알 수 없는 도구입니다: ${name}` } };
      }
      const validated = validate(tool.schema, args);
      if (validated.issues.length > 0) return validationError(name, validated.issues);

      const result = await tool.callback(validated.args, {});
      const text = result.content[0]?.text ?? "{}";
      try {
        return { payload: JSON.parse(text) as Payload, isError: result.isError === true };
      } catch {
        return { payload: { status: "OK", text }, isError: result.isError === true };
      }
    },
  };
}
