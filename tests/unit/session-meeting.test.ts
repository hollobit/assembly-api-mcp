import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { handleMeeting } from "../../src/tools/lite/session-meeting.js";
import { createFakeApi, LIMITS, type Row } from "./helpers/fake-api.js";

const COMMITTEE = "ncwgseseafwbuheph";
const PLENARY = "nzbyfwhwaoanttzje";
const AUDIT = "VCONFAPIGCONFLIST";

function agendaRow(confId: string, subName: string, extra: Row = {}): Row {
  return {
    CONF_ID: confId, TITLE: `회의 ${confId}`, COMM_NAME: "법제사법위원회", CONF_DATE: "2026-04-01",
    SUB_NAME: subName, PDF_LINK_URL: `https://x.kr/${confId}.pdf`, VOD_LINK_URL: `https://x.kr/${confId}`, ...extra,
  };
}

function auditRow(confId: string, committee: string, date = "2026-10-10"): Row {
  return {
    CONF_ID: confId, CONF_KND: "국정감사", CMIT_NM: committee, SESS: "430", DGR: "1",
    CONF_DT: date, DOWN_URL: `https://x.kr/${confId}`,
  };
}

function itemsOf(result: Record<string, unknown>): readonly Row[] {
  return result.items as readonly Row[];
}

describe("handleMeeting — 상세", () => {
  const detailRow = {
    CONF_ID: "50", CONF_KND: "상임위", CMIT_NM: "법사위", ERACO: "제22대", SESS: "430", DGR: "2",
    CONF_DT: "2026-04-01", BG_PTM: " 10:00 ", ED_PTM: "  ", DOWN_URL: "https://x.kr/50",
  };

  it("conf_id로 기본정보·안건·의안을 모은다", async () => {
    const fake = createFakeApi({
      VCONFDETAIL: [detailRow],
      VCONFBLLLIST: [{ BLL_NM: "1. 가법" }, { BLL_NM: "2. 나법" }],
      VCONFBILLLIST: [{ BILL_ID: "PRC_1", BILL_NM: "가법", LINK_URL: "https://x.kr/b" }],
    });
    const result = await handleMeeting(fake.api, { conf_id: " 50 " }, LIMITS);
    expect(fake.paramsOf("VCONFDETAIL")).toEqual([{ CONF_ID: "50" }]);
    for (const code of ["VCONFBILLLIST", "VCONFBLLLIST", "VCONFATTAPPENDIXLIST"]) {
      expect(fake.paramsOf(code)).toEqual([{ CONF_ID: "50", pIndex: 1, pSize: 100 }]);
    }
    expect(result).toEqual({
      total: 1,
      detail: {
        회의록ID: "50", 회의종류: "상임위", 위원회: "법사위", 소위원회: null, 대수: "제22대", 회기: "430",
        차수: "2", 회의일: "2026-04-01", 개의: "10:00", 산회: null, 회의록URL: "https://x.kr/50",
      },
      agenda: ["1. 가법", "2. 나법"],
      bills: [{ 의안ID: "PRC_1", 의안명: "가법", 링크: "https://x.kr/b" }],
    });
  });

  it("부가 조회가 실패해도 기본정보는 돌려준다", async () => {
    const fake = createFakeApi({
      VCONFDETAIL: [detailRow],
      VCONFBLLLIST: new Error("x"), VCONFBILLLIST: new Error("x"), VCONFATTAPPENDIXLIST: new Error("x"),
    });
    expect(await handleMeeting(fake.api, { conf_id: "50" }, LIMITS))
      .toMatchObject({ total: 1, detail: { 회의록ID: "50" }, agenda: [], bills: [] });
  });

  it("없는 회의록이면 0건이다", async () => {
    expect(await handleMeeting(createFakeApi().api, { conf_id: "0" }, LIMITS))
      .toEqual({ total: 0, items: [], query: { conf_id: "0" } });
  });
});

