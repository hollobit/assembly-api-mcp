/**
 * 1.1.8 검토에서 나온 회의 조회 문제 (v1.1.9)
 *   - 임기 경계에 걸친 기간에서 새 국회의 회의가 빠짐
 *   - 다음 쪽 안내에 page_size가 빠짐, 원시 API 두 개를 한 호출로 안내
 *   - 하루 안건이 한 번에 받는 건수를 넘으면 회의별 안건 수가 틀림
 *   - 소위원회 전용 목록이 비면 회의가 없다고 답함
 */
import { describe, expect, it } from "vitest";
import { handleMeeting, meetingPeriod } from "../../src/tools/lite/session-meeting.js";
import { agesInPeriod } from "../../src/tools/shared/terms.js";
import { trackArgs, withUnusedArgs } from "../../src/tools/shared/unused-args.js";
import { withShortfalls } from "../../src/tools/shared/register.js";
import { createFakeApi, LIMITS, type Params, type Row } from "./helpers/fake-api.js";

const COMMITTEE = "ncwgseseafwbuheph";
const PLENARY = "nzbyfwhwaoanttzje";
const row = (confId: string, date: string, extra: Row = {}): Row =>
  ({ CONF_ID: confId, TITLE: `회의 ${confId}`, COMM_NAME: "기획재정위원회", CONF_DATE: date, SUB_NAME: `안건 ${confId}`, ...extra });

describe("임기 경계", () => {
  it.each([
    ["2024-05-28", [21]], ["2024-05-30", [22]], ["2024-05", [21, 22]], ["2024", [21, 22]],
    ["2024-06", [22]], ["2025", [22]], ["2020-05", [20, 21]], ["엉뚱", []],
  ])("%s에 걸친 대수는 %j", (prefix, ages) => {
    expect(agesInPeriod(prefix)).toEqual(ages);
  });

  it("대수를 주지 않으면 경계에 걸친 기간의 두 대수를 모두 조회해 합친다", async () => {
    const fake = createFakeApi({
      [PLENARY]: (params: Params) => (params.DAE_NUM === 21 && params.CONF_DATE === "2024-05-28"
        ? [row("A", "2024-05-28")]
        : params.DAE_NUM === 22 && params.CONF_DATE === "2024-06-05" ? [row("B", "2024-06-05")] : []),
    });
    const result = await handleMeeting(fake.api, { meeting_type: "본회의", date_from: "2024-05-28", date_to: "2024-06-05" }, LIMITS);
    expect((result.items as Row[]).map((m) => m["회의록ID"])).toEqual(["A", "B"]);
    expect(result.ages).toEqual([21, 22]);
    expect(String(result.notice)).toContain("임기 경계");
  });

  it("월만 줘도 그 달에 임기가 바뀌면 두 대수를 조회한다", async () => {
    const fake = createFakeApi({ [PLENARY]: [] });
    await handleMeeting(fake.api, { meeting_type: "본회의", date_from: "2024-05" }, LIMITS);
    expect(fake.paramsOf(PLENARY).map((p) => p.DAE_NUM)).toEqual([21, 22]);
  });

  it("대수를 주면 그 대수만 조회한다", async () => {
    const fake = createFakeApi({ [PLENARY]: [] });
    const result = await handleMeeting(fake.api, { meeting_type: "본회의", date_from: "2024-05", age: 21 }, LIMITS);
    expect(fake.paramsOf(PLENARY).map((p) => p.DAE_NUM)).toEqual([21]);
    expect(result.age).toBe(21);
  });
});

describe("조회 기간", () => {
  it("연·월만 준 date_to도 버리지 않고 그 기간의 마지막 날까지 본다", () => {
    expect(meetingPeriod({ date_from: "2024-05", date_to: "2024-06" })).toMatchObject({ from: "2024-05-01", to: "2024-06-30" });
    expect(meetingPeriod({ date_from: "2024-02-27", date_to: "2024-02" })).toMatchObject({ from: "2024-02-27", to: "2024-02-29" });
  });

  it.each([
    [{ date_from: "어제" }], [{ date_from: "2024-13" }], [{ date_from: "2024-05-01", date_to: "5월" }],
    [{ date_from: "2024-06-05", date_to: "2024-05-28" }],
  ])("잘못된 날짜 %j는 거절한다", (params) => {
    expect(() => meetingPeriod(params)).toThrow(/형식이어야|보다 늦습니다/);
  });

  it("회의록 목록(국정감사 등)도 date_to까지의 범위로 거른다", async () => {
    const audit = (id: string, date: string): Row => ({ CONF_ID: id, CMIT_NM: "법제사법위원회", CONF_DT: date });
    const fake = createFakeApi({ VCONFAPIGCONFLIST: [audit("1", "2025-10-13"), audit("2", "2025-10-20"), audit("3", "2025-11-03")] });
    const result = await handleMeeting(fake.api, { meeting_type: "국정감사", date_from: "2025-10-15", date_to: "2025-10" }, LIMITS);
    expect((result.items as Row[]).map((m) => m["회의록ID"])).toEqual(["2"]);
  });
});

