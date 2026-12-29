import { describe, it, expect } from "vitest";
import {
  normalizeArgs,
  normalizeBillRef,
  normalizeCommittee,
  normalizeDate,
  normalizeMemberName,
  normalizeParty,
} from "../../src/tools/shared/normalize.js";

/** 2026-04-15(수) 12:00 KST */
const NOW = new Date("2026-04-15T03:00:00Z");

describe("normalizeParty / normalizeCommittee / normalizeMemberName", () => {
  it.each([
    ["민주당", "더불어민주당"], [" 국힘 ", "국민의힘"], ["국민의 힘", "국민의힘"],
    ["더불어민주당", "더불어민주당"], ["없는당", "없는당"], ["constructor", "constructor"],
  ])("정당 %j → %s", (value, expected) => {
    expect(normalizeParty(value)).toBe(expected);
  });

  it.each([
    ["법사위", "법제사법"], ["법사위원회", "법제사법"], [" 과방위 ", "과학기술정보방송통신"], ["예결위", "예산결산"],
    ["정보위", "정보위원회"], ["법제사법위원회", "법제사법위원회"], ["없는위", "없는위"], ["constructor", "constructor"],
  ])("위원회 %j → %s", (value, expected) => {
    expect(normalizeCommittee(value)).toBe(expected);
  });

  it.each([
    ["박주민 의원", "박주민"], ["박주민의원", "박주민"], ["박주민 국회의원님", "박주민"], [" 박주민 ", "박주민"], ["PARK JUMIN", "PARK JUMIN"], ["의원", "의원"],
  ])("이름 %j → %s", (value, expected) => {
    expect(normalizeMemberName(value)).toBe(expected);
  });
});

describe("normalizeBillRef", () => {
  it.each([
    ["제2223695호", "2223695"], ["의안번호 2223695", "2223695"], [" 2223695 ", "2223695"], ["178162", "178162"],
    [" PRC_A1B2345678 ", "PRC_A1B2345678"], ["ARC_1234567", "ARC_1234567"], ["교육 법안", "교육 법안"],
  ])("%j → %s", (value, expected) => {
    expect(normalizeBillRef(value)).toBe(expected);
  });

  it("의안번호로 볼 수 없는 긴 숫자를 잘라 다른 번호로 만들지 않는다", () => {
    expect(normalizeBillRef("222369512")).toBe("222369512");
  });
});

describe("normalizeDate — 상대 표현 (KST)", () => {
  it.each([
    ["오늘", "2026-04-15"], ["today", "2026-04-15"], ["내일", "2026-04-16"], ["어제", "2026-04-14"],
    ["이번달", "2026-04"], ["이번 달", "2026-04"], ["올해", "2026"],
  ])("%s → %s", (value, expected) => {
    expect(normalizeDate(value, "from", NOW)).toBe(expected);
    expect(normalizeDate(value, "to", NOW)).toBe(expected);
  });

  it.each([
    ["이번주", "2026-04-13", "2026-04-19"], ["이번 주", "2026-04-13", "2026-04-19"], ["다음주", "2026-04-20", "2026-04-26"],
  ])("%s는 월요일(from)~일요일(to)이다", (value, from, to) => {
    expect(normalizeDate(value, "from", NOW)).toBe(from);
    expect(normalizeDate(value, "to", NOW)).toBe(to);
  });

  it("일요일은 그 주의 마지막 날이다", () => {
    const sunday = new Date("2026-04-19T03:00:00Z");
    expect(normalizeDate("이번주", "from", sunday)).toBe("2026-04-13");
    expect(normalizeDate("이번주", "to", sunday)).toBe("2026-04-19");
  });

  it("UTC 날짜가 아니라 한국 날짜를 쓴다", () => {
    expect(normalizeDate("오늘", "from", new Date("2026-12-31T14:59:59Z"))).toBe("2026-12-31");
    expect(normalizeDate("오늘", "from", new Date("2026-12-31T15:00:00Z"))).toBe("2027-01-01");
    expect(normalizeDate("올해", "from", new Date("2026-12-31T15:00:00Z"))).toBe("2027");
  });
});

describe("normalizeDate — 표기", () => {
  it.each([
    ["2026-04-15", "2026-04-15"], ["20260415", "2026-04-15"], ["2026.4.5", "2026-04-05"], ["2026. 4. 5.", "2026-04-05"],
    ["2026/04/15", "2026-04-15"], ["2026년 4월 5일", "2026-04-05"], ["2026년 4월", "2026-04"], ["202604", "2026-04"],
    ["2026-4", "2026-04"], ["2026년", "2026"], ["2026", "2026"], ["202613", "202613"], ["언젠가", "언젠가"],
  ])("%j → %s", (value, expected) => {
    expect(normalizeDate(value, "from", NOW)).toBe(expected);
  });
});

describe("normalizeArgs", () => {
  it("date_from에 기간 표현만 주면 그 기간의 끝을 date_to로 채운다", () => {
    expect(normalizeArgs({ date_from: "이번주" }, NOW)).toEqual({ date_from: "2026-04-13", date_to: "2026-04-19" });
    expect(normalizeArgs({ date_from: "이번주", date_to: "2026-04-14" }, NOW)).toEqual({ date_from: "2026-04-13", date_to: "2026-04-14" });
    expect(normalizeArgs({ date_from: "오늘" }, NOW)).toEqual({ date_from: "2026-04-15" });
    expect(normalizeArgs({ date_from: "이번달" }, NOW)).toEqual({ date_from: "2026-04" });
  });

  it("청원번호도 의안번호처럼 정규화한다", () => {
    expect(normalizeArgs({ petition_id: "제2200287호" }, NOW)).toEqual({ petition_id: "2200287" });
  });

  it("역대 국회 조회(scope=history)에서는 당시 정당명을 바꾸지 않는다", () => {
    expect(normalizeArgs({ scope: "history", party: "민주당" }, NOW).party).toBe("민주당");
    expect(normalizeArgs({ scope: "current", party: "민주당" }, NOW).party).toBe("더불어민주당");
  });

  it("인자 이름에 맞는 정규화를 적용하고 원본은 바꾸지 않는다", () => {
    const args = {
      party: "국힘", committee: "법사위", committee_name: "행안위", name: "박주민 의원", proposer: "홍길동의원",
      bill_id: "제2223695호", date_from: "이번주", date_to: "이번주", keyword: " 민주당 ", age: 22, flag: true, none: undefined,
    };
    const before = { ...args };
    expect(normalizeArgs(args, NOW)).toEqual({
      party: "국민의힘", committee: "법제사법", committee_name: "행정안전", name: "박주민", proposer: "홍길동",
      bill_id: "2223695", date_from: "2026-04-13", date_to: "2026-04-19", keyword: "민주당", age: 22, flag: true, none: undefined,
    });
    expect(args).toEqual(before);
  });
});

describe("normalize — 입력 방어", () => {
  it("아주 긴 날짜 입력도 바로 끝난다", () => {
    const started = Date.now();
    normalizeDate(`2026-1${" ".repeat(50_000)}x`);
    expect(Date.now() - started).toBeLessThan(100);
  });

  it("page는 1보다 작을 수 없다", () => {
    expect(normalizeArgs({ page: 0 }).page).toBe(1);
    expect(normalizeArgs({ page: -3 }).page).toBe(1);
  });
});
