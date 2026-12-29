/**
 * 본회의·위원회 회의 목록 (안건 단위로 오는 행을 회의 단위로 묶는다)
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { fetchAllRows, type FetchAllResult } from "../shared/fetch-all.js";
import { contains, finishMeetingList, reason, type Meeting, type Row } from "./meeting-list.js";
import {
  agendaQueries, effectiveRange, MAX_YEARLY_QUERIES, meetingPeriod, type MeetingPeriod,
} from "./meeting-period.js";

/** 회의 1건에 보여 줄 안건 수 */
const MAX_AGENDA_PER_MEETING = 8;
/**
 * 조회 하나(날짜·월 접두)에서 받을 안건 행의 상한. 넘으면 일부만 묶었다고 알린다.
 * 회의가 몰리는 달은 한 달에 8,000행을 넘는다(2025-12: 8,232행). 5,000으로 두면 그 달의 회의가 빠진다.
 */
const MAX_AGENDA_ROWS = 10_000;
/** 연도 접두 조회의 상한 (여러 해를 한꺼번에 받으므로 더 낮게 둔다) */
const MAX_YEAR_AGENDA_ROWS = 5000;

const MATCH_NAME = "회의명";
const MATCH_AGENDA = "안건";

export interface AgendaParams {
  readonly meeting_type?: string;
  readonly keyword?: string;
  readonly committee?: string;
  readonly age?: number;
  readonly page?: number;
  readonly page_size?: number;
}

const rowKey = (r: Row): string => String(r.CONF_ID ?? r.CONFER_NUM ?? r.TITLE);

/** matched: 검색어가 회의명·안건 중 어디에 맞았는지 (검색어를 줬을 때만) */
function groupByMeeting(rows: readonly Row[], matched?: ReadonlyMap<string, readonly string[]>): readonly Meeting[] {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const key = rowKey(row);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return [...groups.entries()].map(([key, group]) => {
    const first = group[0];
    const agenda = group.map((r) => String(r.SUB_NAME ?? "")).filter((s) => s.length > 0);
    return {
      회의록ID: first.CONF_ID ?? null,
      회의명: first.TITLE ?? null,
      위원회: first.COMM_NAME ?? first.CLASS_NAME ?? null,
      회의일: first.CONF_DATE ?? null,
      안건수: agenda.length,
      안건: agenda.slice(0, MAX_AGENDA_PER_MEETING),
      회의록URL: first.PDF_LINK_URL ?? first.CONF_LINK_URL ?? null,
      영상URL: first.VOD_LINK_URL ?? null,
      ...(matched ? { 검색어일치: matched.get(key) ?? [] } : {}),
    };
  });
}

export interface AgendaCollection {
  readonly period: MeetingPeriod;
  readonly ages: readonly number[];
  /** 기간 안의 회의 전부 (쪽으로 나누기 전) */
  readonly meetings: readonly Meeting[];
  /** 안건 행을 상한 때문에 다 받지 못했을 때만 */
  readonly agendaRows?: { readonly total: number; readonly returned: number };
  /** 조회에 실패한 구간(날짜 접두)과 사유. 일부만 실패했을 때만 */
  readonly failed?: Readonly<Record<string, string>>;
}

interface AgendaQuery {
  readonly confDate: string;
  readonly age: number;
  /** 검색어를 어디에 맞추는 조회인지 */
  readonly match?: string;
  readonly filter: Readonly<Record<string, string>>;
}

/**
 * 검색어는 안건명과 회의명 양쪽에서 찾는다. 서버는 한 조회에서 하나만 맞추므로 두 번 조회해 합친다.
 * (안건명만 보내면 "조세소위원회"처럼 회의 이름으로 찾는 검색이 0건이 된다.)
 * 본회의는 회의명이 모두 같아 안건만 찾는다.
 */
function buildQueries(period: MeetingPeriod, params: AgendaParams, plenary: boolean): readonly AgendaQuery[] {
  const keyword = params.keyword?.trim();
  const committee: Readonly<Record<string, string>> = !plenary && params.committee ? { COMM_NAME: params.committee } : {};
  const filters: readonly { readonly match?: string; readonly filter: Readonly<Record<string, string>> }[] = !keyword
    ? [{ filter: committee }]
    : [
        { match: MATCH_AGENDA, filter: { ...committee, SUB_NAME: keyword } },
        ...(plenary ? [] : [{ match: MATCH_NAME, filter: { COMM_NAME: keyword } }]),
      ];
  return agendaQueries(period.confDates, params.age).flatMap((q) => filters.map((f) => ({ ...q, ...f })));
}

