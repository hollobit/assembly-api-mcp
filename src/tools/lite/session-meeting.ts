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
import {
  agendaQueries, MAX_YEARLY_QUERIES, meetingPeriod, recordAges, recordRange, type MeetingPeriod,
} from "./meeting-period.js";
import { wasTruncated } from "../../api/request-context.js";

type Row = Readonly<Record<string, unknown>>;

/** 회의 1건에 보여 줄 안건 수 */
const MAX_AGENDA_PER_MEETING = 8;
/** 부가 보고서 최대 건수 */
const MAX_REPORTS = 5;

/** ERACO(제N대)로 조회하는 회의록 목록 API */
const RECORD_LIST_APIS: Readonly<Record<string, string>> = {
  "국정감사": API_CODES.MEETING_AUDIT,
  "인사청문회": API_CODES.MEETING_CONFIRMATION,
  "공청회": API_CODES.MEETING_PUBLIC_HEARING,
  "소위원회": "VCONFSUBCCONFLIST", // 날짜를 주면 위원회 회의 목록과 합친다 (handleSubcommittees)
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

const reason = (err: unknown): string => (err instanceof Error ? err.message : String(err));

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

/**
 * 조회 하나(날짜·월 접두)에서 받을 안건 행의 상한. 넘으면 일부만 묶었다고 알린다.
 * 회의가 몰리는 달은 한 달에 8,000행을 넘는다(2025-12: 8,232행). 5,000으로 두면 그 달의 회의가 빠진다.
 */
const MAX_AGENDA_ROWS = 10_000;
/** 연도 접두 조회의 상한 (여러 해를 한꺼번에 받으므로 더 낮게 둔다) */
const MAX_YEAR_AGENDA_ROWS = 5000;

interface AgendaCollection {
  readonly period: MeetingPeriod;
  readonly ages: readonly number[];
  /** 기간 안의 회의 전부 (쪽으로 나누기 전) */
  readonly meetings: readonly Record<string, unknown>[];
  /** 안건 행을 상한 때문에 다 받지 못했을 때만 */
  readonly agendaRows?: { readonly total: number; readonly returned: number };
  /** 조회에 실패한 구간(날짜 접두)과 사유. 일부만 실패했을 때만 */
  readonly failed?: Readonly<Record<string, string>>;
}

/** 기간 안의 회의를 모두 모은다. 쪽 나누기와 안내는 호출한 쪽이 한다. */
async function collectAgendaMeetings(
  api: ApiClient,
  params: MeetingParams,
  meetingType: string | undefined = params.meeting_type,
): Promise<AgendaCollection> {
  const plenary = meetingType === "본회의";
  const apiCode = plenary ? API_CODES.MEETING_PLENARY : API_CODES.MEETING_COMMITTEE;
  const period = meetingPeriod(params);
  const queries = agendaQueries(period.confDates, params.age);
  // 안건 행을 끝까지 받아야 회의별 안건 수가 맞다 (하루에 1,000건을 넘는 날도 있다)
  const settled = await Promise.allSettled(
    queries.map(({ confDate, age }) =>
      fetchAllRows(api, apiCode, {
        DAE_NUM: age,
        CONF_DATE: confDate,
        ...(params.keyword ? { SUB_NAME: params.keyword } : {}),
        ...(!plenary && params.committee ? { COMM_NAME: params.committee } : {}),
      }, confDate.length === 4 ? MAX_YEAR_AGENDA_ROWS : MAX_AGENDA_ROWS),
    ),
  );
  // 여러 구간으로 나눠 조회하므로 한 구간의 실패로 전부를 버리지 않는다. 받은 구간은 싣고 실패한 구간을 밝힌다.
  const results = settled.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  const failed = Object.fromEntries(settled.flatMap((r, i) =>
    (r.status === "rejected" ? [[`meetings.${queries[i].confDate}(제${String(queries[i].age)}대)`, reason(r.reason)]] : [])));
  const firstFailure = settled.find((r): r is PromiseRejectedResult => r.status === "rejected");
  if (results.length === 0 && firstFailure) throw firstFailure.reason;
  const rows = results.flatMap((r) => r.rows);
  const { from, to } = period;
  // 서버는 접두 일치만 하므로 기간은 받은 뒤에 한 번 더 거른다
  const inRange = from && to
    ? rows.filter((r) => {
        const day = String(r.CONF_DATE ?? "").slice(0, 10);
        return day >= from && day <= to;
      })
    : rows;
  return {
    period,
    ages: [...new Set(queries.map((q) => q.age))],
    meetings: groupByMeeting(inRange),
    ...(results.some((r) => !r.complete)
      ? { agendaRows: { total: results.reduce((sum, r) => sum + r.totalCount, 0), returned: rows.length } }
      : {}),
    ...(Object.keys(failed).length > 0 ? { failed } : {}),
  };
}

/** 한 번에 볼 수 있는 햇수를 넘은 기간: 어디까지 봤는지와 이어 받을 인자 */
function periodContinuation(period: MeetingPeriod, params: MeetingParams): Record<string, unknown> {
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
    notice: `요청한 기간(${from}~${requestedTo}) 중 ${from}~${to}만 조회했습니다(한 번에 ${String(MAX_YEARLY_QUERIES)}개 연도까지). 나머지는 next_args(date_from=${resumeFrom})로 이어 조회하세요.`,
  };
}

