import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import {
  addDays,
  expandDate,
  handleSchedule,
  monthPrefixes,
  resolvePeriod,
  todayKst,
} from "../../src/tools/lite/session-schedule.js";
import { createFakeApi, LIMITS, type Row } from "./helpers/fake-api.js";

const CODE = "ALLSCHEDULE";

function row(date: string, time: string, extra: Row = {}): Row {
  return { SCH_KIND: "위원회", SCH_DT: date, SCH_TM: time, CMIT_NM: "법제사법위원회", SCH_CN: "전체회의", ...extra };
}

describe("날짜 헬퍼", () => {
  it("todayKst는 UTC+9 기준 날짜다", () => {
    expect(todayKst(new Date("2026-03-01T14:59:59Z"))).toBe("2026-03-01");
    expect(todayKst(new Date("2026-03-01T15:00:00Z"))).toBe("2026-03-02");
  });

  it("addDays는 월·연·윤일 경계를 넘는다", () => {
    expect(addDays("2026-12-25", 14)).toBe("2027-01-08");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it.each([
    ["2026", "2026-01-01", "2026-12-31"],
    ["2026-02", "2026-02-01", "2026-02-28"],
    ["2028-02", "2028-02-01", "2028-02-29"],
    ["2026-12", "2026-12-01", "2026-12-31"],
    [" 2026-04-15 ", "2026-04-15", "2026-04-15"],
  ])("expandDate(%s)", (value, from, to) => {
    expect(expandDate(value)).toEqual({ from, to });
  });

  it.each(["2026/04/15", "20260415", "2026-4", "내일", ""])("expandDate는 잘못된 형식 %j을 거부한다", (value) => {
    expect(() => expandDate(value)).toThrow("날짜 형식이 올바르지 않습니다");
  });

  it.each(["2026-00", "2026-13", "2026-02-30", "2026-02-29", "2026-13-01", "2026-04-00"])(
    "expandDate는 달력에 없는 날짜 %s를 거부한다",
    (value) => {
      expect(() => expandDate(value)).toThrow("날짜가 올바르지 않습니다");
    },
  );

  it("monthPrefixes는 연도를 넘어간다", () => {
    expect(monthPrefixes("2026-11-20", "2027-02-01")).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
    expect(monthPrefixes("2026-05-01", "2026-05-31")).toEqual(["2026-05"]);
  });
});

describe("resolvePeriod", () => {
  it("미지정이면 오늘부터 14일이다", () => {
    expect(resolvePeriod({}, "2026-12-25")).toEqual({ from: "2026-12-25", to: "2027-01-08" });
  });

  it("한쪽만 주면 그 값이 가리키는 기간 전체다", () => {
    expect(resolvePeriod({ date_from: "2026-04" })).toEqual({ from: "2026-04-01", to: "2026-04-30" });
    expect(resolvePeriod({ date_to: "2026-04-10" })).toEqual({ from: "2026-04-10", to: "2026-04-10" });
  });

  it("양쪽의 정밀도가 달라도 시작일~종료일로 맞춘다", () => {
    expect(resolvePeriod({ date_from: "2026-04-15", date_to: "2026-05" }))
      .toEqual({ from: "2026-04-15", to: "2026-05-31" });
  });

  it("from이 to보다 늦으면 던진다", () => {
    expect(() => resolvePeriod({ date_from: "2026-05-02", date_to: "2026-05-01" })).toThrow("보다 늦습니다");
  });
});

describe("handleSchedule", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-24T16:00:00Z") });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("날짜 미지정 시 KST 오늘부터 2주를 월별로 조회한다", async () => {
    const fake = createFakeApi();
    const result = await handleSchedule(fake.api, {}, LIMITS);
    expect(result.period).toEqual({ from: "2026-12-25", to: "2027-01-08" });
    expect(fake.calls).toEqual([
      { code: CODE, params: { SCH_DT: "2026-12", pSize: 1000 } },
      { code: CODE, params: { SCH_DT: "2027-01", pSize: 1000 } },
    ]);
  });

  it("하루만 조회하면 일 단위 접두를 쓴다", async () => {
    const fake = createFakeApi({ [CODE]: [row("2026-04-15", "10:00", { EV_PLC: "본관", EV_INST_NM: "국회" })] });
    const result = await handleSchedule(fake.api, { date_from: "2026-04-15" }, LIMITS);
    expect(fake.calls).toEqual([{ code: CODE, params: { SCH_DT: "2026-04-15", pSize: 1000 } }]);
    expect(result.items).toEqual([{
      일정종류: "위원회", 일자: "2026-04-15", 시간: "10:00", 위원회: "법제사법위원회",
      내용: "전체회의", 장소: "본관", 주최: "국회",
    }]);
    expect(result.notice).toBeUndefined();
  });

  it("범위 밖 일정을 빼고 일자·시간 오름차순으로 정렬한다", async () => {
    const byMonth: Record<string, Row[]> = {
      "2026-04": [row("2026-04-30", "14:00"), row("2026-04-30", "09:00"), row("2026-04-14", "10:00")],
      "2026-05": [row("2026-05-03", "10:00"), row("2026-05-02", "10:00")],
    };
    const fake = createFakeApi({ [CODE]: (p) => byMonth[String(p.SCH_DT)] ?? [] });
    const result = await handleSchedule(fake.api, { date_from: "2026-04-15", date_to: "2026-05-02" }, LIMITS);
    expect(result.items.map((i) => `${String(i.일자)} ${String(i.시간)}`))
      .toEqual(["2026-04-30 09:00", "2026-04-30 14:00", "2026-05-02 10:00"]);
    expect(result.total).toBe(3);
  });

  it("committee·keyword로 거르고 total은 거른 뒤 건수다", async () => {
    const fake = createFakeApi({
      [CODE]: [
        row("2026-04-01", "10:00", { SCH_CN: "AI 기본법 심사" }),
        row("2026-04-02", "10:00", { SCH_CN: "예산 심사" }),
        row("2026-04-03", "10:00", { SCH_CN: "ai 공청회", CMIT_NM: "과학기술정보방송통신위원회" }),
      ],
    });
    const byKeyword = await handleSchedule(fake.api, { date_from: "2026-04", keyword: "AI" }, LIMITS);
    expect(byKeyword.total).toBe(2);
    const both = await handleSchedule(
      fake.api, { date_from: "2026-04", keyword: "AI", committee: "법제사법" }, LIMITS,
    );
    expect(both.total).toBe(1);
    expect(both.items[0]).toMatchObject({ 일자: "2026-04-01", 내용: "AI 기본법 심사" });
  });

  it("거른 결과를 페이지로 나누고 page_size는 최대값으로 제한한다", async () => {
    const rows = Array.from({ length: 150 }, (_, i) => row("2026-04-01", String(i).padStart(3, "0")));
    const fake = createFakeApi({ [CODE]: rows });
    const page3 = await handleSchedule(fake.api, { date_from: "2026-04", page: 3, page_size: 2 }, LIMITS);
    expect(page3.total).toBe(150);
    expect(page3.items.map((i) => i.시간)).toEqual(["004", "005"]);
    const huge = await handleSchedule(fake.api, { date_from: "2026-04", page_size: 999 }, LIMITS);
    expect(huge.items).toHaveLength(100);
  });

  it("6개월까지는 조회하고 넘으면 호출 없이 던진다", async () => {
    const ok = createFakeApi();
    await handleSchedule(ok.api, { date_from: "2026-01", date_to: "2026-06" }, LIMITS);
    expect(ok.calls).toHaveLength(6);

    const tooLong = createFakeApi();
    await expect(handleSchedule(tooLong.api, { date_from: "2026-01", date_to: "2026-07" }, LIMITS))
      .rejects.toThrow("7개월");
    expect(tooLong.calls).toEqual([]);
  });

  it("업스트림 건수가 받은 행보다 많으면 안내를 붙인다", async () => {
    const fake = createFakeApi({ [CODE]: { totalCount: 1200, rows: [row("2026-04-01", "10:00")] } });
    const result = await handleSchedule(fake.api, { date_from: "2026-04" }, LIMITS);
    expect(result.total).toBe(1);
    expect(result.notice).toContain("모두 받지 못해");
  });

  it("lang=en은 영문 일정 API를 페이지 단위로 조회한다", async () => {
    const fake = createFakeApi({
      ENSCHEDULENOTICE: {
        totalCount: 321,
        rows: [{ CONF_SCH_DIV: "Plenary", SCH_DT: "DEC 29, 2026", SCH_TM: "14:00", CMIT_NM: "House", SESS: "430", DGR: "1" }],
      },
    });
    const result = await handleSchedule(fake.api, { lang: "en", page: 2, page_size: 5 }, LIMITS);
    expect(fake.calls).toEqual([{ code: "ENSCHEDULENOTICE", params: { pIndex: 2, pSize: 5 } }]);
    expect(result.total).toBe(321);
    expect(result.items).toEqual([{
      type: "Plenary", date: "DEC 29, 2026", time: "14:00", committee: "House", session: "430", sitting: "1",
    }]);
    expect(result.notice).toContain("does not support date filtering");
  });
});
