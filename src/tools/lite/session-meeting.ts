/**
 * assembly_session — 회의록(meeting) 모드
 *
 * - conf_id 지정: 회의록 1건 상세 (기본정보·안건·의안·부록)
 * - 본회의/위원회: 안건 단위로 오는 행을 회의 단위로 묶어 반환
 * - 그 외 종류(국정감사·공청회 등): 회의록 목록
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { invalidParameter } from "../../api/errors.js";
import { fetchAllRows, INCOMPLETE_NOTICE } from "../shared/fetch-all.js";
import { ageForDate, termStartYear } from "../shared/terms.js";
import { monthPrefixes, monthSpan, todayKst } from "./session-schedule.js";

type Row = Readonly<Record<string, unknown>>;

/** 안건 단위 행을 회의로 묶기 위해 한 번에 받는 행 수 */
const AGENDA_FETCH_SIZE = 500;
/** 회의 1건에 보여 줄 안건 수 */
const MAX_AGENDA_PER_MEETING = 8;
/** 부가 보고서 최대 건수 */
const MAX_REPORTS = 5;

/** ERACO(제N대)로 조회하는 회의록 목록 API */
const RECORD_LIST_APIS: Readonly<Record<string, string>> = {
  "국정감사": API_CODES.MEETING_AUDIT,
  "인사청문회": API_CODES.MEETING_CONFIRMATION,
  "공청회": API_CODES.MEETING_PUBLIC_HEARING,
  "소위원회": "VCONFSUBCCONFLIST",
  "예결위": "VCONFBUDGETCONFLIST",
  "특별위": "VCONFSPCCONFLIST",
  "국정조사": "VCONFPIPCONFLIST",
  "시정연설": "VCONFSNACONFLIST",
};

export interface MeetingParams {
  readonly meeting_type?: string;
  readonly keyword?: string;
  readonly committee?: string;
  readonly date_from?: string;
  readonly date_to?: string;
  readonly age?: number;
  readonly page?: number;
  readonly page_size?: number;
  readonly conf_id?: string;
  readonly include_explanations?: boolean;
}

interface Limits {
  readonly defaultPageSize: number;
  readonly maxPageSize: number;
}

function contains(value: unknown, needle: string): boolean {
  return String(value ?? "").toLowerCase().includes(needle.toLowerCase());
}

interface Section {
  readonly rows: readonly Row[];
  /** 상위 API가 알려 준 전체 건수 (이 쪽에 담긴 행 수가 아니다) */
  readonly total: number;
  readonly error?: string;
}

/** 부가 조회는 실패해도 전체를 막지 않되, 실패 사실은 남긴다. */
async function settle(promise: Promise<{ readonly rows: readonly Row[]; readonly totalCount?: number }>): Promise<Section> {
  return promise.then(
    (r) => ({ rows: r.rows, total: Math.max(r.totalCount ?? 0, r.rows.length) }),
    (err: unknown) => ({ rows: [], total: 0, error: err instanceof Error ? err.message : String(err) }),
  );
}

const NO_SECTION: Section = { rows: [], total: 0 };

/** 실패한 섹션만 모아 section_errors로 만든다. 없으면 빈 객체. */
function sectionErrors(sections: Readonly<Record<string, Section>>): Record<string, unknown> {
  const failed = Object.entries(sections).filter(([, s]) => s.error !== undefined).map(([name, s]) => [name, s.error]);
  return failed.length > 0 ? { section_errors: Object.fromEntries(failed) } : {};
}

// -- 상세 -------------------------------------------------------------------

/** 회의 1건의 하위 목록(의안·안건·부록)을 한 쪽에 받는 건수 */
const DETAIL_SECTION_SIZE = 100;

/** 하위 목록 원자료 API. 전체를 대조할 때 query_assembly로 직접 넘겨 볼 수 있게 안내에 쓴다. */
const DETAIL_SECTION_APIS = { bills: "VCONFBILLLIST", agenda: "VCONFBLLLIST", appendix: "VCONFATTAPPENDIXLIST" } as const;

