/**
 * 국회 대수와 날짜
 *
 * 13대(1988-05-30 개원)부터는 4년마다 5월 30일에 새 국회가 시작한다.
 */

import { CURRENT_AGE } from "../../api/codes.js";

/** 현재 대수(22대)가 시작한 해 */
const CURRENT_TERM_START_YEAR = 2024;
const TERM_YEARS = 4;
const TERM_START_MONTH_DAY = "05-30";
/** 이 규칙(4년 주기, 5월 30일)이 맞는 가장 이른 대수 */
const EARLIEST_REGULAR_TERM = 13;

/** 해당 대수가 시작한 해. 규칙 밖의 대수는 undefined. */
export function termStartYear(age: number): number | undefined {
  if (!Number.isInteger(age) || age < EARLIEST_REGULAR_TERM || age > CURRENT_AGE) return undefined;
  return CURRENT_TERM_START_YEAR - (CURRENT_AGE - age) * TERM_YEARS;
}

/**
 * 날짜(YYYY, YYYY-MM, YYYY-MM-DD)가 속한 대수.
 * 연도만 주면 그 해에 시작한 대수를 고른다. 규칙 밖이면 undefined.
 */
export function ageForDate(date: string): number | undefined {
  const match = /^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?$/.exec(date.trim());
  if (!match) return undefined;
  const year = Number(match[1]);
  // 연·월만 있으면 그 기간의 마지막 날 기준으로 본다 (2024 → 22대, 2024-05 → 22대)
  const monthDay = `${match[2] ?? "12"}-${match[3] ?? "31"}`;
  const startedThisYear = monthDay >= TERM_START_MONTH_DAY ? 0 : 1;
  const termsBack = Math.ceil((CURRENT_TERM_START_YEAR - year + startedThisYear) / TERM_YEARS);
  const age = CURRENT_AGE - Math.max(termsBack, 0);
  return age >= EARLIEST_REGULAR_TERM ? age : undefined;
}
