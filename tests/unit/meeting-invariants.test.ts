/**
 * 회의·위원회 조회가 지켜야 할 성질 (v1.1.10)
 *
 * 1.1.9 검토까지는 보고된 사례 하나를 통과시키는 시험만 더했고, 같은 자리의 다른 경우가 다음 검토에서 다시 나왔다.
 * 여기서는 사례가 아니라 성질을 고정한다.
 *   1. 기간을 쪼개 조회한 합집합과 한 번에 조회한 결과가 같다
 *   2. 결과의 날짜는 요청한 시작·종료일을 벗어나지 않는다
 *   3. 조회하지 못한 범위가 있으면 OK도 NOT_FOUND도 아니다
 *   4. 언어별 실제 응답 항목으로 출력이 채워진다
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { handleMeeting, mergeSubcommittees } from "../../src/tools/lite/session-meeting.js";
import { meetingPeriod, recordAges } from "../../src/tools/lite/meeting-period.js";
import { wrapSuccess } from "../../src/tools/shared/envelope.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { createFakeApi, LIMITS, type Params, type Row } from "./helpers/fake-api.js";
import { stubUpstream, testConfig } from "./helpers/upstream.js";

const COMMITTEE = "ncwgseseafwbuheph";
const PLENARY = "nzbyfwhwaoanttzje";
const SUBCOMMITTEE = "VCONFSUBCCONFLIST";
const ALL = { defaultPageSize: 100, maxPageSize: 100 } as const;

/** 접두 일치(CONF_DATE)와 대수(DAE_NUM)를 실제 서버처럼 적용하는 회의 목록 */
function byPrefix(rows: readonly Row[]): (params: Params) => readonly Row[] {
  return (params) => rows.filter((r) =>
    String(r.CONF_DATE).startsWith(String(params.CONF_DATE ?? ""))
    && (params.DAE_NUM === undefined || r.DAE_NUM === undefined || r.DAE_NUM === params.DAE_NUM)
    && (params.COMM_NAME === undefined || String(r.COMM_NAME).includes(String(params.COMM_NAME))));
}

const general = (id: string, date: string, committee: string, sub?: string): Row => ({
  CONF_ID: id, CONF_DATE: date, SUB_NAME: `안건 ${id}`,
  COMM_NAME: sub ? `${committee} ${sub}` : committee, TITLE: `제22대 제429회 ${committee}${sub ? ` ${sub}` : ""}`,
});
const dedicated = (id: string, date: string, committee: string, sub: string): Row => ({
  CONF_ID: id, CONF_DT: date, CMIT_NM: committee, SB_CMIT_NM: sub, ERACO: "제22대",
});

/** 1.1.9 검토의 표본을 줄인 것: 사흘에 소위원회 6건·일반 2건, 전용 목록에는 20일 1건만 실려 있다 */
const GENERAL_ROWS = [
  general("N053754", "2025-11-18", "과학기술정보방송통신위원회", "정보통신방송법안심사소위원회"),
  general("N053755", "2025-11-18", "기획재정위원회", "조세소위원회"),
  general("N053749", "2025-11-18", "국회운영위원회"),
  general("N053761", "2025-11-19", "과학기술정보방송통신위원회", "정보통신방송법안심사소위원회"),
  general("N053727", "2025-11-19", "외교통일위원회"),
  general("N053773", "2025-11-20", "기획재정위원회", "조세소위원회"),
  general("N053774", "2025-11-20", "행정안전위원회", "법안심사제1소위원회"),
  general("N053745", "2025-11-20", "기후에너지환경노동위원회", "환경법안심사소위원회"),
];
const LISTED = dedicated("N053774", "2025-11-20", "행정안전위원회", "법안심사제1소위원회");
const SUB_IDS = ["N053754", "N053755", "N053761", "N053745", "N053773", "N053774"];

const ids = (result: Record<string, unknown>): string[] => (result.items as Row[]).map((m) => String(m["회의록ID"]));
const subcommittees = (listed: readonly Row[], args: Record<string, unknown>): Promise<Record<string, unknown>> =>
  handleMeeting(createFakeApi({ [SUBCOMMITTEE]: listed, [COMMITTEE]: byPrefix(GENERAL_ROWS) }).api,
    { meeting_type: "소위원회", ...args }, ALL);

