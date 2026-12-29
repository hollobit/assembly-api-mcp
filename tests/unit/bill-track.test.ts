/**
 * assembly_bill 추적 모드와 의안 부가 조회
 *
 * 회의 행은 열린국회정보 BILLJUDGECONF가 실제로 돌려준 필드 구성을 그대로 쓴다.
 * (가짜 필드명으로 만든 대역은 변환식이 틀려도 통과한다.)
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_CODES } from "../../src/api/codes.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { ownRows } from "../../src/tools/shared/bill-sections.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const BILL_ID = "PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8";
const BILL_NO = "2212749";
const BILL_NAME = "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 일부개정법률안";

const SEARCH_ROW = { BILL_ID, BILL_NO, BILL_NAME, PROPOSER: "최민희의원 등 10인", PROPOSE_DT: "2025-09-05" };
const LIFECYCLE_ROW = {
  ERACO: "제22대", BILL_ID, BILL_NO, BILL_NM: BILL_NAME, PPSR_KND: "의원",
  JRCMIT_NM: "과학기술정보방송통신위원회", JRCMIT_CMMT_DT: "2025-09-08", JRCMIT_PRSNT_DT: "2025-11-17",
  RGS_RSLN_DT: "2025-12-30", RGS_CONF_RSLT: "대안반영폐기",
};
/** BILLJUDGECONF 실제 응답의 필드 구성 */
const CONF_ROWS = [
  {
    ERACO: "제22대", BILL_ID, BILL_NO, BILL_NM: BILL_NAME, PPSR: "최민희의원 등 10인", PPSL_DT: "2025-09-05",
    JRCMIT_CONF_NM: "제429회 국회(정기회) 제16차 전체회의", JRCMIT_CONF_DT: "2025-11-17", JRCMIT_CONF_RSLT: "상정",
  },
];
const MINUTES_ROWS = [
  { BILL_ID, BILL_NM: BILL_NAME, CONF_KND: "상임위원회 회의록", CONF_ID: "N053785", SESS: "제429회", DGR: "제17차", CONF_DT: "20251124        ", DOWN_URL: "https://example.invalid/a.pdf" },
];
/** 필터를 무시하는 API가 돌려주는, 요청과 무관한 21대 의안 */
const FOREIGN_ROW = { ERACO: "제21대", BILL_ID: "PRC_OTHER", BILL_NO: "2113022", BILL_NM: "전기통신금융사기 관련 법률안" };

const lite = createToolRunner(testConfig());
const full = createToolRunner(testConfig({ profile: "full" }));

type Dict = Record<string, unknown>;

