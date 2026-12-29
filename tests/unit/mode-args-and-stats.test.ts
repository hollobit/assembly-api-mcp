/**
 * 모드별 허용 인자, 간편 상세의 대수 검사, 통계 표의 범위 (1.1.6)
 *
 * 1.1.5 검토에서 나온, 정상처럼 보이지만 틀린 응답을 막는다:
 *   - 21대 통계에 22대의 위원회별 계류 표가 섞여 나온다
 *   - assembly_bill(bill_id, age=21)이 22대 의안을 OK로 돌려준다
 *   - 통계·상세 모드가 쓰지 않는 조건(bill_name 등)을 말없이 버린다
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_CODES, CURRENT_AGE } from "../../src/api/codes.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { ignoredArgs } from "../../src/tools/lite/bill-args.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const PAST_AGE = CURRENT_AGE - 1;
const PENDING_STATS = "BILLCNTRSVT";
const HISTORICAL = API_CODES.DISCOVERED_역대_의안_통계;
const BILL_NO = `${String(CURRENT_AGE)}06772`;
const billRow = { BILL_ID: "PRC_A", BILL_NO, BILL_NM: "인공지능 기본법", ERACO: `제${String(CURRENT_AGE)}대` };
const statRows = {
  [API_CODES.BILL_STATS_MAIN]: [{ DIV_NM: "계", RCP_CNT: 100 }],
  [API_CODES.BILL_STATS_PROPOSER]: [{ DIV_NM: "의원", RCP_CNT: 90 }],
  [API_CODES.BILL_STATS_COMMITTEE]: [{ CMIT_NM: "법제사법위원회" }],
  [API_CODES.BILL_STATS_LAW_DIV]: [{ DIV_NM: "법률안" }],
  [API_CODES.BILL_STATS_LAW_COMMITTEE]: [{ CMIT_NM: "법제사법위원회" }],
  [PENDING_STATS]: [{ CMIT_NM: "합계", CMIT_BY_SUM: 17273 }],
};

describe("assembly_bill 통계 — 표의 범위", () => {
  const runner = createToolRunner(testConfig());

  it("지난 대수의 세부 통계에는 위원회별 계류 표를 부르지도 싣지도 않고 사유를 알린다", async () => {
    const urls = stubUpstream(statRows);
    const { payload } = await runner.run("assembly_bill", { mode: "stats", age: PAST_AGE, stats_detail: true });
    expect(payload.status).toBe("OK");
    expect(payload.pending_stats).toBeNull();
    expect(String(payload.notice)).toContain(`제${String(CURRENT_AGE)}대`);
    expect(urls.map(codeOf)).not.toContain(PENDING_STATS);
    expect(payload.main).toBeDefined();
  });

  it("현재 대수의 계류 표에는 범위·출처·조회 시각을 함께 싣는다", async () => {
    stubUpstream(statRows);
    const { payload } = await runner.run("assembly_bill", { mode: "stats", stats_detail: true });
    const pending = payload.pending_stats as { scope: Record<string, unknown>; items: unknown[] };
    expect(pending.items).toHaveLength(1);
    expect(pending.scope["대수"]).toBe(CURRENT_AGE);
    expect(pending.scope["출처"]).toBe(PENDING_STATS);
    expect(typeof pending.scope["조회시각"]).toBe("string");
  });

  it("역대 통계는 요청한 대수의 행만 싣고, 다른 대수의 행이 와도 버린다", async () => {
    const urls = stubUpstream({
      ...statRows,
      [HISTORICAL]: [{ ERACO: `${String(PAST_AGE)}대 국회`, SBM: 1 }, { ERACO: "19대 국회", SBM: 2 }],
    });
    const past = await runner.run("assembly_bill", { mode: "stats", age: PAST_AGE });
    const historical = past.payload.historical_stats as { items: Record<string, unknown>[] };
    expect(historical.items).toEqual([{ ERACO: `${String(PAST_AGE)}대 국회`, SBM: 1 }]);
    const sent = urls.find((u) => codeOf(u) === HISTORICAL);
    expect(decodeURIComponent(String(sent))).toContain(`${String(PAST_AGE)}대 국회`);

    const current = await runner.run("assembly_bill", { mode: "stats" });
    expect(current.payload.historical_stats).toBeUndefined();
  });
});

describe("assembly_bill 상세 — 대수 검사", () => {
  const runner = createToolRunner(testConfig());
  const stub = (): unknown => stubUpstream({ [API_CODES.BILL_BY_NO]: [billRow], [API_CODES.BILL_DETAIL]: [billRow] });

  it.each([BILL_NO, "PRC_A"])("%s: 의안의 대수와 다른 age는 strict와 무관하게 거절한다", async (id) => {
    for (const strict of [true, false, undefined]) {
      stub();
      const { payload, isError } = await runner.run("assembly_bill", { bill_id: id, age: PAST_AGE, ...(strict === undefined ? {} : { strict }) });
      expect(isError).toBe(true);
      expect(payload.status).toBe("INVALID_PARAMETER");
      expect(String(payload.error)).toContain(`제${String(CURRENT_AGE)}대`);
    }
  });

  it.each([{}, { age: CURRENT_AGE }])("대수 생략·일치(%j)는 같은 결과를 준다", async (age) => {
    stub();
    const { payload } = await runner.run("assembly_bill", { bill_id: BILL_NO, ...age, strict: true });
    expect(payload.status).toBe("OK");
    expect((payload.items as Record<string, unknown>[])[0]?.["대수"]).toBe(CURRENT_AGE);
  });
});

describe("assembly_bill — 모드가 쓰지 않는 조건", () => {
  const runner = createToolRunner(testConfig());

  it("통계 모드에 bill_name을 주면 strict에서는 조회 전에 거절한다", async () => {
    const urls = stubUpstream(statRows);
    const { payload } = await runner.run("assembly_bill", { mode: "stats", bill_name: "없는법률", strict: true });
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(String(payload.error)).toContain("bill_name");
    expect(urls).toHaveLength(0);
  });

  it("기본 모드에서는 전체 통계에 ignored_filters와 안내를 붙인다", async () => {
    stubUpstream(statRows);
    const { payload } = await runner.run("assembly_bill", { mode: "stats", bill_name: "없는법률" });
    expect(payload.ignored_filters).toEqual(["bill_name"]);
    expect(String(payload.notice)).toContain("걸러진 것이 아닙니다");
    // 기존 요약 안내도 지워지지 않는다
    expect(String(payload.notice)).toContain("stats_detail=true");
  });

  it("상세 모드에 bill_name을 함께 주면 알리고, strict에서는 거절한다", async () => {
    stubUpstream({ [API_CODES.BILL_BY_NO]: [billRow] });
    const loose = await runner.run("assembly_bill", { bill_id: BILL_NO, bill_name: "소득세법" });
    expect(loose.payload.status).toBe("OK");
    expect(loose.payload.ignored_filters).toEqual(["bill_name"]);

    const urls = stubUpstream({ [API_CODES.BILL_BY_NO]: [billRow] });
    const strict = await runner.run("assembly_bill", { bill_id: BILL_NO, bill_name: "소득세법", strict: true });
    expect(strict.payload.status).toBe("INVALID_PARAMETER");
    expect(urls).toHaveLength(0);
  });

  it("조건이 모두 반영되면 ignored_filters를 붙이지 않는다", async () => {
    stubUpstream({ ...statRows, [API_CODES.MEMBER_BILLS]: [billRow] });
    const stats = await runner.run("assembly_bill", { mode: "stats", stats_detail: true, strict: true });
    const search = await runner.run("assembly_bill", { bill_name: "인공지능", status: "all", page: 1, page_size: 5, strict: true });
    expect(stats.payload.ignored_filters).toBeUndefined();
    expect(search.payload.status).toBe("OK");
    expect(search.payload.ignored_filters).toBeUndefined();
  });
});

describe("ignoredArgs — 모드별 허용 인자 표", () => {
  it.each([
    ["stats", { mode: "stats", committee: "법사위", page: 3, age: 21 }, ["committee", "page"]],
    ["detail", { bill_id: "1", keywords: "AI", mode: "stats", include_history: true }, ["mode", "keywords", "include_history"]],
    ["track", { keywords: "AI", bill_name: "x", status: "pending", page: 2, include_summary: true }, ["bill_name", "status", "include_summary", "page"]],
    ["search", { bill_type: "all", proposer: "홍", status: "pending", lang: "en" }, ["proposer", "status", "lang"]],
    ["search", { bill_name: "a", keyword: "b", stats_detail: true }, ["keyword", "stats_detail"]],
    ["search", { status: "recent", lang: "en", bill_name: "a", keyword: "a", page: 1, status_unused: "" }, []],
    ["search", { status: "all", include_history: false, lang: "en" }, ["lang"]],
  ] as const)("%s %j → %j", (mode, args, expected) => {
    expect(ignoredArgs(mode, args)).toEqual(expected);
  });
});
