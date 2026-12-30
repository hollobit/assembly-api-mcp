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
import { type AppConfig, hasAssemblyKey } from "../../config.js";
import { createApiClient, type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { formatToolError } from "../helpers.js";
import { registerAssemblyTool } from "../shared/register.js";
import { pageParam, pageSizeParam } from "../shared/paging.js";
import { sectionLists } from "../shared/paged-fit.js";
import { CURSOR_PATTERN, fetchWindow, formatCursor, parseCursor, type Position } from "./research-cursor.js";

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

interface Section {
  readonly 기관: string;
  readonly total: number;
  /** 이 목록이 시작한 위치 (앞서 받은 행 수) */
  readonly offset: number;
  readonly items: readonly Record<string, unknown>[];
}

/**
 * 기관 하나를 offset부터 count건 받는다.
 *
 * 전체 건수는 어느 위치에서 물어도 처음과 같아야 한다. 자료가 끝난 기관은 뒤쪽을 요청하면 행도 총수도 없이 오고,
 * 그 값을 그대로 더하면 같은 검색의 total이 응답마다 줄어든다(656 → 486). 그래서 cursor에 적힌 전체 건수를 먼저 쓰고,
 * 다 받은 기관은 다시 조회하지 않는다. cursor 없이 끝을 지난 쪽을 요청했으면 1쪽에 물어 채운다.
 */
async function searchSource(
  api: ApiClient,
  source: SourceInfo,
  keyword: string,
  position: Position,
  count: number,
  block: number,
): Promise<Section> {
  const { offset, total: known } = position;
  const section = (total: number, rows: readonly Row[]): Section =>
    ({ 기관: source.org, total, offset, items: rows.map(formatRow) });
  if (known !== undefined && offset >= known) return section(known, []);
  const wanted = known !== undefined ? Math.min(count, known - offset) : count;
  const window = await fetchWindow(api, { code: source.code, keyword, offset, count: wanted, block });
  if (known !== undefined) return section(known, window.rows);
  if (offset === 0 || window.rows.length > 0) return section(window.total, window.rows);
  const first = await api.fetchOpenAssembly(source.code, { MTR_TTL: keyword, pIndex: 1, pSize: count });
  return section(first.totalCount, []);
}

function isSection(value: unknown): value is Section {
  const section = value as Partial<Section> | null;
  return typeof section === "object" && section !== null && Array.isArray(section.items)
    && typeof section.total === "number" && typeof section.offset === "number";
}

/**
 * 응답에 실린 행까지를 받은 것으로 보고 다음 위치를 싣는다. 응답이 길어 목록이 줄면 봉투가 이 함수를 다시 부르므로,
 * cursor는 늘 실제로 실린 행의 다음을 가리킨다. 남은 것이 없으면 next_args를 싣지 않는다.
 * 조회에 실패한 기관은 같은 위치로 다시 묻도록 cursor에 남긴다(그 기관만 남았으면 이어받기를 권하지 않는다).
 */
function withCursor(payload: Record<string, unknown>, keyless: boolean): Record<string, unknown> {
  const { next_args: _stale, ...rest } = payload;
  if (keyless) return rest;
  const sections = SOURCE_KEYS.filter((key) => rest[key] !== undefined).map((key) => [key, rest[key]] as const);
  const positions = sections.map(([key, value]): readonly [string, Position] => {
    if (isSection(value)) return [key, { offset: value.offset + value.items.length, total: value.total }];
    return [key, { offset: Number((value as { offset?: unknown }).offset ?? 0) }];
  });
  const more = sections.some(([, value]) => isSection(value) && value.offset + value.items.length < value.total);
  // page는 cursor와 함께 쓰이지 않는다. 옮겨 적지 않도록 비운다.
  return more ? { ...rest, next_args: { cursor: formatCursor(positions), page: undefined } } : rest;
}

export function registerResearchDataTool(
  server: McpServer,
  config: AppConfig,
): void {
  const api = createApiClient(config);
  const keyless = !hasAssemblyKey(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "research_data",
      title: "국회 연구자료 검색",
      description: "국회 소속 기관의 연구자료·보고서를 제목으로 통합 검색합니다. 국회도서관, 입법조사처, 예산정책처, 국회사무처 발간물, 국회미래연구원을 한 번에 조회.",
      // 기관별 목록은 위치를 따로 가진다. 줄어든 목록의 다음 위치는 finish가 cursor에 다시 적는다.
      pagedLists: sectionLists,
      ownResume: true,
      finish: (payload) => withCursor(payload, keyless),
    },
    {
      keyword: z.string().describe("제목 검색어 (부분 일치, 예: 인공지능)"),
      source: z
        .enum(SOURCES)
        .optional()
        .describe("검색 대상 (기본: all). library=국회도서관, research=입법조사처, budget=예산정책처, publications=국회사무처 발간물, future=국회미래연구원"),
      page: pageParam("페이지 번호 (기본: 1). 이어 받을 때는 page 대신 응답의 next_args(cursor)를 그대로 넘기세요"),
      page_size: pageSizeParam("기관별 결과 수 (기본: 10, 최대: 100)"),
      cursor: z
        .string()
        .regex(CURSOR_PATTERN, "cursor는 응답의 next_args.cursor를 그대로 넘깁니다 (예: budget:37/486)")
        .optional()
        .describe("이어받기 위치. 응답의 next_args.cursor를 그대로 넘깁니다 (기관:받은 건수/전체, 쉼표로 구분). 주면 page는 쓰지 않습니다"),
    },
    async (params) => {
      try {
        const source: Source = params.source ?? "all";
        const pSize = Math.min(params.page_size ?? 10, config.apiResponse.maxPageSize);
        const targets: readonly SourceKey[] =
          source === "all" || source === "all_integrated" ? SOURCE_KEYS : [source];
        // 위치: cursor가 있으면 기관마다 따로, 없으면 모든 기관이 같은 쪽에서 시작한다
        const given = typeof params.cursor === "string" ? parseCursor(params.cursor, targets) : undefined;
        const pageStart = given ? 0 : ((params.page ?? 1) - 1) * pSize;
        const positionOf = (key: SourceKey): Position => given?.get(key) ?? { offset: pageStart };

        const settled = await Promise.allSettled(
          targets.map((key) => searchSource(api, SOURCE_APIS[key], params.keyword, positionOf(key), pSize, config.apiResponse.maxPageSize)),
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
                : { 기관: SOURCE_APIS[key].org, offset: positionOf(key).offset, error: String(r.reason) },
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