interface SectionCoverage {
  readonly total: number;
  readonly returned: number;
  /** 이 쪽의 첫 행이 전체에서 몇 번째인지 (1부터) */
  readonly from: number;
}

/** 전체를 한 쪽에 다 담지 못한 하위 목록의 범위. 다 담았으면 싣지 않는다. */
function detailCoverage(
  sections: Readonly<Record<string, Section>>,
  page: number,
  size: number,
): Readonly<Record<string, SectionCoverage>> {
  const partial = Object.entries(sections)
    .filter(([, s]) => s.error === undefined && s.total > s.rows.length)
    .map(([name, s]) => [name, { total: s.total, returned: s.rows.length, from: (page - 1) * size + 1 }]);
  return Object.fromEntries(partial);
}

/** 회의의 대수와 다른 age를 주면 거절한다 (의안 상세와 같은 기준). */
function assertMeetingAge(row: Row, confId: string, given: number | undefined): void {
  const actual = Number(/\d+/.exec(String(row.ERACO ?? ""))?.[0]);
  if (given === undefined || !Number.isInteger(actual) || actual === given) return;
  throw invalidParameter(
    `age 값이 올바르지 않습니다: 회의록 ${confId}은 제${String(actual)}대 회의인데 age=${String(given)}을 주었습니다. conf_id로 조회할 때는 age를 빼세요.`,
  );
}

function detailNotice(
  confId: string,
  coverage: Readonly<Record<string, SectionCoverage>>,
  page: number,
  size: number,
): string | undefined {
  const names = Object.keys(coverage);
  if (names.length === 0) return undefined;
  const label: Readonly<Record<string, string>> = { bills: "의안", agenda: "안건", appendix: "부록" };
  const parts = names.map((n) => `${label[n] ?? n} ${String(coverage[n].total)}건 중 ${String(coverage[n].returned)}건`);
  const hasMore = names.some((n) => page * size < coverage[n].total);
  const apis = names.map((n) => DETAIL_SECTION_APIS[n as keyof typeof DETAIL_SECTION_APIS]).join("·");
  return [
    `이 회의의 하위 목록은 한 쪽에 ${String(size)}건씩 담습니다(이번 쪽: ${parts.join(", ")}, coverage 참고).`,
    hasMore
      ? `다음 쪽: assembly_session(type="meeting", conf_id="${confId}", page=${String(page + 1)}).`
      : "이 쪽이 마지막입니다.",
    `전체를 대조하려면 query_assembly(api_code="${apis}", params={"CONF_ID":"${confId}"})의 total과 모은 행 수를 비교하세요. 의안과 안건은 건수·순서가 달라 행 번호로 짝지으면 안 됩니다.`,
  ].join(" ");
}

async function handleDetail(api: ApiClient, confId: string, params: MeetingParams, maxPageSize: number): Promise<Record<string, unknown>> {
  const page = params.page ?? 1;
  const size = Math.min(params.page_size ?? DETAIL_SECTION_SIZE, maxPageSize);
  const byConf = { CONF_ID: confId, pIndex: page, pSize: size };
  const [detail, billSection, agendaSection, appendixSection] = await Promise.all([
    api.fetchOpenAssembly("VCONFDETAIL", { CONF_ID: confId }),
    settle(api.fetchOpenAssembly(DETAIL_SECTION_APIS.bills, byConf)),
    settle(api.fetchOpenAssembly(DETAIL_SECTION_APIS.agenda, byConf)),
    settle(api.fetchOpenAssembly(DETAIL_SECTION_APIS.appendix, byConf)),
  ]);

  const row = detail.rows[0];
  if (!row) return { total: 0, items: [], query: { conf_id: confId } };
  assertMeetingAge(row, confId, params.age);

  const sections = { bills: billSection, agenda: agendaSection, appendix: appendixSection };
  const coverage = detailCoverage(sections, page, size);
  const notice = detailNotice(confId, coverage, page, size);
  const appendix = appendixSection.rows;

  return {
    total: 1,
    detail: {
      회의록ID: row.CONF_ID ?? confId,
      회의종류: row.CONF_KND ?? null,
      위원회: row.CMIT_NM ?? null,
      소위원회: row.SB_CMIT_NM ?? null,
      대수: row.ERACO ?? null,
      회기: row.SESS ?? null,
      차수: row.DGR ?? null,
      회의일: row.CONF_DT ?? null,
      개의: String(row.BG_PTM ?? "").trim() || null,
      산회: String(row.ED_PTM ?? "").trim() || null,
      회의록URL: row.DOWN_URL ?? null,
    },
    agenda: agendaSection.rows.map((r) => r.BLL_NM),
    bills: billSection.rows.map((r) => ({ 의안ID: r.BILL_ID ?? null, 의안명: r.BILL_NM ?? null, 링크: r.LINK_URL ?? null })),
    ...(appendix.length > 0 ? { appendix } : {}),
    ...(Object.keys(coverage).length > 0 ? { coverage } : {}),
    ...(notice ? { notice } : {}),
    ...sectionErrors(sections),
  };
}

