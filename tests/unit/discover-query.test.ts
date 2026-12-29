import { describe, it, expect, vi, beforeEach, afterEach, type MockInstance } from "vitest";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { allCatalogEntries } from "../../src/api/catalog.js";
import { type AppConfig } from "../../src/config.js";
import { registerDiscoverTools } from "../../src/tools/discover.js";
import { registerQueryTools } from "../../src/tools/query.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createTestConfig(): AppConfig {
  return {
    apiKeys: {
      assemblyApiKey: "test-key",
      dataGoKrServiceKey: undefined,
      nanetApiKey: undefined,
      naboApiKey: undefined,
      lawmakingOc: undefined,
    },
    server: { transport: "stdio" as const, port: 3000, logLevel: "info" as const },
    cache: { enabled: false, ttlStatic: 86400, ttlDynamic: 3600 },
    apiResponse: { defaultType: "json" as const, defaultPageSize: 20, maxPageSize: 100 },
    profile: "full" as const,
  };
}

function createServer(): McpServer {
  return new McpServer({ name: "test-server", version: "0.0.1" });
}

function getRegisteredTools(
  server: McpServer,
): Record<string, { description: string; handler: (...args: unknown[]) => Promise<unknown>; enabled: boolean }> {
  return (server as any)._registeredTools;
}

function buildAssemblyResponse(
  apiCode: string,
  rows: readonly Record<string, unknown>[],
  totalCount?: number,
): string {
  const count = totalCount ?? rows.length;
  return JSON.stringify({
    [apiCode]: [
      {
        head: [
          { list_total_count: count },
          { RESULT: { CODE: "INFO-000", MESSAGE: "정상 처리되었습니다." } },
        ],
      },
      { row: rows },
    ],
  });
}

function mockFetchSuccess(body: string): void {
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(body, { status: 200 }),
  );
}

function mockFetchNetworkError(): void {
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("Connection refused"));
}

// ---------------------------------------------------------------------------
// Tests — discover_apis (내장 카탈로그 검색, 네트워크 호출 없음)
// ---------------------------------------------------------------------------

interface DiscoverItem {
  readonly api_code: string;
  readonly name: string;
  readonly category: string;
  readonly required: readonly string[];
}

interface DiscoverPayload {
  readonly total: number;
  readonly matched: number;
  readonly returned: number;
  readonly items: readonly DiscoverItem[];
  readonly hint?: string;
}

describe("discover_apis", () => {
  let fetchSpy: MockInstance<typeof fetch>;

  beforeEach(() => {
    vi.restoreAllMocks();
    fetchSpy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network disabled"));
  });

  afterEach(() => {
    // 카탈로그 검색은 어떤 경우에도 네트워크를 쓰지 않는다
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.restoreAllMocks();
  });

  async function discover(params: Record<string, unknown>): Promise<DiscoverPayload> {
    const server = createServer();
    registerDiscoverTools(server, createTestConfig());
    const result = await getRegisteredTools(server).discover_apis.handler(params, {} as never);
    const response = result as { content: Array<{ text: string }>; isError?: boolean };
    expect(response.isError).toBeUndefined();
    expect(response.content).toHaveLength(1);
    return JSON.parse(response.content[0].text) as DiscoverPayload;
  }

  const callable = allCatalogEntries().filter((e) => e.code !== null);

  it("필터 없이 호출하면 호출 가능한 API를 기본 20건 반환한다", async () => {
    const parsed = await discover({});
    expect(parsed.total).toBe(allCatalogEntries().length);
    expect(parsed.matched).toBe(callable.length);
    expect(parsed.returned).toBe(20);
    expect(parsed.items).toHaveLength(20);
    expect(parsed.items.every((i) => Boolean(i.api_code))).toBe(true);
  });

  it("keyword로 이름이 일치하는 API와 필수 인자를 반환한다", async () => {
    const parsed = await discover({ keyword: "청원 통계" });
    expect(parsed.matched).toBe(1);
    expect(parsed.items[0]).toEqual({
      api_code: "PTTCNTMAIN",
      name: "청원 통계",
      category: "주제별 공개>국민참여>국회 민원",
      required: ["ERACO"],
      optional: [],
      description: "청원 통계의 정보를 제공합니다.",
    });
  });

  it("keyword는 설명에서도 찾는다", async () => {
    const parsed = await discover({ keyword: "기권" });
    expect(parsed.items.map((i) => i.api_code)).toContain("nojepdqqaweusdfbi");
    expect(parsed.items.find((i) => i.api_code === "nojepdqqaweusdfbi")?.name).not.toContain("기권");
  });

  it("keyword는 대소문자를 구분하지 않는다", async () => {
    const parsed = await discover({ keyword: "pttcntmain" });
    expect(parsed.items.map((i) => i.api_code)).toEqual(["PTTCNTMAIN"]);
  });

  it("category 필터는 분류가 일치하는 API만 반환한다", async () => {
    const parsed = await discover({ category: "국회 민원", page_size: 100 });
    expect(parsed.matched).toBeGreaterThan(0);
    expect(parsed.items.every((i) => i.category.includes("국회 민원"))).toBe(true);
  });

  it("keyword + category 조합은 둘 다 만족해야 한다", async () => {
    const both = await discover({ keyword: "청원", category: "국회 민원" });
    expect(both.items.map((i) => i.api_code)).toContain("PTTRCP");
    expect(both.items.map((i) => i.api_code)).not.toContain("NAMEMBERLEGIPTT");
  });

  it("일치하는 API가 없으면 0건과 안내를 반환한다", async () => {
    const parsed = await discover({ keyword: "청원", category: "예산정책처" });
    expect(parsed).toMatchObject({ matched: 0, returned: 0, items: [] });
    expect(parsed.hint).toContain("일치하는 API가 없습니다");
  });

  it.each([
    [2, 2],
    [0, 1],
    [1000, 100],
  ])("page_size %i이면 %i건을 반환한다", async (pageSize, expected) => {
    const parsed = await discover({ page_size: pageSize });
    expect(parsed.returned).toBe(expected);
    expect(parsed.items.map((i) => i.api_code)).toEqual(callable.slice(0, expected).map((e) => e.code));
  });

  it("api_code를 지정하면 인자 설명·예시와 출력 필드를 반환한다", async () => {
    const parsed = await discover({ api_code: "pttcntmain" });
    expect(parsed).toMatchObject({
      total: 1,
      items: [{
        api_code: "PTTCNTMAIN",
        params: [{ name: "ERACO", required: true, description: "대수", example: "ERACO='제21대'" }],
        fields: { CMIT_NM: "위원회명", RCP_CNT: "접수 건수" },
      }],
    });
  });

  it("없는 api_code는 0건과 안내를 반환한다", async () => {
    const parsed = await discover({ api_code: "NO_SUCH_API" });
    expect(parsed).toMatchObject({ total: 0, items: [] });
    expect(parsed.hint).toContain("NO_SUCH_API");
  });
});