describe("handleMeeting — 위원회·본회의", () => {
  beforeEach(() => {
    // KST로는 2027-01-01
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-31T16:00:00Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("안건 행을 CONF_ID로 묶고 안건은 8개까지만 보여 준다", async () => {
    const many = Array.from({ length: 10 }, (_, i) => agendaRow("A", `안건${i + 1}`));
    const fake = createFakeApi({ [COMMITTEE]: [...many, agendaRow("B", "다른 안건"), agendaRow("A", "")] });
    const result = await handleMeeting(fake.api, { date_from: "2026-04" }, LIMITS);
    expect(result.total).toBe(2);
    expect(result).not.toHaveProperty("notice");
    expect(itemsOf(result)[0]).toEqual({
      회의록ID: "A", 회의명: "회의 A", 위원회: "법제사법위원회", 회의일: "2026-04-01", 안건수: 10, 전체안건수: 10,
      안건: Array.from({ length: 8 }, (_, i) => `안건${i + 1}`),
      회의록URL: "https://x.kr/A.pdf", 영상URL: "https://x.kr/A",
    });
    expect(itemsOf(result)[1]).toMatchObject({ 회의록ID: "B", 안건수: 1, 안건: ["다른 안건"] });
  });

  it("날짜를 주지 않으면 KST 기준 올해로 조회한다", async () => {
    const fake = createFakeApi();
    const result = await handleMeeting(fake.api, {}, LIMITS);
    // 한 해는 어떻게 적든 열두 달로 조회한다 ("2027"과 "2027"~"2027"이 같은 조회가 되도록)
    expect(fake.calls.map((c) => c.params.CONF_DATE)).toEqual(Array.from({ length: 12 }, (_, i) => `2027-${String(i + 1).padStart(2, "0")}`));
    expect(fake.calls.every((c) => c.code === COMMITTEE && c.params.DAE_NUM === 22)).toBe(true);
    expect(result.period).toBe("2027-01-01~2027-12-31");
  });

  it("date_from·keyword·committee·age를 업스트림 인자로 넘긴다", async () => {
    const fake = createFakeApi();
    await handleMeeting(
      fake.api, { date_from: "2024-05", keyword: "예산", committee: "행정안전위원회", age: 21 }, LIMITS,
    );
    // 검색어는 안건명과 회의명 양쪽에서 찾는다 (서버는 한 조회에 하나만 맞추므로 두 번 조회한다)
    expect(fake.calls).toEqual([
      { code: COMMITTEE, params: { DAE_NUM: 21, CONF_DATE: "2024-05", SUB_NAME: "예산", COMM_NAME: "행정안전위원회", pIndex: 1, pSize: 1000 } },
      { code: COMMITTEE, params: { DAE_NUM: 21, CONF_DATE: "2024-05", COMM_NAME: "예산", pIndex: 1, pSize: 1000 } },
    ]);
  });

  it("본회의는 본회의 API를 쓰고 COMM_NAME을 보내지 않는다", async () => {
    const fake = createFakeApi({ [PLENARY]: [agendaRow("P", "의사일정", { COMM_NAME: undefined, CLASS_NAME: "국회본회의" })] });
    const result = await handleMeeting(fake.api, { meeting_type: "본회의", committee: "법사위", date_from: "2026-04" }, LIMITS);
    expect(fake.calls).toEqual([{ code: PLENARY, params: { DAE_NUM: 22, CONF_DATE: "2026-04", pIndex: 1, pSize: 1000 } }]);
    expect(itemsOf(result)[0].위원회).toBe("국회본회의");
  });

  it("회의 단위로 페이지를 나누고, 안건이 잘리면 안내한다", async () => {
    const rows = ["A", "A", "B", "C"].map((id) => agendaRow(id, "안건"));
    const fake = createFakeApi({ [COMMITTEE]: { totalCount: 900, rows } });
    const result = await handleMeeting(fake.api, { date_from: "2026-04", page: 2, page_size: 2 }, LIMITS);
    expect(result.total).toBe(3);
    expect(itemsOf(result).map((i) => i.회의록ID)).toEqual(["C"]);
    expect(result.notice).toContain("900건");
  });
});

describe("handleMeeting — 회의록 목록", () => {
  it("국정감사는 ERACO=제22대로 전부 받아 회의 단위로 쪽을 나눈다", async () => {
    const fake = createFakeApi({
      [AUDIT]: Array.from({ length: 25 }, (_, i) => auditRow(String(i + 1), "법사위")),
      // 서버가 조건을 무시하고 다른 해·다른 위원회 보고서까지 준다고 본다
      AUDITREPORTRESULT: [
        { RPT_YR: "2026", CMIT_NM: "법사위", RPT_TTL: "결과보고서" },
        { RPT_YR: "2025", CMIT_NM: "법사위", RPT_TTL: "지난해 보고서" },
        { RPT_YR: "2026", CMIT_NM: "행안위", RPT_TTL: "다른 위원회 보고서" },
      ],
    });
    const result = await handleMeeting(fake.api, { meeting_type: "국정감사", page: 3, page_size: 10 }, LIMITS);
    // 서버의 쪽 번호를 쓰지 않는다: 원자료에 같은 회의가 두 번 실려 있으면 쪽마다 같은 회의가 나온다
    expect(fake.paramsOf(AUDIT)).toEqual([{ ERACO: "제22대", pIndex: 1, pSize: 1000 }]);
    expect(fake.paramsOf("AUDITREPORTRESULT")).toEqual([{ RPT_YR: "2026", pIndex: 1, pSize: 1000 }]);
    // 이 쪽 회의의 연도·위원회와 같은 보고서만 붙는다
    expect(result).toMatchObject({ age: 22, total: 25, audit_reports: [{ RPT_YR: "2026", CMIT_NM: "법사위", RPT_TTL: "결과보고서" }] });
    expect(result.related_scope).toMatchObject({ audit_reports: { rpt_yr: ["2026"], committees: ["법사위"] } });
    expect(itemsOf(result).map((i) => i.회의록ID)).toEqual(["21", "22", "23", "24", "25"]);
    expect(result).not.toHaveProperty("notice");
  });

  it("일부만 받았으면(체험 모드) 상위 API의 전체 건수를 적고 일부임을 알린다", async () => {
    const fake = createFakeApi({ [AUDIT]: { totalCount: 512, rows: [auditRow("1", "법사위")] } });
    const result = await handleMeeting(fake.api, { meeting_type: "국정감사" }, LIMITS);
    expect(result.total).toBe(512);
    expect(itemsOf(result)).toHaveLength(1);
    expect(String(result.notice)).toContain("일부");
  });

  it("위원회 조건은 전체를 받아 거르고 거른 건수를 total로 쓴다", async () => {
    const fake = createFakeApi({
      [AUDIT]: [auditRow("1", "법사위"), auditRow("2", "행안위"), auditRow("3", "법사위"), auditRow("4", "법사위", "2025-10-01")],
    });
    const params = { meeting_type: "국정감사", committee: "법사", age: 21, page: 2, page_size: 1 };
    const result = await handleMeeting(fake.api, params, LIMITS);
    expect(fake.paramsOf(AUDIT)).toEqual([{ ERACO: "제21대", pIndex: 1, pSize: 1000 }]);
    expect(result).not.toHaveProperty("notice");
    expect(result.total).toBe(3);
    expect(itemsOf(result).map((i) => i.회의록ID)).toEqual(["3"]);

    const dated = await handleMeeting(fake.api, { ...params, page: 1, date_from: "2025" }, LIMITS);
    expect(itemsOf(dated).map((i) => i.회의록ID)).toEqual(["4"]);
  });

  it("1,000건이 넘으면 다음 페이지까지 받아 거른다", async () => {
    const all = [...Array.from({ length: 1200 }, (_, i) => auditRow(String(i), "행안위")), auditRow("끝", "법사위")];
    const fake = createFakeApi({
      [AUDIT]: (p) => {
        const start = (Number(p.pIndex) - 1) * Number(p.pSize);
        return { totalCount: all.length, rows: all.slice(start, start + Number(p.pSize)) };
      },
    });
    const result = await handleMeeting(fake.api, { meeting_type: "국정감사", committee: "법사" }, LIMITS);
    expect(fake.paramsOf(AUDIT).map((p) => p.pIndex)).toEqual([1, 2]);
    expect(result.total).toBe(1);
    expect(result).not.toHaveProperty("notice");
  });

  it("거르기 전 전체를 받지 못했으면 안내한다", async () => {
    const fake = createFakeApi({ [AUDIT]: { totalCount: 500, rows: [auditRow("1", "법사위")] } });
    const result = await handleMeeting(fake.api, { meeting_type: "국정감사", committee: "법사" }, LIMITS);
    expect(result.notice).toContain("일부일 수 있습니다");
  });

  it("소위원회 이름으로도 거르고 결과에 담는다", async () => {
    const fake = createFakeApi({
      VCONFSUBCCONFLIST: [{ ...auditRow("1", "법사위"), SB_CMIT_NM: "법안심사제1소위" }, auditRow("2", "법사위")],
    });
    const result = await handleMeeting(fake.api, { meeting_type: "소위원회", committee: "제1소위" }, LIMITS);
    expect(result.total).toBe(1);
    expect(itemsOf(result)[0].소위원회).toBe("법안심사제1소위");
  });

  it("include_explanations는 제안설명서를 덧붙인다", async () => {
    const fake = createFakeApi({
      VCONFPHCONFLIST: [auditRow("H1", "법사위"), auditRow("H2", "법사위")],
      VCONFATTEXPLANLIST: [{ CONF_ID: "H1", FILE_CN: "제안설명" }, { CONF_ID: "OTHER", FILE_CN: "다른 회의의 설명" }],
    });
    const result = await handleMeeting(fake.api, { meeting_type: "공청회", include_explanations: true }, LIMITS);
    expect(fake.codes()).toEqual(["VCONFPHCONFLIST", "VCONFATTEXPLANLIST"]);
    expect(fake.paramsOf("VCONFATTEXPLANLIST")).toEqual([{ ERACO: "제22대", pIndex: 1, pSize: 1000 }]);
    // 이 쪽에 실린 회의의 설명만 붙는다
    expect(result.explanations).toEqual([{ CONF_ID: "H1", FILE_CN: "제안설명" }]);
  });

  it("이어지는 설명이 없으면 빈 배열이다 (다른 회의의 설명을 붙이지 않는다)", async () => {
    const fake = createFakeApi({
      VCONFPHCONFLIST: [auditRow("053772", "법사위")],
      VCONFATTEXPLANLIST: [{ CONF_ID: "053838", FILE_CN: "[제안설명서]" }],
    });
    const result = await handleMeeting(fake.api, { meeting_type: "공청회", include_explanations: true }, LIMITS);
    expect(result.explanations).toEqual([]);
    expect(result.related_scope).toMatchObject({ explanations: { conf_ids: 1 } });
  });
});

describe("handleMeeting — 인사청문·토론회", () => {
  it("인사청문 요청안을 후보자 이름으로 조회한다", async () => {
    const fake = createFakeApi({
      nrvsawtaauyihadij: {
        totalCount: 88,
        rows: [{ APPOINT_GRADE: "국무총리", APPOINT_NAME: "홍길동", BILL_NAME: "임명동의안", CURR_COMMITTEE: "특위",
          PROPOSE_DT: "2026-01-01", PROC_DT: "2026-01-20", PROC_RESULT: "가결", BILL_ID: "PRC_9", LINK_URL: "https://x.kr" }],
      },
    });
    const result = await handleMeeting(fake.api, { meeting_type: "인사청문", keyword: "홍길동" }, LIMITS);
    expect(fake.calls).toEqual([
      { code: "nrvsawtaauyihadij", params: { AGE: 22, APPOINT_NAME: "홍길동", pIndex: 1, pSize: 20 } },
    ]);
    expect(result).toEqual({
      total: 88,
      items: [{ 직위: "국무총리", 후보자: "홍길동", 안건명: "임명동의안", 소관위원회: "특위", 제출일: "2026-01-01",
        처리일: "2026-01-20", 결과: "가결", 의안ID: "PRC_9", 링크: "https://x.kr" }],
    });
  });

  it("토론회를 제목으로 조회한다", async () => {
    const fake = createFakeApi({
      nyioaasianxlkcqxs: {
        totalCount: 7,
        rows: [{ ARTICLE_TITLE: "AI 토론회", ETC_CHAR7: "김의원", ETC_CHAR1: "2026-04-01", ETC_CHAR2: "14:00",
          ETC_CHAR12: "의원회관", LINK_URL: "https://x.kr" }],
      },
    });
    const result = await handleMeeting(fake.api, { meeting_type: "토론회", keyword: "AI", page: 2 }, LIMITS);
    expect(fake.calls).toEqual([
      { code: "nyioaasianxlkcqxs", params: { ARTICLE_TITLE: "AI", pIndex: 2, pSize: 20 } },
    ]);
    expect(result).toEqual({
      total: 7,
      items: [{ 제목: "AI 토론회", 주최: "김의원", 일자: "2026-04-01", 시간: "14:00", 장소: "의원회관", 링크: "https://x.kr" }],
    });
  });
});
