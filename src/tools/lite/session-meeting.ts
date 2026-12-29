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
import { agesInPeriod, termStartYear } from "../shared/terms.js";
import { monthPrefixes, monthSpan, todayKst } from "./session-schedule.js";
import { wasTruncated } from "../../api/request-context.js";

type Row = Readonly<Record<string, unknown>>;

/** 회의 1건에 보여 줄 안건 수 */
const MAX_AGENDA_PER_MEETING = 8;
/** 소위원회 대체 조회에서 살펴볼 회의 수 */
const MAX_FALLBACK_MEETINGS = 500;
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
  /** 이 쪽 뒤에 남은 건수. 0이면 마지막 쪽이다. */
  readonly remaining: number;
}

/** 전체를 한 쪽에 다 담지 못한 하위 목록의 범위. 다 담았으면 싣지 않는다. */
function detailCoverage(
  sections: Readonly<Record<string, Section>>,
  page: number,
  size: number,
): Readonly<Record<string, SectionCoverage>> {
  const partial = Object.entries(sections)
    .filter(([, s]) => s.error === undefined && s.total > s.rows.length)
    .map(([name, s]) => {
      const from = (page - 1) * size + 1;
      return [name, { total: s.total, returned: s.rows.length, from, remaining: Math.max(0, s.total - (from - 1) - s.rows.length) }];
    });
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

interface DetailNext {
  readonly notice?: string;
  /** 다음 쪽을 받을 때 그대로 쓸 인자. 마지막 쪽이거나 더 받을 수 없으면 없다. */
  readonly nextArgs?: Record<string, unknown>;
}

function detailNext(
  confId: string,
  coverage: Readonly<Record<string, SectionCoverage>>,
  page: number,
  size: number,
): DetailNext {
  const names = Object.keys(coverage);
  if (names.length === 0) return {};
  const label: Readonly<Record<string, string>> = { bills: "의안", agenda: "안건", appendix: "부록" };
  const parts = names.map((n) => `${label[n] ?? n} ${String(coverage[n].total)}건 중 ${String(coverage[n].returned)}건`);
  const hasMore = names.some((n) => page * size < coverage[n].total);
  // 쪽이 차지 않았는데 뒤가 남았다면 상위 API가 일부만 준 것이다(체험 모드 등). 다음 쪽을 불러도 받지 못한다.
  const capped = hasMore && (wasTruncated() || names.every((n) => coverage[n].returned < size));
  const nextArgs = hasMore && !capped
    ? { type: "meeting", conf_id: confId, page: page + 1, page_size: size }
    : undefined;
  const rawCalls = names
    .map((n) => `${label[n] ?? n}: query_assembly(api_code="${DETAIL_SECTION_APIS[n as keyof typeof DETAIL_SECTION_APIS]}", params={"CONF_ID":"${confId}"})`)
    .join(", ");
  const step = capped
    ? "상위 API가 한 쪽을 다 채우지 않고 일부만 주어(체험 모드 등) 다음 쪽으로 이어 받을 수 없습니다."
    : nextArgs
      // page_size를 빼면 기본값(100)으로 돌아가 중간 항목을 건너뛴다. 받은 크기를 그대로 적는다.
      ? `다음 쪽: assembly_session(type="meeting", conf_id="${confId}", page=${String(page + 1)}, page_size=${String(size)}). page_size를 바꾸면 항목을 건너뛰거나 겹칩니다.`
      : "이 쪽이 마지막입니다.";
  const notice = [
    `이 회의의 하위 목록은 한 쪽에 ${String(size)}건씩 담습니다(이번 쪽: ${parts.join(", ")}, coverage 참고).`,
    step,
    `전체를 대조하려면 목록마다 따로 조회해 total과 모은 행 수를 비교하세요 — ${rawCalls}. 의안과 안건은 건수·순서가 달라 행 번호로 짝지으면 안 됩니다.`,
  ].join(" ");
  return { notice, ...(nextArgs ? { nextArgs } : {}) };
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
  const { notice, nextArgs } = detailNext(confId, coverage, page, size);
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
    ...(nextArgs ? { next_args: nextArgs } : {}),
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
  assertDatePrefix("date_from", from);
  if (to === undefined || to === "") return { confDates: [from] };
  assertDatePrefix("date_to", to);
  // 연·월만 준 쪽은 그 기간의 첫날·마지막 날로 편다. 형식이 섞였다고 date_to를 버리지 않는다.
  return dayRange(periodEdge(from, "first"), periodEdge(to, "last"));
}

const DATE_PREFIX = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;

function assertDatePrefix(name: string, value: string): void {
  if (!DATE_PREFIX.test(value)) {
    throw invalidParameter(`${name}는 YYYY, YYYY-MM, YYYY-MM-DD 형식이어야 합니다: "${value}"`);
  }
}

/** 날짜 접두가 가리키는 기간의 첫날 또는 마지막 날 */
function periodEdge(prefix: string, edge: "first" | "last"): string {
  const [year, month, day] = prefix.split("-");
  if (day) return prefix;
  if (edge === "first") return `${year}-${month ?? "01"}-01`;
  const lastMonth = month ?? "12";
  const lastDay = new Date(Date.UTC(Number(year), Number(lastMonth), 0)).getUTCDate();
  return `${year}-${lastMonth}-${String(lastDay).padStart(2, "0")}`;
}

function dayRange(from: string, to: string): MeetingPeriod {
  if (from > to) throw invalidParameter(`date_from(${from})이 date_to(${to})보다 늦습니다.`);
  if (from === to) return { confDates: [from] };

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

/** 한 번의 조회에서 묶을 안건 행의 상한. 넘으면 일부만 묶었다고 알린다. */
const MAX_AGENDA_ROWS = 5000;

/**
 * 조회할 (날짜 접두, 대수) 쌍. 대수를 주지 않으면 날짜가 속한 대수를 쓰는데,
 * 기간이 임기 경계(5월 30일)에 걸치면 두 대수를 모두 조회한다.
 * 첫 날짜의 대수만 쓰면 새 국회의 회의가 통째로 빠진다.
 */
function agendaQueries(confDates: readonly string[], givenAge: number | undefined): readonly { readonly confDate: string; readonly age: number }[] {
  return confDates.flatMap((confDate) => {
    if (givenAge !== undefined) return [{ confDate, age: givenAge }];
    const ages = agesInPeriod(confDate);
    return (ages.length > 0 ? ages : [CURRENT_AGE]).map((age) => ({ confDate, age }));
  });
}

async function handleAgendaMeetings(
  api: ApiClient,
  params: MeetingParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const plenary = params.meeting_type === "본회의";
  const apiCode = plenary ? API_CODES.MEETING_PLENARY : API_CODES.MEETING_COMMITTEE;
  const { confDates, from, to } = meetingPeriod(params);
  const queries = agendaQueries(confDates, params.age);
  const ages = [...new Set(queries.map((q) => q.age))];
  // 안건 행을 끝까지 받아야 회의별 안건 수가 맞다 (하루에 1,000건을 넘는 날도 있다)
  const results = await Promise.all(
    queries.map(({ confDate, age }) =>
      fetchAllRows(api, apiCode, {
        DAE_NUM: age,
        CONF_DATE: confDate,
        ...(params.keyword ? { SUB_NAME: params.keyword } : {}),
        ...(!plenary && params.committee ? { COMM_NAME: params.committee } : {}),
      }, MAX_AGENDA_ROWS),
    ),
  );
  const rows = results.flatMap((r) => r.rows);
  const upstreamTotal = results.reduce((sum, r) => sum + r.totalCount, 0);
  const partial = results.some((r) => !r.complete);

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
    ...(partial
      ? [`안건 ${String(upstreamTotal)}건 중 ${String(rows.length)}건만 받아 묶었습니다. 빠진 회의가 있을 수 있고 회의별 안건수도 일부만 센 값일 수 있습니다. date_from을 일 단위로 좁히거나 committee를 지정하세요.`]
      : []),
    ...(ages.length > 1
      ? [`조회 기간이 국회 임기 경계에 걸쳐 제${ages.join("·")}대를 함께 조회했습니다.`]
      : []),
  ];
  const meetings = groupByMeeting(inRange);
  const start = ((params.page ?? 1) - 1) * pageSize;
  return {
    period: from && to ? `${from}~${to}` : confDates[0],
    ...(ages.length === 1 ? { age: ages[0] } : { ages }),
    total: meetings.length,
    items: meetings.slice(start, start + pageSize),
    ...(partial ? { coverage: { agenda_rows: { total: upstreamTotal, returned: rows.length } } } : {}),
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
  // 앞의 몇 건만 싣는 부가 목록이다. 전체가 더 많으면 건수를 함께 적어 "이게 전부"로 읽히지 않게 한다.
  const listed = (name: string, section: Section): Record<string, unknown> => ({
    ...(section.rows.length > 0 ? { [name]: section.rows } : {}),
    ...(section.total > section.rows.length ? { [`${name}_total`]: section.total } : {}),
  });
  return {
    ...listed("audit_reports", audit),
    ...listed("investigation_reports", investigation),
    ...listed("explanations", explanations),
    ...sectionErrors({ audit_reports: audit, investigation_reports: investigation, explanations }),
  };
}

/** 회의록 목록에 적용할 날짜 범위. date_to가 없으면 date_from이 가리키는 기간 전체다. */
function recordRange(params: MeetingParams): { readonly from: string; readonly to: string } | undefined {
  const from = params.date_from?.trim();
  const to = params.date_to?.trim();
  if (!from && !to) return undefined;
  if (from) assertDatePrefix("date_from", from);
  if (to) assertDatePrefix("date_to", to);
  const range = { from: from ? periodEdge(from, "first") : "0000-00-00", to: periodEdge(to || from || "", "last") };
  if (range.from > range.to) throw invalidParameter(`date_from(${range.from})이 date_to(${range.to})보다 늦습니다.`);
  return range;
}

async function handleRecordList(
  api: ApiClient,
  apiCode: string,
  params: MeetingParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const eraco = `제${params.age ?? CURRENT_AGE}대`;
  const range = recordRange(params);
  const filtering = Boolean(params.committee || params.keyword || range);
  const result = filtering
    ? await fetchAllRows(api, apiCode, { ERACO: eraco })
    : { ...(await api.fetchOpenAssembly(apiCode, { ERACO: eraco, pIndex: params.page ?? 1, pSize: pageSize })), complete: true };

  const rows = filtering
    ? result.rows
        .filter((r) => !params.committee || contains(r.CMIT_NM, params.committee) || contains(r.SB_CMIT_NM, params.committee))
        .filter((r) => !params.keyword || contains(r.CMIT_NM, params.keyword) || contains(r.SB_CMIT_NM, params.keyword))
        .filter((r) => {
          const day = String(r.CONF_DT ?? "").slice(0, 10);
          return !range || (day >= range.from && day <= range.to);
        })
    : result.rows;
  const start = filtering ? ((params.page ?? 1) - 1) * pageSize : 0;

  return {
    total: filtering ? rows.length : result.totalCount,
    items: rows.slice(start, start + pageSize).map(formatRecordRow),
    ...(result.complete ? {} : { notice: INCOMPLETE_NOTICE }),
    // 부가 보고서는 조건과 무관한 참고 목록이다. 조건에 맞는 회의가 없으면 붙이지 않는다 (0건이 결과 있음으로 읽히지 않게).
    ...(filtering && rows.length === 0
      ? {}
      : await fetchExtraReports(api, params.meeting_type ?? "", eraco, params.include_explanations ?? false)),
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

/** 회의명·위원회명에 소위원회가 드러나는 회의인지 */
function isSubcommitteeMeeting(meeting: Readonly<Record<string, unknown>>): boolean {
  return /소위/.test(`${String(meeting["회의명"] ?? "")} ${String(meeting["위원회"] ?? "")}`);
}

/**
 * 소위원회 전용 목록(VCONFSUBCCONFLIST)은 일부 회의만 싣는다. 비어 있다고 회의가 없었던 것은 아니다.
 * 같은 조건으로 일반 위원회 회의 목록을 보고, 소위원회 회의가 있으면 출처를 밝혀 돌려준다.
 */
async function subcommitteeFallback(
  api: ApiClient,
  params: MeetingParams,
  pageSize: number,
  listed: Record<string, unknown>,
): Promise<Record<string, unknown>> {
  const scope = "소위원회 전용 목록(VCONFSUBCCONFLIST)에는 해당 조건의 회의가 없습니다. 이 목록은 소위원회 회의 일부만 싣습니다.";
  const general = await handleAgendaMeetings(api, { ...params, meeting_type: "위원회", page: 1 }, MAX_FALLBACK_MEETINGS);
  const found = (general.items as readonly Record<string, unknown>[]).filter(isSubcommitteeMeeting);
  if (found.length === 0) {
    return { ...listed, notice: [listed.notice, `${scope} 일반 위원회 회의 목록에서도 소위원회 회의를 찾지 못했습니다.`].filter(Boolean).join(" ") };
  }
  const start = ((params.page ?? 1) - 1) * pageSize;
  return {
    ...general,
    total: found.length,
    items: found.slice(start, start + pageSize),
    source: "위원회 회의 목록(ncwgseseafwbuheph)에서 회의명에 소위원회가 드러난 회의",
    notice: [general.notice, `${scope} 대신 일반 위원회 회의 목록에서 찾은 소위원회 회의입니다. 소위원회명은 assembly_session(type="meeting", conf_id=회의록ID)의 detail.소위원회로 확인하세요.`].filter(Boolean).join(" "),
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
  if (!listApi) return handleAgendaMeetings(api, params, pageSize);
  const listed = await handleRecordList(api, listApi, params, pageSize);
  if (type === "소위원회" && listed.total === 0 && params.date_from) {
    return subcommitteeFallback(api, params, pageSize, listed);
  }
  return listed;
}