// ---------------------------------------------------------------------------
// Tests — query_assembly
// ---------------------------------------------------------------------------

describe("query_assembly", () => {
  let server: McpServer;
  const config = createTestConfig();

  beforeEach(() => {
    vi.restoreAllMocks();
    server = createServer();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("단순 API 호출 시 raw rows와 필드 이름을 반환한다", async () => {
    const rows = [
      { BILL_ID: "PRC_001", BILL_NAME: "테스트법안", AGE: "22" },
    ];
    mockFetchSuccess(buildAssemblyResponse("BILLRCP", rows, 1));

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    const result = await tools.query_assembly.handler(
      { api_code: "BILLRCP" },
      {} as never,
    );
    const content = (result as { content: Array<{ text: string }> }).content;

    const parsed = JSON.parse(content[0].text);
    expect(parsed.api).toBe("BILLRCP");
    expect(parsed.total).toBe(1);
    expect(parsed.returned).toBe(1);
    expect(parsed.fields).toContain("BILL_ID");
    expect(parsed.fields).toContain("BILL_NAME");
    expect(parsed.fields).toContain("AGE");
    expect(content[0].text).toContain("테스트법안");
  });

  it("params를 API에 전달한다", async () => {
    mockFetchSuccess(buildAssemblyResponse("BILLRCP", [], 0));

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    await tools.query_assembly.handler(
      { api_code: "BILLRCP", params: { AGE: "22", BILL_NAME: "교육" } },
      {} as never,
    );

    const calledUrl = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain("AGE=22");
    expect(calledUrl).toContain("BILL_NAME=%EA%B5%90%EC%9C%A1");
  });

  it("page와 page_size가 pIndex와 pSize로 변환된다", async () => {
    mockFetchSuccess(buildAssemblyResponse("BILLRCP", [], 0));

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    await tools.query_assembly.handler(
      { api_code: "BILLRCP", page: 3, page_size: 50 },
      {} as never,
    );

    const calledUrl = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain("pIndex=3");
    expect(calledUrl).toContain("pSize=50");
  });

  it("page_size가 maxPageSize(100)를 초과하면 100으로 제한된다", async () => {
    mockFetchSuccess(buildAssemblyResponse("BILLRCP", [], 0));

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    await tools.query_assembly.handler(
      { api_code: "BILLRCP", page_size: 500 },
      {} as never,
    );

    const calledUrl = (globalThis.fetch as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as string;
    expect(calledUrl).toContain("pSize=100");
    expect(calledUrl).not.toContain("pSize=500");
  });

  it("빈 결과 시 필드 목록이 비어있다", async () => {
    mockFetchSuccess(buildAssemblyResponse("BILLRCP", [], 0));

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    const result = await tools.query_assembly.handler(
      { api_code: "BILLRCP" },
      {} as never,
    );
    const content = (result as { content: Array<{ text: string }> }).content;

    const parsed = JSON.parse(content[0].text);
    expect(parsed.returned).toBe(0);
    expect(parsed.fields).toEqual([]);
  });

  it("네트워크 오류 시 isError: true를 반환한다", async () => {
    mockFetchNetworkError();

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    const result = await tools.query_assembly.handler(
      { api_code: "BILLRCP" },
      {} as never,
    );
    const response = result as { content: Array<{ text: string }>; isError?: boolean };

    expect(response.isError).toBe(true);
    expect(response.content[0].text).toContain("오류");
  });

  it("인증키 오류는 AUTH_ERROR 상태로 반환한다", async () => {
    const errorBody = JSON.stringify({
      BADCODE: [
        {
          head: [
            { list_total_count: 0 },
            { RESULT: { CODE: "ERROR-290", MESSAGE: "인증키 오류" } },
          ],
        },
        { row: [] },
      ],
    });
    mockFetchSuccess(errorBody);

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    const result = await tools.query_assembly.handler(
      { api_code: "BADCODE" },
      {} as never,
    );
    const response = result as { content: Array<{ text: string }>; isError?: boolean };

    expect(response.isError).toBe(true);
    const parsed = JSON.parse(response.content[0].text);
    expect(parsed.error).toContain("오류");
    expect(parsed.status).toBe("AUTH_ERROR");
    expect(parsed.hint).toContain("인증키를 확인하세요");
  });

  it("timeout 오류는 REQUEST_TIMEOUT 상태로 반환한다", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("timeout"));

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    const result = await tools.query_assembly.handler(
      { api_code: "BILLRCP" },
      {} as never,
    );
    const response = result as { content: Array<{ text: string }>; isError?: boolean };

    expect(response.isError).toBe(true);
    const parsed = JSON.parse(response.content[0].text);
    expect(parsed.error).toContain("오류");
    expect(parsed.status).toBe("REQUEST_TIMEOUT");
  });

  it("비-Error 예외도 올바르게 처리한다", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue("raw string");

    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    const result = await tools.query_assembly.handler(
      { api_code: "BILLRCP" },
      {} as never,
    );
    const response = result as { content: Array<{ text: string }>; isError?: boolean };

    expect(response.isError).toBe(true);
    expect(response.content[0].text).toContain("raw string");
  });

  it("필수 인자가 빠지면 API를 호출하지 않고 MISSING_PARAMETER를 반환한다", async () => {
    mockFetchSuccess("{}");
    registerQueryTools(server, config);
    const result = await getRegisteredTools(server).query_assembly.handler(
      { api_code: "nojepdqqaweusdfbi", params: { AGE: 22, BILL_ID: "" } },
      {} as never,
    );
    const response = result as { content: Array<{ text: string }>; isError?: boolean };

    expect(globalThis.fetch).not.toHaveBeenCalled();
    expect(response.isError).toBe(true);
    expect(JSON.parse(response.content[0].text)).toMatchObject({
      status: "MISSING_PARAMETER",
      api: "nojepdqqaweusdfbi",
      error: "필수 인자가 빠졌습니다: BILL_ID",
      required: [{ name: "BILL_ID", description: "의안ID" }],
    });
  });

  it("INF_ID를 넘기면 실제 호출 코드로 바꿔 호출한다", async () => {
    mockFetchSuccess(buildAssemblyResponse("ALLSCHEDULE", [{ SCH_DT: "2026-04-01" }], 1));
    registerQueryTools(server, config);
    const result = await getRegisteredTools(server).query_assembly.handler(
      { api_code: "OOWY4R001216HX11437" },
      {} as never,
    );
    const parsed = JSON.parse((result as { content: Array<{ text: string }> }).content[0].text);

    expect(String(vi.mocked(globalThis.fetch).mock.calls[0]?.[0])).toContain("/ALLSCHEDULE?");
    expect(parsed).toMatchObject({ api: "ALLSCHEDULE", name: "국회일정 통합 API", total: 1 });
  });

  it("카탈로그에 없는 코드는 그대로 호출하고 업스트림 오류를 UNKNOWN_API로 돌려준다", async () => {
    mockFetchSuccess(JSON.stringify({ RESULT: { CODE: "ERROR-310", MESSAGE: "없는 서비스" } }));
    registerQueryTools(server, config);
    const result = await getRegisteredTools(server).query_assembly.handler(
      { api_code: "NO_SUCH_API" },
      {} as never,
    );
    const response = result as { content: Array<{ text: string }>; isError?: boolean };

    expect(vi.mocked(globalThis.fetch)).toHaveBeenCalledTimes(1);
    expect(response.isError).toBe(true);
    expect(JSON.parse(response.content[0].text).status).toBe("UNKNOWN_API");
  });

  it("도구 등록이 정상적으로 수행된다", () => {
    registerQueryTools(server, config);
    const tools = getRegisteredTools(server);
    expect(tools).toHaveProperty("query_assembly");
  });
});
