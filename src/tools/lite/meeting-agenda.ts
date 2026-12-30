/**
 * 본회의·위원회 회의 목록 (안건 단위로 오는 행을 회의 단위로 묶는다)
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { invalidParameter } from "../../api/errors.js";
import { mcpLogger } from "../../api/mcp-logger.js";
import { type FetchAllResult } from "../shared/fetch-all.js";
import { collectByPrefix, type Collected } from "./meeting-collect.js";
import { todayKst } from "./session-schedule.js";
import { contains, finishMeetingList, reason, type Meeting, type Row } from "./meeting-list.js";
import {
  agendaQueries, daysIn, effectiveRange, MAX_YEARLY_QUERIES, meetingPeriod, nextDay, prevDay, type DateRange, type MeetingPeriod,
} from "./meeting-period.js";

/** 회의 1건에 보여 줄 안건 수 */
const MAX_AGENDA_PER_MEETING = 8;
/** 같은 조건의 다음 쪽이 안건 행을 다시 받아 묶지 않도록, 묶은 결과를 잠깐 둔다 (초) */
const COLLECTION_TTL_SECONDS = 120;
/**
 * 끝난 지 오래된 기간의 수집 결과를 두는 시간. 지난 해의 회의 목록은 더 바뀌지 않는데 2분 뒤에 버리면,
 * 같은 해를 다시 물을 때마다 수 초짜리 첫 조회를 되풀이한다(원자료 쪽은 커서 캐시에 남지 않는다).
 */
const CLOSED_PERIOD_TTL_SECONDS = 6 * 3600;
/** 회의록·부록이 뒤늦게 올라오는 기간. 종료일이 이보다 더 지났으면 끝난 기간으로 본다. */
const CLOSED_AFTER_DAYS = 90;

/**
 * 보관 시간이 지난 수집 결과를 "우선 주고 뒤에서 새로 받는" 한도. 한 해의 수집은 수 초가 걸리는데,
 * 2분이 지났다고 호출자를 그만큼 기다리게 할 까닭이 없다(다른 도구의 조회 결과도 1시간까지 캐시에서 나온다).
 * 한도를 넘은 결과는 쓰지 않고 새로 받는다. 응답의 collection.collected_at으로 언제 받은 것인지 알 수 있다.
 */
const MAX_STALE_SECONDS = 3600;
const MAX_STALE_CLOSED_SECONDS = 24 * 3600;

/** 수집 결과를 캐시에 둘 시간: 끝난 지 오래된 기간은 길게, 아직 바뀔 수 있는 기간은 짧게 */
export function collectionTtl(rangeTo: string, today: string = todayKst()): number {
  const days = (Date.parse(today) - Date.parse(rangeTo)) / 86_400_000;
  return Number.isFinite(days) && days > CLOSED_AFTER_DAYS ? CLOSED_PERIOD_TTL_SECONDS : COLLECTION_TTL_SECONDS;
}

const MATCH_NAME = "회의명";
const MATCH_AGENDA = "안건";

export interface AgendaParams {
  readonly meeting_type?: string;
  readonly keyword?: string;
  readonly committee?: string;
  readonly age?: number;
  readonly page?: number;
  readonly page_size?: number;
  /** 이어 받는 목록의 수집 시각 (응답의 next_args가 준 값) */
  readonly snapshot?: string;
}

const rowKey = (r: Row): string => String(r.CONF_ID ?? r.CONFER_NUM ?? r.TITLE);
const agendaNames = (rows: readonly Row[]): readonly string[] =>
  rows.map((r) => String(r.SUB_NAME ?? "")).filter((s) => s.length > 0);

function groupRows(rows: readonly Row[]): ReadonlyMap<string, readonly Row[]> {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const key = rowKey(row);
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  return groups;
}

function baseFields(first: Row): Meeting {
  return {
    회의록ID: first.CONF_ID ?? null,
    회의명: first.TITLE ?? null,
    위원회: first.COMM_NAME ?? first.CLASS_NAME ?? null,
    회의일: first.CONF_DATE ?? null,
  };
}

const links = (first: Row): Meeting => ({
  회의록URL: first.PDF_LINK_URL ?? first.CONF_LINK_URL ?? null,
  영상URL: first.VOD_LINK_URL ?? null,
});

