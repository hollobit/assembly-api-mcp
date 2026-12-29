/**
 * 국회 연구자료 통합 검색 도구 (Full 전용)
 *
 * - research_data: 국회도서관·입법조사처·예산정책처·국회사무처 발간물·미래연구원 자료를
 *   기관별 "제공 자료 통합 API"로 제목 검색한다.
 *
 * 통합 API는 제목(MTR_TTL) 부분 일치만 지원한다. (KEYWORD 인자는 무시된다.)
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../../config.js";
import { createApiClient, type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { formatToolError } from "../helpers.js";
import { registerAssemblyTool } from "../shared/register.js";
import { pageParam, pageSizeParam } from "../shared/paging.js";

interface SourceInfo {
  readonly code: string;
  readonly org: string;
}

const SOURCE_APIS = {
  library: { code: API_CODES.LIBRARY_SEARCH, org: "국회도서관" },
  research: { code: API_CODES.RESEARCH_REPORTS, org: "국회입법조사처" },
  budget: { code: API_CODES.BUDGET_ANALYSIS, org: "국회예산정책처" },
  publications: { code: "ALLNASPBLM", org: "국회사무처 발간물" },
  future: { code: "ALLNAFIPBLM", org: "국회미래연구원" },
} as const satisfies Record<string, SourceInfo>;

type SourceKey = keyof typeof SOURCE_APIS;
const SOURCE_KEYS = Object.keys(SOURCE_APIS) as readonly SourceKey[];

// all_integrated는 v0.7 이하 호환용 (all과 동일)
const SOURCES = [...SOURCE_KEYS, "all", "all_integrated"] as const;
type Source = (typeof SOURCES)[number];

type Row = Readonly<Record<string, unknown>>;

function formatRow(row: Row): Record<string, unknown> {
  return {
    구분: row.MTR_DIV ?? null,
    제목: row.MTR_TTL ?? null,
    ...(row.WRT_DEPT ? { 작성부서: row.WRT_DEPT } : {}),
    ...(row.AUT_NM ? { 저자: row.AUT_NM } : {}),
    작성일: row.WRT_DT ?? null,
    링크: row.LINK_URL ?? null,
  };
}

async function searchSource(
  api: ApiClient,
  source: SourceInfo,
  keyword: string,
  page: number,
  pSize: number,
): Promise<Record<string, unknown>> {
  const result = await api.fetchOpenAssembly(source.code, {
    MTR_TTL: keyword,
    pIndex: page,
    pSize,
  });
  return {
    기관: source.org,
    total: result.totalCount,
    items: result.rows.map(formatRow),
  };
}

export function registerResearchDataTool(
  server: McpServer,
  config: AppConfig,
): void {
  const api = createApiClient(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "research_data",
      title: "국회 연구자료 검색",
      description: "국회 소속 기관의 연구자료·보고서를 제목으로 통합 검색합니다. 국회도서관, 입법조사처, 예산정책처, 국회사무처 발간물, 국회미래연구원을 한 번에 조회.",
    },
    {
      keyword: z.string().describe("제목 검색어 (부분 일치, 예: 인공지능)"),
      source: z
        .enum(SOURCES)
        .optional()
        .describe("검색 대상 (기본: all). library=국회도서관, research=입법조사처, budget=예산정책처, publications=국회사무처 발간물, future=국회미래연구원"),
      page: pageParam("페이지 번호 (기본: 1)"),
      page_size: pageSizeParam("기관별 결과 수 (기본: 10, 최대: 100)"),
    },
    async (params) => {
      try {
        const source: Source = params.source ?? "all";
        const pSize = Math.min(params.page_size ?? 10, config.apiResponse.maxPageSize);
        const page = params.page ?? 1;
        const targets: readonly SourceKey[] =
          source === "all" || source === "all_integrated" ? SOURCE_KEYS : [source];

        const settled = await Promise.allSettled(
          targets.map((key) => searchSource(api, SOURCE_APIS[key], params.keyword, page, pSize)),
        );

        // 모든 기관 조회가 실패하면 "0건"이 아니라 오류다
        const firstFailure = settled.find((r) => r.status === "rejected");
        if (firstFailure && settled.every((r) => r.status === "rejected")) {
          return formatToolError(firstFailure.reason);
        }

        const sections = Object.fromEntries(
          targets.map((key, i) => {
            const r = settled[i];
            return [
              key,
              r.status === "fulfilled"
                ? r.value
                : { 기관: SOURCE_APIS[key].org, error: String(r.reason) },
            ];
          }),
        );
        const total = settled.reduce(
          (sum, r) => sum + (r.status === "fulfilled" ? Number(r.value.total ?? 0) : 0),
          0,
        );

        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({ keyword: params.keyword, source, total, ...sections }),
          }],
        };
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}