describe("성질 1 — 기간을 쪼갠 합집합 = 한 번에 조회한 결과", () => {
  const days = ["2025-11-18", "2025-11-19", "2025-11-20"];

  it.each([
    ["전용 목록에 0건", []],
    ["전용 목록에 일부(20일 1건)", [LISTED]],
    ["전용 목록에 전부", GENERAL_ROWS.filter((r) => String(r.COMM_NAME).includes("소위"))
      .map((r) => dedicated(String(r.CONF_ID), String(r.CONF_DATE), String(r.COMM_NAME).split(" ")[0], String(r.COMM_NAME).split(" ")[1]))],
  ])("소위원회, %s", async (_name, listed) => {
    const whole = await subcommittees(listed, { date_from: days[0], date_to: days[2] });
    const daily = await Promise.all(days.map((day) => subcommittees(listed, { date_from: day })));
    expect(ids(whole).sort()).toEqual(daily.flatMap(ids).sort());
    expect(ids(whole).sort()).toEqual([...SUB_IDS].sort());
    expect(whole.total).toBe(6);
  });

  it("전용 목록에 한 건이 있어도 다른 날의 회의가 빠지지 않는다 (1.1.9: 24건 중 1건만 반환)", async () => {
    const whole = await subcommittees([LISTED], { date_from: "2025-11-18", date_to: "2025-11-20" });
    expect(ids(whole)).toContain("N053754");
    expect(whole.sources).toEqual({ dedicated_rows: 1, dedicated: 1, general: 6, overlap: 1 });
  });

  it("위원회로 좁힌 결과는 넓힌 결과의 부분집합이다 (1.1.9: 좁히면 나오고 넓히면 사라짐)", async () => {
    const range = { date_from: "2025-11-18", date_to: "2025-11-20" };
    const narrow = await subcommittees([LISTED], { ...range, committee: "과학기술정보방송통신위원회" });
    const wide = await subcommittees([LISTED], range);
    expect(ids(narrow)).toEqual(["N053754", "N053761"]);
    expect(ids(wide)).toEqual(expect.arrayContaining(ids(narrow)));
  });

  it("같은 회의는 한 건으로 합치고, 전용 목록의 소위원회명과 일반 목록의 안건을 함께 싣는다", () => {
    const merged = mergeSubcommittees(
      [{ 회의록ID: "A", 회의일: "2025-11-20", 소위원회: "조세소위원회" }],
      [{ 회의록ID: "A", 회의일: "2025-11-20", 안건수: 3 }, { 회의록ID: "B", 회의일: "2025-11-18", 안건수: 1 }],
    );
    expect(merged).toEqual([
      { 회의록ID: "B", 회의일: "2025-11-18", 안건수: 1, 출처: "위원회 회의 목록" },
      { 회의록ID: "A", 회의일: "2025-11-20", 안건수: 3, 소위원회: "조세소위원회", 출처: "소위원회 전용 목록, 위원회 회의 목록" },
    ]);
  });

  it("쪽을 이어 받아도 합친 목록 전체와 같다", async () => {
    const paged = (page: number): Promise<Record<string, unknown>> =>
      handleMeeting(createFakeApi({ [SUBCOMMITTEE]: [LISTED], [COMMITTEE]: byPrefix(GENERAL_ROWS) }).api,
        { meeting_type: "소위원회", date_from: "2025-11-18", date_to: "2025-11-20", page, page_size: 4 }, LIMITS);
    const pages = await Promise.all([1, 2, 3].map(paged));
    expect(pages.map((p) => ids(p).length)).toEqual([4, 2, 0]);
    expect(new Set(pages.flatMap(ids)).size).toBe(6);
  });

  it("해를 넘기는 7개월도 두 구간으로 나눈 결과와 같다 (1.1.9: 첫해만 조회)", async () => {
    const rows = [
      { CONF_ID: "P1", CONF_DATE: "2025-12-30", TITLE: "본회의", SUB_NAME: "인공지능" },
      { CONF_ID: "P2", CONF_DATE: "2026-05-07", TITLE: "본회의", SUB_NAME: "인공지능" },
      { CONF_ID: "P3", CONF_DATE: "2026-10-01", TITLE: "본회의", SUB_NAME: "인공지능" },
    ];
    const run = (date_from: string, date_to: string): Promise<Record<string, unknown>> =>
      handleMeeting(createFakeApi({ [PLENARY]: byPrefix(rows) }).api, { meeting_type: "본회의", keyword: "인공지능", date_from, date_to }, ALL);
    const whole = await run("2025-11-01", "2026-05-31");
    const parts = await Promise.all([run("2025-11-01", "2025-12-31"), run("2026-01-01", "2026-05-31")]);
    expect(ids(whole)).toEqual(["P1", "P2"]);
    expect(ids(whole)).toEqual(parts.flatMap(ids));
    expect(whole.period).toBe("2025-11-01~2026-05-31");
  });
});

