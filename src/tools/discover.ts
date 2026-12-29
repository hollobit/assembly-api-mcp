/**
 * API 탐색 도구
 *
 * - discover_apis: 국회 열린데이터 전체 API를 키워드/카테고리로 검색하고
 *   query_assembly에 바로 넣을 수 있는 호출 코드와 요청인자를 돌려준다.
 *
 * 내장 카탈로그(src/api/catalog.generated.ts)를 쓰므로 네트워크 호출이 없다.
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../config.js";
import {
  allCatalogEntries,
  findCatalogEntry,
  searchCatalog,
  type CatalogEntry,
} from "../api/catalog.js";
import { formatToolError } from "./helpers.js";
import { registerAssemblyTool } from "./shared/register.js";
import { pageSizeParam } from "./shared/paging.js";

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;
const DESCRIPTION_MAX_CHARS = 120;

function shorten(text: string, max: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length > max ? `${flat.slice(0, max)}…` : flat;
}

/** 목록용 요약: 코드, 이름, 필수 인자만 */
function toSummary(entry: CatalogEntry): Record<string, unknown> {
  return {
    api_code: entry.code,
    name: entry.name,
    category: entry.category,
    required: entry.params.filter((p) => p.required).map((p) => p.name),
    optional: entry.params.filter((p) => !p.required).map((p) => p.name),
    description: shorten(entry.description, DESCRIPTION_MAX_CHARS),
  };
}

/** 상세: 인자 설명·예시와 출력 필드까지 */
function toDetail(entry: CatalogEntry): Record<string, unknown> {
  return {
    api_code: entry.code,
    name: entry.name,
    category: entry.category,
    org: entry.org,
    description: entry.description,
    params: entry.params.map((p) => ({
      name: p.name,
      required: p.required,
      description: p.description,
      ...(p.example ? { example: p.example } : {}),
    })),
    fields: Object.fromEntries(entry.fields.map((f) => [f.name, f.description])),
  };
}

export function registerDiscoverTools(
  server: McpServer,
  _config: AppConfig,
): void {
  const totalApis = allCatalogEntries().length;

  registerAssemblyTool(
    server,
    _config,
    {
      name: "discover_apis",
      title: "국회 API 탐색",
      description: `국회 열린데이터 ${totalApis}개 API를 키워드/카테고리로 탐색합니다. query_assembly에 바로 쓸 수 있는 api_code와 필수·선택 인자를 반환합니다. api_code를 지정하면 인자 설명·예시와 출력 필드까지 상세히 보여줍니다.`,
      usesAssemblyKey: false,
    },
    {
      keyword: z
        .string()
        .optional()
        .describe("검색 키워드. 공백으로 여러 단어를 주면 모두 포함하는 API (예: 회의록, 청원, 위원회 위원)"),
      category: z
        .string()
        .optional()
        .describe("카테고리·기관 필터 (예: 국회의원, 의정활동별 공개, 보고서, 예산정책처)"),
      api_code: z
        .string()
        .optional()
        .describe("API 코드. 지정 시 해당 API의 요청인자·출력 필드 상세 반환"),
      page_size: pageSizeParam(`결과 수 (기본: ${DEFAULT_LIMIT}, 최대: ${MAX_LIMIT})`),
    },
    async (params) => {
      try {
        if (params.api_code) {
          const entry = findCatalogEntry(params.api_code);
          const payload = entry
            ? { total: 1, items: [toDetail(entry)] }
            : {
                total: 0,
                items: [],
                hint: `"${params.api_code}"는 카탈로그에 없습니다. keyword로 검색해 api_code를 확인하세요.`,
              };
          return { content: [{ type: "text" as const, text: JSON.stringify(payload) }] };
        }

        const matched = searchCatalog({ keyword: params.keyword, category: params.category })
          .filter((e) => e.code !== null);
        const limit = Math.min(Math.max(params.page_size ?? DEFAULT_LIMIT, 1), MAX_LIMIT);
        const items = matched.slice(0, limit).map(toSummary);

        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              total: totalApis,
              matched: matched.length,
              returned: items.length,
              items,
              ...(matched.length === 0
                ? { hint: "일치하는 API가 없습니다. 더 짧은 키워드(예: '청원', '회의록')로 다시 검색하세요." }
                : {}),
            }),
          }],
        };
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}
