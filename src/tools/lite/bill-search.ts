/**
 * assembly_bill의 검색 모드
 *
 * 검색은 조건에 따라 서로 다른 API로 간다. API마다 같은 뜻의 조건을 다른 이름으로 받고
 * (소관위: COMMITTEE / CURR_COMMITTEE / JRCMIT_NM), 모르는 이름은 오류 없이 무시한다.
 * 그래서 이름이 하나만 틀려도 "조건이 빠진 전체 목록"이 정상처럼 돌아온다.
 *
 * 먼저 최종 API(경로)를 고르고, 그 경로의 조건표 하나로
 *   - 상위 API에 보낼 인자 이름을 만들고 (buildQuery)
 *   - 반영하지 못하는 조건을 찾는다 (searchIgnores → bill-args.ts)
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { invalidParameter } from "../../api/errors.js";
import { PROPOSER_KIND_BY_TYPE } from "./bill-track.js";
import { suggestLawNames, type LawNameSuggestion } from "./bill-suggest.js";

type Row = Readonly<Record<string, unknown>>;
type Args = Readonly<Record<string, unknown>>;
type ToolText = { content: { type: "text"; text: string }[] };
type Condition = "bill_name" | "proposer" | "committee";

export type BillStatus = "all" | "pending" | "processed" | "recent";

const DEFAULT_SEARCH_PAGE_SIZE = 20;
const COMMITTEE_PENDING_CODE = "ndiwuqmpambgvnfsj";
const ENGLISH_RECENT_CODE = "ENBCONFBILL";

export interface SearchRoute {
  readonly key: string;
  /** 안내 문구에 쓰는 이름 */
  readonly label: string;
  readonly apiCode: string;
  /** 도구 인자 → 이 API가 받는 인자 이름. 여기 없는 조건은 이 경로에서 반영되지 않는다. */
  readonly conditions: Readonly<Partial<Record<Condition, string>>>;
  /** 대수를 보내는 방식. none이면 이 API는 대수를 구분하지 않는다. */
  readonly age: "AGE" | "ERACO" | "none";
  /** 쪽 인자를 늘 보낼지. false면 호출자가 준 것만 보낸다. */
  readonly alwaysPage: boolean;
  /** status 조건이 이 경로를 고르는 데 쓰였는지 (통합 검색은 처리상태로 거르지 못한다) */
  readonly appliesStatus: boolean;
  readonly notice?: string;
}

const MEMBER_CONDITIONS = { bill_name: "BILL_NAME", proposer: "PROPOSER", committee: "COMMITTEE" } as const;
/** 계류·처리·최근 본회의 API는 소관위를 CURR_COMMITTEE로 받는다 */
const REVIEW_CONDITIONS = { bill_name: "BILL_NAME", proposer: "PROPOSER", committee: "CURR_COMMITTEE" } as const;

export const SEARCH_ROUTES = {
  member: {
    key: "member", label: "검색 모드", apiCode: API_CODES.MEMBER_BILLS,
    conditions: MEMBER_CONDITIONS, age: "AGE", alwaysPage: false, appliesStatus: true,
  },
  pending: {
    key: "pending", label: "계류 검색", apiCode: API_CODES.BILL_PENDING,
    conditions: REVIEW_CONDITIONS, age: "none", alwaysPage: false, appliesStatus: true,
  },
  committeePending: {
    key: "committeePending", label: "위원회 계류 검색", apiCode: COMMITTEE_PENDING_CODE,
    conditions: REVIEW_CONDITIONS, age: "none", alwaysPage: true, appliesStatus: true,
  },
  processed: {
    key: "processed", label: "처리 의안 검색", apiCode: API_CODES.BILL_PROCESSED,
    conditions: REVIEW_CONDITIONS, age: "AGE", alwaysPage: false, appliesStatus: true,
  },
  recent: {
    key: "recent", label: "최근 본회의 처리 검색", apiCode: API_CODES.RECENT_PLENARY_BILLS,
    conditions: REVIEW_CONDITIONS, age: "AGE", alwaysPage: false, appliesStatus: true,
  },
  recentEnglish: {
    key: "recentEnglish", label: "영문 검색(lang=\"en\")", apiCode: ENGLISH_RECENT_CODE,
    conditions: { bill_name: "BILL_NM" }, age: "none", alwaysPage: false, appliesStatus: true,
    notice: "영문 최신 처리 의안은 대수를 구분하지 않은 목록이며 영문 의안명으로만 거를 수 있습니다. 본회의 결과(가결·부결)는 제공되지 않아 의결일만 싣습니다.",
  },
  all: {
    key: "all", label: "bill_type 검색", apiCode: API_CODES.ALL_BILLS,
    conditions: { bill_name: "BILL_NM", committee: "JRCMIT_NM" }, age: "ERACO", alwaysPage: true, appliesStatus: false,
  },
} as const satisfies Record<string, SearchRoute>;

