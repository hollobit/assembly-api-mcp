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
import { CURSOR_PATTERN, fetchWindow, formatCursor, isStaleCursor, parseCursor, queryMark, staleCursor, type Position } from "./research-cursor.js";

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
 * 그 값을 그대로 더하면 같은 검색의 total이 응답마다 줄어든다(656 → 486). cursor 없이 끝을 지난 쪽을 요청했으면 1쪽에 물어 채운다.
 *
 * cursor에 전체 건수가 적혀 있으면 지금의 건수와 같아야 한다. 다르면 그 cursor의 위치는 다른 목록의 것이다
 * (검색어를 바꿨거나 그 사이 자료가 늘거나 줄었다). 믿고 이어 가면 0행을 되풀이하거나 행을 빠뜨린다.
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
  const firstPage = (): ReturnType<ApiClient["fetchOpenAssembly"]> =>
    api.fetchOpenAssembly(source.code, { MTR_TTL: keyword, pIndex: 1, pSize: count });
  const changed = (now: number): Error =>
    staleCursor(`${source.org}의 검색 결과가 cursor를 받은 때와 다릅니다(전체 ${String(known)}건 → ${String(now)}건). 검색어가 바뀌었거나 자료가 달라졌습니다.`);

  if (known !== undefined && offset >= known) {
    // 다 받은 기관: 행은 받지 않고 건수만 확인한다 (처음 받은 1쪽이라 대개 캐시에 있다)
    const now = api.keyless ? known : (await firstPage()).totalCount;
    if (now !== known) throw changed(now);
    return section(known, []);
  }
  const wanted = known !== undefined ? Math.min(count, known - offset) : count;
  const window = await fetchWindow(api, { code: source.code, keyword, offset, count: wanted, block });
  if (known !== undefined) {
    // 체험 모드는 표본 밖을 받을 수 없어 비어도 자료가 바뀐 것이 아니다
    if (!api.keyless && (window.total !== known || window.rows.length === 0)) {
      // 끝을 지난 위치를 물으면 총수가 0으로 온다. 지금의 건수는 1쪽에서 읽는다
      throw changed(window.rows.length === 0 ? (await firstPage()).totalCount : window.total);
    }
    return section(known, window.rows);
  }
  if (offset === 0 || window.rows.length > 0) return section(window.total, window.rows);
  return section((await firstPage()).totalCount, []);
}

/**
 * 조회에 실패한 기관의 묶음. 위치와 함께 직전에 확인한 전체 건수(known_total)를 남긴다.
 * 건수를 버리면 다시 시도하는 cursor가 "budget:25"가 되어, 복구된 뒤 자료 수가 달라졌는지 대조하지 못한다
 * (26건이 27건이 되어도 그대로 이어 받아 앞 행을 빠뜨리고 한 행을 두 번 받는다).
 */
function failedSection(org: string, position: Position, reason: unknown): Record<string, unknown> {
  return {
    기관: org,
    offset: position.offset,
    ...(position.total !== undefined ? { known_total: position.total } : {}),
    error: String(reason),
  };
}

function isSection(value: unknown): value is Section {
  const section = value as Partial<Section> | null;
  return typeof section === "object" && section !== null && Array.isArray(section.items)
    && typeof section.total === "number" && typeof section.offset === "number";
}

/** 같은 자료인지 가리는 값: 제목·작성일·링크가 모두 같으면 같은 기록이다 */
const identityOf = (item: Record<string, unknown>): string => JSON.stringify([item["제목"], item["작성일"], item["링크"]]);

/**
 * 원자료에는 같은 기록이 두 번 실린 행이 있다('경제'의 입법조사처 79·80번째). 행은 원자료 그대로 싣되
 * (빼면 total·cursor의 행 위치와 어긋난다), 이 응답의 목록에서 앞 행과 같은 기록이 몇 건인지 duplicate_rows로 알린다.
 * 행 수를 자료 건수로 읽지 않도록 하는 표시다. 서로 다른 응답에 나뉘어 실린 중복은 셀 수 없다.
 */
function withDuplicateCounts(payload: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(payload).map(([key, value]) => {
    if (!isSection(value)) return [key, value];
    const { duplicate_rows: _old, ...section } = value as Section & { duplicate_rows?: number };
    const duplicates = section.items.length - new Set(section.items.map(identityOf)).size;
    return [key, duplicates > 0 ? { ...section, duplicate_rows: duplicates } : section];
  }));
}