/** 검색어 없이 받은 행: 회의의 안건 전부다. */
function groupByMeeting(rows: readonly Row[]): readonly Meeting[] {
  return [...groupRows(rows).values()].map((group) => {
    const agenda = agendaNames(group);
    return {
      ...baseFields(group[0]),
      안건수: agenda.length,
      전체안건수: agenda.length,
      안건: agenda.slice(0, MAX_AGENDA_PER_MEETING),
      ...links(group[0]),
    };
  });
}

interface KeywordRows {
  /** 회의명에 검색어가 맞아 받은 행: 그 회의의 안건 전부 */
  readonly byName: readonly Row[];
  /** 안건명에 검색어가 맞아 받은 행: 맞은 안건만 */
  readonly byAgenda: readonly Row[];
  /** 안건명 조회가 하나라도 실패했으면, 회의명으로 찾은 회의의 일치 안건은 받은 행에서 직접 센다 */
  readonly agendaFailed: boolean;
  readonly keyword: string;
}

/**
 * 검색어로 찾은 회의. 숫자 둘은 뜻이 다르므로 이름을 나눈다:
 * 일치안건수는 검색어에 맞은 안건, 전체안건수는 회의의 안건 전부다.
 * 안건명으로만 찾은 회의는 맞은 안건만 받았으므로 전체안건수를 알 수 없다(null).
 */
function groupByKeyword({ byName, byAgenda, agendaFailed, keyword }: KeywordRows): readonly Meeting[] {
  const full = groupRows(byName);
  const matched = groupRows(byAgenda);
  return [...new Set([...full.keys(), ...matched.keys()])].map((key) => {
    const all = full.get(key);
    const hits = matched.get(key)
      ?? (agendaFailed ? (all ?? []).filter((r) => contains(r.SUB_NAME, keyword)) : []);
    const hitNames = agendaNames(hits);
    const first = (all ?? hits)[0];
    return {
      ...baseFields(first),
      일치안건수: hitNames.length,
      전체안건수: all ? agendaNames(all).length : null,
      일치안건: hitNames.slice(0, MAX_AGENDA_PER_MEETING),
      ...(all ? { 안건: agendaNames(all).slice(0, MAX_AGENDA_PER_MEETING) } : {}),
      ...links(first),
      검색어일치: [...(all ? [MATCH_NAME] : []), ...(hitNames.length > 0 ? [MATCH_AGENDA] : [])],
    };
  });
}

/**
 * 수집 결과를 정하는 입력의 전부. 수집기는 이것만 받고, 재사용 키도 이것으로 만든다
 * (수집기가 볼 수 있는 값과 키에 든 값이 늘 같다. 키에 빠진 조건으로 결과가 달라질 수 없다).
 * 요청마다 달라지는 값(원래 요청한 종료일, 쪽 번호, 쪽 크기)은 여기에 넣지 않는다.
 */
interface CollectionScope {
  readonly plenary: boolean;
  readonly confDates: readonly string[];
  readonly range: DateRange;
  readonly age?: number;
  readonly committee?: string;
  readonly keyword?: string;
}

/** 재사용할 수 있는 수집 결과. 요청에 따라 달라지는 기간 안내는 담지 않는다. */
interface RawCollection {
  readonly ages: readonly number[];
  /** 기간 안의 회의 전부 (쪽으로 나누기 전) */
  readonly meetings: readonly Meeting[];
  /** 안건 행을 상한 때문에 다 받지 못했을 때만 */
  readonly agendaRows?: { readonly total: number; readonly returned: number };
  /** 조회에 실패한 구간(날짜 접두)과 사유. 일부만 실패했을 때만 */
  readonly failed?: Readonly<Record<string, string>>;
  /** 검색어로 찾았고, 전체안건수를 확인하지 못한 회의가 있다 */
  readonly partialCounts?: boolean;
  /** 행 예산 때문에 받지 않은 첫날. 다 받았으면 없다 */
  readonly resumeFrom?: string;
  /** 이 결과를 만드느라 상위 API에 보낸 요청 수와 받은 안건 행 수 (진단용) */
  readonly requests: number;
  readonly rows: number;
  /** 수집을 마친 시각 (ms) */
  readonly collectedAt: number;
}

/** 이 응답이 수집 결과를 어떻게 얻었는지: 새로 받음, 보관 시간 안의 캐시, 보관 시간이 지난 캐시(뒤에서 새로 받는 중) */
export type CacheUse = "miss" | "hit" | "stale";

