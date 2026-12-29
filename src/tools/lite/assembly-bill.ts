/**
 * Lite 의안 통합 도구 — assembly_bill
 *
 * search_bills + track_legislation + stats를 단일 도구로 통합합니다.
 *
 * 모드 자동 감지:
 * - bill_id 제공 → detail (BILL_DETAIL + BILL_PROPOSERS)
 * - keywords 제공 → track (키워드 병렬 검색 + 처리 경과, bill-track.ts)
 * - mode="stats"  → stats (5개 통계 API 병렬 호출)
 * - 그 외         → search (status별 API 코드 매핑)
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../../config.js";
import { createApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { invalidParameter } from "../../api/errors.js";
import { formatToolError } from "../helpers.js";
import { resolveBill, fetchProposers, formatBillCore, formatLifecycle, isBillNo } from "../shared/bill-lookup.js";
import { fetchBillSummary } from "../shared/bill-sections.js";
import { pageParam, pageSizeParam } from "../shared/paging.js";
import { handleTrack, PROPOSER_KIND_BY_TYPE, type ProgressSender } from "./bill-track.js";
import { registerAssemblyTool } from "../shared/register.js";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

type BillStatus = "all" | "pending" | "processed" | "recent";
type BillMode = "search" | "track" | "stats";

const STATUS_API_MAP: Readonly<Record<BillStatus, string>> = {
  all: API_CODES.MEMBER_BILLS,
  pending: API_CODES.BILL_PENDING,
  processed: API_CODES.BILL_PROCESSED,
  recent: API_CODES.RECENT_PLENARY_BILLS,
};

const AGE_NOT_REQUIRED: ReadonlySet<BillStatus> = new Set(["pending"]);

const STATS_API_CODES: readonly { readonly key: string; readonly code: string }[] = [
  { key: "main", code: API_CODES.BILL_STATS_MAIN },
  { key: "committee", code: API_CODES.BILL_STATS_COMMITTEE },
  { key: "proposer", code: API_CODES.BILL_STATS_PROPOSER },
  { key: "law_division", code: API_CODES.BILL_STATS_LAW_DIV },
  { key: "law_committee", code: API_CODES.BILL_STATS_LAW_COMMITTEE },
];

/** stats 모드 기본 조회 대상 */
const SUMMARY_STATS: ReadonlySet<string> = new Set(["main", "proposer"]);

const DEFAULT_SEARCH_PAGE_SIZE = 20;
const MAX_CO_PROPOSERS = 5;

// ---------------------------------------------------------------------------
// Formatters (immutable)
// ---------------------------------------------------------------------------

function formatSearchRow(
  row: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  // API마다 필드명이 다르다: 발의법률안(COMMITTEE/PROC_RESULT/DETAIL_LINK),
  // 계류·처리·최근처리(CURR_COMMITTEE/PROC_RESULT_CD/LINK_URL), 통합(PPSR_NM/JRCMIT_NM/PPSL_DT)
  const entries: readonly (readonly [string, unknown])[] = [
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
  ];
  return Object.fromEntries(entries.filter(([, v]) => v !== undefined && v !== null && v !== ""));
}

function detectMode(params: {
  readonly bill_id?: string;
  readonly keywords?: string;
  readonly mode?: string;
  readonly bill_type?: string;
}): BillMode | "detail" {
  if (params.bill_id) return "detail";
  if (params.keywords) return "track";
  // 추적 모드인데 키워드가 없으면 무관한 전체 목록이 나가지 않게 막는다
  if (params.mode === "track") throw new Error('필수 인자가 빠졌습니다: keywords (예: keywords="AI,인공지능")');
  if (params.mode === "stats") return "stats";
  return "search";
}

/** 추적 모드가 받지 않는 인자 중 호출자가 값을 준 것 */
function ignoredInTrack(params: Readonly<Record<string, unknown>>): readonly string[] {
  const given = (name: string): boolean => params[name] !== undefined && params[name] !== "";
  return [
    ...["bill_name", "keyword", "proposer", "committee"].filter(given),
    ...(given("status") && params.status !== "all" ? ["status"] : []),
    ...(typeof params.page === "number" && params.page > 1 ? ["page"] : []),
  ];
}