/**
 * 응답에 실린 행까지를 받은 것으로 보고 다음 위치를 싣는다. 응답이 길어 목록이 줄면 봉투가 이 함수를 다시 부르므로,
 * cursor는 늘 실제로 실린 행의 다음을 가리킨다.
 *
 * next_args는 "따라가면 반드시 앞으로 나아가는" 때만 싣는다: 남은 것이 있고, 이 응답에 행이 실렸을 때.
 * 조회에 실패한 기관은 같은 위치로 cursor에 남겨 함께 다시 묻는다. 실패한 기관만 남았으면 next_args 대신
 * retry_cursor를 싣는다(실패가 이어지는 동안 같은 요청을 되풀이하지 않도록, 다시 시도할지는 호출자가 정한다).
 */
function withCursor(given: Record<string, unknown>, keyless: boolean): Record<string, unknown> {
  const { next_args: _stale, retry_cursor: _retry, ...payload } = given;
  const rest = withDuplicateCounts(payload);
  if (keyless) return rest;
  const sections = SOURCE_KEYS.filter((key) => rest[key] !== undefined).map((key) => [key, rest[key]] as const);
  const positions = sections.map(([key, value]): readonly [string, Position] => {
    if (isSection(value)) return [key, { offset: value.offset + value.items.length, total: value.total }];
    const failed = value as { offset?: unknown; known_total?: unknown };
    return [key, { offset: Number(failed.offset ?? 0), ...(typeof failed.known_total === "number" ? { total: failed.known_total } : {}) }];
  });
  const cursor = formatCursor(positions, String(rest.keyword ?? ""));
  const advanced = sections.some(([, value]) => isSection(value) && value.items.length > 0);
  const more = sections.some(([, value]) => isSection(value) && value.offset + value.items.length < value.total);
  // page는 cursor와 함께 쓰이지 않는다. 옮겨 적지 않도록 비운다.
  if (more && advanced) return { ...rest, next_args: { cursor, page: undefined } };
  return sections.some(([, value]) => !isSection(value)) ? { ...rest, retry_cursor: cursor } : rest;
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
        .describe("이어받기 위치. 응답의 next_args.cursor를 그대로 넘깁니다 (기관:받은 건수/전체, 쉼표로 구분). 그 검색(같은 keyword와 source)에서만 쓸 수 있고, 그 사이 자료가 바뀌었으면 거절됩니다. keyword나 source를 바꾸면 새 검색이니 cursor와 page를 빼세요. 주면 page는 쓰지 않습니다"),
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
        if (given?.mark !== undefined && given.mark !== queryMark(params.keyword)) {
          return formatToolError(staleCursor(`이 cursor는 다른 검색어로 받은 것입니다(지금 검색어: "${params.keyword}").`));
        }
        // cursor는 그것을 받은 기관 범위에서만 쓴다. 예산정책처만 받던 cursor를 전체 검색에 넘기면
        // 다른 기관은 처음부터, 예산정책처만 26번째부터 시작해 "전체 검색"처럼 보이는 응답에서 앞 행이 빠진다.
        const missing = given ? targets.filter((key) => !given.positions.has(key)) : [];
        if (missing.length > 0) {
          return formatToolError(staleCursor(`이 cursor는 다른 검색 대상(source)에서 받은 것입니다(cursor에 없는 기관: ${missing.join(", ")}). source를 바꿨으면 새 검색입니다.`));
        }
        const positionOf = (key: SourceKey): Position => given?.positions.get(key) ?? { offset: pageStart };

        const settled = await Promise.allSettled(
          targets.map((key) => searchSource(api, SOURCE_APIS[key], params.keyword, positionOf(key), pSize, config.apiResponse.maxPageSize)),
        );

        // 이어받을 수 없는 cursor는 한 기관에서만 드러나도 응답 전체를 거절한다 (일부 실패로 넘기면 같은 cursor를 다시 권한다)
        const stale = settled.find((r) => r.status === "rejected" && isStaleCursor(r.reason));
        if (stale?.status === "rejected") return formatToolError(stale.reason);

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
                : failedSection(SOURCE_APIS[key].org, positionOf(key), r.reason),
            ];
          }),
        );
        // 실패한 기관은 직전에 확인한 건수로 더한다 (같은 검색의 total이 실패한 응답에서만 줄지 않도록).
        // 처음부터 실패해 건수를 모르는 기관은 더하지 못한다: 그 기관의 묶음에 known_total이 없다.
        const total = settled.reduce(
          (sum, r, i) => sum + (r.status === "fulfilled" ? Number(r.value.total ?? 0) : positionOf(targets[i]).total ?? 0),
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