// -- 본회의·위원회 (안건 단위 → 회의 단위) ------------------------------------

function groupByMeeting(rows: readonly Row[]): readonly Record<string, unknown>[] {
  const keys = [...new Set(rows.map((r) => String(r.CONF_ID ?? r.CONFER_NUM ?? r.TITLE)))];
  return keys.map((key) => {
    const group = rows.filter((r) => String(r.CONF_ID ?? r.CONFER_NUM ?? r.TITLE) === key);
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
    };
  });
}

interface MeetingPeriod {
  /** 서버에 보내는 접두 일치 값들 (YYYY, YYYY-MM, YYYY-MM-DD) */
  readonly confDates: readonly string[];
  /** 일 단위 범위가 주어졌을 때만: 받은 뒤 거를 시작·종료일 */
  readonly from?: string;
  readonly to?: string;
}

const DAY_MS = 86_400_000;
/** 이 일수까지는 날짜별로 조회한다 (정확하고 잘리지 않는다) */
const MAX_DAILY_QUERIES = 14;
/** 이 개월 수까지는 월별로 조회한다 */
const MAX_MONTHLY_QUERIES = 6;

/** 두 날짜 사이의 일수(양 끝 포함). 계산만 한다. */
function daySpan(from: string, to: string): number {
  const days = Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS) + 1;
  return Number.isFinite(days) ? Math.max(days, 0) : 0;
}

function daysBetween(from: string, count: number): readonly string[] {
  const start = Date.parse(`${from}T00:00:00Z`);
  return Array.from({ length: count }, (_, i) => new Date(start + i * DAY_MS).toISOString().slice(0, 10));
}

/**
 * 회의 조회 기간을 정한다. CONF_DATE는 접두 일치라 범위를 직접 줄 수 없으므로,
 * 짧은 범위는 날짜별로, 긴 범위는 월별로 나눠 조회하고 일자로 다시 거른다.
 */
export function meetingPeriod(params: MeetingParams, today: string = todayKst()): MeetingPeriod {
  const from = params.date_from?.trim();
  const to = params.date_to?.trim();
  if (!from) {
    // 날짜가 없으면: 이전 대수를 줬으면 그 대수가 시작한 해, 아니면 올해
    const startYear = params.age !== undefined ? termStartYear(params.age) : undefined;
    return { confDates: [startYear !== undefined && params.age !== CURRENT_AGE ? String(startYear) : today.slice(0, 4)] };
  }
  const isDay = (value: string | undefined): value is string => value !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(value);
  if (!isDay(from) || !isDay(to) || from >= to) return { confDates: [from] };

  // 목록을 만들기 전에 일수·개월 수부터 계산한다 (아주 긴 기간으로 메모리를 쓰게 하지 못하도록)
  const dayCount = daySpan(from, to);
  if (dayCount <= MAX_DAILY_QUERIES) return { confDates: daysBetween(from, dayCount), from, to };
  return {
    confDates: monthSpan(from, to) <= MAX_MONTHLY_QUERIES
      ? monthPrefixes(from, to, MAX_MONTHLY_QUERIES)
      : [from.slice(0, 4)],
    from,
    to,
  };
}