export interface AgendaCollection extends RawCollection {
  /** 실제로 조회한 기간 (한 번에 받을 수 있는 만큼으로 줄었을 수 있다). 늘 현재 요청에서 다시 만든다 */
  readonly period: MeetingPeriod;
  readonly cacheUse: CacheUse;
  /** 이 목록을 다음 쪽에서도 그대로 쓸 수 있으면 그 표시(수집 시각). 보관하지 못한 목록에는 없다 */
  readonly snapshot?: string;
}

/** 쪽을 넘기는 동안 같은 목록을 쓰도록 붙들어 두는 시간. 쓸 때마다 다시 늘어난다 */
const PIN_SECONDS = 30 * 60;

const staleSnapshots = new WeakSet<object>();

/** 이어 받던 목록이 더는 없다: 처음부터 다시 받아야 한다 */
function staleSnapshot(snapshot: string): Error {
  const error = invalidParameter(
    `이어 받던 회의 목록(snapshot ${snapshot})이 더는 없습니다. 그 사이 목록이 새로 수집됐거나 보관 시간이 지났습니다. `
    + "snapshot과 page를 빼고 같은 조건으로 1쪽부터 다시 받으세요. 순서가 달라졌을 수 있으니 이미 받은 쪽과 합치지 마세요.",
  );
  staleSnapshots.add(error);
  return error;
}

export function isStaleSnapshot(error: unknown): boolean {
  return typeof error === "object" && error !== null && staleSnapshots.has(error);
}

const snapshotOf = (raw: RawCollection): string => new Date(raw.collectedAt).toISOString();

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
function buildQueries(confDates: readonly string[], scope: CollectionScope): readonly AgendaQuery[] {
  const { keyword, plenary } = scope;
  const committee: Readonly<Record<string, string>> = scope.committee ? { COMM_NAME: scope.committee } : {};
  const filters: readonly { readonly match?: string; readonly filter: Readonly<Record<string, string>> }[] = !keyword
    ? [{ filter: committee }]
    : [
        { match: MATCH_AGENDA, filter: { ...committee, SUB_NAME: keyword } },
        ...(plenary ? [] : [{ match: MATCH_NAME, filter: { COMM_NAME: keyword } }]),
      ];
  return agendaQueries(confDates, scope.age).flatMap((q) => filters.map((f) => ({ ...q, ...f })));
}

const queryLabel = (q: AgendaQuery): string =>
  `meetings.${q.confDate}(제${String(q.age)}대)${q.match === MATCH_NAME ? `:${MATCH_NAME}` : ""}`;

/** 행 예산 때문에 뒤 구간을 받지 않았으면 조회 기간을 받은 데까지로 줄인다. */
function clipped(period: MeetingPeriod, resumeFrom: string | undefined): MeetingPeriod {
  if (!resumeFrom) return period;
  const range = effectiveRange(period);
  return { ...period, from: range.from, to: prevDay(resumeFrom), requestedTo: period.requestedTo ?? range.to, cut: "rows" };
}

function toMeetings(collected: readonly Collected<AgendaQuery>[], scope: CollectionScope): readonly Meeting[] {
  const { committee, keyword } = scope;
  // 회의명 일치 조회는 COMM_NAME에 검색어를 실어 위원회 조건을 서버에 줄 수 없다. 받은 뒤에 한 번 더 거른다.
  const rowsOf = (match: string | undefined): readonly Row[] =>
    collected.filter((c) => c.query.match === match).flatMap((c) => c.result?.rows ?? [])
      .filter((r) => !committee || contains(r.COMM_NAME, committee));
  if (!keyword) return groupByMeeting(rowsOf(undefined));
  return groupByKeyword({
    byName: rowsOf(MATCH_NAME),
    byAgenda: rowsOf(MATCH_AGENDA),
    agendaFailed: collected.some((c) => c.query.match === MATCH_AGENDA && !c.result),
    keyword,
  });
}

