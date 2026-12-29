/**
 * 쪽 인자 통일과 조회 범위 표시 (1.1.4)
 *
 * 통과 기준은 1.1.3 비교 검토에서 그대로 옮겼다:
 *   - params의 pIndex·pSize와 최상위 page·page_size가 같은 쪽을 받고 같은 다음 쪽을 안내한다
 *   - 안내만 따라가면 42건이 한 번씩만 나온다. 마지막 9쪽은 2건이고 다음 쪽 안내가 없다
 *   - 0·음수·소수는 어느 쪽으로 넣어도 거절한다
 *   - 0건은 OK가 아니고, 일부만 담은 응답은 무엇이 빠졌는지 알린다
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_CODES } from "../../src/api/codes.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { wrapSuccess } from "../../src/tools/shared/envelope.js";
import { liftRawPaging } from "../../src/tools/shared/paging.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

type Dict = Record<string, unknown>;

const TOTAL = 42;

/** pIndex·pSize대로 잘라 주는 42건짜리 상위 API 대역. 호출된 URL을 기록한다. */
function stubPaged(): URL[] {
  const urls: URL[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input));
    urls.push(url);
    const size = Number(url.searchParams.get("pSize"));
    const start = (Number(url.searchParams.get("pIndex")) - 1) * size;
    const rows = Array.from({ length: Math.max(0, Math.min(size, TOTAL - start)) }, (_, i) => ({ BILL_NO: String(2200001 + start + i) }));
    const code = codeOf(url);
    return new Response(JSON.stringify(rows.length > 0
      ? { [code]: [{ head: [{ list_total_count: TOTAL }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: rows }] }
      : { RESULT: { CODE: "INFO-200", MESSAGE: "해당하는 데이터가 없습니다." } }));
  });
  return urls;
}

const QUERY = { api_code: "ALLBILLV2", params: { ERACO: "제22대", BILL_NM: "기본법" } };
const numbers = (payload: Dict): string[] => (payload.items as { BILL_NO: string }[]).map((r) => r.BILL_NO);

describe("liftRawPaging", () => {
  it("params의 pIndex·pSize를 page·page_size로 옮기고 params에서는 뺀다", () => {
    expect(liftRawPaging({ api_code: "T", params: { AGE: 22, pIndex: 4, PSIZE: "5" } }))
      .toEqual({ api_code: "T", params: { AGE: 22 }, page: 4, page_size: 5 });
  });
  it("원시 쪽 인자가 없으면 그대로 둔다", () => {
    const args = { api_code: "T", params: { AGE: 22 }, page: 2 };
    expect(liftRawPaging(args)).toBe(args);
  });
  it.each([0, -1, 1.2, "abc", "0", ""])("pIndex=%j 는 거절한다", (value) => {
    expect(() => liftRawPaging({ params: { pIndex: value } })).toThrow("올바르지 않습니다");
  });
  it("같은 값을 두 곳에 주면 받고, 다른 값이면 거절한다", () => {
    expect(liftRawPaging({ page: 4, params: { pIndex: 4 } })).toEqual({ page: 4, params: {} });
    expect(() => liftRawPaging({ page: 2, params: { pIndex: 4 } })).toThrow("서로 달라");
    expect(() => liftRawPaging({ params: { pSize: 5, PSIZE: 10 } })).toThrow("서로 달라");
  });
});