describe("회의 상세의 다음 쪽 안내", () => {
  const stubs = (count: number) => ({
    VCONFDETAIL: [{ CONF_ID: "N1", ERACO: "제22대" }],
    VCONFBILLLIST: (params: Params) => {
      const size = Number(params.pSize); const from = (Number(params.pIndex) - 1) * size;
      return { totalCount: count, rows: Array.from({ length: Math.max(0, Math.min(size, count - from)) }, (_, i) => ({ BILL_ID: `B${String(from + i)}` })) };
    },
  });

  it("받은 page_size를 안내와 next_args에 그대로 싣는다", async () => {
    const fake = createFakeApi(stubs(120));
    const result = await handleMeeting(fake.api, { conf_id: "N1", page_size: 50 }, LIMITS);
    expect(result.next_args).toEqual({ type: "meeting", conf_id: "N1", page: 2, page_size: 50 });
    expect(String(result.notice)).toContain('page=2, page_size=50)');
    expect((result.coverage as Record<string, unknown>).bills).toEqual({ total: 120, returned: 50, from: 1, remaining: 70 });
  });

  it("next_args만 따라가면 빠짐·겹침 없이 끝까지 받고, 마지막 쪽에는 다음 쪽이 없다", async () => {
    const fake = createFakeApi(stubs(120));
    const seen: string[] = [];
    let args: Record<string, unknown> | undefined = { conf_id: "N1", page_size: 50 };
    let last: Record<string, unknown> = {};
    while (args) {
      last = await handleMeeting(fake.api, args, LIMITS);
      seen.push(...(last.bills as Row[]).map((b) => String(b["의안ID"])));
      args = last.next_args as Record<string, unknown> | undefined;
    }
    expect(new Set(seen).size).toBe(120);
    expect(seen).toHaveLength(120);
    expect(String(last.notice)).toContain("이 쪽이 마지막입니다");
  });

  it("원시 API는 목록마다 따로 안내한다 (코드를 이어 붙이지 않는다)", async () => {
    const fake = createFakeApi(stubs(120));
    const notice = String((await handleMeeting(fake.api, { conf_id: "N1" }, LIMITS)).notice);
    expect(notice).toContain('query_assembly(api_code="VCONFBILLLIST", params={"CONF_ID":"N1"})');
    expect(notice).not.toContain("VCONFBILLLIST·");
  });
});

describe("하루 안건이 한 번에 받는 건수를 넘을 때", () => {
  it("끝까지 받아 회의별 안건 수를 센다", async () => {
    const all = [...Array.from({ length: 1400 }, () => row("BIG", "2025-11-30")), ...Array.from({ length: 100 }, () => row("SMALL", "2025-11-30"))];
    const fake = createFakeApi({
      [COMMITTEE]: (params: Params) => {
        const from = (Number(params.pIndex) - 1) * Number(params.pSize);
        return { totalCount: all.length, rows: all.slice(from, from + Number(params.pSize)) };
      },
    });
    const result = await handleMeeting(fake.api, { meeting_type: "위원회", date_from: "2025-11-30" }, LIMITS);
    const counts = Object.fromEntries((result.items as Row[]).map((m) => [m["회의록ID"], m["안건수"]]));
    expect(counts).toEqual({ BIG: 1400, SMALL: 100 });
    expect(result.coverage).toBeUndefined();
  });

  it("상한을 넘겨 다 받지 못하면 건수와 함께 일부임을 알린다", async () => {
    const fake = createFakeApi({
      [COMMITTEE]: (params: Params) => ({ totalCount: 19000, rows: Array.from({ length: Number(params.pSize) }, () => row("BIG", "2025-11-30")) }),
    });
    const result = await handleMeeting(fake.api, { meeting_type: "위원회", date_from: "2025-11-30" }, LIMITS);
    expect(result.coverage).toEqual({ agenda_rows: { total: 19000, returned: 10000 } });
    expect(String(result.notice)).toContain("19000건 중 10000건만");
  });
});