describe("성질 2 — 결과는 요청한 날짜를 벗어나지 않는다", () => {
  it.each(["본회의", "위원회"])("%s: date_to만 주면 조용히 버리지 않고 거절한다", async (meeting_type) => {
    const fake = createFakeApi({ [PLENARY]: [{ CONF_ID: "X", CONF_DATE: "2026-10-01" }] });
    await expect(handleMeeting(fake.api, { meeting_type, date_to: "2024-06-05", keyword: "인공지능" }, LIMITS))
      .rejects.toMatchObject({ kind: "INVALID_PARAM", message: expect.stringContaining("date_from을 함께") });
    expect(fake.calls).toEqual([]);
  });

  it.each([
    [{ date_to: "garbage" }], [{ date_from: "2025-02-29" }], [{ date_from: "2025-04-31", date_to: "2025-05-02" }],
    [{ date_from: "2025-04-01", date_to: "2025-06-31" }], [{ date_from: "2025-13-33" }], [{ date_from: "2025-06-02", date_to: "2025-06-01" }],
    [{ date_from: "2023-02-29" }], [{ date_from: "2025-11-31" }],
  ])("달력에 없는 날짜·잘못된 형식은 거절한다: %j", (dates) => {
    expect(() => meetingPeriod(dates)).toThrow(expect.objectContaining({ kind: "INVALID_PARAM" }));
  });

  it.each(["2024-02-29", "2025-02-28", "2025-04-30", "2025-12-31"])("달력에 있는 날짜는 받는다: %s", (day) => {
    expect(meetingPeriod({ date_from: day }).confDates).toEqual([day]);
  });

  it.each(["국정감사", "공청회", "소위원회"])("%s: 잘못된 date_to는 date_from이 없어도 거절한다", async (meeting_type) => {
    await expect(handleMeeting(createFakeApi().api, { meeting_type, date_to: "2025-02-30" }, LIMITS))
      .rejects.toMatchObject({ kind: "INVALID_PARAM" });
  });

  it.each(["소위원회", "국정감사", "인사청문회", "공청회", "예결위", "특별위", "국정조사", "시정연설"])(
    "%s: date_to만 주면 본회의·위원회와 같은 말로 거절한다 (1.1.10: 종류에 따라 받아서 조회 범위가 달라졌다)", async (meeting_type) => {
      const fake = createFakeApi();
      await expect(handleMeeting(fake.api, { meeting_type, date_to: "2025-11-20" }, LIMITS))
        .rejects.toMatchObject({ kind: "INVALID_PARAM", message: expect.stringContaining("date_from을 함께") });
      expect(fake.calls).toEqual([]);
    });

  it("어느 범위를 주든 결과의 회의일은 그 안에 있다", async () => {
    const rows = Array.from({ length: 400 }, (_, i) => {
      const day = new Date(Date.UTC(2025, 0, 1) + i * 2 * 86_400_000).toISOString().slice(0, 10);
      return { CONF_ID: `M${String(i)}`, CONF_DATE: day, TITLE: "회의", SUB_NAME: "안건" };
    });
    const ranges = [["2025-03-10", "2025-03-20"], ["2025-02", "2025-09-15"], ["2025-11-20", "2026-03"], ["2025", "2026-12-31"], ["2025-06-30", "2025-06-30"]];
    for (const [date_from, date_to] of ranges) {
      const { from = "", to = "" } = { ...meetingPeriod({ date_from, date_to }) };
      const result = await handleMeeting(createFakeApi({ [COMMITTEE]: byPrefix(rows) }).api, { date_from, date_to, page_size: 100 }, ALL);
      const lo = from || date_from; const hi = to || date_to;
      const expected = rows.filter((r) => r.CONF_DATE >= lo && r.CONF_DATE <= hi).length;
      expect(result.total, `${date_from}~${date_to}`).toBe(expected);
      for (const m of result.items as Row[]) {
        expect(String(m["회의일"]) >= lo && String(m["회의일"]) <= hi, `${date_from}~${date_to}: ${String(m["회의일"])}`).toBe(true);
      }
    }
  });
});