const queryLabel = (q: AgendaQuery): string =>
  `meetings.${q.confDate}(제${String(q.age)}대)${q.match === MATCH_NAME ? `:${MATCH_NAME}` : ""}`;

/** 회의마다 검색어가 맞은 곳을 모은다. */
function matchedBy(queries: readonly AgendaQuery[], results: readonly (FetchAllResult | undefined)[]): Map<string, readonly string[]> {
  const matched = new Map<string, readonly string[]>();
  results.forEach((result, i) => {
    const match = queries[i].match;
    if (!result || !match) return;
    for (const row of result.rows) {
      const key = rowKey(row);
      const seen = matched.get(key) ?? [];
      if (!seen.includes(match)) matched.set(key, [MATCH_NAME, MATCH_AGENDA].filter((m) => m === match || seen.includes(m)));
    }
  });
  return matched;
}

/** 기간 안의 회의를 모두 모은다. 쪽 나누기와 안내는 호출한 쪽이 한다. */
export async function collectAgendaMeetings(
  api: ApiClient,
  params: AgendaParams,
  period: MeetingPeriod,
  meetingType: string | undefined = params.meeting_type,
): Promise<AgendaCollection> {
  const plenary = meetingType === "본회의";
  const apiCode = plenary ? API_CODES.MEETING_PLENARY : API_CODES.MEETING_COMMITTEE;
  const queries = buildQueries(period, params, plenary);
  // 안건 행을 끝까지 받아야 회의별 안건 수가 맞다 (하루에 1,000건을 넘는 날도 있다)
  const settled = await Promise.allSettled(
    queries.map((q) =>
      fetchAllRows(api, apiCode, { DAE_NUM: q.age, CONF_DATE: q.confDate, ...q.filter },
        q.confDate.length === 4 ? MAX_YEAR_AGENDA_ROWS : MAX_AGENDA_ROWS)),
  );
  // 여러 구간으로 나눠 조회하므로 한 구간의 실패로 전부를 버리지 않는다. 받은 구간은 싣고 실패한 구간을 밝힌다.
  const results = settled.map((r) => (r.status === "fulfilled" ? r.value : undefined));
  const received = results.filter((r): r is FetchAllResult => r !== undefined);
  const failed = Object.fromEntries(settled.flatMap((r, i) =>
    (r.status === "rejected" ? [[queryLabel(queries[i]), reason(r.reason)]] : [])));
  const firstFailure = settled.find((r): r is PromiseRejectedResult => r.status === "rejected");
  if (received.length === 0 && firstFailure) throw firstFailure.reason;

  const committee = !plenary ? params.committee : undefined;
  // 회의명 일치 조회는 COMM_NAME에 검색어를 실어 위원회 조건을 서버에 줄 수 없다. 받은 뒤에 한 번 더 거른다.
  const kept = (result: FetchAllResult | undefined): readonly Row[] =>
    (result?.rows ?? []).filter((r) => !committee || contains(r.COMM_NAME, committee));
  // 회의명으로 찾은 회의는 안건 전체가 왔다. 같은 회의가 안건 일치 조회에도 있으면 그 행은 겹치므로 쓰지 않는다.
  const byName = new Set(results.flatMap((r, i) => (queries[i].match === MATCH_NAME ? kept(r).map(rowKey) : [])));
  const rows = results.flatMap((r, i) =>
    (queries[i].match === MATCH_NAME ? kept(r) : kept(r).filter((row) => !byName.has(rowKey(row)))));
  const keyword = params.keyword?.trim();
  const meetings = groupByMeeting(rows, keyword ? matchedBy(queries, results) : undefined);
  return {
    period,
    ages: [...new Set(queries.map((q) => q.age))],
    // 서버는 접두 일치만 하므로 기간은 받은 뒤에 한 번 더 거른다 (finishMeetingList)
    meetings: finishMeetingList(meetings, effectiveRange(period), 1, Number.MAX_SAFE_INTEGER).all,
    ...(received.some((r) => !r.complete)
      ? { agendaRows: { total: received.reduce((sum, r) => sum + r.totalCount, 0), returned: received.reduce((sum, r) => sum + r.rows.length, 0) } }
      : {}),
    ...(Object.keys(failed).length > 0 ? { failed } : {}),
  };
}

