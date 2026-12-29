/**
 * 범용 국회 API 호출 도구
 *
 * - query_assembly: API 코드와 파라미터를 지정하여 어떤 국회 데이터든 조회
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../config.js";
import { createApiClient } from "../api/client.js";
import { findCatalogEntry, requiredParams } from "../api/catalog.js";
import { formatToolError } from "./helpers.js";
import { registerAssemblyTool } from "./shared/register.js";

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

/** params로 받지 않는 인자 이름 (대문자 기준) */
const RESERVED_PARAMS: ReadonlySet<string> = new Set(["KEY", "TYPE"]);

export function registerQueryTools(
  server: McpServer,
  config: AppConfig,
): void {
  const api = createApiClient(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "query_assembly",
      title: "국회 API 직접 호출",
      description: "API 코드로 국회 데이터를 직접 호출합니다. discover_apis로 찾은 코드를 사용하거나, 알려진 코드를 직접 입력. 전용 도구가 없는 API까지 모두 접근하는 범용 도구입니다. 필수 인자가 빠지면 무엇이 필요한지 알려줍니다.",
    },
    {
      api_code: z
        .string()
        .describe(
          "API 코드 (예: ALLSCHEDULE, nwvrqwxyaytdsfvhu, BILLRCP)",
        ),
      params: z
        .record(z.string(), z.union([z.string(), z.number()]))
        .optional()
        .describe("API 파라미터 (예: {AGE: 22, BILL_NAME: '교육'})"),
      page: z.number().optional().describe("페이지 번호 (기본: 1)"),
      page_size: z
        .number()
        .optional()
        .describe("페이지 크기 (기본: 20)"),
    },
    async (params) => {
      try {
        // INF_ID를 넘겨도 실제 호출 코드로 바꿔 준다
        const entry = findCatalogEntry(params.api_code);
        const apiCode = entry?.code ?? params.api_code.trim();
        // API 코드는 URL 경로에 들어가므로 영문·숫자·밑줄만 받는다
        if (!/^\w+$/.test(apiCode)) {
          throw new Error(`API 코드 형식이 올바르지 않습니다: "${params.api_code}"`);
        }
        // 인증키와 응답 형식은 서버가 정한다 (params로 덮어쓸 수 없다)
        const given: Record<string, string | number> = Object.fromEntries(
          Object.entries<string | number>(params.params ?? {}).filter(([name]) => !RESERVED_PARAMS.has(name.toUpperCase())),
        );

        const missing = entry
          ? requiredParams(entry).filter((p) => given[p.name] === undefined || given[p.name] === "")
          : [];
        if (missing.length > 0) {
          return {
            content: [{
              type: "text" as const,
              text: JSON.stringify({
                error: `필수 인자가 빠졌습니다: ${missing.map((p) => p.name).join(", ")}`,
                code: "MISSING_PARAMETER",
                api: apiCode,
                name: entry?.name,
                required: missing.map((p) => ({
                  name: p.name, description: p.description, example: p.example,
                })),
              }),
            }],
            isError: true,
          };
        }

        const queryParams: Record<string, string | number> = { ...given };
        if (queryParams.pSize !== undefined) {
          queryParams.pSize = Math.min(Number(queryParams.pSize) || config.apiResponse.defaultPageSize, config.apiResponse.maxPageSize);
        }

        if (params.page !== undefined) {
          queryParams.pIndex = params.page;
        }
        if (params.page_size !== undefined) {
          queryParams.pSize = Math.min(
            params.page_size,
            config.apiResponse.maxPageSize,
          );
        }

        const result = await api.fetchOpenAssembly(apiCode, queryParams);

        // Return raw rows with field names for maximum flexibility
        const fieldNames =
          result.rows.length > 0
            ? Object.keys(result.rows[0])
            : [];

        return {
          content: [
            {
              type: "text" as const,
              text: JSON.stringify({
                api: apiCode,
                ...(entry ? { name: entry.name } : {}),
                total: result.totalCount,
                returned: result.rows.length,
                fields: fieldNames,
                items: result.rows,
              }),
            },
          ],
        };
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}