describe("성질 3 — 조회하지 못한 범위가 있으면 OK도 NOT_FOUND도 아니다", () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const runner = createToolRunner(testConfig({ profile: "full" }));

  it("한 번에 볼 수 있는 햇수를 넘으면 본 범위·요청 범위·이어 받을 인자를 준다", async () => {
    const result = await handleMeeting(createFakeApi().api,
      { meeting_type: "본회의", keyword: "인공지능", date_from: "2018-03-01", date_to: "2026-05-31", page_size: 30 }, LIMITS);
    expect(result).toMatchObject({
      period: "2018-03-01~2021-12-31",
      requested_period: "2018-03-01~2026-05-31",
      coverage: { period_years: { total: 9, returned: 4 } },
      next_period_args: { type: "meeting", meeting_type: "본회의", keyword: "인공지능", page_size: 30, date_from: "2022-01-01", date_to: "2026-05-31" },
    });
  });

  it("next_args를 따라가면 요청한 기간을 빈틈없이 한 번씩 덮는다", () => {
    const seen: string[] = [];
    let args: { date_from: string; date_to: string } | undefined = { date_from: "2001-07-15", date_to: "2026-05-31" };
    while (args) {
      const period = meetingPeriod(args);
      seen.push(...period.confDates);
      args = period.requestedTo
        ? { date_from: `${String(Number(String(period.to).slice(0, 4)) + 1)}-01-01`, date_to: period.requestedTo }
        : undefined;
    }
    expect(seen).toEqual(Array.from({ length: 26 }, (_, i) => String(2001 + i)));
  });

  it("범위가 잘렸는데 0건이면 NOT_FOUND가 아니라 TRUNCATED다", async () => {
    stubUpstream();
    const { payload } = await runner.run("assembly_session",
      { type: "meeting", meeting_type: "본회의", date_from: "2018-03-01", date_to: "2026-05-31" });
    expect(payload.status).toBe("TRUNCATED");
    expect(payload.total).toBe(0);
  });

  it("봉투: 일부만 조회한 0건은 TRUNCATED, 다 조회한 0건은 NOT_FOUND", () => {
    const context = { keyless: false } as Parameters<typeof wrapSuccess>[1];
    expect(wrapSuccess({ total: 0, items: [], coverage: { x: { total: 9, returned: 4 } } }, context).status).toBe("TRUNCATED");
    expect(wrapSuccess({ total: 0, items: [], ages: [21, 22], sources: { dedicated: 0, general: 0, overlap: 0 } }, context).status).toBe("NOT_FOUND");
  });

  it("소위원회: 한 출처가 실패하면 받은 쪽만 싣고 실패를 알린다", async () => {
    const fake = createFakeApi({ [SUBCOMMITTEE]: [LISTED], [COMMITTEE]: new Error("upstream 500") });
    const result = await handleMeeting(fake.api, { meeting_type: "소위원회", date_from: "2025-11-20" }, LIMITS);
    expect(ids(result)).toEqual(["N053774"]);
    expect(result.section_errors).toEqual({ committee_meetings: "upstream 500" });
    const reverse = createFakeApi({ [SUBCOMMITTEE]: new Error("목록 실패"), [COMMITTEE]: byPrefix(GENERAL_ROWS) });
    const other = await handleMeeting(reverse.api, { meeting_type: "소위원회", date_from: "2025-11-20" }, LIMITS);
    expect(ids(other)).toHaveLength(3);
    expect(other.section_errors).toEqual({ subcommittee_list: "목록 실패" });
  });

  it("여러 구간 중 일부만 실패하면 받은 구간은 싣고 실패한 구간을 밝힌다", async () => {
    const fake = createFakeApi({
      [COMMITTEE]: (params: Params) => {
        if (params.CONF_DATE === "2025-11-19") throw new Error("시간 초과");
        return byPrefix(GENERAL_ROWS)(params);
      },
    });
    const result = await handleMeeting(fake.api, { date_from: "2025-11-18", date_to: "2025-11-20" }, ALL);
    expect(ids(result)).toHaveLength(6);
    expect(result.section_errors).toEqual({ "meetings.2025-11-19(제22대)": "시간 초과" });
    expect(wrapSuccess(result, { keyless: false } as Parameters<typeof wrapSuccess>[1]).status).toBe("INCOMPLETE");
  });

  it("모든 구간이 실패하면 오류다", async () => {
    const fake = createFakeApi({ [COMMITTEE]: new Error("시간 초과") });
    await expect(handleMeeting(fake.api, { date_from: "2025-11-18", date_to: "2025-11-20" }, ALL)).rejects.toThrow("시간 초과");
  });

  it("소위원회: 두 출처가 모두 실패하면 오류다", async () => {
    const fake = createFakeApi({ [SUBCOMMITTEE]: new Error("목록 실패"), [COMMITTEE]: new Error("upstream 500") });
    await expect(handleMeeting(fake.api, { meeting_type: "소위원회", date_from: "2025-11-20" }, LIMITS)).rejects.toThrow("목록 실패");
  });
});

