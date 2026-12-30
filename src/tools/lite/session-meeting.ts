/**
 * assembly_session — 회의록(meeting) 모드
 *
 * - conf_id 지정: 회의록 1건 상세 (기본정보·안건·의안·부록)
 * - 본회의/위원회: 안건 단위로 오는 행을 회의 단위로 묶어 반환 (meeting-agenda)
 * - 소위원회: 전용 목록과 위원회 회의 목록을 합쳐 반환 (meeting-subcommittee)
 * - 그 외 종류(국정감사·공청회 등): 회의록 목록 (meeting-records)
 * 목록은 종류와 관계없이 meeting-list의 finishMeetingList를 거쳐 나간다.
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { invalidParameter } from "../../api/errors.js";
import { wasTruncated } from "../../api/request-context.js";
import { handleAgendaMeetings } from "./meeting-agenda.js";
import { sectionErrors, settle, type Row, type Section } from "./meeting-list.js";
import { handleRecordList } from "./meeting-records.js";
import { attachRelated, fetchExplanationsOf } from "./meeting-related.js";
import { handleSubcommittees, SUBCOMMITTEE_LIST } from "./meeting-subcommittee.js";

/** ERACO(제N대)로 조회하는 회의록 목록 API */
export const RECORD_LIST_APIS: Readonly<Record<string, string>> = {
  "국정감사": API_CODES.MEETING_AUDIT,
  "인사청문회": API_CODES.MEETING_CONFIRMATION,
  "공청회": API_CODES.MEETING_PUBLIC_HEARING,
  "소위원회": SUBCOMMITTEE_LIST, // 위원회 회의 목록과 합친다 (meeting-subcommittee)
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
  readonly snapshot?: string;
}

interface Limits {
  readonly defaultPageSize: number;
  readonly maxPageSize: number;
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
  const [detail, billSection, agendaSection, appendixSection, related] = await Promise.all([
    api.fetchOpenAssembly("VCONFDETAIL", { CONF_ID: confId }),
    settle(api.fetchOpenAssembly(DETAIL_SECTION_APIS.bills, byConf)),
    settle(api.fetchOpenAssembly(DETAIL_SECTION_APIS.agenda, byConf)),
    settle(api.fetchOpenAssembly(DETAIL_SECTION_APIS.appendix, byConf)),
    // 목록과 같은 옵션·같은 필드로 준다 (목록에서만 되고 상세에서는 무시되면 사용법이 종류마다 달라진다)
    params.include_explanations ? fetchExplanationsOf(api, confId) : Promise.resolve({} as Record<string, unknown>),
  ]);

  const row = detail.rows[0];
  if (!row) return { total: 0, items: [], query: { conf_id: confId } };
  assertMeetingAge(row, confId, params.age);

  const sections = { bills: billSection, agenda: agendaSection, appendix: appendixSection };
  const coverage = detailCoverage(sections, page, size);
  const { notice, nextArgs } = detailNext(confId, coverage, page, size);
  const appendix = appendixSection.rows;
  const { section_errors: relatedErrors, ...explanations } = related;
  const failures = { ...((sectionErrors(sections).section_errors as Record<string, unknown> | undefined) ?? {}), ...((relatedErrors as Record<string, unknown> | undefined) ?? {}) };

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
    ...explanations,
    ...(Object.keys(failures).length > 0 ? { section_errors: failures } : {}),
  };
}

/** 회의 상세에서 page/page_size로 함께 넘기는 하위 목록 */
export const DETAIL_LISTS: readonly string[] = ["bills", "agenda", "appendix"];

/**
 * 응답이 길어 하위 목록이 줄었으면 "다음 쪽"·"마지막 쪽" 안내는 줄기 전의 위치를 말한다.
 * 이어받을 위치는 truncated와 next_args에 있으므로 안내를 그쪽으로 돌린다.
 */
export function detailNoticeAfterCut(payload: Record<string, unknown>): Record<string, unknown> {
  const omitted = (payload.truncated as { omitted?: Record<string, number> } | undefined)?.omitted ?? {};
  if (!payload.detail || !DETAIL_LISTS.some((name) => omitted[name] !== undefined)) return payload;
  const compare = /전체를 대조하려면.*$/.exec(typeof payload.notice === "string" ? payload.notice : "")?.[0];
  const notice = [
    "응답이 길어 이 회의의 하위 목록(의안·안건·부록)을 같은 위치까지만 담았습니다. 이어 받을 위치는 truncated의 안내와 next_args를 따르세요(이 응답의 다음 행부터 시작합니다).",
    compare,
  ].filter((part): part is string => typeof part === "string").join(" ");
  return { ...payload, notice };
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
  const list = !listApi
    ? await handleAgendaMeetings(api, params, pageSize)
    : type === "소위원회" ? await handleSubcommittees(api, params, pageSize) : await handleRecordList(api, listApi, params, pageSize);
  // 회의록ID가 있는 목록은 종류와 관계없이 여기서 부가 자료를 붙인다 (meeting-related)
  return attachRelated(api, list, { meetingType: type, includeExplanations: params.include_explanations ?? false });
}

export { meetingPeriod } from "./meeting-period.js";
export { mergeSubcommittees } from "./meeting-subcommittee.js";