/** 기간 안의 회의를 모두 모은다. 쪽 나누기와 안내는 호출한 쪽이 한다. */
async function collectFresh(api: ApiClient, scope: CollectionScope): Promise<RawCollection> {
  const { collected, resumeFrom, requests } = await collectByPrefix<AgendaQuery>({
    api,
    apiCode: scope.plenary ? API_CODES.MEETING_PLENARY : API_CODES.MEETING_COMMITTEE,
    prefixes: scope.confDates,
    range: scope.range,
    queriesFor: (prefix) => buildQueries([prefix], scope),
    paramsOf: (q) => ({ DAE_NUM: q.age, CONF_DATE: q.confDate, ...q.filter }),
  });
  // 여러 구간으로 나눠 조회하므로 한 구간의 실패로 전부를 버리지 않는다. 받은 구간은 싣고 실패한 구간을 밝힌다.
  const received = collected.flatMap((c) => (c.result ? [c.result] : []));
  const failures = collected.filter((c) => !c.result);
  if (received.length === 0 && failures.length > 0) throw failures[0].error;
  const failed = Object.fromEntries(failures.map((c) => [queryLabel(c.query), reason(c.error)]));

  const receivedRange = resumeFrom ? { from: scope.range.from, to: prevDay(resumeFrom) } : scope.range;
  // 서버는 접두 일치만 하므로 기간은 받은 뒤에 한 번 더 거른다 (finishMeetingList)
  const meetings = finishMeetingList(toMeetings(collected, scope), receivedRange, 1, Number.MAX_SAFE_INTEGER).all;
  return {
    ...(resumeFrom ? { resumeFrom } : {}),
    requests,
    collectedAt: Date.now(),
    rows: received.reduce((sum, r) => sum + r.rows.length, 0),
    ages: [...new Set(collected.map((c) => c.query.age))],
    meetings,
    ...(received.some((r) => !r.complete) ? { agendaRows: rowCoverage(received) } : {}),
    ...(Object.keys(failed).length > 0 ? { failed } : {}),
    ...(meetings.some((m) => m["전체안건수"] === null) ? { partialCounts: true } : {}),
  };
}

function rowCoverage(received: readonly FetchAllResult[]): { readonly total: number; readonly returned: number } {
  return {
    total: received.reduce((sum, r) => sum + r.totalCount, 0),
    returned: received.reduce((sum, r) => sum + r.rows.length, 0),
  };
}

/**
 * 기간 안의 회의를 모은다. 다 받은 결과는 잠깐 두었다가 같은 조건의 다음 쪽에 다시 쓴다
 * (한 해의 안건은 2만 행을 넘어, 쪽마다 다시 받아 묶으면 쪽마다 같은 시간이 든다).
 * 일부만 받았거나 실패가 섞인 결과는 두지 않는다 (그 사실을 다음 응답이 다시 알려야 한다).
 *
 * 두는 것은 수집 결과뿐이다. 조회 기간과 이어 받기 안내는 늘 지금 요청에서 다시 만든다
 * (앞의 4년이 같은 두 요청이 수집 결과는 함께 쓰되, 종료일이 다르면 안내는 달라야 한다).
 */
export async function collectAgendaMeetings(
  api: ApiClient,
  params: AgendaParams,
  period: MeetingPeriod,
  meetingType: string | undefined = params.meeting_type,
): Promise<AgendaCollection> {
  const plenary = meetingType === "본회의";
  const scope: CollectionScope = {
    plenary,
    confDates: period.confDates,
    range: effectiveRange(period),
    ...(params.age !== undefined ? { age: params.age } : {}),
    // 본회의에서는 committee를 읽지 않는다 (읽으면 쓰지도 않은 조건이 ignored_filters에서 빠진다)
    ...(!plenary && params.committee ? { committee: params.committee } : {}),
    ...(params.keyword?.trim() ? { keyword: params.keyword.trim() } : {}),
  };
  const key = `meetings:${JSON.stringify(scope)}`;
  const cache = api.keyless ? undefined : (api.cache as ApiClient["cache"] | undefined);
  const ttl = collectionTtl(scope.range.to);
  // 보관 시간이 지난 결과는 우선 쓰고 뒤에서 새로 받는다. 일부만 받은 새 결과로 온전한 옛 결과를 덮지 않는다.
  const refresh = (): Promise<RawCollection> => collectOnce(api, scope, key, cache).then((raw) => {
    if (raw.agendaRows || raw.failed) throw new Error("일부만 받은 수집 결과는 보관하지 않는다");
    return raw;
  });
  const pinKey = (snapshot: string): string => `${key}@${snapshot}`;
  // 쪽으로 나눠 받는 동안에는 한 시점의 목록만 쓴다. 중간에 목록이 새로 수집되면 쪽 번호가 다른 회의를 가리켜
  // 앞쪽 회의가 다시 나오고 새 회의가 빠진다(총수가 같아도). 그 목록이 없으면 이어 주지 않고 처음부터 받게 한다.
  const pinned = (raw: RawCollection, cacheUse: CacheUse): AgendaCollection => {
    const snapshot = snapshotOf(raw);
    const complete = !raw.agendaRows && !raw.failed;
    if (complete) cache?.set(pinKey(snapshot), raw, PIN_SECONDS);
    const held = complete && cache?.get<RawCollection>(pinKey(snapshot)) !== undefined;
    return { ...raw, period: clipped(period, raw.resumeFrom), cacheUse, ...(held ? { snapshot } : {}) };
  };
  const wanted = api.keyless ? undefined : params.snapshot?.trim();
  if (wanted) {
    const current = cache?.get<RawCollection>(key);
    const same = cache?.get<RawCollection>(pinKey(wanted)) ?? (current && snapshotOf(current) === wanted ? current : undefined);
    if (!same) throw staleSnapshot(wanted);
    return pinned(same, "hit");
  }
  const kept = cache?.getOrRevalidate<RawCollection>(key, refresh, ttl);
  const age = kept ? (Date.now() - kept.collectedAt) / 1000 : 0;
  const maxStale = ttl === COLLECTION_TTL_SECONDS ? MAX_STALE_SECONDS : MAX_STALE_CLOSED_SECONDS;
  const usable = kept && age <= maxStale ? kept : undefined;
  const raw = usable ?? await collectOnce(api, scope, key, cache);
  return pinned(raw, !usable ? "miss" : age > ttl ? "stale" : "hit");
}

