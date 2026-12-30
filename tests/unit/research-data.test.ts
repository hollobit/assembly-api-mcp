import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { afterEach, describe, it, expect, vi } from "vitest";
import { type AppConfig } from "../../src/config.js";
import { registerResearchDataTool } from "../../src/tools/full/research-data.js";

const CODES = {
  library: "ALLNANETPBLM",
  research: "ALLNARSPBLM",
  budget: "ALLNABOPBLM",
  publications: "ALLNASPBLM",
  future: "ALLNAFIPBLM",
} as const;

const config: AppConfig = {
  apiKeys: { assemblyApiKey: "test-key", dataGoKrServiceKey: undefined, nanetApiKey: undefined, naboApiKey: undefined, lawmakingOc: undefined },
  server: { transport: "stdio", port: 3000, logLevel: "info" },
  cache: { enabled: false, ttlStatic: 86400, ttlDynamic: 3600 },
  apiResponse: { defaultType: "json", defaultPageSize: 20, maxPageSize: 100 },
  profile: "full",
};

interface ToolResult {
  readonly content: readonly { readonly text: string }[];
  readonly isError?: boolean;
}
type Handler = (params: Record<string, unknown>, extra: unknown) => Promise<ToolResult>;

/** 도구를 등록하고 핸들러를 꺼내 실행한다. */
async function invoke(params: Record<string, unknown>): Promise<ToolResult> {
  const server = new McpServer({ name: "test", version: "0.0.1" });
  registerResearchDataTool(server, config);
  const tools = (server as unknown as { _registeredTools: Record<string, { handler: Handler }> })._registeredTools;
  return tools.research_data.handler(params, {});
}

async function callTool(params: Record<string, unknown>): Promise<Record<string, unknown>> {
  const result = await invoke(params);
  expect(result.isError).toBeUndefined();
  return JSON.parse(result.content[0].text) as Record<string, unknown>;
}

/** 코드별 총건수로 응답하는 fetch 대역. Error를 주면 그 코드만 실패한다. */
function mockUpstream(byCode: Record<string, number | Error>): URL[] {
  const urls: URL[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input));
    urls.push(url);
    const code = url.pathname.split("/").at(-1) ?? "";
    const outcome = byCode[code] ?? 0;
    if (outcome instanceof Error) throw outcome;
    const body = {
      [code]: [
        { head: [{ list_total_count: outcome }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] },
        { row: [{ MTR_DIV: "보고서", MTR_TTL: `${code} 자료`, WRT_DT: "2026-01-01", LINK_URL: "https://x.kr" }] },
      ],
    };
    return new Response(JSON.stringify(body), { status: 200 });
  });
  return urls;
}

function codeOf(url: URL): string {
  return url.pathname.split("/").at(-1) ?? "";
}

describe("research_data", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("기본은 5개 기관을 MTR_TTL로 조회하고 total은 합계다", async () => {
    const urls = mockUpstream({
      [CODES.library]: 1, [CODES.research]: 2, [CODES.budget]: 3, [CODES.publications]: 4, [CODES.future]: 5,
    });
    const result = await callTool({ keyword: "인공지능" });
    expect(urls.map(codeOf).sort()).toEqual(Object.values(CODES).sort());
    for (const url of urls) {
      expect(url.searchParams.get("MTR_TTL")).toBe("인공지능");
      expect(url.searchParams.get("pIndex")).toBe("1");
      expect(url.searchParams.get("pSize")).toBe("10");
    }
    expect(result).toMatchObject({ keyword: "인공지능", source: "all", total: 15 });
    expect(result.library).toEqual({
      기관: "국회도서관",
      total: 1,
      offset: 0,
      items: [{ 구분: "보고서", 제목: "ALLNANETPBLM 자료", 작성일: "2026-01-01", 링크: "https://x.kr" }],
    });
  });

  it("한 기관이 실패하면 그 섹션에만 error가 담긴다", async () => {
    mockUpstream({ [CODES.library]: 1, [CODES.research]: 2, [CODES.budget]: new Error("boom"), [CODES.publications]: 4, [CODES.future]: 5 });
    const result = await callTool({ keyword: "예산" });
    expect(result.budget).toEqual({ 기관: "국회예산정책처", offset: 0, error: expect.stringContaining("boom") });
    expect(result.total).toBe(12);
    expect(result.future).toMatchObject({ 기관: "국회미래연구원", total: 5 });
  });

  it("모든 기관이 실패하면 0건이 아니라 도구 오류다", async () => {
    mockUpstream(Object.fromEntries(Object.values(CODES).map((code) => [code, new Error("boom")])));
    const result = await invoke({ keyword: "예산" });
    expect(result.isError).toBe(true);
    expect(JSON.parse(result.content[0].text)).toMatchObject({ error: expect.stringContaining("boom") });
  });

  it("source를 지정하면 그 기관만 페이지 조건과 함께 조회한다", async () => {
    const urls = mockUpstream({ [CODES.future]: 5 });
    const result = await callTool({ keyword: "기후", source: "future", page: 3, page_size: 500 });
    expect(urls.map(codeOf)).toEqual([CODES.future]);
    expect(urls[0].searchParams.get("pIndex")).toBe("3");
    expect(urls[0].searchParams.get("pSize")).toBe("100");
    expect(result).toMatchObject({ status: "OK", source: "future", total: 5, future: { 기관: "국회미래연구원" } });
    for (const other of ["library", "research", "budget", "publications"]) {
      expect(result).not.toHaveProperty(other);
    }
  });

  it("이전 버전의 all_integrated는 all과 같다", async () => {
    const urls = mockUpstream({});
    await callTool({ keyword: "기후", source: "all_integrated" });
    expect(urls).toHaveLength(5);
  });
});
