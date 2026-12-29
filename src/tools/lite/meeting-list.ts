/**
 * 회의 목록의 공통 출구
 *
 * 회의 목록은 종류마다 원자료가 다르고(안건 단위 목록, 회의록 목록, 둘을 합친 소위원회),
 * 원자료마다 같은 회의를 두 번 싣거나 요청한 기간 밖의 행을 주는 일이 있다.
 * 종류마다 따로 거르면 한쪽만 고쳐지고 다른 쪽에 같은 문제가 남는다.
 * 그래서 어느 종류든 응답을 만들기 직전에 finishMeetingList 하나를 거친다:
 *   - 같은 회의(회의록ID)는 한 건이다
 *   - 회의일은 실제로 조회한 기간 안에 있다
 *   - 쪽은 그 뒤에 나눈다 (쪽을 넘겨도 같은 회의가 다시 나오지 않는다)
 */

import { type DateRange } from "./meeting-period.js";

export type Row = Readonly<Record<string, unknown>>;
export type Meeting = Readonly<Record<string, unknown>>;

export function contains(value: unknown, needle: string): boolean {
  return String(value ?? "").toLowerCase().includes(needle.toLowerCase());
}

export const reason = (err: unknown): string => (err instanceof Error ? err.message : String(err));

export interface Section {
  readonly rows: readonly Row[];
  /** 상위 API가 알려 준 전체 건수 (이 쪽에 담긴 행 수가 아니다) */
  readonly total: number;
  readonly error?: string;
}

/** 부가 조회는 실패해도 전체를 막지 않되, 실패 사실은 남긴다. */
export async function settle(promise: Promise<{ readonly rows: readonly Row[]; readonly totalCount?: number }>): Promise<Section> {
  return promise.then(
    (r) => ({ rows: r.rows, total: Math.max(r.totalCount ?? 0, r.rows.length) }),
    (err: unknown) => ({ rows: [], total: 0, error: reason(err) }),
  );
}

export const NO_SECTION: Section = { rows: [], total: 0 };

/** 실패한 섹션만 모아 section_errors로 만든다. 없으면 빈 객체. */
export function sectionErrors(sections: Readonly<Record<string, Section>>): Record<string, unknown> {
  const failed = Object.entries(sections).filter(([, s]) => s.error !== undefined).map(([name, s]) => [name, s.error]);
  return failed.length > 0 ? { section_errors: Object.fromEntries(failed) } : {};
}

/** 회의를 가르는 값. 회의록ID가 없으면 회의록 주소, 그것도 없으면 날짜와 이름으로 가른다. */
export function meetingKey(meeting: Meeting): string {
  const id = meeting["회의록ID"] ?? meeting["회의록URL"];
  return String(id ?? `${String(meeting["회의일"])}|${String(meeting["회의명"] ?? meeting["소위원회"] ?? meeting["위원회"])}`);
}

export const meetingDay = (meeting: Meeting): string => String(meeting["회의일"] ?? "").slice(0, 10);

const isBlank = (value: unknown): boolean => value === undefined || value === null || value === "";

/** 같은 회의의 두 행을 한 건으로 합친다. 앞 행을 따르되 빈 항목은 뒤 행으로 채우고, 회의종류가 다르면 둘 다 적는다. */
function mergeTwo(first: Meeting, second: Meeting): Meeting {
  const filled = Object.fromEntries(
    [...new Set([...Object.keys(first), ...Object.keys(second)])].map((k) => [k, isBlank(first[k]) ? second[k] : first[k]]),
  );
  const kinds = [...new Set([first["회의종류"], second["회의종류"]].filter((k) => !isBlank(k)).map(String))];
  return kinds.length > 1 ? { ...filled, 회의종류: kinds.join(", ") } : filled;
}

/** 같은 회의는 한 건으로 묶는다 (처음 나온 순서를 지킨다). */
export function uniqueMeetings(meetings: readonly Meeting[]): readonly Meeting[] {
  const byKey = new Map<string, Meeting>();
  for (const meeting of meetings) {
    const key = meetingKey(meeting);
    const seen = byKey.get(key);
    byKey.set(key, seen ? mergeTwo(seen, meeting) : meeting);
  }
  return [...byKey.values()];
}

export function inRange(day: string, range: DateRange | undefined): boolean {
  return !range || (day >= range.from && day <= range.to);
}

export interface FinishedList {
  /** 기간 안의 서로 다른 회의 수 */
  readonly total: number;
  /** 이번 쪽 */
  readonly items: readonly Meeting[];
  /** 쪽으로 나누기 전의 전체 (기간 안, 중복 없음) */
  readonly all: readonly Meeting[];
}

/** 모든 회의 목록이 응답 직전에 거치는 곳. 중복을 묶고, 기간 밖을 버리고, 그다음에 쪽을 나눈다. */
export function finishMeetingList(
  meetings: readonly Meeting[],
  range: DateRange | undefined,
  page: number,
  pageSize: number,
): FinishedList {
  const all = uniqueMeetings(meetings).filter((m) => inRange(meetingDay(m), range));
  const start = (page - 1) * pageSize;
  return { total: all.length, items: all.slice(start, start + pageSize), all };
}