/** 조건을 보고 최종 API를 고른다. */
export function selectSearchRoute(args: Args): SearchRoute {
  if (args.bill_type) return SEARCH_ROUTES.all;
  const status = (args.status ?? "all") as BillStatus;
  if (status === "pending") return args.committee ? SEARCH_ROUTES.committeePending : SEARCH_ROUTES.pending;
  if (status === "recent") return args.lang === "en" ? SEARCH_ROUTES.recentEnglish : SEARCH_ROUTES.recent;
  return status === "processed" ? SEARCH_ROUTES.processed : SEARCH_ROUTES.member;
}

/** 검색 모드에서 이 인자가 결과에 반영되지 않는지 */
export function searchIgnores(name: string, args: Args): boolean {
  const route = selectSearchRoute(args);
  if (name in MEMBER_CONDITIONS) return !(name in route.conditions);
  if (name === "status") return !route.appliesStatus;
  if (name === "lang") return route.key !== SEARCH_ROUTES.recentEnglish.key;
  // 계류 검색의 age는 따로 검사한다(assertPendingAge). 여기서는 대수를 구분하지 않는 영문 API만 본다.
  if (name === "age") return route.key === SEARCH_ROUTES.recentEnglish.key;
  return false;
}

export interface SearchParams {
  readonly bill_name?: string;
  readonly proposer?: string;
  readonly committee?: string;
  readonly status?: BillStatus;
  readonly age?: number;
  readonly page?: number;
  readonly page_size?: number;
  readonly bill_type?: string;
  readonly lang?: string;
}

/** 경로의 조건표대로 상위 API 인자를 만든다. 표에 없는 조건은 보내지 않는다. */
export function buildQuery(
  route: SearchRoute,
  params: SearchParams,
  maxPageSize: number,
): Record<string, string | number> {
  const age = params.age ?? CURRENT_AGE;
  const kind = route.key === SEARCH_ROUTES.all.key ? PROPOSER_KIND_BY_TYPE[params.bill_type ?? ""] : undefined;
  const conditions = (Object.entries(route.conditions) as [Condition, string][])
    .filter(([arg]) => Boolean(params[arg]))
    .map(([arg, upstream]) => [upstream, params[arg] as string] as const);
  const paging = route.alwaysPage
    ? { pIndex: params.page ?? 1, pSize: Math.min(params.page_size ?? DEFAULT_SEARCH_PAGE_SIZE, maxPageSize) }
    : {
        ...(params.page ? { pIndex: params.page } : {}),
        ...(params.page_size ? { pSize: Math.min(params.page_size, maxPageSize) } : {}),
      };
  return {
    ...(route.age === "AGE" ? { AGE: age } : {}),
    ...(route.age === "ERACO" ? { ERACO: `제${String(age)}대` } : {}),
    ...Object.fromEntries(conditions),
    ...(kind ? { PPSR_KND: kind } : {}),
    ...paging,
  };
}