async function handleAgendaMeetings(
  api: ApiClient,
  params: MeetingParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const plenary = params.meeting_type === "본회의";
  const { confDates, from, to } = meetingPeriod(params);
  // 대수를 주지 않으면 날짜가 속한 대수를 쓴다 (2018년 회의록은 20대)
  const age = params.age ?? ageForDate(confDates[0]) ?? CURRENT_AGE;
  const results = await Promise.all(
    confDates.map((confDate) =>
      api.fetchOpenAssembly(plenary ? API_CODES.MEETING_PLENARY : API_CODES.MEETING_COMMITTEE, {
        DAE_NUM: age,
        CONF_DATE: confDate,
        ...(params.keyword ? { SUB_NAME: params.keyword } : {}),
        ...(!plenary && params.committee ? { COMM_NAME: params.committee } : {}),
        pSize: AGENDA_FETCH_SIZE,
      }),
    ),
  );
  const rows = results.flatMap((r) => r.rows);
  const upstreamTotal = results.reduce((sum, r) => sum + r.totalCount, 0);

  // 서버는 접두 일치만 하므로 기간은 받은 뒤에 한 번 더 거른다
  const inRange = from && to
    ? rows.filter((r) => {
        const day = String(r.CONF_DATE ?? "").slice(0, 10);
        return day >= from && day <= to;
      })
    : rows;
  // 긴 범위는 시작 연도만 조회한다. 조회하지 않은 해가 있으면 조용히 빠뜨리지 않고 알린다.
  const yearOnly = from && to && confDates.length === 1 && confDates[0].length === 4 && !to.startsWith(confDates[0]);
  const notices = [
    ...(yearOnly
      ? [`기간이 ${String(MAX_MONTHLY_QUERIES)}개월을 넘어 ${confDates[0]}년 회의만 조회했습니다. 나머지 기간은 date_from·date_to를 나눠 다시 조회하세요.`]
      : []),
    ...(upstreamTotal > rows.length
      ? [`안건 ${String(upstreamTotal)}건 중 최근 ${String(rows.length)}건 범위의 회의만 묶었습니다. date_from을 월(YYYY-MM)이나 일 단위로 좁히면 더 정확합니다.`]
      : []),
  ];
  const meetings = groupByMeeting(inRange);
  const start = ((params.page ?? 1) - 1) * pageSize;
  return {
    period: from && to ? `${from}~${to}` : confDates[0],
    age,
    total: meetings.length,
    items: meetings.slice(start, start + pageSize),
    ...(notices.length > 0 ? { notice: notices.join(" ") } : {}),
  };
}

// -- 회의록 목록 (국정감사·공청회 등) ------------------------------------------

function formatRecordRow(row: Row): Record<string, unknown> {
  return {
    회의록ID: row.CONF_ID ?? null,
    회의종류: row.CONF_KND ?? null,
    위원회: row.CMIT_NM ?? null,
    ...(row.SB_CMIT_NM ? { 소위원회: row.SB_CMIT_NM } : {}),
    회기: row.SESS ?? null,
    차수: row.DGR ?? null,
    회의일: row.CONF_DT ?? null,
    회의록URL: row.DOWN_URL ?? null,
  };
}

async function fetchExtraReports(
  api: ApiClient,
  meetingType: string,
  eraco: string,
  includeExplanations: boolean,
): Promise<Record<string, unknown>> {
  const size = { pSize: MAX_REPORTS };
  const [audit, investigation, explanations] = await Promise.all([
    meetingType === "국정감사" ? settle(api.fetchOpenAssembly("AUDITREPORTRESULT", size)) : NO_SECTION,
    meetingType === "국정조사" ? settle(api.fetchOpenAssembly("INVESTREPORTRESULT", size)) : NO_SECTION,
    includeExplanations
      ? settle(api.fetchOpenAssembly("VCONFATTEXPLANLIST", { ERACO: eraco, ...size }))
      : NO_SECTION,
  ]);
  return {
    ...(audit.rows.length > 0 ? { audit_reports: audit.rows } : {}),
    ...(investigation.rows.length > 0 ? { investigation_reports: investigation.rows } : {}),
    ...(explanations.rows.length > 0 ? { explanations: explanations.rows } : {}),
    ...sectionErrors({ audit_reports: audit, investigation_reports: investigation, explanations }),
  };
}