describe("query_assembly — 원시 쪽 인자와 최상위 쪽 인자", () => {
  const runner = createToolRunner(testConfig());

  it("두 방식 모두 4쪽을 받고 5쪽을 안내한다", async () => {
    stubPaged();
    const raw = await runner.run("query_assembly", { ...QUERY, params: { ...QUERY.params, pIndex: 4, pSize: 5 } });
    const top = await runner.run("query_assembly", { ...QUERY, page: 4, page_size: 5 });

    expect(numbers(raw.payload)).toEqual(numbers(top.payload));
    expect(numbers(raw.payload)[0]).toBe("2200016");
    expect(raw.payload.next).toEqual(["다음 페이지: page=5, page_size=5"]);
    expect(top.payload.next).toEqual(["다음 페이지: page=5, page_size=5"]);
  });

  it("마지막 9쪽은 2건이고 다음 쪽 안내가 없다", async () => {
    stubPaged();
    const { payload } = await runner.run("query_assembly", { ...QUERY, params: { ...QUERY.params, pIndex: 9, pSize: 5 } });
    expect(numbers(payload)).toHaveLength(2);
    expect(payload.status).toBe("OK");
    expect(payload.next).toBeUndefined();
  });

  it("원시 인자로 시작해 안내만 따라가면 42건이 한 번씩 나온다", async () => {
    stubPaged();
    const seen: string[] = [];
    let args: Dict = { ...QUERY, params: { ...QUERY.params, pIndex: 1, pSize: 5 } };
    for (let guard = 0; guard < 20; guard += 1) {
      const { payload } = await runner.run("query_assembly", args);
      seen.push(...numbers(payload));
      const line = (payload.next as string[] | undefined)?.find((l) => l.startsWith("다음 페이지"));
      if (!line) break;
      args = { ...QUERY, page_size: 5, page: Number(/page=(\d+)/.exec(line)?.[1]) };
    }
    expect(seen).toHaveLength(TOTAL);
    expect(new Set(seen).size).toBe(TOTAL);
  });

  it.each([0, -1, 1.2])("params.pIndex=%j 는 상위 API를 부르지 않고 INVALID_PARAMETER", async (value) => {
    const urls = stubPaged();
    const { payload, isError } = await runner.run("query_assembly", { ...QUERY, params: { ...QUERY.params, pIndex: value } });
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(urls).toHaveLength(0);
  });

  it("입력값이 다른 오류 문구처럼 보여도(429, abort) INVALID_PARAMETER다", async () => {
    stubPaged();
    for (const params of [{ pSize: -429 }, { pSize: "abort" }]) {
      const { payload } = await runner.run("query_assembly", { ...QUERY, params: { ...QUERY.params, ...params } });
      expect(payload.status).toBe("INVALID_PARAMETER");
    }
    const conflict = await runner.run("query_assembly", { ...QUERY, page: 429, params: { ...QUERY.params, pIndex: 430 } });
    expect(conflict.payload.status).toBe("INVALID_PARAMETER");
  });

  it("page와 params.pIndex가 다르면 거절한다", async () => {
    const urls = stubPaged();
    const { payload } = await runner.run("query_assembly", { ...QUERY, page: 2, params: { ...QUERY.params, pIndex: 4 } });
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(urls).toHaveLength(0);
  });

  it("상위 API에는 쪽 인자가 한 번만, 합친 값으로 간다", async () => {
    const urls = stubPaged();
    await runner.run("query_assembly", { ...QUERY, params: { ...QUERY.params, PINDEX: 3, psize: 7 } });
    expect(urls[0].searchParams.getAll("pIndex")).toEqual(["3"]);
    expect(urls[0].searchParams.getAll("pSize")).toEqual(["7"]);
    expect(urls[0].searchParams.has("PINDEX")).toBe(false);
    expect(urls[0].searchParams.has("psize")).toBe(false);
  });
});

const BILL_ID = "PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8";
const BILL_NO = "2212749";
const LIFECYCLE_ROW = { ERACO: "제22대", BILL_ID, BILL_NO, BILL_NM: "기본법 일부개정법률안", PPSR_KND: "의원" };
const searchRows = (count: number): Dict[] =>
  Array.from({ length: count }, (_, i) => ({ BILL_ID: `PRC_${String(i)}`, BILL_NO: String(2224000 + i), BILL_NAME: "기본법 일부개정법률안" }));