describe("과거 회의록 목록의 대수", () => {
  it.each([
    [undefined, undefined, [22]],
    [21, { from: "2026-01-01", to: "2026-12-31" }, [21]],
    [undefined, { from: "2024-01-10", to: "2024-01-10" }, [21]],
    [undefined, { from: "2023-11-08", to: "2023-11-08" }, [21]],
    [undefined, { from: "2024-01-01", to: "2024-12-31" }, [21, 22]],
    [undefined, { from: "2019-01-01", to: "2025-01-01" }, [20, 21, 22]],
    [undefined, { from: "2030-01-01", to: "2030-12-31" }, [22]],
  ])("age=%j, 기간=%j → %j", (age, range, ages) => {
    expect(recordAges(age, range)).toEqual(ages);
  });

  it("날짜만 줘도 그 날짜가 속한 대수를 조회하고, 본 대수를 밝힌다 (1.1.9: 22대 고정이라 0건)", async () => {
    const fake = createFakeApi({
      VCONFPHCONFLIST: (params: Params) => (params.ERACO === "제21대" ? [{ CONF_ID: "H1", CONF_DT: "2024-01-10", CMIT_NM: "정무위원회" }] : []),
    });
    const result = await handleMeeting(fake.api, { meeting_type: "공청회", date_from: "2024-01-10" }, LIMITS);
    expect(ids(result)).toEqual(["H1"]);
    expect(result.age).toBe(21);
  });

  it("임기 경계에 걸친 해는 두 대수를 모두 본다", async () => {
    const fake = createFakeApi({
      VCONFPHCONFLIST: (params: Params) => [{ CONF_ID: String(params.ERACO), CONF_DT: params.ERACO === "제21대" ? "2024-02-01" : "2024-09-01" }],
    });
    const result = await handleMeeting(fake.api, { meeting_type: "공청회", date_from: "2024" }, LIMITS);
    expect(ids(result)).toEqual(["제21대", "제22대"]);
    expect(result.ages).toEqual([21, 22]);
  });
});