function buildSearchQuery(
  params: {
    readonly bill_name?: string;
    readonly proposer?: string;
    readonly committee?: string;
    readonly status?: BillStatus;
    readonly age?: number;
    readonly page?: number;
    readonly page_size?: number;
  },
  maxPageSize: number,
): { readonly apiCode: string; readonly queryParams: Record<string, string | number> } {
  const status: BillStatus = params.status ?? "all";
  const apiCode = STATUS_API_MAP[status];
  const queryParams: Record<string, string | number> = {};

  if (!AGE_NOT_REQUIRED.has(status)) {
    queryParams.AGE = params.age ?? CURRENT_AGE;
  }

  if (params.bill_name) queryParams.BILL_NAME = params.bill_name;
  if (params.proposer) queryParams.PROPOSER = params.proposer;
  if (params.committee) queryParams.COMMITTEE = params.committee;
  if (params.page) queryParams.pIndex = params.page;
  if (params.page_size) {
    queryParams.pSize = Math.min(params.page_size, maxPageSize);
  }

  return { apiCode, queryParams };
}

// ---------------------------------------------------------------------------
// 의안정보 통합 검색 (제안자 종류 무관)
// ---------------------------------------------------------------------------

/**
 * 기본 검색은 의원 발의 법률안만 본다. 위원회 대안·정부 제출안까지 찾을 때는
 * 의안정보 통합 API를 쓴다. 이 API는 제안자 이름으로는 거르지 못한다.
 */
async function searchAllProposers(
  api: ReturnType<typeof createApiClient>,
  params: {
    readonly bill_type: string;
    readonly strict?: boolean;
    readonly bill_name?: string;
    readonly proposer?: string;
    readonly status?: string;
    readonly committee?: string;
    readonly age?: number;
    readonly page?: number;
    readonly page_size?: number;
  },
  maxPageSize: number,
): Promise<{ content: { type: "text"; text: string }[] }> {
  const kind = PROPOSER_KIND_BY_TYPE[params.bill_type];
  // 통합 API가 받지 않는 조건은 조용히 버리지 않고 알린다
  const ignored = [
    ...(params.proposer ? ["proposer"] : []),
    ...(params.status && params.status !== "all" ? ["status"] : []),
  ];
  assertNothingIgnored(params.strict, ignored, "bill_type 검색");
  const result = await api.fetchOpenAssembly(API_CODES.ALL_BILLS, {
    ERACO: `제${String(params.age ?? CURRENT_AGE)}대`,
    ...(params.bill_name ? { BILL_NM: params.bill_name } : {}),
    ...(params.committee ? { JRCMIT_NM: params.committee } : {}),
    ...(kind ? { PPSR_KND: kind } : {}),
    pIndex: params.page ?? 1,
    pSize: Math.min(params.page_size ?? DEFAULT_SEARCH_PAGE_SIZE, maxPageSize),
  });
  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({
        total: result.totalCount,
        items: result.rows.map(formatSearchRow),
        ...(ignored.length > 0
          ? { ignored_filters: ignored, notice: `bill_type을 주면 ${ignored.join("·")} 조건은 적용되지 않습니다. 이 조건으로 찾으려면 bill_type 없이 검색하세요.` }
          : {}),
      }),
    }],
  };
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

/** strict=true면 적용하지 못한 조건이 하나라도 있을 때 조회하지 않고 거절한다. */
function assertNothingIgnored(strict: boolean | undefined, ignored: readonly string[], reason: string): void {
  if (!strict || ignored.length === 0) return;
  throw invalidParameter(
    `조건을 모두 적용할 수 없어 올바르지 않습니다(strict=true): ${reason}에서는 ${ignored.join("·")} 조건이 적용되지 않습니다. 그 조건을 빼거나 strict를 끄세요.`,
  );
}

