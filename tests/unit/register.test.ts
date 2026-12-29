import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { describe, it, expect } from "vitest";
import { z } from "zod";
import { registerAllTools } from "../../src/tools/register-all.js";
import { finalize, registerAssemblyTool, type ToolMeta } from "../../src/tools/shared/register.js";
import { testConfig } from "./helpers/upstream.js";

type Result = Awaited<ReturnType<Parameters<typeof registerAssemblyTool>[4]>>;
type Callback = (args: Record<string, unknown>, extra: unknown) => Promise<Result>;

const META: ToolMeta = { name: "query_assembly", title: "제목", description: "설명" };
const KEYLESS_CONFIG = testConfig({ apiKeys: { assemblyApiKey: "" } });

function jsonResult(payload: unknown, isError = false): Result {
  return { content: [{ type: "text", text: JSON.stringify(payload) }], ...(isError ? { isError: true } : {}) };
}

function parse(result: Result): Record<string, unknown> {
  return JSON.parse(result.content[0].text) as Record<string, unknown>;
}

describe("finalize", () => {
  it("성공 결과를 봉투로 감싸고 도구별 안내를 붙인다", () => {
    const result = finalize(META, testConfig(), {}, jsonResult({ total: 45, items: Array(20).fill(1) }));
    expect(result).not.toHaveProperty("isError");
    expect(parse(result)).toMatchObject({ status: "OK", returned: 20, next: ["다음 페이지: page=2"] });
  });

  it("오류 결과는 isError를 유지하고 code를 status로 옮긴다", () => {
    const result = finalize(META, testConfig(), {}, jsonResult({ error: "x", code: "AUTH_ERROR" }, true));
    expect(result.isError).toBe(true);
    expect(parse(result)).toMatchObject({ status: "AUTH_ERROR", error: "x", hint: expect.any(String) });
  });

  it("체험 모드 안내는 열린국회정보 키를 쓰는 도구에만 붙는다", () => {
    const payload = jsonResult({ total: 100, items: [1] });
    expect(parse(finalize(META, KEYLESS_CONFIG, {}, payload))).toMatchObject({
      status: "LIMITED", notice: expect.stringContaining("체험 모드"),
    });
    const other = parse(finalize({ ...META, usesAssemblyKey: false }, KEYLESS_CONFIG, {}, payload));
    expect(other.status).toBe("OK");
    expect(other).not.toHaveProperty("notice");
    expect(parse(finalize(META, testConfig(), {}, payload))).not.toHaveProperty("notice");
  });

  it.each(["평문", "[1,2]", "null"])("JSON 객체가 아닌 %j은 그대로 돌려준다", (text) => {
    const result: Result = { content: [{ type: "text", text }] };
    expect(finalize(META, testConfig(), {}, result)).toBe(result);
  });
});

/** 등록된 이름·설정·콜백을 모으는 서버 대역 */
function collector(): { server: McpServer; tools: Map<string, { meta: Record<string, unknown>; callback: Callback }> } {
  const tools = new Map<string, { meta: Record<string, unknown>; callback: Callback }>();
  const server = {
    registerTool: (name: string, meta: Record<string, unknown>, callback: Callback) => {
      tools.set(name, { meta, callback });
    },
  } as unknown as McpServer;
  return { server, tools };
}

describe("registerAssemblyTool", () => {
  it("인자를 정규화해 핸들러에 넘기고 읽기 전용으로 등록한다", async () => {
    const { server, tools } = collector();
    let received: unknown;
    registerAssemblyTool(server, testConfig(), META, { party: z.string() }, async (args) => {
      received = args;
      return jsonResult({ total: 1, items: [1] });
    });
    const tool = tools.get(META.name)!;
    expect(tool.meta).toMatchObject({ title: "제목", description: "설명", annotations: { readOnlyHint: true, destructiveHint: false } });
    await tool.callback({ party: "국힘" }, {});
    expect(received).toEqual({ party: "국민의힘" });
  });

  it("핸들러가 던진 예외를 오류 응답으로 바꾼다", async () => {
    const { server, tools } = collector();
    registerAssemblyTool(server, testConfig(), META, {}, async () => {
      throw new Error("Request timeout");
    });
    const result = await tools.get(META.name)!.callback({}, {});
    expect(result.isError).toBe(true);
    expect(parse(result)).toMatchObject({ status: "REQUEST_TIMEOUT", error: "Request timeout" });
  });
});

describe("registerAllTools", () => {
  const LITE = ["assembly_bill", "assembly_member", "assembly_org", "assembly_session", "discover_apis", "query_assembly"];
  const FULL_ONLY = ["bill_detail", "committee_detail", "get_nabo", "petition_detail", "research_data"];

  it.each([["lite", LITE], ["full", [...LITE, ...FULL_ONLY].sort()]] as const)("%s 프로필의 도구 목록", (profile, names) => {
    const { server, tools } = collector();
    registerAllTools(server, testConfig({ profile }));
    expect([...tools.keys()].sort()).toEqual(names);
  });
});