/** 한 번에 볼 수 있는 햇수를 넘은 기간: 어디까지 봤는지와 이어 받을 인자 */
function periodContinuation(period: MeetingPeriod, params: AgendaParams): Record<string, unknown> {
  const { from, to, requestedTo } = period;
  if (!from || !to || !requestedTo) return {};
  const resumeFrom = `${String(Number(to.slice(0, 4)) + 1)}-01-01`;
  const requestedYears = Number(requestedTo.slice(0, 4)) - Number(from.slice(0, 4)) + 1;
  return {
    requested_period: `${from}~${requestedTo}`,
    period_coverage: { total: requestedYears, returned: MAX_YEARLY_QUERIES },
    next_args: {
      type: "meeting",
      ...(params.meeting_type ? { meeting_type: params.meeting_type } : {}),
      ...(params.keyword ? { keyword: params.keyword } : {}),
      ...(params.committee ? { committee: params.committee } : {}),
      ...(params.age !== undefined ? { age: params.age } : {}),
      ...(params.page_size !== undefined ? { page_size: params.page_size } : {}),
      date_from: resumeFrom,
      date_to: requestedTo,
    },
    notice: `요청한 기간(${from}~${requestedTo}) 중 ${from}~${to}만 조회했습니다(한 번에 ${String(MAX_YEARLY_QUERIES)}개 연도까지). 이 응답의 회의는 모두 ${to} 이전이고, 나머지는 next_args(date_from=${resumeFrom})로 이어 조회하세요.`,
  };
}

/** 회의 묶음의 공통 안내와 범위 표시 (본회의·위원회 목록과 소위원회 병합이 함께 쓴다) */
export function agendaMeta(collected: AgendaCollection, params: AgendaParams): Record<string, unknown> {
  const { period, ages, agendaRows, failed } = collected;
  const { notice: clipped, period_coverage: periodCoverage, ...continuation } = periodContinuation(period, params);
  const notices = [
    ...(clipped ? [String(clipped)] : []),
    ...(agendaRows
      ? [`안건 ${String(agendaRows.total)}건 중 ${String(agendaRows.returned)}건만 받아 묶었습니다. 빠진 회의가 있을 수 있고 회의별 안건수도 일부만 센 값일 수 있습니다. date_from을 일 단위로 좁히거나 committee를 지정하세요.`]
      : []),
    ...(ages.length > 1
      ? [`조회 기간이 국회 임기 경계에 걸쳐 제${ages.join("·")}대를 함께 조회했습니다.`]
      : []),
    ...(failed
      ? [`일부 구간의 조회가 실패했습니다(section_errors 참고). 그 구간의 회의는 결과에 없으니, 기간을 좁혀 다시 조회하세요.`]
      : []),
  ];
  const coverage = {
    ...(agendaRows ? { agenda_rows: agendaRows } : {}),
    ...(periodCoverage ? { period_years: periodCoverage } : {}),
  };
  return {
    period: period.from && period.to ? `${period.from}~${period.to}` : period.confDates[0],
    ...(ages.length === 1 ? { age: ages[0] } : { ages }),
    ...continuation,
    ...(Object.keys(coverage).length > 0 ? { coverage } : {}),
    ...(notices.length > 0 ? { notice: notices.join(" ") } : {}),
    ...(failed ? { section_errors: failed } : {}),
  };
}

export async function handleAgendaMeetings(
  api: ApiClient,
  params: AgendaParams & { readonly date_from?: string; readonly date_to?: string },
  pageSize: number,
): Promise<Record<string, unknown>> {
  const period = meetingPeriod(params);
  const collected = await collectAgendaMeetings(api, params, period);
  const { total, items } = finishMeetingList(collected.meetings, effectiveRange(period), params.page ?? 1, pageSize);
  return { ...agendaMeta(collected, params), total, items };
}
