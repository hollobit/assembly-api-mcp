import { describe, it, expect } from "vitest";
import { ageForDate, termStartYear } from "../../src/tools/shared/terms.js";
import { meetingPeriod } from "../../src/tools/lite/session-meeting.js";

describe("termStartYear", () => {
  it("대수가 시작한 해를 돌려준다", () => {
    expect(termStartYear(22)).toBe(2024);
    expect(termStartYear(21)).toBe(2020);
    expect(termStartYear(13)).toBe(1988);
  });

  it("규칙 밖의 대수는 undefined", () => {
    expect(termStartYear(12)).toBeUndefined();
    expect(termStartYear(23)).toBeUndefined();
    expect(termStartYear(21.5)).toBeUndefined();
  });
});

describe("ageForDate", () => {
  it("개원일(5월 30일)을 경계로 대수를 가른다", () => {
    expect(ageForDate("2024-05-30")).toBe(22);
    expect(ageForDate("2024-05-29")).toBe(21);
    expect(ageForDate("2020-05-30")).toBe(21);
    expect(ageForDate("2020-05-29")).toBe(20);
  });

  it("연·월만 주면 그 기간의 끝을 기준으로 한다", () => {
    expect(ageForDate("2026")).toBe(22);
    expect(ageForDate("2024")).toBe(22);
    expect(ageForDate("2024-04")).toBe(21);
    expect(ageForDate("2018")).toBe(20);
    expect(ageForDate("2023-12")).toBe(21);
  });

  it("미래 날짜는 현재 대수, 규칙 밖이나 형식 오류는 undefined", () => {
    expect(ageForDate("2030-01-01")).toBe(22);
    expect(ageForDate("1980")).toBeUndefined();
    expect(ageForDate("이번주")).toBeUndefined();
  });
});

describe("meetingPeriod", () => {
  const today = "2026-12-29";

  it("날짜가 없으면 올해", () => {
    expect(meetingPeriod({}, today)).toEqual(meetingPeriod({ date_from: "2026" }, today));
    expect(meetingPeriod({}, today)).toMatchObject({ from: "2026-01-01", to: "2026-12-31" });
  });

  it("이전 대수만 주면 그 대수가 시작한 해", () => {
    expect(meetingPeriod({ age: 21 }, today)).toMatchObject({ from: "2020-01-01", to: "2020-12-31" });
    expect(meetingPeriod({ age: 22 }, today)).toMatchObject({ from: "2026-01-01", to: "2026-12-31" });
  });

  it.each([
    ["2025", "2025", "2025"], ["2025", "2025-01", "2025-12"], ["2025", "2025-01-01", "2025-12-31"],
    ["2025-11", "2025-11", "2025-11"], ["2025-11", "2025-11-01", "2025-11-30"], ["2025-11-18", "2025-11-18", "2025-11-18"],
  ])("같은 달력 기간은 어떻게 적든 같은 조회가 된다: %s = %s~%s", (alone, from, to) => {
    expect(meetingPeriod({ date_from: alone }, today)).toEqual(meetingPeriod({ date_from: from, date_to: to }, today));
  });

  it("연·월 접두어와 하루짜리 범위는 그대로 보낸다", () => {
    expect(meetingPeriod({ date_from: "2026-12" }, today)).toEqual({ confDates: ["2026-12"], from: "2026-12-01", to: "2026-12-31" });
    expect(meetingPeriod({ date_from: "2026-12-23", date_to: "2026-12-23" }, today)).toEqual({ confDates: ["2026-12-23"] });
  });

  it("2주 이내 범위는 날짜별로 조회한다 (해를 넘겨도)", () => {
    const period = meetingPeriod({ date_from: "2026-12-28", date_to: "2027-01-03" }, today);
    expect(period.confDates).toEqual([
      "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03",
    ]);
    expect(period.from).toBe("2026-12-28");
    expect(period.to).toBe("2027-01-03");
  });

  it("더 긴 범위는 월별로(12개월까지), 그보다 길면 연도별로 조회한다", () => {
    expect(meetingPeriod({ date_from: "2026-10-15", date_to: "2026-12-20" }, today).confDates)
      .toEqual(["2026-10", "2026-11", "2026-12"]);
    expect(meetingPeriod({ date_from: "2025-11-01", date_to: "2026-05-31" }, today).confDates)
      .toEqual(["2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05"]);
    expect(meetingPeriod({ date_from: "2024-06-01", date_to: "2026-12-31" }, today))
      .toEqual({ confDates: ["2024", "2025", "2026"], from: "2024-06-01", to: "2026-12-31" });
  });
});

describe("아주 긴 기간", () => {
  it("회의 기간 계산은 목록을 키우지 않고 한도까지만 조회하며, 어디까지 봤는지 남긴다", () => {
    const started = Date.now();
    const period = meetingPeriod({ date_from: "1000-01-01", date_to: "9999-12-31" }, "2026-12-29");
    expect(period).toEqual({
      confDates: ["1000", "1001", "1002", "1003"], from: "1000-01-01", to: "1003-12-31", requestedTo: "9999-12-31", cut: "years",
    });
    expect(Date.now() - started).toBeLessThan(50);
  });
});