// ---------------------------------------------------------------------------
// Mode handlers
// ---------------------------------------------------------------------------

/** 제안이유 조회 결과. 실패는 "없음"과 구분해 알린다. */
async function summarySection(
  api: ReturnType<typeof createApiClient>,
  billNo: string,
): Promise<Record<string, unknown>> {
  if (!billNo) return { 제안이유_오류: "의안번호를 확인하지 못해 제안이유를 조회하지 못했습니다." };
  try {
    const summary = await fetchBillSummary(api, billNo);
    return { 제안이유_주요내용: summary ?? null };
  } catch (err: unknown) {
    return { 제안이유_오류: err instanceof Error ? err.message : String(err) };
  }
}

async function handleDetail(
  api: ReturnType<typeof createApiClient>,
  params: { readonly bill_id: string; readonly include_summary?: boolean },
): Promise<{ content: { type: "text"; text: string }[] }> {
  const key = params.bill_id.trim();
  // 의안ID를 받았으면 발의자 명단을 기본정보와 동시에 조회한다 (의안번호는 ID를 알아낸 뒤에야 가능)
  const earlyProposers = isBillNo(key)
    ? undefined
    : fetchProposers(api, key, 100).catch(() => undefined);
  const bill = await resolveBill(api, key);

  if (!bill) {
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({ total: 0, items: [], query: { bill_id: params.bill_id } }),
      }],
    };
  }

  // 발의자 명단은 실패해도 상세 응답을 막지 않는다
  const [proposers, summary] = await Promise.all([
    earlyProposers ?? (bill.billId ? fetchProposers(api, bill.billId, 100).catch(() => undefined) : undefined),
    params.include_summary ? summarySection(api, bill.billNo) : undefined,
  ]);

  const { 본문안내, ...core } = formatBillCore(bill);
  const detail: Record<string, unknown> = {
    ...core,
    ...(summary ?? { 본문안내 }),
    ...(proposers && proposers.total > 0
      ? {
          발의자: proposers.items.slice(0, MAX_CO_PROPOSERS).map((p) => ({
            이름: p.이름, 정당: p.정당, 대표구분: p.대표구분,
          })),
          발의자_총수: proposers.total,
        }
      : {}),
    심사경과: formatLifecycle(bill.row),
  };

  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({
        total: 1,
        items: [detail],
        ...(typeof summary?.["제안이유_오류"] === "string"
          ? { section_errors: { summary: summary["제안이유_오류"] } }
          : {}),
      }),
    }],
  };
}

async function handleSearch(
  api: ReturnType<typeof createApiClient>,
  params: {
    readonly bill_name?: string;
    readonly proposer?: string;
    readonly committee?: string;
    readonly status?: BillStatus;
    readonly age?: number;
    readonly page?: number;
    readonly page_size?: number;
    readonly bill_type?: string;
    readonly strict?: boolean;
    readonly lang?: string;
  },
  maxPageSize: number,
): Promise<{ content: { type: "text"; text: string }[] }> {
  // bill_type → 의안정보 통합 API (위원회 대안·정부 제출안까지 포함)
  if (params.bill_type) {
    return searchAllProposers(api, { ...params, bill_type: params.bill_type }, maxPageSize);
  }
  assertPendingAge(params.status, params.age);

  // committee + status="pending" → 위원회 계류법률안 API (CURR_COMMITTEE 필수, 부분 일치)
  if (params.committee && params.status === "pending") {
    const result = await api.fetchOpenAssembly("ndiwuqmpambgvnfsj", {
      CURR_COMMITTEE: params.committee,
      ...(params.bill_name ? { BILL_NAME: params.bill_name } : {}),
      ...(params.proposer ? { PROPOSER: params.proposer } : {}),
      pIndex: params.page ?? 1,
      pSize: Math.min(params.page_size ?? DEFAULT_SEARCH_PAGE_SIZE, maxPageSize),
    });
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({ total: result.totalCount, items: result.rows.map(formatSearchRow) }),
      }],
    };
  }

  const { apiCode: baseApiCode, queryParams } = buildSearchQuery(params, maxPageSize);
  // lang="en" + status="recent" → 영문 최신 처리 의안 API
  const apiCode = (params.lang === "en" && (params.status ?? "all") === "recent")
    ? "ENBCONFBILL"
    : baseApiCode;
  const result = await api.fetchOpenAssembly(apiCode, queryParams);
  const formatted = result.rows.map(formatSearchRow);

  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({ total: result.totalCount, items: formatted }),
    }],
  };
}