describe("assembly_bill 추적 모드", () => {
  it("처리 경과는 의안번호로 확정한 그 의안의 기록만 붙인다", async () => {
    const urls = stubUpstream({
      [API_CODES.MEMBER_BILLS]: [SEARCH_ROW],
      [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW],
      [API_CODES.BILL_COMMITTEE_CONF]: CONF_ROWS,
      [API_CODES.BILL_MINUTES]: MINUTES_ROWS,
    });
    const { payload } = await lite.run("assembly_bill", { keywords: "인공지능", include_history: true });

    expect(payload.status).toBe("OK");
    const history = (payload.histories as Dict)[BILL_NO] as Dict;
    expect(history["본회의_결과"]).toBe("대안반영폐기");
    expect(history["소관위_상정일"]).toBe("2025-11-17");
    // 필터를 무시하는 심사정보 API는 부르지 않는다
    expect(urls.map(codeOf)).not.toContain(API_CODES.BILL_REVIEW);
    const lookup = urls.find((u) => codeOf(u) === API_CODES.BILL_BY_NO);
    expect(lookup?.searchParams.get("BILL_NO")).toBe(BILL_NO);
  });

  it("소관위 회의는 실제 필드(JRCMIT_CONF_*)에서 읽어 빈 항목이 되지 않는다", async () => {
    stubUpstream({
      [API_CODES.MEMBER_BILLS]: [SEARCH_ROW],
      [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW],
      [API_CODES.BILL_COMMITTEE_CONF]: CONF_ROWS,
      [API_CODES.BILL_MINUTES]: MINUTES_ROWS,
    });
    const { payload } = await lite.run("assembly_bill", { keywords: "인공지능", include_history: true });

    expect((payload.committee_meetings as Dict)[BILL_NO]).toEqual([
      { 회의명: "제429회 국회(정기회) 제16차 전체회의", 회의일: "2025-11-17", 결과: "상정" },
    ]);
    const minutes = (payload.bill_meetings as Dict)[BILL_NO] as Dict[];
    expect(minutes[0]).toMatchObject({ 회의일: "2025-11-24", 회의록ID: "N053785" });
  });

  it("추적과 bill_detail이 같은 의안의 회의를 같은 값으로 돌려준다", async () => {
    stubUpstream({
      [API_CODES.MEMBER_BILLS]: [SEARCH_ROW],
      [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW],
      [API_CODES.BILL_COMMITTEE_CONF]: CONF_ROWS,
    });
    const track = await lite.run("assembly_bill", { keywords: "인공지능", include_history: true });
    const detail = await full.run("bill_detail", { bill_id: BILL_NO, fields: ["meetings"] });
    expect((track.payload.committee_meetings as Dict)[BILL_NO])
      .toEqual((detail.payload.meetings as Dict).committee_meetings);
  });

  it("다른 의안의 기록이 돌아오면 붙이지 않고 INCOMPLETE로 알린다", async () => {
    stubUpstream({
      [API_CODES.MEMBER_BILLS]: [SEARCH_ROW],
      [API_CODES.BILL_BY_NO]: [FOREIGN_ROW],
      [API_CODES.BILL_COMMITTEE_CONF]: [{ ...FOREIGN_ROW, JRCMIT_CONF_NM: "다른 회의" }],
      [API_CODES.BILL_MINUTES]: [{ ...FOREIGN_ROW, CONF_ID: "X" }],
    });
    const { payload } = await lite.run("assembly_bill", { keywords: "인공지능", include_history: true });

    expect(payload.status).toBe("INCOMPLETE");
    expect(payload.histories).toBeUndefined();
    expect(payload.committee_meetings).toBeUndefined();
    expect(payload.bill_meetings).toBeUndefined();
    expect(Object.keys(payload.section_errors as Dict).sort())
      .toEqual(["bill_meetings", "committee_meetings", "histories"]);
    expect(JSON.stringify(payload)).not.toContain("2113022");
  });

  it("회의 기록이 정말 없는 의안은 실패가 아니다", async () => {
    stubUpstream({ [API_CODES.MEMBER_BILLS]: [SEARCH_ROW], [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW] });
    const { payload } = await lite.run("assembly_bill", { keywords: "인공지능", include_history: true });
    expect(payload.status).toBe("OK");
    expect(payload.histories).toHaveProperty(BILL_NO);
    expect(payload.committee_meetings).toBeUndefined();
    expect(payload.section_errors).toBeUndefined();
  });

  it("상위 API가 실패하면 그 영역만 INCOMPLETE로 알리고 나머지는 준다", async () => {
    stubUpstream({
      [API_CODES.MEMBER_BILLS]: [SEARCH_ROW],
      [API_CODES.BILL_BY_NO]: new Error("fetch failed"),
      [API_CODES.BILL_COMMITTEE_CONF]: CONF_ROWS,
    });
    const { payload } = await lite.run("assembly_bill", { keywords: "인공지능", include_history: true });
    expect(payload.status).toBe("INCOMPLETE");
    expect(payload.section_errors).toHaveProperty("histories");
    expect(payload.committee_meetings).toHaveProperty(BILL_NO);
    expect(payload.total).toBe(1);
  });

  it("bill_type을 주면 통합 API로 찾고, 그 행의 처리 경과를 다시 조회하지 않는다", async () => {
    const urls = stubUpstream({ [API_CODES.ALL_BILLS]: [{ ...LIFECYCLE_ROW, PPSR_KND: "위원장", PPSR_NM: "과방위원장", PPSL_DT: "2025-12-10" }] });
    const { payload } = await lite.run("assembly_bill", { keywords: "인공지능", bill_type: "alternative", include_history: true });

    const search = urls.find((u) => codeOf(u) === API_CODES.ALL_BILLS);
    expect(search?.searchParams.get("PPSR_KND")).toBe("위원장");
    expect(search?.searchParams.get("BILL_NM")).toBe("인공지능");
    expect(urls.map(codeOf)).not.toContain(API_CODES.BILL_BY_NO);
    expect((payload.items as Dict[])[0]).toMatchObject({ proposer: "과방위원장", proposeDate: "2025-12-10" });
    expect(((payload.histories as Dict)[BILL_NO] as Dict)["본회의_결과"]).toBe("대안반영폐기");
  });

  it("적용되지 않는 조건과 더 있는 결과를 따로 알린다", async () => {
    stubUpstream({ [API_CODES.MEMBER_BILLS]: { totalCount: 41, rows: [SEARCH_ROW] } });
    const { payload } = await lite.run("assembly_bill", { keywords: "인공지능", page: 2, status: "pending", page_size: 1 });

    expect(payload.ignored_filters).toEqual(["status", "page"]);
    expect(payload.keyword_totals).toEqual({ 인공지능: 41 });
    expect(payload.total).toBe(1);
    expect(String(payload.notice)).toContain("keyword_totals");
    // 추적 모드는 쪽을 넘기지 않으므로 다음 쪽 안내가 없어야 한다
    expect((payload.next as string[] | undefined ?? []).some((l) => l.startsWith("다음 페이지"))).toBe(false);
  });

  it("본회의 결과가 없어도 소관위·법사위에서 끝난 의안을 계류라고 하지 않는다", async () => {
    stubUpstream({
      [API_CODES.ALL_BILLS]: [
        { BILL_ID: "PRC_A", BILL_NO: "2223020", BILL_NM: "방송법 일부개정법률안", JRCMIT_PROC_RSLT: "대안반영폐기", RGS_CONF_RSLT: null },
        { BILL_ID: "PRC_B", BILL_NO: "2223021", BILL_NM: "방송법 일부개정법률안", LAW_PROC_RSLT: "수정가결" },
        { BILL_ID: "PRC_C", BILL_NO: "2223022", BILL_NM: "방송법 일부개정법률안" },
      ],
    });
    const { payload } = await lite.run("assembly_bill", { keywords: "방송법", bill_type: "all" });
    expect((payload.items as Dict[]).map((i) => i.status)).toEqual(["소관위 대안반영폐기", "법사위 수정가결", "계류"]);
  });

  it("응답이 길어 줄어도 쪽 번호로 이어받으라고 하지 않는다 (키워드별 결과를 합친 목록)", async () => {
    const rows = Array.from({ length: 100 }, (_, i) => ({
      BILL_ID: `PRC_${String(i)}`, BILL_NO: String(2200000 + i), BILL_NAME: "가".repeat(600), PROPOSER: "의원",
    }));
    stubUpstream({ [API_CODES.MEMBER_BILLS]: rows });
    const { payload } = await lite.run("assembly_bill", { keywords: "교육", page_size: 100 });
    expect(payload.status).toBe("TRUNCATED");
    expect(JSON.stringify(payload.next ?? [])).not.toContain("page=");
    expect(String((payload.truncated as Dict).message)).toContain("page_size를 줄여");
  });

  it("한 의안의 부가 조회는 차례로 기다리지 않고 동시에 보낸다", async () => {
    let inFlight = 0;
    let peak = 0;
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const code = codeOf(new URL(String(input)));
      inFlight += 1;
      peak = Math.max(peak, inFlight);
      await new Promise((r) => setTimeout(r, 5));
      inFlight -= 1;
      const rows = code === API_CODES.MEMBER_BILLS ? [SEARCH_ROW] : code === API_CODES.BILL_BY_NO ? [LIFECYCLE_ROW] : [];
      return new Response(JSON.stringify({
        [code]: [{ head: [{ list_total_count: rows.length }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: rows }],
      }));
    });
    await lite.run("assembly_bill", { keywords: "인공지능", include_history: true });
    expect(peak).toBe(3);
  });
});