/**
 * 지금 수집 중인 조건. 같은 조건의 요청이 겹치면 한 번만 수집하고 결과를 함께 쓴다.
 * 함께 쓰는 범위는 "같은 캐시 + 같은 인증키"다: HTTP 서버는 세션마다 API 클라이언트가 따로 있어도
 * 캐시는 하나이므로, 같은 키를 쓰는 서로 다른 접속의 첫 동시 요청도 한 번만 수집한다.
 * 키가 다르면 합치지 않는다(다른 접속의 키 문제로 실패한 수집을 넘겨받지 않도록). 캐시가 없으면(체험 모드) 클라이언트별이다.
 */
const inFlight = new WeakMap<object, Map<string, Promise<RawCollection>>>();

/**
 * 한 해의 수집은 수 초가 걸린다. 그 사이에 같은 조건의 요청(다음 쪽, 다른 세션)이 오면
 * 각자 다시 수집하지 않고 진행 중인 수집을 기다린다.
 */
function collectOnce(api: ApiClient, scope: CollectionScope, key: string, cache: ApiClient["cache"] | undefined): Promise<RawCollection> {
  const owner: object = cache ?? api;
  const pending = inFlight.get(owner) ?? new Map<string, Promise<RawCollection>>();
  inFlight.set(owner, pending);
  const pendingKey = `${String((api as { credentialScope?: string }).credentialScope ?? "")}:${key}`;
  const running = pending.get(pendingKey);
  if (running) return running;
  const started = Date.now();
  const fresh = collectFresh(api, scope)
    .then((raw) => {
      if (!raw.agendaRows && !raw.failed) cache?.set(key, raw, collectionTtl(scope.range.to));
      // 느린 첫 조회의 원인을 가릴 수 있게 남긴다 (상위 API를 얼마나 불렀고 얼마나 걸렸는지)
      mcpLogger.log("debug", "meeting-collect", `${scope.range.from}~${scope.range.to} 회의 ${String(raw.meetings.length)}건, 상위 요청 ${String(raw.requests)}회, 안건 ${String(raw.rows)}행, ${String(Date.now() - started)}ms`);
      return raw;
    })
    .finally(() => pending.delete(pendingKey));
  pending.set(pendingKey, fresh);
  return fresh;
}

