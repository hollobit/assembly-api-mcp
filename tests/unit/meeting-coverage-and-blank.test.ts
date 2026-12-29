/**
 * 회의 상세의 조회 범위, 빈 인자, 발의자 조회 실패, 넓힌 검색 안내 (1.1.8)
 *
 * 1.1.7 검토에서 나온, 정상처럼 보이지만 틀린 응답을 막는다:
 *   - 의안 318건인 회의의 상세가 100건만 주면서 OK로 온다. page=2도 같은 100건이다
 *   - bill_name=""이 keyword를 가려 검색어 없는 전체 목록이 온다
 *   - 발의자 명단 조회가 실패해도 간편 상세는 OK로 온다
 *   - 넓힌 검색 안내가 대수를 빠뜨린다
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_CODES, CURRENT_AGE } from "../../src/api/codes.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { handleMeeting } from "../../src/tools/lite/session-meeting.js";
import { normalizeArgs } from "../../src/tools/shared/normalize.js";
import { createFakeApi, LIMITS, type Params, type Row } from "./helpers/fake-api.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const PAST_AGE = CURRENT_AGE - 1;
const detailRow = { CONF_ID: "N1", CONF_KND: "상임위", CMIT_NM: "기재위", ERACO: `제${String(CURRENT_AGE)}대`, CONF_DT: "2025-11-30" };

/** 쪽 인자대로 잘라 주는 하위 목록 대역 */
function paged(count: number, make: (i: number) => Row) {
  const all = Array.from({ length: count }, (_, i) => make(i + 1));
  return (params: Params) => {
    const size = Number(params.pSize ?? 100);
    const start = (Number(params.pIndex ?? 1) - 1) * size;
    return { totalCount: count, rows: all.slice(start, start + size) };
  };
}
const bill = (i: number): Row => ({ BILL_ID: `PRC_${String(i)}`, BILL_NM: `법안${String(i)}` });
const item = (i: number): Row => ({ BLL_NM: `${String(i)}. 안건` });
const meeting = (bills: number, agenda: number, extra: Record<string, unknown> = {}) =>
  createFakeApi({ VCONFDETAIL: [detailRow], VCONFBILLLIST: paged(bills, bill), VCONFBLLLIST: paged(agenda, item), ...extra });
type Coverage = Record<string, { total: number; returned: number; from: number }>;

describe("회의 상세 — 하위 목록의 조회 범위", () => {
  it.each([99, 100])("의안 %i건이면 모두 담고 coverage를 싣지 않는다", async (count) => {
    const result = await handleMeeting(meeting(count, count).api, { conf_id: "N1" }, LIMITS);
    expect(result.bills).toHaveLength(count);
    expect(result.coverage).toBeUndefined();
    expect(result.notice).toBeUndefined();
  });

  it.each([101, 318])("의안 %i건이면 100건과 전체 건수, 다음 쪽 안내를 싣는다", async (count) => {
    const result = await handleMeeting(meeting(count, count).api, { conf_id: "N1" }, LIMITS);
    expect(result.bills).toHaveLength(100);
    expect((result.coverage as Coverage).bills).toEqual({ total: count, returned: 100, from: 1, remaining: count - 100 });
    expect(String(result.notice)).toContain('conf_id="N1", page=2, page_size=100)');
    expect(String(result.notice)).toContain("VCONFBILLLIST");
  });

  it("2쪽은 1쪽과 다른 항목을 주고, 마지막 쪽에서는 다음 쪽을 안내하지 않는다", async () => {
    const fake = meeting(318, 318);
    const second = await handleMeeting(fake.api, { conf_id: "N1", page: 2 }, LIMITS);
    const last = await handleMeeting(fake.api, { conf_id: "N1", page: 4 }, LIMITS);
    expect((second.bills as { 의안ID: string }[])[0].의안ID).toBe("PRC_101");
    expect((second.coverage as Coverage).bills).toEqual({ total: 318, returned: 100, from: 101, remaining: 118 });
    expect(last.bills).toHaveLength(18);
    expect(String(last.notice)).toContain("마지막");
    expect(String(last.notice)).not.toContain("page=5");
  });

  it("의안과 안건의 건수가 다르면 각각의 범위를 싣는다", async () => {
    const result = await handleMeeting(meeting(113, 114).api, { conf_id: "N1" }, LIMITS);
    const coverage = result.coverage as Coverage;
    expect(coverage.bills.total).toBe(113);
    expect(coverage.agenda.total).toBe(114);
    expect(String(result.notice)).toContain("행 번호로 짝지으면 안 됩니다");
  });

  it("부록만 실패하면 section_errors에 남기고, 범위 표시는 성공한 목록만 한다", async () => {
    const fake = meeting(318, 50, { VCONFATTAPPENDIXLIST: new Error("network down") });
    const result = await handleMeeting(fake.api, { conf_id: "N1" }, LIMITS);
    expect((result.section_errors as Record<string, string>).appendix).toContain("network down");
    expect(Object.keys(result.coverage as Coverage)).toEqual(["bills"]);
  });

  it("도구 응답은 일부만 담았으면 TRUNCATED, 조회 실패가 있으면 INCOMPLETE다", async () => {
    const runner = createToolRunner(testConfig());
    const rows = Array.from({ length: 100 }, (_, i) => bill(i + 1));
    stubUpstream({ VCONFDETAIL: [detailRow], VCONFBILLLIST: { totalCount: 318, rows }, VCONFBLLLIST: [item(1)] });
    const partial = await runner.run("assembly_session", { type: "meeting", conf_id: "N1" });
    expect(partial.payload.status).toBe("TRUNCATED");

    stubUpstream({ VCONFDETAIL: [detailRow], VCONFBILLLIST: { totalCount: 318, rows }, VCONFBLLLIST: new Error("down") });
    const failed = await runner.run("assembly_session", { type: "meeting", conf_id: "N1" });
    expect(failed.payload.status).toBe("INCOMPLETE");
  });

  it("회의의 대수와 다른 age는 거절하고, 생략·일치는 받는다", async () => {
    const runner = createToolRunner(testConfig());
    const stubs = { VCONFDETAIL: [detailRow], VCONFBILLLIST: [bill(1)], VCONFBLLLIST: [item(1)] };
    stubUpstream(stubs);
    const wrong = await runner.run("assembly_session", { type: "meeting", conf_id: "N1", age: PAST_AGE });
    expect(wrong.payload.status).toBe("INVALID_PARAMETER");
    expect(String(wrong.payload.error)).toContain(`제${String(CURRENT_AGE)}대`);
    for (const age of [{}, { age: CURRENT_AGE }]) {
      stubUpstream(stubs);
      expect((await runner.run("assembly_session", { type: "meeting", conf_id: "N1", ...age })).payload.status).toBe("OK");
    }
  });
});