describe("assembly_bill — 0건과 조회 범위", () => {
  it("키워드 추적이 0건이면 OK가 아니라 NOT_FOUND와 재검색 안내를 준다", async () => {
    stubUpstream();
    const { payload } = await createToolRunner(testConfig()).run("assembly_bill", { keywords: "인공지능기본법", page_size: 5 });
    expect(payload.status).toBe("NOT_FOUND");
    expect(String(payload.hint)).toContain("약칭");
  });

  it("적용되지 않는 필터를 함께 줘도 0건은 NOT_FOUND다", async () => {
    stubUpstream();
    const { payload } = await createToolRunner(testConfig())
      .run("assembly_bill", { bill_name: "인공지능기본법", bill_type: "all", status: "pending" });
    expect(payload.ignored_filters).toContain("status");
    expect(payload.status).toBe("NOT_FOUND");
  });

  it("상위 API가 요청보다 많이 줘도(체험 모드 5건) page_size만큼만 담고 전체 건수는 유지한다", async () => {
    stubUpstream({ [API_CODES.MEMBER_BILLS]: { totalCount: 40, rows: searchRows(5) } });
    const keyless = createToolRunner(testConfig({ apiKeys: { assemblyApiKey: "" } }));
    const { payload } = await keyless.run("assembly_bill", { keywords: "기본법", page_size: 2 });
    expect(payload.items).toHaveLength(2);
    expect(payload.total).toBe(2);
    expect(payload.keyword_totals).toEqual({ 기본법: 40 });
  });

  it("처리 경과를 앞의 5건만 조회했으면 나머지 번호를 알리고 TRUNCATED로 답한다", async () => {
    stubUpstream({ [API_CODES.ALL_BILLS]: searchRows(7).map((r) => ({ ...r, BILL_NM: r.BILL_NAME })) });
    const { payload } = await createToolRunner(testConfig())
      .run("assembly_bill", { keywords: "기본법", bill_type: "all", include_history: true, page_size: 7 });

    expect(Object.keys(payload.histories as Dict)).toHaveLength(5);
    expect((payload.coverage as Dict).histories).toEqual({ total: 7, returned: 5, not_loaded: ["2224005", "2224006"] });
    expect(payload.status).toBe("TRUNCATED");
    expect(String(payload.notice)).toContain("심사 전이라는 뜻이 아니");
  });

  it("전부 조회했으면 coverage를 붙이지 않고 OK다", async () => {
    stubUpstream({ [API_CODES.ALL_BILLS]: searchRows(3).map((r) => ({ ...r, BILL_NM: r.BILL_NAME })) });
    const { payload } = await createToolRunner(testConfig())
      .run("assembly_bill", { keywords: "기본법", bill_type: "all", include_history: true });
    expect(payload.coverage).toBeUndefined();
    expect(payload.status).toBe("OK");
  });
});

describe("bill_detail — 끊은 목록", () => {
  const full = createToolRunner(testConfig({ profile: "full" }));
  const meeting = (n: number): Dict => ({ BILL_ID, JRCMIT_CONF_NM: `제${String(n)}차`, JRCMIT_CONF_DT: "2025-11-17", JRCMIT_CONF_RSLT: "상정" });
  const minute = (n: number): Dict => ({ BILL_ID, CONF_KND: "상임위원회 회의록", CONF_ID: `N${String(n)}`, CONF_DT: "20251117" });

  it("page_size에서 끊은 회의·회의록은 전체 건수와 함께 TRUNCATED로 답한다", async () => {
    stubUpstream({
      [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW],
      [API_CODES.BILL_COMMITTEE_CONF]: { totalCount: 13, rows: [meeting(1), meeting(2)] },
      [API_CODES.BILL_MINUTES]: { totalCount: 4, rows: [minute(1), minute(2)] },
    });
    const { payload } = await full.run("bill_detail", { bill_id: BILL_NO, fields: ["meetings", "minutes"], page_size: 2 });

    expect(payload.status).toBe("TRUNCATED");
    expect(payload.coverage).toEqual({
      "meetings.committee_meetings": { total: 13, returned: 2 },
      minutes: { total: 4, returned: 2 },
    });
    expect(String(payload.hint)).toContain("coverage");
  });

  it("전부 담았으면 coverage가 없고 OK다", async () => {
    stubUpstream({
      [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW],
      [API_CODES.BILL_COMMITTEE_CONF]: [meeting(1), meeting(2)],
      [API_CODES.BILL_MINUTES]: [minute(1)],
    });
    const { payload } = await full.run("bill_detail", { bill_id: BILL_NO, fields: ["meetings", "minutes"] });
    expect(payload.coverage).toBeUndefined();
    expect(payload.status).toBe("OK");
  });
});

describe("coverage와 길이 줄이기", () => {
  it("길이 때문에 목록을 더 줄이면 coverage.returned도 남은 건수로 맞춘다", () => {
    const items = Array.from({ length: 100 }, (_, i) => ({ 이름: `의원${String(i)}`, 메모: "가".repeat(200) }));
    const result = wrapSuccess(
      { bill_id: "X", proposers: { total: 150, items }, coverage: { proposers: { total: 150, returned: 100 } } },
      { keyless: false, maxChars: 12_000 },
    );
    const kept = ((result.proposers as { items: unknown[] }).items).length;
    expect(kept).toBeLessThan(100);
    expect(result.coverage).toEqual({ proposers: { total: 150, returned: kept } });
    expect(result.status).toBe("TRUNCATED");
  });
});