describe("ownRows", () => {
  it("요청한 의안의 행만 남긴다", () => {
    expect(ownRows([{ BILL_ID: "A", x: 1 }, { BILL_ID: "B", x: 2 }], "BILL_ID", "A")).toEqual([{ BILL_ID: "A", x: 1 }]);
  });
  it("식별자가 없는 행은 그대로 둔다", () => {
    expect(ownRows([{ x: 1 }], "BILL_ID", "A")).toEqual([{ x: 1 }]);
  });
  it("하나도 맞지 않으면 없음이 아니라 오류다", () => {
    expect(() => ownRows([{ BILL_ID: "B" }], "BILL_ID", "A")).toThrow("다른 의안");
    expect(ownRows([], "BILL_ID", "A")).toEqual([]);
  });
});

describe("제안이유 및 주요내용", () => {
  const SUMMARY_ROW = { BILL_NO, BILL_NAME, BILL_ID, SUMMARY: "제안이유\n\n   인공지능 정책 추진이 중요해지고 있음.  ", AGE: "22" };

  it("assembly_bill(include_summary=true)는 의안번호로 제안이유를 조회한다", async () => {
    const urls = stubUpstream({ [API_CODES.BILL_DETAIL]: [LIFECYCLE_ROW], [API_CODES.BILL_SUMMARY]: [SUMMARY_ROW] });
    const { payload } = await lite.run("assembly_bill", { bill_id: BILL_ID, include_summary: true });

    const item = (payload.items as Dict[])[0];
    expect(item["제안이유_주요내용"]).toBe("제안이유\n\n   인공지능 정책 추진이 중요해지고 있음.");
    expect(item["본문안내"]).toBeUndefined();
    const call = urls.find((u) => codeOf(u) === API_CODES.BILL_SUMMARY);
    expect(call?.searchParams.get("BILL_NO")).toBe(BILL_NO);
    expect(call?.searchParams.has("BILL_ID")).toBe(false);
  });

  it("요청하지 않으면 조회하지 않고 조회 방법을 안내한다", async () => {
    const urls = stubUpstream({ [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW] });
    const { payload } = await lite.run("assembly_bill", { bill_id: BILL_NO });
    expect(urls.map(codeOf)).not.toContain(API_CODES.BILL_SUMMARY);
    expect(String((payload.items as Dict[])[0]["본문안내"])).toContain("include_summary=true");
    expect(JSON.stringify(payload)).not.toContain("제공되지 않습니다");
  });

  it("등록된 제안이유가 없으면 null, 조회 실패면 INCOMPLETE", async () => {
    stubUpstream({ [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW] });
    const none = await lite.run("assembly_bill", { bill_id: BILL_NO, include_summary: true });
    expect(none.payload.status).toBe("OK");
    expect((none.payload.items as Dict[])[0]["제안이유_주요내용"]).toBeNull();

    vi.restoreAllMocks();
    stubUpstream({ [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW], [API_CODES.BILL_SUMMARY]: new Error("fetch failed") });
    const failed = await lite.run("assembly_bill", { bill_id: BILL_NO, include_summary: true });
    expect(failed.payload.status).toBe("INCOMPLETE");
    expect(failed.payload.section_errors).toHaveProperty("summary");
  });

  it("bill_detail은 fields에 summary를 넣을 때만 제안이유를 준다", async () => {
    stubUpstream({ [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW], [API_CODES.BILL_SUMMARY]: [SUMMARY_ROW] });
    const withSummary = await full.run("bill_detail", { bill_id: BILL_NO, fields: ["detail", "summary"] });
    expect((withSummary.payload.summary as Dict).text).toContain("인공지능 정책");
    expect((withSummary.payload.detail as Dict)["본문안내"]).toBeUndefined();

    vi.restoreAllMocks();
    const urls = stubUpstream({ [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW] });
    const byDefault = await full.run("bill_detail", { bill_id: BILL_NO });
    expect(byDefault.payload.summary).toBeUndefined();
    expect(urls.map(codeOf)).not.toContain(API_CODES.BILL_SUMMARY);
    expect(String((byDefault.payload.detail as Dict)["본문안내"])).toContain('fields=["summary"]');
  });

  it("의안 상세는 조회시각을 함께 준다", async () => {
    stubUpstream({ [API_CODES.BILL_BY_NO]: [LIFECYCLE_ROW] });
    const { payload } = await lite.run("assembly_bill", { bill_id: BILL_NO });
    expect(String((payload.items as Dict[])[0]["조회시각"])).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });
});

describe("페이지 인자 검증", () => {
  it.each([[0], [-1], [1.5]])("page=%s는 받지 않는다", async (page) => {
    stubUpstream();
    const { payload, isError } = await lite.run("assembly_bill", { bill_name: "법", page });
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
  });

  it("page_size=0도 받지 않는다", async () => {
    stubUpstream();
    const { payload } = await lite.run("query_assembly", { api_code: "ALLBILLV2", params: { ERACO: "제22대" }, page_size: 0 });
    expect(payload.status).toBe("INVALID_PARAMETER");
  });
});
