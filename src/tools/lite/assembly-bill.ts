/**
 * Lite 의안 통합 도구 — assembly_bill
 *
 * search_bills + track_legislation + stats를 단일 도구로 통합합니다.
 *
 * 모드 자동 감지:
 * - bill_id 제공 → detail (BILL_DETAIL + BILL_PROPOSERS)
 * - keywords 제공 → track (키워드 병렬 검색 + 처리 경과, bill-track.ts)
 * - mode="stats"  → stats (통계 API 병렬 호출, bill-stats.ts)
 * - 그 외         → search (조건별 API 선택, bill-search.ts)
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../../config.js";
import { createApiClient } from "../../api/client.js";
import { CURRENT_AGE } from "../../api/codes.js";
import { formatToolError } from "../helpers.js";
import { resolveBill, assertBillAge, fetchProposers, formatBillCore, formatLifecycle, isBillNo, type ProposerSummary } from "../shared/bill-lookup.js";
import { fetchBillSummary } from "../shared/bill-sections.js";
import { pageParam, pageSizeParam } from "../shared/paging.js";
import { handleTrack, type ProgressSender } from "./bill-track.js";
import { registerAssemblyTool } from "../shared/register.js";
import { type BillToolMode, ignoredArgs, assertNothingIgnored, ignoredNotice, withIgnored } from "./bill-args.js";
import { handleStats } from "./bill-stats.js";
import { handleSearch, type BillStatus } from "./bill-search.js";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const MAX_CO_PROPOSERS = 5;

// ---------------------------------------------------------------------------
// Mode detection
// ---------------------------------------------------------------------------

function detectMode(params: {
  readonly bill_id?: string;
  readonly keywords?: string;
  readonly mode?: string;
  readonly bill_type?: string;
}): BillToolMode {
  if (params.bill_id) return "detail";
  if (params.keywords) return "track";
  // 추적 모드인데 키워드가 없으면 무관한 전체 목록이 나가지 않게 막는다
  if (params.mode === "track") throw new Error('필수 인자가 빠졌습니다: keywords (예: keywords="AI,인공지능")');
  if (params.mode === "stats") return "stats";
  return "search";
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

/** 발의자 명단. 실패해도 상세 응답을 막지 않되, 실패를 "명단 없음"으로 감추지 않는다. */
async function loadProposers(
  api: ReturnType<typeof createApiClient>,
  billId: string,
): Promise<ProposerSummary | { readonly error: string }> {
  try {
    return await fetchProposers(api, billId, 100);
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

async function handleDetail(
  api: ReturnType<typeof createApiClient>,
  params: { readonly bill_id: string; readonly include_summary?: boolean; readonly age?: number },
): Promise<{ content: { type: "text"; text: string }[] }> {
  const key = params.bill_id.trim();
  // 의안ID를 받았으면 발의자 명단을 기본정보와 동시에 조회한다 (의안번호는 ID를 알아낸 뒤에야 가능)
  const earlyProposers = isBillNo(key)
    ? undefined
    : loadProposers(api, key);
  const bill = await resolveBill(api, key);

  if (!bill) {
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify({ total: 0, items: [], query: { bill_id: params.bill_id } }),
      }],
    };
  }

  // bill_detail·표결 조회와 같은 기준으로, 의안의 실제 대수와 다른 age는 거절한다
  assertBillAge(bill, params.age);

  const [proposers, summary] = await Promise.all([
    earlyProposers ?? (bill.billId ? loadProposers(api, bill.billId) : undefined),
    params.include_summary ? summarySection(api, bill.billNo) : undefined,
  ]);

  const { 본문안내, ...core } = formatBillCore(bill);
  const detail: Record<string, unknown> = {
    ...core,
    ...(summary ?? { 본문안내 }),
    ...(proposers && !("error" in proposers) && proposers.total > 0
      ? {
          발의자: proposers.items.slice(0, MAX_CO_PROPOSERS).map((p) => ({
            이름: p.이름, 정당: p.정당, 대표구분: p.대표구분,
          })),
          발의자_총수: proposers.total,
        }
      : {}),
    심사경과: formatLifecycle(bill.row),
  };

  const sectionErrors = {
    ...(typeof summary?.["제안이유_오류"] === "string" ? { summary: summary["제안이유_오류"] } : {}),
    ...(proposers && "error" in proposers ? { proposers: proposers.error } : {}),
  };
  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({
        total: 1,
        items: [detail],
        ...(Object.keys(sectionErrors).length > 0 ? { section_errors: sectionErrors } : {}),
      }),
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
        .describe("true면 선택된 모드가 반영하지 못하는 조건(ignored_filters에 실릴 것. 예: bill_type 검색의 status·proposer, 추적 모드의 bill_name·committee·status·page, 통계 모드의 bill_name, 상세 모드의 bill_name·keywords)이 있을 때 조회하지 않고 INVALID_PARAMETER로 거절. 건수를 자동 집계할 때 사용 (기본: false, 경고만)"),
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

        // 모드가 반영하지 못하는 조건은 조회 전에 찾아, strict면 거절하고 아니면 응답에 알린다
        const ignored = ignoredArgs(resolvedMode, params);
        assertNothingIgnored(resolvedMode, params, ignored);
        const flag = (result: { content: { type: "text"; text: string }[] }) =>
          withIgnored(result, ignored, ignoredNotice(resolvedMode, params, ignored));

        switch (resolvedMode) {
          case "detail":
            return flag(await handleDetail(api, {
              bill_id: params.bill_id!,
              include_summary: params.include_summary,
              age: params.age,
            }));

          case "track":
            return handleTrack(
              api,
              {
                keywords: params.keywords!,
                age: params.age,
                include_history: params.include_history,
                page_size: params.page_size,
                bill_type: params.bill_type,
                ignored,
              },
              extra as ProgressSender,
              config.apiResponse.maxPageSize,
            );

          case "stats":
            return flag(await handleStats(api, { age: params.age, detail: params.stats_detail }));

          case "search":
            return flag(await handleSearch(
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
                lang: params.lang,
              },
              config.apiResponse.maxPageSize,
            ));
        }
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}