describe("소위원회: 전용 목록이 비었을 때", () => {
  const params = { meeting_type: "소위원회", committee: "과학기술정보방송통신위원회", date_from: "2025-11-18" };

  it("일반 위원회 목록에서 소위원회 회의를 찾아 출처와 함께 돌려준다", async () => {
    const fake = createFakeApi({
      VCONFSUBCCONFLIST: [],
      [COMMITTEE]: [
        row("N053754", "2025-11-18", { TITLE: "제2차 과학기술정보방송통신위원회 정보통신방송법안심사소위원회", COMM_NAME: "과학기술정보방송통신위원회 정보통신방송법안심사소위원회" }),
        row("N053700", "2025-11-18", { TITLE: "제5차 과학기술정보방송통신위원회", COMM_NAME: "과학기술정보방송통신위원회" }),
      ],
    });
    const result = await handleMeeting(fake.api, params, LIMITS);
    expect((result.items as Row[]).map((m) => [m["회의록ID"], m["출처"]])).toEqual([["N053754", "위원회 회의 목록"]]);
    expect(result.total).toBe(1);
    expect(result.sources).toEqual({ dedicated_rows: 0, dedicated: 0, general: 1, overlap: 0 });
    expect(String(result.notice)).toContain("일부만 실어");
  });

  it("어디에도 없으면 두 출처를 모두 봤다고 밝힌다", async () => {
    const fake = createFakeApi({ VCONFSUBCCONFLIST: [], [COMMITTEE]: [row("N1", "2025-11-18", { TITLE: "제5차 전체회의" })] });
    const result = await handleMeeting(fake.api, params, LIMITS);
    expect(result.total).toBe(0);
    expect(String(result.notice)).toContain("어디에서도");
  });

  it("날짜가 없으면 전용 목록만 보고, 그 목록이 일부라는 것을 알린다", async () => {
    const fake = createFakeApi({ VCONFSUBCCONFLIST: [{ CONF_ID: "S1", CMIT_NM: "행정안전위원회", CONF_DT: "2025-11-18" }] });
    const result = await handleMeeting(fake.api, { meeting_type: "소위원회" }, LIMITS);
    expect(fake.paramsOf(COMMITTEE)).toEqual([]);
    expect(String(result.notice)).toContain("일부만 싣습니다");
  });
});

describe("쓰이지 않은 인자와 덜 받은 목록 (공통 장치)", () => {
  it("읽지 않은 조건만 골라낸다. 1쪽과 쪽 크기는 알리지 않는다", () => {
    const tracked = trackArgs({ bill_id: "1", keyword: "예산", page: 1, page_size: 5, strict: true, age: undefined });
    void (tracked.args as Record<string, unknown>).bill_id;
    expect(tracked.unused()).toEqual(["keyword"]);
  });

  it("쪽을 나누지 않는 조회에 2쪽을 요청하면 알린다", () => {
    const tracked = trackArgs({ mode: "party_stats", page: 2 });
    void (tracked.args as Record<string, unknown>).mode;
    expect(tracked.unused()).toEqual(["page"]);
    expect(String(withUnusedArgs({ total: 1 }, ["page"]).notice)).toContain("쪽을 나누지 않아");
  });

  it("펼치거나 순회하면 모두 읽은 것으로 본다", () => {
    const tracked = trackArgs({ keyword: "예산", committee: "법사위" });
    void { ...tracked.args };
    expect(tracked.unused()).toEqual([]);
  });

  it("이미 알린 조건은 겹쳐 적지 않고 안내를 잇는다", () => {
    const result = withUnusedArgs({ ignored_filters: ["status"], notice: "앞 안내." }, ["status", "keyword"]);
    expect(result.ignored_filters).toEqual(["status", "keyword"]);
    expect(String(result.notice)).toMatch(/^앞 안내\. 이 조회는 keyword 인자를/);
  });

  it("덜 받은 목록은 coverage로 옮기고 같은 API는 합친다", () => {
    const result = withShortfalls({ total: 3, coverage: { bills: { total: 9, returned: 3 } } }, [
      { code: "X", total: 10, returned: 4 }, { code: "X", total: 20, returned: 6 }, { code: "Y", total: 5, returned: 1 },
    ]);
    expect(result.coverage).toEqual({
      bills: { total: 9, returned: 3 }, "upstream.X": { total: 30, returned: 10 }, "upstream.Y": { total: 5, returned: 1 },
    });
    expect(String(result.notice)).toContain("원자료를 다 받지 못했습니다");
    expect(withShortfalls({ total: 3 }, [])).toEqual({ total: 3 });
  });
});