async function handleStats(
  api: ReturnType<typeof createApiClient>,
  params: { readonly age?: number; readonly detail?: boolean },
): Promise<{ content: { type: "text"; text: string }[] }> {
  const age = params.age ?? CURRENT_AGE;
  // 세부 통계(위원회별 등)는 응답이 2만 자를 넘어 요청할 때만 조회한다
  const targets = params.detail
    ? STATS_API_CODES
    : STATS_API_CODES.filter(({ key }) => SUMMARY_STATS.has(key));

  // 처리 의안통계 5종은 ERACO("제22대") 필수, 계류·역대 통계는 인자 없이 전체를 준다
  const eraco = `제${age}대`;
  const loadTargets = Promise.all(
    targets.map(({ key, code }) =>
      api
        .fetchOpenAssembly(code, { ERACO: eraco, pSize: 100 })
        .then((result) => ({ key, total: result.totalCount, rows: result.rows, error: undefined as string | undefined }))
        .catch((err: unknown) => ({
          key,
          total: 0,
          rows: [] as readonly Record<string, unknown>[],
          error: String(err) as string | undefined,
        })),
    ),
  );
  const loadExtras = Promise.allSettled([
    params.detail
      ? api.fetchOpenAssembly("BILLCNTRSVT", { pSize: 100 })
      : Promise.reject(new Error("세부 통계 생략")),
    api.fetchOpenAssembly("nzivskufaliivfhpb", { ERACO: eraco, pSize: 100 }),
  ]);
  // 통계 API는 서로 의존하지 않으므로 한꺼번에 기다린다
  const [results, [pendingStatsResult, historicalStatsResult]] = await Promise.all([loadTargets, loadExtras]);

  const stats: Record<string, unknown> = {
    age,
    ...(params.detail ? {} : { notice: "총괄·발의주체별 통계입니다. 위원회별·의안종류별·계류 통계는 stats_detail=true로 조회하세요." }),
  };
  for (const { key, total, rows, error } of results) {
    stats[key] = error ? { total, items: rows, error } : { total, items: rows };
  }

  if (pendingStatsResult.status === "fulfilled" && pendingStatsResult.value.rows.length > 0) {
    stats.pending_stats = {
      total: pendingStatsResult.value.totalCount,
      items: pendingStatsResult.value.rows,
    };
  }
  if (historicalStatsResult.status === "fulfilled" && historicalStatsResult.value.rows.length > 0) {
    stats.historical_stats = {
      total: historicalStatsResult.value.totalCount,
      items: historicalStatsResult.value.rows,
    };
  }

  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify(stats),
    }],
  };
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