/** 요청한 기간을 한 번에 다 보지 못했을 때: 어디까지 봤는지와 이어 받을 인자 */
function periodContinuation(period: MeetingPeriod, params: AgendaParams): Record<string, unknown> {
  const { from, to, requestedTo, cut } = period;
  if (!from || !to || !requestedTo) return {};
  const resumeFrom = nextDay(to);
  const limit = cut === "rows"
    ? "한 번에 받는 안건 행 한도까지"
    : `한 번에 ${String(MAX_YEARLY_QUERIES)}개 연도까지`;
  return {
    requested_period: `${from}~${requestedTo}`,
    period_days: { total: daysIn({ from, to: requestedTo }), returned: daysIn({ from, to }) },
    ...(cut === "rows"
      ? {}
      : { period_years: { total: Number(requestedTo.slice(0, 4)) - Number(from.slice(0, 4)) + 1, returned: MAX_YEARLY_QUERIES } }),
    next_period_args: {
      type: "meeting",
      ...(params.meeting_type ? { meeting_type: params.meeting_type } : {}),
      ...(params.keyword ? { keyword: params.keyword } : {}),
      // 본회의는 committee를 쓰지 않는다. 읽으면 쓰지도 않은 조건이 ignored_filters에서 빠진다
      ...(params.meeting_type !== "본회의" && params.committee ? { committee: params.committee } : {}),
      ...(params.age !== undefined ? { age: params.age } : {}),
      ...(params.page_size !== undefined ? { page_size: params.page_size } : {}),
      date_from: resumeFrom,
      date_to: requestedTo,
    },
    notice: `요청한 기간(${from}~${requestedTo}) 중 ${from}~${to}만 조회했습니다(${limit}). 이 응답의 회의는 모두 ${to} 이전이고, 나머지 기간은 next_period_args(date_from=${resumeFrom})로 이어 조회하세요. 이 기간에 다음 쪽이 남아 있으면 그 쪽부터 받습니다(next_args는 늘 지금 실행할 한 단계입니다). 이어 받기 전에는 합계를 확정하지 마세요.`,
  };
}

/** 회의 묶음의 공통 안내와 범위 표시 (본회의·위원회 목록과 소위원회 병합이 함께 쓴다) */
export function agendaMeta(collected: AgendaCollection, params: AgendaParams): Record<string, unknown> {
  const { period, ages, agendaRows, failed, partialCounts, cacheUse, collectedAt, requests, rows, snapshot } = collected;
  const { notice: clipped, period_days: periodDays, period_years: periodYears, ...continuation } = periodContinuation(period, params);
  const notices = [
    ...(clipped ? [String(clipped)] : []),
    ...(agendaRows
      ? [`안건 ${String(agendaRows.total)}건 중 ${String(agendaRows.returned)}건만 받아 묶었습니다. 빠진 회의가 있을 수 있고 회의별 안건수도 일부만 센 값일 수 있습니다. date_from을 일 단위로 좁히거나 committee를 지정하세요.`]
      : []),
    ...(partialCounts
      ? [`일치안건수는 검색어에 맞은 안건 수, 전체안건수는 회의의 안건 전부입니다. 전체안건수가 null인 회의는 안건명으로만 찾아 전체 수를 확인하지 않았습니다. assembly_session(type="meeting", conf_id=회의록ID)의 coverage.agenda.total 또는 agenda 길이로 확인하세요.`]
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
    ...(periodDays ? { period_days: periodDays } : {}),
    ...(periodYears ? { period_years: periodYears } : {}),
  };
  return {
    period: period.from && period.to ? `${period.from}~${period.to}` : period.confDates[0],
    ...(ages.length === 1 ? { age: ages[0] } : { ages }),
    ...continuation,
    ...(Object.keys(coverage).length > 0 ? { coverage } : {}),
    ...(notices.length > 0 ? { notice: notices.join(" ") } : {}),
    ...(failed ? { section_errors: failed } : {}),
    // 느린 첫 조회와 캐시 응답을 가르고, 자료가 언제 것인지 알 수 있게 한다
    // snapshot은 다음 쪽이 이 목록을 그대로 쓰게 하는 표시다 (봉투가 next_page_args에 옮겨 싣는다)
    collection: { cache: cacheUse, collected_at: new Date(collectedAt).toISOString(), ...(snapshot ? { snapshot } : {}), upstream_requests: requests, agenda_rows: rows },
  };
}

export async function handleAgendaMeetings(
  api: ApiClient,
  params: AgendaParams & { readonly date_from?: string; readonly date_to?: string },
  pageSize: number,
): Promise<Record<string, unknown>> {
  const collected = await collectAgendaMeetings(api, params, meetingPeriod(params));
  const { total, items } = finishMeetingList(collected.meetings, effectiveRange(collected.period), params.page ?? 1, pageSize);
  return { ...agendaMeta(collected, params), total, items };
}