async function handleRecordList(
  api: ApiClient,
  apiCode: string,
  params: MeetingParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const eraco = `제${params.age ?? CURRENT_AGE}대`;
  const filtering = Boolean(params.committee || params.keyword || params.date_from);
  const result = filtering
    ? await fetchAllRows(api, apiCode, { ERACO: eraco })
    : { ...(await api.fetchOpenAssembly(apiCode, { ERACO: eraco, pIndex: params.page ?? 1, pSize: pageSize })), complete: true };

  const rows = filtering
    ? result.rows
        .filter((r) => !params.committee || contains(r.CMIT_NM, params.committee) || contains(r.SB_CMIT_NM, params.committee))
        .filter((r) => !params.keyword || contains(r.CMIT_NM, params.keyword) || contains(r.SB_CMIT_NM, params.keyword))
        .filter((r) => !params.date_from || String(r.CONF_DT ?? "").startsWith(params.date_from.trim()))
    : result.rows;
  const start = filtering ? ((params.page ?? 1) - 1) * pageSize : 0;

  return {
    total: filtering ? rows.length : result.totalCount,
    items: rows.slice(start, start + pageSize).map(formatRecordRow),
    ...(result.complete ? {} : { notice: INCOMPLETE_NOTICE }),
    ...(await fetchExtraReports(api, params.meeting_type ?? "", eraco, params.include_explanations ?? false)),
  };
}

// -- 인사청문 요청안·토론회 -----------------------------------------------------

async function handleHearingRequests(
  api: ApiClient,
  params: MeetingParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const result = await api.fetchOpenAssembly("nrvsawtaauyihadij", {
    AGE: params.age ?? CURRENT_AGE,
    ...(params.keyword ? { APPOINT_NAME: params.keyword } : {}),
    pIndex: params.page ?? 1,
    pSize: pageSize,
  });
  return {
    total: result.totalCount,
    items: result.rows.map((r) => ({
      직위: r.APPOINT_GRADE ?? null,
      후보자: r.APPOINT_NAME ?? null,
      안건명: r.BILL_NAME ?? null,
      소관위원회: r.CURR_COMMITTEE ?? null,
      제출일: r.PROPOSE_DT ?? null,
      처리일: r.PROC_DT ?? null,
      결과: r.PROC_RESULT ?? null,
      의안ID: r.BILL_ID ?? null,
      링크: r.LINK_URL ?? null,
    })),
  };
}

async function handleSeminars(
  api: ApiClient,
  params: MeetingParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const result = await api.fetchOpenAssembly("nyioaasianxlkcqxs", {
    ...(params.keyword ? { ARTICLE_TITLE: params.keyword } : {}),
    pIndex: params.page ?? 1,
    pSize: pageSize,
  });
  return {
    total: result.totalCount,
    items: result.rows.map((r) => ({
      제목: r.ARTICLE_TITLE ?? null,
      주최: r.ETC_CHAR7 ?? null,
      일자: r.ETC_CHAR1 ?? null,
      시간: r.ETC_CHAR2 ?? null,
      장소: r.ETC_CHAR12 ?? null,
      링크: r.LINK_URL ?? null,
    })),
  };
}

export async function handleMeeting(
  api: ApiClient,
  params: MeetingParams,
  limits: Limits,
): Promise<Record<string, unknown>> {
  if (params.conf_id) return handleDetail(api, params.conf_id.trim(), params, limits.maxPageSize);

  const pageSize = Math.min(params.page_size ?? limits.defaultPageSize, limits.maxPageSize);
  const type = params.meeting_type ?? "위원회";
  if (type === "인사청문") return handleHearingRequests(api, params, pageSize);
  if (type === "토론회") return handleSeminars(api, params, pageSize);

  const listApi = RECORD_LIST_APIS[type];
  if (listApi) return handleRecordList(api, listApi, params, pageSize);
  return handleAgendaMeetings(api, params, pageSize);
}
