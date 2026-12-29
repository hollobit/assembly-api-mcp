/**
 * 국민동의청원 통합 도구 (Full 전용)
 *
 * - petition_detail: 청원 검색 + 상세 조회 통합
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../../config.js";
import { createApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { formatToolError } from "../helpers.js";
import { getPetitionDetail, listPetitions } from "../shared/petitions.js";
import { registerAssemblyTool } from "../shared/register.js";
import { pageParam, pageSizeParam } from "../shared/paging.js";
import { fetchWhole } from "../shared/fetch-whole.js";

export function registerPetitionDetailTool(
  server: McpServer,
  config: AppConfig,
): void {
  const api = createApiClient(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "petition_detail",
      title: "청원 검색·상세·통계",
      description: "국민동의청원을 검색하고 상세 조회합니다. 청원ID로 상세, status로 계류/처리 구분.",
    },
    {
      petition_id: z.string().optional().describe("청원 ID(PRC_…) 또는 청원번호 (상세 조회 모드)"),
      mode: z.enum(["search", "stats"]).optional().describe("모드: search(검색/상세, 기본), stats(청원 통계)"),
      status: z
        .enum(["pending", "processed", "all"])
        .optional()
        .describe("처리상태 필터 (기본: pending). pending=계류, processed=처리완료, all=전체"),
      keyword: z.string().optional().describe("청원명 검색 키워드"),
      age: z.number().optional().describe("대수 (예: 22)"),
      page: pageParam("페이지 번호 (기본: 1)"),
      page_size: pageSizeParam("페이지 크기 (기본: 20, 최대: 100)"),
    },
    async (params) => {
      try {
        if (params.mode === "stats") {
          return await fetchPetitionStats(api, params.age ?? CURRENT_AGE);
        }

        if (params.petition_id) {
          return { content: [{ type: "text" as const, text: JSON.stringify(await getPetitionDetail(api, params.petition_id, params.age)) }] };
        }

        return { content: [{ type: "text" as const, text: JSON.stringify(await listPetitions(api, params, config.apiResponse)) }] };
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}

// -- helpers -----------------------------------------------------------------

type Api = ReturnType<typeof createApiClient>;

async function fetchPetitionStats(api: Api, age: number) {
  // PTTCNTMAIN은 ERACO(대수) 필수. 위원회별 접수·처리 건수를 돌려준다.
  const result = await fetchWhole(api, "PTTCNTMAIN", {
    ERACO: `제${age}대`,
    pSize: 100,
  });

  const items = result.rows.map((row) => ({
    위원회: row.CMIT_NM ?? null,
    접수: row.RCP_CNT ?? null,
    채택: row.ACP_CNT ?? null,
    본회의불부의: row.NOT_SUBMIT_CNT ?? null,
    철회: row.WTHD_CNT ?? null,
    폐기: row.DSU_CNT ?? null,
    계류: row.NOT_FINISH_CNT ?? null,
  }));
  const sum = (key: "접수" | "채택" | "계류"): number =>
    items.reduce((acc, item) => acc + Number(item[key] ?? 0), 0);

  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({
        mode: "stats",
        age,
        summary: { 접수: sum("접수"), 채택: sum("채택"), 계류: sum("계류") },
        total: result.totalCount,
        items,
      }),
    }],
  };
}