describe("성질 4 — 언어별 실제 응답 항목으로 출력이 채워진다", () => {
  afterEach(() => { vi.restoreAllMocks(); });
  const runner = createToolRunner(testConfig({ profile: "full" }));
  /** 열린국회정보 ENCMITINFO의 실제 행 모양 (2026-12-30 확인) */
  const ENGLISH = [
    { CMIT_DIV_CD: "Permanent Special Committees", CMIT_NM: "Special Committee on Budget & Accounts", CRMN_NM: "LEE KWANGJAE (Democratic Party of Korea)", CMTM_PSNUM: 50, CMTM_CNT: 50, LINK_URL: "http://budget.na.go.kr" },
    { CMIT_DIV_CD: "Standing Committees", CMIT_NM: "Education Committee", CRMN_NM: "KIM YOUNGHO (Democratic Party of Korea)", CMTM_PSNUM: 16, CMTM_CNT: 16, LINK_URL: "http://edu.na.go.kr" },
    { CMIT_DIV_CD: "Standing Committees", CMIT_NM: "Foreign Affairs and Unification Committee", CRMN_NM: "SONG SEOGJUN (People Power Party)", CMTM_PSNUM: 21, CMTM_CNT: 21, LINK_URL: "http://uft.na.go.kr" },
  ];
  const english = async (args: Record<string, unknown> = {}): Promise<Record<string, unknown>> => {
    stubUpstream({ ENCMITINFO: ENGLISH });
    return (await runner.run("assembly_org", { type: "committee", lang: "en", ...args })).payload;
  };

  it("영문 위원회: 모든 행에 이름과 위원장이 있다 (1.1.9: 15행 모두 빈 문자열)", async () => {
    const payload = await english();
    const items = payload.items as Row[];
    expect(items.map((c) => c["위원회명"])).toEqual(ENGLISH.map((r) => r.CMIT_NM));
    expect(items.map((c) => c["위원장"])).toEqual(ENGLISH.map((r) => r.CRMN_NM));
    expect(items[0]).toMatchObject({ 위원회구분: "Permanent Special Committees", 현원: 50, 정원: 50, 링크: "http://budget.na.go.kr" });
  });

  it.each([["Education", 1], ["budget", 1], ["Committee", 3], ["Nonexistent", 0]])("영문 이름 검색 %s → %i건", async (committee_name, count) => {
    const payload = await english({ committee_name });
    expect(payload.total).toBe(count);
    expect(payload.status).toBe(count > 0 ? "OK" : "NOT_FOUND");
  });

  it("영문 조회에는 위원 명단을 붙일 수 없어, 요청하면 쓰지 않았다고 알린다", async () => {
    const payload = await english({ committee_name: "Education", include_members: true });
    expect(payload.ignored_filters).toContain("include_members");
  });

  /** 실제 행 모양 (2026-12-30 확인). 국문과 영문은 제목·날짜·링크의 항목 이름이 모두 다르다. */
  it.each([
    ["en", "ENPRESS", { ARTC_TTL: "Speaker meets delegation", WRT_DT: "DEC 21, 2026", LINK_URL: "https://korea.assembly.go.kr/view.do?id=1" }],
    [undefined, "ninnagrlaelvtzfnt", { NUM: "5367988", TITLE: "업무 협약 체결", WRITE_DATE: "2026-12-29", CONTENT: "본문", CONTENT_URL: "https://www.assembly.go.kr/view.do?nttId=1", BBS_TITLE: "국회사무처" }],
  ])("보도자료(lang=%s): 제목·등록일·링크가 모두 채워진다", async (lang, code, raw) => {
    stubUpstream({ [code]: [raw] });
    const { payload } = await runner.run("assembly_org", { type: "press", ...(lang ? { lang } : {}) });
    const [item] = payload.items as Row[];
    expect([item["제목"], item["등록일"], item["링크"]].every((v) => typeof v === "string" && v.length > 0), JSON.stringify(item)).toBe(true);
  });

  it("출력 항목이 전부 비어 있는 행은 없다 (항목 이름이 어긋나면 여기서 걸린다)", async () => {
    const payload = await english();
    for (const item of payload.items as Row[]) {
      const blank = Object.entries(item).filter(([, v]) => v === undefined || v === null || v === "").map(([k]) => k);
      expect(blank, JSON.stringify(item)).toEqual([]);
    }
  });
});