describe("빈 인자", () => {
  it("빈 문자열과 공백뿐인 값은 주지 않은 인자로 다룬다", () => {
    expect(normalizeArgs({ bill_name: "", keyword: " 소득세법 ", proposer: "   ", page: 2, strict: false }))
      .toEqual({ keyword: "소득세법", page: 2, strict: false });
  });

  it.each(["", " "])("bill_name=%j이 keyword를 가리지 않는다", async (blank) => {
    const runner = createToolRunner(testConfig());
    const urls = stubUpstream({ [API_CODES.MEMBER_BILLS]: [{ BILL_NO: "1", BILL_NAME: "소득세법 일부개정법률안" }] });
    const { payload } = await runner.run("assembly_bill", { keyword: "소득세법", bill_name: blank, strict: true, page_size: 5 });
    expect(payload.status).toBe("OK");
    expect(urls[0]?.searchParams.get("BILL_NAME")).toBe("소득세법");
  });
});

describe("assembly_bill 상세 — 발의자 명단 조회 실패", () => {
  const runner = createToolRunner(testConfig());
  const row = { BILL_ID: "PRC_A", BILL_NO: `${String(CURRENT_AGE)}06772`, BILL_NM: "기본법", ERACO: `제${String(CURRENT_AGE)}대` };

  it.each([row.BILL_NO, "PRC_A"])("%s: 실패하면 기본정보는 주되 section_errors.proposers와 INCOMPLETE로 알린다", async (id) => {
    stubUpstream({ [API_CODES.BILL_BY_NO]: [row], [API_CODES.BILL_DETAIL]: [row], [API_CODES.BILL_PROPOSERS]: new Error("network down") });
    const { payload } = await runner.run("assembly_bill", { bill_id: id });
    expect(payload.status).toBe("INCOMPLETE");
    expect((payload.section_errors as Record<string, string>).proposers).toContain("network down");
    expect((payload.items as Record<string, unknown>[])[0]?.["의안번호"]).toBe(row.BILL_NO);
  });

  it("명단이 실제로 비어 있으면 OK다", async () => {
    stubUpstream({ [API_CODES.BILL_BY_NO]: [row] });
    const { payload } = await runner.run("assembly_bill", { bill_id: row.BILL_NO });
    expect(payload.status).toBe("OK");
    expect(payload.section_errors).toBeUndefined();
  });
});

describe("넓힌 검색 안내", () => {
  const runner = createToolRunner(testConfig());
  const hits = [{ BILL_ID: "PRC_1", BILL_NO: "2100001", BILL_NAME: "소득세법 일부개정법률안" }];
  const lines = (payload: Record<string, unknown>): string => [...((payload.next as string[]) ?? []), String(payload.hint ?? "")].join("\n");

  it("대수를 준 검색에서는 안내에도 같은 대수를 넣는다", async () => {
    stubUpstream({ [API_CODES.MEMBER_BILLS]: hits });
    const { payload } = await runner.run("assembly_bill", { bill_name: "소득세법", age: PAST_AGE });
    expect(lines(payload)).toContain(`bill_type="all", age=${String(PAST_AGE)})`);
  });

  it("영문 검색에서는 한글 통합 검색을 안내하지 않는다", async () => {
    const urls = stubUpstream({ ENBCONFBILL: [{ BILL_NM: "Special Act" }] });
    const found = await runner.run("assembly_bill", { lang: "en", status: "recent", bill_name: "Spec" });
    const none = await runner.run("assembly_bill", { lang: "en", status: "recent", bill_name: "Nope" });
    expect(urls.map(codeOf)).toContain("ENBCONFBILL");
    expect(lines(found.payload)).not.toContain('bill_type="all"');
    expect(found.payload.status).toBe("OK");
    expect(none.payload.status).toBeDefined();
  });
});
