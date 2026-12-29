/**
 * 회의 조회 기간
 *
 * 회의 목록 API의 CONF_DATE는 접두 일치라 범위를 직접 줄 수 없다.
 * 짧은 범위는 날짜별, 그다음은 월별, 더 길면 연도별로 나눠 조회하고 받은 뒤 일자로 다시 거른다.
 * 한 번에 조회할 수 있는 한도를 넘으면 조용히 앞부분만 보지 않고, 어디까지 봤는지 돌려준다.
 */

import { CURRENT_AGE } from "../../api/codes.js";
import { invalidParameter } from "../../api/errors.js";
import { ageForDate, agesInPeriod, termStartYear } from "../shared/terms.js";
import { monthPrefixes, monthSpan, todayKst } from "./session-schedule.js";

export interface PeriodParams {
  readonly date_from?: string;
  readonly date_to?: string;
  readonly age?: number;
}

export interface MeetingPeriod {
  /** 서버에 보내는 접두 일치 값들 (YYYY, YYYY-MM, YYYY-MM-DD) */
  readonly confDates: readonly string[];
  /** 범위가 주어졌을 때만: 받은 뒤 거를 시작·종료일 (실제로 조회한 범위) */
  readonly from?: string;
  readonly to?: string;
  /** 요청한 종료일이 한 번에 조회할 수 있는 한도를 넘었을 때만: 원래 요청한 종료일 */
  readonly requestedTo?: string;
  /** 종료일을 당긴 까닭: 햇수 한도(years) 또는 한 번에 받는 안건 행 한도(rows) */
  readonly cut?: "years" | "rows";
}

export interface DateRange {
  readonly from: string;
  readonly to: string;
}

const DAY_MS = 86_400_000;
/** 이 일수까지는 날짜별로 조회한다 (정확하고 잘리지 않는다) */
const MAX_DAILY_QUERIES = 14;
/** 이 개월 수까지는 월별로 조회한다 */
export const MAX_MONTHLY_QUERIES = 12;
/** 그보다 길면 연도별로 조회하되, 한 번에 이 햇수까지만 본다 */
export const MAX_YEARLY_QUERIES = 4;

const DATE_PREFIX = /^(\d{4})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/;

function lastDayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** 형식과 달력을 함께 검사한다 (2025-02-29, 2025-04-31은 없는 날짜다). */
export function assertDatePrefix(name: string, value: string): void {
  const match = DATE_PREFIX.exec(value);
  if (!match) {
    throw invalidParameter(`${name} 값은 YYYY, YYYY-MM, YYYY-MM-DD 형식이어야 합니다: "${value}"`);
  }
  const [, year, month, day] = match;
  if (day !== undefined && Number(day) > lastDayOfMonth(Number(year), Number(month))) {
    throw invalidParameter(`${name} 값이 달력에 없는 날짜입니다: "${value}"`);
  }
}

/** 날짜 접두가 가리키는 기간의 첫날 또는 마지막 날 */
export function periodEdge(prefix: string, edge: "first" | "last"): string {
  const [year, month, day] = prefix.split("-");
  if (day) return prefix;
  if (edge === "first") return `${year}-${month ?? "01"}-01`;
  const lastMonth = month ?? "12";
  return `${year}-${lastMonth}-${String(lastDayOfMonth(Number(year), Number(lastMonth))).padStart(2, "0")}`;
}

/** 두 날짜 사이의 일수(양 끝 포함). 계산만 한다. */
function daySpan(from: string, to: string): number {
  const days = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
  return Number.isFinite(days) ? Math.max(days, 0) : 0;
}