export function registerAssemblyBillTool(
  server: McpServer,
  config: AppConfig,
): void {
  const api = createApiClient(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "assembly_bill",
      title: "법안 검색·상세·통계",
      description: "국회 의안을 검색·추적·분석합니다. 의안명/제안자로 검색, bill_id로 상세, keywords로 주제 추적, mode=stats로 통계 조회, bill_id와 include_summary=true로 제안이유까지. 기본 검색은 의원 발의 법률안이며, 위원회 대안·정부 제출안까지 찾으려면 bill_type=\"all\"을 준다.",
    },
    {
      bill_name: z
        .string()
        .optional()
        .describe("의안명 (부분 일치 검색, 예: 인공지능)"),
      keyword: z
        .string()
        .optional()
        .describe("bill_name과 같다 (의안명 검색어)"),
      bill_id: z
        .string()
        .optional()
        .describe("의안 ID(PRC_…) 또는 의안번호(예: 2203072). 지정 시 상세 조회 모드"),
      proposer: z
        .string()
        .optional()
        .describe("제안자/대표발의자 이름"),
      committee: z
        .string()
        .optional()
        .describe("소관위원회명"),
      status: z
        .enum(["all", "pending", "processed", "recent"])
        .optional()
        .describe(
          "상태 필터: all(전체), pending(계류), processed(처리완료), recent(최근 본회의). 기본: all",
        ),
      bill_type: z
        .enum(["alternative", "government", "all"])
        .optional()
        .describe("제안자 종류: alternative(위원회 대안·위원회안), government(정부 제출), all(의원·위원장·정부 모두). 생략하면 의원 발의 법률안만 검색"),
      strict: z
        .boolean()
        .optional()
        .describe("true면 응답의 ignored_filters에 실릴 조건(bill_type 검색의 status·proposer, 추적 모드의 bill_name·committee·status·page 등)이 있을 때 조회하지 않고 INVALID_PARAMETER로 거절. 건수를 자동 집계할 때 사용 (기본: false, 경고만)"),
      keywords: z
        .string()
        .optional()
        .describe('검색 키워드 (쉼표로 구분, 예: "AI,인공지능") — 지정 시 track 모드'),
      mode: z
        .enum(["search", "track", "stats"])
        .optional()
        .describe("모드: search(검색), track(추적), stats(통계). 기본: 파라미터로 자동 감지"),
      stats_detail: z
        .boolean()
        .optional()
        .describe("stats 모드: true면 위원회별·의안종류별 세부 통계까지 (기본: 총괄·발의주체별만)"),
      include_history: z
        .boolean()
        .optional()
        .describe("track 모드: 상위 5건의 처리 경과(소관위→법사위→본회의→공포)·소관위 회의·회의록 포함 (기본: false)"),
      include_summary: z
        .boolean()
        .optional()
        .describe("상세 모드(bill_id): 제안이유 및 주요내용 포함 (기본: false). 조문 전문은 아니다"),
      lang: z
        .enum(["en"])
        .optional()
        .describe("언어: en이면 영문 API 사용 (status=recent 검색 모드만 지원)"),
      age: z
        .number()
        .optional()
        .describe(`대수 (예: 22 = 제22대 국회, 기본: ${CURRENT_AGE})`),
      page: pageParam("페이지 번호 (기본: 1, search 모드 전용)"),
      page_size: pageSizeParam("페이지 크기 (search 기본: 20, track은 키워드별 건수로 기본: 10, 최대: 100)"),
    },
    async (params, extra) => {
      try {
        const resolvedMode = detectMode({
          bill_id: params.bill_id,
          keywords: params.keywords,
          mode: params.mode,
          bill_type: params.bill_type,
        });

        switch (resolvedMode) {
          case "detail":
            return handleDetail(api, {
              bill_id: params.bill_id!,
              include_summary: params.include_summary,
            });

          case "track": {
            const trackIgnored = ignoredInTrack(params);
            assertNothingIgnored(params.strict, trackIgnored, "추적 모드(keywords)");
            return handleTrack(
              api,
              {
                keywords: params.keywords!,
                age: params.age,
                include_history: params.include_history,
                page_size: params.page_size,
                bill_type: params.bill_type,
                ignored: trackIgnored,
              },
              extra as ProgressSender,
              config.apiResponse.maxPageSize,
            );
          }

          case "stats":
            return handleStats(api, { age: params.age, detail: params.stats_detail });

          case "search":
            return handleSearch(
              api,
              {
                bill_name: params.bill_name ?? params.keyword,
                proposer: params.proposer,
                committee: params.committee,
                status: params.status as BillStatus | undefined,
                age: params.age,
                page: params.page,
                page_size: params.page_size,
                bill_type: params.bill_type,
                strict: params.strict,
                lang: params.lang,
              },
              config.apiResponse.maxPageSize,
            );
        }
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}