/** 회의 묶음의 공통 안내와 범위 표시 (본회의·위원회 목록과 소위원회 병합이 함께 쓴다) */
function agendaMeta(collected: AgendaCollection, params: MeetingParams): Record<string, unknown> {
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

async function handleAgendaMeetings(
  api: ApiClient,
  params: MeetingParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const collected = await collectAgendaMeetings(api, params);
  const start = ((params.page ?? 1) - 1) * pageSize;
  const { period, ...meta } = agendaMeta(collected, params);
  return {
    period,
    ...meta,
    total: collected.meetings.length,
    items: collected.meetings.slice(start, start + pageSize),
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

async function handleRecordList(
  api: ApiClient,
  apiCode: string,
  params: MeetingParams,
  pageSize: number,
  page: number = params.page ?? 1,
): Promise<Record<string, unknown>> {
  const range = recordRange(params);
  const ages = recordAges(params.age, range);
  const eraco = (age: number): string => `제${String(age)}대`;
  const lastEraco = eraco(ages[ages.length - 1]);
  const filtering = Boolean(params.committee || params.keyword || range);
  const results = filtering
    ? await Promise.all(ages.map((age) => fetchAllRows(api, apiCode, { ERACO: eraco(age) })))
    : [{ ...(await api.fetchOpenAssembly(apiCode, { ERACO: lastEraco, pIndex: page, pSize: pageSize })), complete: true }];

  const rows = filtering
    ? results.flatMap((r) => r.rows)
        .filter((r) => !params.committee || contains(r.CMIT_NM, params.committee) || contains(r.SB_CMIT_NM, params.committee))
        .filter((r) => !params.keyword || contains(r.CMIT_NM, params.keyword) || contains(r.SB_CMIT_NM, params.keyword))
        .filter((r) => {
          const day = String(r.CONF_DT ?? "").slice(0, 10);
          return !range || (day >= range.from && day <= range.to);
        })
    : results[0].rows;
  const start = filtering ? (page - 1) * pageSize : 0;

  return {
    // 어느 대수를 봤는지 늘 밝힌다 (대수를 주지 않으면 날짜에서 정한다)
    ...(ages.length === 1 ? { age: ages[0] } : { ages }),
    total: filtering ? rows.length : results[0].totalCount,
    items: rows.slice(start, start + pageSize).map(formatRecordRow),
    ...(results.every((r) => r.complete) ? {} : { notice: INCOMPLETE_NOTICE }),
    // 부가 보고서는 조건과 무관한 참고 목록이다. 조건에 맞는 회의가 없으면 붙이지 않는다 (0건이 결과 있음으로 읽히지 않게).
    ...(filtering && rows.length === 0
      ? {}
      : await fetchExtraReports(api, params.meeting_type ?? "", lastEraco, params.include_explanations ?? false)),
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

// -- 소위원회 (전용 목록 + 위원회 회의 목록) --------------------------------------

const SUBCOMMITTEE_LIST = "VCONFSUBCCONFLIST";
const FROM_DEDICATED = "소위원회 전용 목록";
const FROM_GENERAL = "위원회 회의 목록";

/** 회의명·위원회명에 소위원회가 드러나는 회의인지 */
function isSubcommitteeMeeting(meeting: Readonly<Record<string, unknown>>): boolean {
  return /소위/.test(`${String(meeting["회의명"] ?? "")} ${String(meeting["위원회"] ?? "")}`);
}

type Meeting = Readonly<Record<string, unknown>>;

function meetingKey(meeting: Meeting): string {
  return String(meeting["회의록ID"] ?? `${String(meeting["회의일"])}|${String(meeting["회의명"] ?? meeting["소위원회"])}`);
}

/** 두 출처의 회의를 회의록ID로 합친다. 같은 회의는 한 건으로 묶고 출처를 둘 다 적는다. */
export function mergeSubcommittees(dedicated: readonly Meeting[], general: readonly Meeting[]): readonly Meeting[] {
  const generalByKey = new Map(general.map((m) => [meetingKey(m), m]));
  const dedicatedKeys = new Set(dedicated.map(meetingKey));
  const merged = [
    ...dedicated.map((m) => {
      const twin = generalByKey.get(meetingKey(m));
      return twin ? { ...twin, ...m, 출처: `${FROM_DEDICATED}, ${FROM_GENERAL}` } : { ...m, 출처: FROM_DEDICATED };
    }),
    ...general.filter((m) => !dedicatedKeys.has(meetingKey(m))).map((m) => ({ ...m, 출처: FROM_GENERAL })),
  ];
  const day = (m: Meeting): string => String(m["회의일"] ?? "").slice(0, 10);
  return [...merged].sort((x, y) => day(x).localeCompare(day(y)) || meetingKey(x).localeCompare(meetingKey(y)));
}

/**
 * 소위원회 전용 목록(VCONFSUBCCONFLIST)은 일부 회의만 싣는다. 한 건이라도 실려 있으면
 * 나머지가 빠진 줄 알 수 없으므로, 전용 목록의 건수와 관계없이 위원회 회의 목록과 늘 합친다.
 * (0건일 때만 보완하면, 사흘 중 하루치만 실린 기간에서 나머지 이틀이 통째로 빠진다.)
 */
async function handleSubcommittees(
  api: ApiClient,
  params: MeetingParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const [dedicated, general] = await Promise.allSettled([
    // (인자를 펼쳐 넘기지 않는다: 펼치면 읽지 않은 인자까지 쓴 것으로 잡혀 ignored_filters에서 빠진다)
    handleRecordList(api, SUBCOMMITTEE_LIST, params, Number.MAX_SAFE_INTEGER, 1),
    collectAgendaMeetings(api, params, "위원회"),
  ]);
  if (dedicated.status === "rejected" && general.status === "rejected") throw dedicated.reason;

  const { total: _total, items: listedItems, notice: listedNotice, age: _age, ages: _ages, ...extras } =
    dedicated.status === "fulfilled" ? dedicated.value : ({} as Record<string, unknown>);
  const listed = (listedItems ?? []) as readonly Meeting[];
  const found = general.status === "fulfilled" ? general.value.meetings.filter(isSubcommitteeMeeting) : [];
  const merged = mergeSubcommittees(listed, found);
  const meta = general.status === "fulfilled"
    ? agendaMeta(general.value, params)
    : dedicated.status === "fulfilled" ? { age: dedicated.value.age, ages: dedicated.value.ages } : {};
  const failed = {
    ...(dedicated.status === "rejected" ? { subcommittee_list: reason(dedicated.reason) } : {}),
    ...(general.status === "rejected" ? { committee_meetings: reason(general.reason) } : {}),
  };
  const sectionFailures = { ...((meta.section_errors as Record<string, string> | undefined) ?? {}), ...failed };
  const start = ((params.page ?? 1) - 1) * pageSize;
  const overlap = merged.filter((m) => String(m["출처"]).includes(",")).length;
  const scope = merged.length === 0
    ? `${FROM_DEDICATED}(${SUBCOMMITTEE_LIST})과 ${FROM_GENERAL}(${API_CODES.MEETING_COMMITTEE}) 어디에서도 해당 조건의 소위원회 회의를 찾지 못했습니다.`
    : `${FROM_DEDICATED}은 회의 일부만 실어, ${FROM_GENERAL}에서 회의명에 소위원회가 드러난 회의와 합쳤습니다(항목의 출처 참고). 전용 목록에 없는 회의의 소위원회명은 assembly_session(type="meeting", conf_id=회의록ID)의 detail.소위원회로 확인하세요.`;
  return {
    ...extras,
    ...meta,
    total: merged.length,
    items: merged.slice(start, start + pageSize),
    source: `${FROM_DEDICATED}(${SUBCOMMITTEE_LIST})과 ${FROM_GENERAL}(${API_CODES.MEETING_COMMITTEE})을 합쳐 회의록ID로 중복을 뺀 결과`,
    sources: { dedicated: listed.length, general: found.length, overlap },
    notice: [meta.notice, listedNotice, scope].filter(Boolean).join(" "),
    ...(Object.keys(sectionFailures).length > 0 ? { section_errors: sectionFailures } : {}),
  };
}

const SUBCOMMITTEE_UNDATED_NOTICE =
  `${FROM_DEDICATED}(${SUBCOMMITTEE_LIST})만 조회했습니다. 이 목록은 소위원회 회의 일부만 싣습니다. date_from을 주면 ${FROM_GENERAL}과 합쳐 빠진 회의까지 찾습니다.`;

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
  if (type !== "소위원회") return handleRecordList(api, listApi, params, pageSize);
  if (params.date_from?.trim()) return handleSubcommittees(api, params, pageSize);
  const listed = await handleRecordList(api, listApi, params, pageSize);
  return { ...listed, notice: [listed.notice, SUBCOMMITTEE_UNDATED_NOTICE].filter(Boolean).join(" ") };
}

export { meetingPeriod } from "./meeting-period.js";