function compact(entries: readonly (readonly [string, unknown])[]): Record<string, unknown> {
  return Object.fromEntries(entries.filter(([, v]) => v !== undefined && v !== null && v !== ""));
}

function formatSearchRow(row: Row): Record<string, unknown> {
  // API마다 필드명이 다르다: 발의법률안(COMMITTEE/PROC_RESULT/DETAIL_LINK),
  // 계류·처리·최근처리(CURR_COMMITTEE/PROC_RESULT_CD/LINK_URL), 통합(PPSR_NM/JRCMIT_NM/PPSL_DT)
  return compact([
    ["의안ID", row.BILL_ID],
    ["의안번호", row.BILL_NO],
    ["의안명", row.BILL_NAME ?? row.BILL_NM],
    ["의안종류", row.BILL_KND],
    ["제안자", row.PROPOSER ?? row.PPSR_NM],
    ["제안자구분", row.PROPOSER_KIND ?? row.PPSR_KND],
    ["소관위원회", row.COMMITTEE ?? row.CURR_COMMITTEE ?? row.JRCMIT_NM],
    ["제안일", row.PROPOSE_DT ?? row.PPSL_DT],
    // 본회의 결과가 없으면 계류다. 소관위 결과는 본회의 결과와 섞지 않고 따로 싣는다.
    ["처리상태", row.PROC_RESULT ?? row.PROC_RESULT_CD ?? row.RGS_CONF_RSLT ?? "계류"],
    ["소관위처리결과", row.JRCMIT_PROC_RSLT],
    ["처리일", row.PROC_DT ?? row.RGS_RSLN_DT],
    ["대표발의자", row.RST_PROPOSER],
    ["공동발의자", row.PUBL_PROPOSER],
    ["상세링크", row.DETAIL_LINK ?? row.LINK_URL],
  ]);
}

/**
 * 영문 API의 행. 본회의에서 처리된 의안이지만 결과(가결·부결) 필드가 없다.
 * 의결일만으로 결과를 짐작하지 않고, 계류로 채우지도 않는다.
 */
function formatEnglishRow(row: Row): Record<string, unknown> {
  return compact([
    ["의안명", row.BILL_NM],
    ["제안자구분", row.PPSR_KIND_NM],
    ["소관위원회", row.CMIT_NM],
    ["제안일", row.PPSL_DT],
    ["본회의의결일", row.MSESS_RSLN_DT],
    ["처리상태", "결과 미제공"],
    ["상세링크", row.LINK_URL],
  ]);
}

/**
 * 계류 의안 API는 현재 대수의 자료만 갖고 있고, AGE를 보내도 무시한다.
 * 지난 대수를 지정한 요청에 현재 대수 의안을 돌려주지 않도록 미리 거절한다.
 */
function assertPendingAge(status: BillStatus | undefined, age: number | undefined): void {
  if (status !== "pending" || age === undefined || age === CURRENT_AGE) return;
  throw invalidParameter(
    `age 값이 올바르지 않습니다: 계류 의안(status="pending")은 현재 대수(제${String(CURRENT_AGE)}대)만 조회할 수 있는데 age=${String(age)}을 주었습니다. ` +
    `지난 대수에서 처리되지 못한 의안은 임기만료로 폐기되어 계류가 아닙니다. age를 빼거나, 그 대수의 의안은 status="processed" 또는 "all"로 찾으세요.`,
  );
}

/** 후보와, 그 후보로 다시 검색할 인자 */
export interface SearchSuggestion extends LawNameSuggestion {
  readonly args: Readonly<Record<string, unknown>>;
}

/**
 * 후보로 다시 검색할 인자: 이번 검색의 조건을 그대로 두고 bill_name만 바꾼다(쪽은 처음으로).
 * 법률명만 적어 안내하면 대수·발의 유형이 기본값으로 돌아가, 21대에서 찾던 검색이 22대 결과로 바뀌고
 * bill_type="all"로 보던 위원장 대안이 빠진다.
 */
