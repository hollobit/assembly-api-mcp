/**
 * REST 경로 → 도구 매핑
 *
 * REST API는 별도 로직 없이 MCP 도구를 그대로 부른다.
 * 경로마다 어떤 도구를 어떤 고정 인자로 부르는지만 여기서 정한다.
 */

export type RouteProfile = "lite" | "full";

/** 정적 데이터(의원, 위원회, API 목록): 1시간 */
const CACHE_STATIC = 3600;
/** 자주 바뀌는 데이터(의안, 일정): 1분 */
const CACHE_DYNAMIC = 60;
const CACHE_NONE = 0;

export interface RouteDef {
  /** OpenAPI 형식 경로. {이름}은 경로 인자다. */
  readonly path: string;
  readonly tool: string;
  readonly operationId: string;
  readonly summary: string;
  readonly profile: RouteProfile;
  readonly cacheMaxAge: number;
  /** 항상 넣는 인자 (쿼리로 덮어쓸 수 없다) */
  readonly fixed?: Readonly<Record<string, unknown>>;
  /** true면 도구 스키마에 없는 쿼리 인자를 params 객체로 모아 넘긴다 (query_assembly) */
  readonly passthroughParams?: boolean;
}

export const ROUTES: readonly RouteDef[] = [
  { path: "/api/members", tool: "assembly_member", operationId: "searchMembers", summary: "국회의원 검색·상세·분석", profile: "lite", cacheMaxAge: CACHE_STATIC },
  { path: "/api/legislators/{name}/analysis", tool: "assembly_member", operationId: "analyzeLegislator", summary: "의원 의정활동 종합 분석", profile: "lite", cacheMaxAge: CACHE_NONE, fixed: { analyze: true } },
  { path: "/api/bills", tool: "assembly_bill", operationId: "searchBills", summary: "법안 검색·상세·통계", profile: "lite", cacheMaxAge: CACHE_DYNAMIC },
  { path: "/api/legislation/track", tool: "assembly_bill", operationId: "trackLegislation", summary: "주제별 법안 추적 (keywords)", profile: "lite", cacheMaxAge: CACHE_NONE, fixed: { mode: "track" } },
  { path: "/api/bills/review", tool: "bill_detail", operationId: "getBillReview", summary: "법안 심사 경과 (bill_id 필요)", profile: "full", cacheMaxAge: CACHE_DYNAMIC, fixed: { fields: ["lifecycle", "meetings"] } },
  { path: "/api/bills/history", tool: "bill_detail", operationId: "getBillHistory", summary: "법안 처리 이력 (bill_id 필요)", profile: "full", cacheMaxAge: CACHE_DYNAMIC, fixed: { fields: ["lifecycle"] } },
  { path: "/api/bills/{bill_id}", tool: "bill_detail", operationId: "getBillDetail", summary: "법안 심층 조회", profile: "full", cacheMaxAge: CACHE_DYNAMIC },
  { path: "/api/schedule", tool: "assembly_session", operationId: "getSchedule", summary: "국회 일정", profile: "lite", cacheMaxAge: CACHE_DYNAMIC, fixed: { type: "schedule" } },
  { path: "/api/meetings", tool: "assembly_session", operationId: "searchMeetings", summary: "회의록 검색·상세", profile: "lite", cacheMaxAge: CACHE_DYNAMIC, fixed: { type: "meeting" } },
  { path: "/api/votes", tool: "assembly_session", operationId: "getVotes", summary: "본회의 표결", profile: "lite", cacheMaxAge: CACHE_DYNAMIC, fixed: { type: "vote" } },
  { path: "/api/org", tool: "assembly_org", operationId: "getOrg", summary: "위원회·청원·입법예고·보도자료 (type으로 선택)", profile: "lite", cacheMaxAge: CACHE_DYNAMIC },
  { path: "/api/legislation/notices", tool: "assembly_org", operationId: "getLegislationNotices", summary: "입법예고", profile: "lite", cacheMaxAge: CACHE_DYNAMIC, fixed: { type: "legislation_notice" } },
  { path: "/api/discover", tool: "discover_apis", operationId: "discoverApis", summary: "국회 API 탐색", profile: "lite", cacheMaxAge: CACHE_STATIC },
  { path: "/api/query/{api_code}", tool: "query_assembly", operationId: "queryAssembly", summary: "국회 API 직접 호출 (나머지 쿼리 인자는 API 인자로 전달)", profile: "lite", cacheMaxAge: CACHE_DYNAMIC, passthroughParams: true },
  { path: "/api/committees", tool: "committee_detail", operationId: "getCommittees", summary: "위원회 상세·위원 명단", profile: "full", cacheMaxAge: CACHE_STATIC },
  { path: "/api/petitions", tool: "petition_detail", operationId: "searchPetitions", summary: "청원 검색·상세·통계", profile: "full", cacheMaxAge: CACHE_DYNAMIC },
  { path: "/api/research", tool: "research_data", operationId: "searchResearch", summary: "국회 연구자료 통합 검색", profile: "full", cacheMaxAge: CACHE_DYNAMIC },
  { path: "/api/library", tool: "research_data", operationId: "searchLibrary", summary: "국회도서관 자료 검색", profile: "full", cacheMaxAge: CACHE_DYNAMIC, fixed: { source: "library" } },
  { path: "/api/budget", tool: "research_data", operationId: "getBudgetAnalysis", summary: "국회예산정책처 분석자료 검색", profile: "full", cacheMaxAge: CACHE_DYNAMIC, fixed: { source: "budget" } },
  { path: "/api/nabo", tool: "get_nabo", operationId: "getNabo", summary: "예산정책처 보고서·간행물·채용", profile: "full", cacheMaxAge: CACHE_DYNAMIC },
];

export function pathParamNames(path: string): readonly string[] {
  return [...path.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
}

/** 경로 정의를 정규식으로 바꾼다. {이름} 자리는 슬래시가 없는 한 토막이다. */
export function pathPattern(path: string): RegExp {
  const escaped = path.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{[^}]+\}/g, "([^/]+)");
  return new RegExp(`^${escaped}$`);
}

/** 도구 응답의 status를 HTTP 상태 코드로 바꾼다. */
export function httpStatusFor(status: unknown, isError: boolean): number {
  if (!isError) return 200;
  switch (status) {
    case "MISSING_PARAMETER":
    case "INVALID_PARAMETER":
      return 400;
    case "AUTH_ERROR":
    case "MISSING_KEY":
      return 401;
    case "UNKNOWN_API":
    case "UNKNOWN_TOOL":
      return 404;
    case "RATE_LIMITED":
      return 429;
    case "UPSTREAM_ERROR":
    case "NETWORK_ERROR":
      return 502;
    case "REQUEST_TIMEOUT":
      return 504;
    default:
      return 500;
  }
}