function daysBetween(from: string, count: number): readonly string[] {
  const start = Date.parse(`${from}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => new Date(start + i * DAY_MS).toISOString().slice(0, 10));
}

function dayRange(from: string, to: string): MeetingPeriod {
  if (from > to) throw invalidParameter(`date_from(${from})이 date_to(${to})보다 늦습니다.`);
  if (from === to) return { confDates: [from] };

  // 목록을 만들기 전에 일수·개월 수부터 계산한다 (아주 긴 기간으로 메모리를 쓰게 하지 못하도록)
  const dayCount = daySpan(from, to);
  if (dayCount <= MAX_DAILY_QUERIES) return { confDates: daysBetween(from, dayCount), from, to };
  if (monthSpan(from, to) <= MAX_MONTHLY_QUERIES) {
    return { confDates: monthPrefixes(from, to, MAX_MONTHLY_QUERIES), from, to };
  }

  const firstYear = Number(from.slice(0, 4));
  const yearCount = Number(to.slice(0, 4)) - firstYear + 1;
  const queried = Math.min(yearCount, MAX_YEARLY_QUERIES);
  const confDates = Array.from({ length: queried }, (_, i) => String(firstYear + i));
  return queried < yearCount
    ? { confDates, from, to: `${confDates[queried - 1]}-12-31`, requestedTo: to, cut: "years" }
    : { confDates, from, to };
}

/**
 * 본회의·위원회·소위원회 회의 조회 기간.
 * date_to만 주면 시작을 정할 수 없으므로 조용히 버리지 않고 거절한다.
 */
export function meetingPeriod(params: PeriodParams, today: string = todayKst()): MeetingPeriod {
  const from = params.date_from?.trim();
  const to = params.date_to?.trim();
  if (to) assertDatePrefix("date_to", to);
  assertHasStart(from, to);
  if (!from) {
    // 날짜가 없으면: 이전 대수를 줬으면 그 대수가 시작한 해, 아니면 올해
    const startYear = params.age !== undefined ? termStartYear(params.age) : undefined;
    const year = startYear !== undefined && params.age !== CURRENT_AGE ? String(startYear) : today.slice(0, 4);
    return dayRange(periodEdge(year, "first"), periodEdge(year, "last"));
  }
  assertDatePrefix("date_from", from);
  // 연·월만 준 쪽은 그 기간의 첫날·마지막 날로 편다. 형식이 섞였다고 date_to를 버리지 않는다.
  // date_to가 없으면 date_from이 가리키는 기간 전체다. 같은 달력 기간은 어떻게 적든 여기서 같은 조회가 된다
  // ("2025"와 "2025"~"2025"가 다른 길로 가면 한쪽만 상한에 걸려 결과가 달라진다).
  return dayRange(periodEdge(from, "first"), periodEdge(to || from, "last"));
}

const shiftDay = (day: string, by: number): string =>
  new Date(Date.parse(`${day}T00:00:00Z`) + by * DAY_MS).toISOString().slice(0, 10);
export const nextDay = (day: string): string => shiftDay(day, 1);
export const prevDay = (day: string): string => shiftDay(day, -1);

/** 연 접두는 월 접두로, 월 접두는 일 접두로 나눈다 (조회 기간에 걸친 것만). 일 접두는 더 나누지 못한다. */
export function childPrefixes(prefix: string, range: DateRange): readonly string[] {
  const [year, month] = prefix.split("-");
  const children = prefix.length === 4
    ? Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`)
    : prefix.length === 7
      ? Array.from({ length: lastDayOfMonth(Number(year), Number(month)) }, (_, i) => `${prefix}-${String(i + 1).padStart(2, "0")}`)
      : [];
  return children.filter((c) => periodEdge(c, "last") >= range.from && periodEdge(c, "first") <= range.to);
}

/** 조회 기간의 일수 (양 끝 포함) */
export const daysIn = (range: DateRange): number => daySpan(range.from, range.to);

/**
 * 조회할 (날짜 접두, 대수) 쌍. 대수를 주지 않으면 날짜가 속한 대수를 쓰는데,
 * 기간이 임기 경계(5월 30일)에 걸치면 두 대수를 모두 조회한다.
 */
export function agendaQueries(
  confDates: readonly string[],
  givenAge: number | undefined,
): readonly { readonly confDate: string; readonly age: number }[] {
  return confDates.flatMap((confDate) => {
    if (givenAge !== undefined) return [{ confDate, age: givenAge }];
    const ages = agesInPeriod(confDate);
    return (ages.length > 0 ? ages : [CURRENT_AGE]).map((age) => ({ confDate, age }));
  });
}

/** date_to만 준 요청은 어느 회의 목록에서든 같은 말로 거절한다 (종류마다 달리 받으면 조회 범위가 말없이 달라진다). */
function assertHasStart(from: string | undefined, to: string | undefined): void {
  if (from || !to) return;
  throw invalidParameter(
    `date_to(${to})만으로는 조회 기간을 정할 수 없습니다. date_from을 함께 주세요 (예: date_from="${to.slice(0, 4)}", date_to="${to}").`,
  );
}

/** 실제로 조회하는 기간의 첫날과 마지막 날. 접두 하나만 조회할 때는 그 접두가 가리키는 기간이다. */
export function effectiveRange(period: MeetingPeriod): DateRange {
  if (period.from && period.to) return { from: period.from, to: period.to };
  const first = period.confDates[0];
  const last = period.confDates[period.confDates.length - 1];
  return { from: periodEdge(first, "first"), to: periodEdge(last, "last") };
}

/** 회의록 목록에 적용할 날짜 범위. date_to가 없으면 date_from이 가리키는 기간 전체다. */
export function recordRange(params: PeriodParams): DateRange | undefined {
  const from = params.date_from?.trim();
  const to = params.date_to?.trim();
  if (to) assertDatePrefix("date_to", to);
  assertHasStart(from, to);
  if (!from) return undefined;
  assertDatePrefix("date_from", from);
  const range = { from: periodEdge(from, "first"), to: periodEdge(to || from, "last") };
  if (range.from > range.to) throw invalidParameter(`date_from(${range.from})이 date_to(${range.to})보다 늦습니다.`);
  return range;
}

/**
 * 회의록 목록(국정감사·공청회 등)을 조회할 대수들 (이른 순).
 * 대수를 주지 않으면 날짜가 속한 대수를 쓴다. 날짜도 없으면 현재 대수다.
 * (본회의·위원회와 같은 기준이다. 현재 대수로 고정하면 지난 국회의 날짜는 늘 0건이 된다.)
 */
export function recordAges(givenAge: number | undefined, range: DateRange | undefined): readonly number[] {
  if (givenAge !== undefined) return [givenAge];
  if (!range) return [CURRENT_AGE];
  const last = ageForDate(range.to) ?? CURRENT_AGE;
  const first = Math.min(ageForDate(range.from) ?? last, last);
  return Array.from({ length: last - first + 1 }, (_, i) => first + i);
}