function retryArgs(params: SearchParams, billName: string): Readonly<Record<string, unknown>> {
  const { page: _page, lang: _lang, ...conditions } = params;
  return Object.fromEntries(Object.entries({ ...conditions, bill_name: billName }).filter(([, value]) => value !== undefined));
}

/**
 * 의안명 검색이 0건이면 약칭이나 별칭일 수 있다. 정식 법률명 후보를 찾아 본다.
 * 후보 찾기는 덤이므로 실패해도 원래의 0건 응답을 그대로 낸다.
 */
async function suggestionsFor(api: ApiClient, params: SearchParams, total: number): Promise<readonly SearchSuggestion[]> {
  if (total > 0 || !params.bill_name || params.lang === "en" || (params.page ?? 1) > 1) return [];
  try {
    const found = await suggestLawNames(api, params.bill_name, params.age);
    return found.map((suggestion) => ({ ...suggestion, args: retryArgs(params, suggestion.bill_name) }));
  } catch {
    return [];
  }
}

/** 후보의 bills에는 반영되지 않는 이번 검색의 조건 (후보는 대수와 법률명만으로 찾는다) */
const NARROWING = ["committee", "proposer", "status", "bill_type", "propose_date_from", "propose_date_to"] as const;

function suggestionHint(suggestions: readonly SearchSuggestion[]): string {
  const narrowed = NARROWING.filter((key) => {
    const value = suggestions[0].args[key];
    return value !== undefined && value !== "all";
  });
  const sampled = suggestions.some((suggestion) => suggestion.at_least);
  const repealed = suggestions.filter((suggestion) => suggestion.repeal_bills !== undefined).map((suggestion) => suggestion.bill_name);
  return [
    "약칭이나 별칭으로 보입니다. 의안명에는 정식 법률명이 쓰입니다.",
    `후보(suggestions)의 args로 다시 검색하세요: assembly_bill(${JSON.stringify(suggestions[0].args)}). args는 이번 검색의 대수·발의 유형 같은 조건을 그대로 두고 bill_name만 바꾼 것입니다.`,
    "후보는 같은 대수의 통합 검색에서 찾은 제안이며 검색 결과가 아닙니다.",
    `bills는 그 법률명으로 찾은 앞 100건 안의 의안 수입니다${sampled ? "(at_least=true인 후보는 더 있습니다)" : ""}. 그 법률의 모든 개정안을 센 것이라 별칭이 가리키는 특정 개정만의 수가 아닙니다.`,
    ...(narrowed.length > 0
      ? [`bills에는 이번 검색의 ${narrowed.join("·")} 조건이 반영되지 않습니다(대수와 법률명만으로 센 수). args로 다시 검색한 결과의 total이 조건을 반영한 수이며 0건일 수도 있습니다.`]
      : []),
    ...(repealed.length > 0
      ? [`${repealed.join(", ")}에는 폐지법률안이 있습니다(repeal_bills). 의안이 검색된다고 그 법률이 지금 시행 중인 것은 아니니, 폐지안의 처리 결과와 현행 여부를 따로 확인하세요.`]
      : []),
  ].join(" ");
}

export async function handleSearch(api: ApiClient, params: SearchParams, maxPageSize: number): Promise<ToolText> {
  const route = selectSearchRoute({ ...params });
  if (route.key !== SEARCH_ROUTES.all.key) assertPendingAge(params.status, params.age);

  const result = await api.fetchOpenAssembly(route.apiCode, buildQuery(route, params, maxPageSize));
  const format = route.key === SEARCH_ROUTES.recentEnglish.key ? formatEnglishRow : formatSearchRow;
  const suggestions = await suggestionsFor(api, params, result.totalCount);
  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({
        total: result.totalCount,
        items: result.rows.map(format),
        ...(route.notice ? { notice: route.notice } : {}),
        ...(suggestions.length > 0
          ? {
              suggestions,
              hint: suggestionHint(suggestions),
            }
          : {}),
      }),
    }],
  };
}
