/**
 * Lite 통합 의원 도구 — assembly_member
 *
 * - 이름·정당·선거구·위원회로 현역 의원 검색 (여러 명이면 요약 목록, 1명이면 인적사항 상세)
 * - analyze=true: 발의법안·최근 표결·경력·SNS·발언영상·청원·의정보고서 종합 분석
 * - scope="history": 역대 국회 의원 검색 / 역대 국회 통계
 * - mode="party_stats": 정당·교섭단체 의석수
 * - lang="en": 영문 의원 정보
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { ServerNotification } from "@modelcontextprotocol/sdk/types.js";
import { type AppConfig } from "../../config.js";
import { createApiClient, type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { formatToolError } from "../helpers.js";
import { analyzeMember } from "./member-analysis.js";
import { handleEnglish, handleHistory } from "./member-history.js";
import { todayKst } from "./session-schedule.js";
import { registerAssemblyTool } from "../shared/register.js";
import { pageParam, pageSizeParam } from "../shared/paging.js";
import { fetchWhole } from "../shared/fetch-whole.js";

type Row = Readonly<Record<string, unknown>>;
type FieldMap = ReadonlyArray<readonly [string, string]>;
type ToolResult = { content: { type: "text"; text: string }[] };

/** 정당 및 교섭단체 의석수 현황 */
const PARTY_STATS_API = "nepjpxkkabqiqpbvk";

const SUMMARY_FIELDS: FieldMap = [
  ["HG_NM", "이름"], ["POLY_NM", "정당"], ["ORIG_NM", "선거구"],
  ["REELE_GBN_NM", "당선횟수"], ["ELECT_GBN_NM", "당선방법"], ["CMITS", "소속위원회"],
];

const DETAIL_FIELDS: FieldMap = [
  ["HG_NM", "이름"], ["HJ_NM", "한자"], ["ENG_NM", "영문"],
  ["POLY_NM", "정당"], ["ORIG_NM", "선거구"],
  ["REELE_GBN_NM", "당선횟수"], ["ELECT_GBN_NM", "당선방법"], ["UNITS", "대수"],
  ["JOB_RES_NM", "직책"], ["CMITS", "소속위원회"],
  ["BTH_DATE", "생년월일"], ["SEX_GBN_NM", "성별"],
  ["TEL_NO", "연락처"], ["E_MAIL", "이메일"], ["HOMEPAGE", "홈페이지"],
  ["ASSEM_ADDR", "사무실"], ["STAFF", "보좌관"], ["SECRETARY", "선임비서관"], ["SECRETARY2", "비서관"],
  ["MEM_TITLE", "약력"], ["MONA_CD", "의원코드"],
];

interface ProgressSender {
  sendNotification: (notification: ServerNotification) => Promise<void>;
  _meta?: { progressToken?: string | number };
}

async function sendProgress(
  extra: ProgressSender, progress: number, total: number, message: string,
): Promise<void> {
  const token = extra._meta?.progressToken;
  if (token === undefined) return;
  try {
    await extra.sendNotification({
      method: "notifications/progress",
      params: { progressToken: token, progress, total, message },
    });
  } catch {
    // progress 알림 실패는 무시
  }
}

function formatRow(row: Row, fields: FieldMap): Record<string, unknown> {
  return Object.fromEntries(
    fields
      .map(([key, label]) => [label, row[key]] as const)
      .filter(([, v]) => v !== undefined && v !== null && v !== ""),
  );
}

function photoUrl(row: Row): string | null {
  const code = String(row.MONA_CD ?? "");
  return code ? `https://www.assembly.go.kr/photo/${code}.jpg` : null;
}

function json(payload: Record<string, unknown>): ToolResult {
  return { content: [{ type: "text" as const, text: JSON.stringify(payload) }] };
}

interface SearchParams {
  readonly name?: string;
  readonly party?: string;
  readonly district?: string;
  readonly committee?: string;
  readonly page?: number;
}

async function searchCurrentMembers(
  api: ApiClient,
  params: SearchParams,
  pageSize: number,
): Promise<{ readonly rows: readonly Row[]; readonly total: number }> {
  const result = await api.fetchOpenAssembly(API_CODES.MEMBER_INFO, {
    ...(params.name ? { HG_NM: params.name } : {}),
    ...(params.party ? { POLY_NM: params.party } : {}),
    ...(params.district ? { ORIG_NM: params.district } : {}),
    ...(params.committee ? { CMITS: params.committee } : {}),
    pIndex: params.page ?? 1,
    pSize: pageSize,
  });
  return { rows: result.rows, total: result.totalCount };
}

export function registerAssemblyMemberTool(
  server: McpServer, config: AppConfig,
): void {
  const api = createApiClient(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "assembly_member",
      title: "국회의원 검색·분석",
      description: "국회의원을 검색하고 의정활동을 분석합니다. 이름·정당·선거구·위원회로 검색하며, 1명이면 인적사항 상세를 반환합니다. analyze=true면 발의법안·최근 표결·경력·SNS·발언영상·청원을 종합 분석합니다. scope='history'는 역대 국회 의원·통계, mode='party_stats'는 정당별 의석수입니다.",
    },
    {
      name: z.string().optional().describe("의원 이름 (부분 일치). lang=en이면 영문 이름"),
      party: z.string().optional().describe("정당명 (부분 일치, 예: 더불어민주당)"),
      district: z.string().optional().describe("선거구명 (부분 일치, 예: 서울 은평)"),
      committee: z.string().optional().describe("소속위원회명 (부분 일치, 예: 법제사법)"),
      analyze: z.boolean().optional().describe("true면 발의법안·최근 표결·경력 등 종합 분석 포함 (검색 결과의 첫 번째 의원 대상)"),
      scope: z.enum(["current", "history"]).optional().describe("current=현역(기본), history=역대 국회. history에서 name/party 없이 age만 주면 해당 대수 통계"),
      mode: z.enum(["party_stats"]).optional().describe("party_stats=정당 및 교섭단체 의석수 현황"),
      lang: z.enum(["en"]).optional().describe("en이면 영문 의원 정보 (영문 이름 검색만 지원)"),
      age: z.number().optional().describe(`대수 (기본: ${CURRENT_AGE} = 제${CURRENT_AGE}대 국회)`),
      page: pageParam("페이지 번호 (기본: 1)"),
      page_size: pageSizeParam("페이지 크기 (기본: 20, 최대: 100)"),
    },
    async (params, extra) => {
      try {
        const pageSize = Math.min(
          params.page_size ?? config.apiResponse.defaultPageSize,
          config.apiResponse.maxPageSize,
        );

        if (params.mode === "party_stats") {
          const stats = await fetchWhole(api, PARTY_STATS_API, { pSize: 100 });
          return json({ mode: "party_stats", total: stats.totalCount, items: stats.rows });
        }
        if (params.lang === "en") {
          return json(await handleEnglish(api, params, pageSize));
        }
        if (params.scope === "history") {
          return json(await handleHistory(api, params, pageSize));
        }

        const { rows, total } = await searchCurrentMembers(api, params, pageSize);
        const query = {
          name: params.name, party: params.party,
          district: params.district, committee: params.committee,
        };
        if (rows.length === 0) {
          return json({ total: 0, items: [], query });
        }

        const analyze = params.analyze ?? false;
        // 조건에 맞는 의원이 여럿이면(이번 쪽에 1명만 왔더라도) 목록으로 답한다
        if ((rows.length > 1 || total > 1) && !analyze) {
          return json({
            total,
            returned: rows.length,
            items: rows.map((r) => formatRow(r, SUMMARY_FIELDS)),
          });
        }

        const target = rows[0];
        const member = { ...formatRow(target, DETAIL_FIELDS), 사진: photoUrl(target) };
        if (!analyze) {
          return json({ total: 1, member });
        }

        await sendProgress(extra, 1, 2, "의원 인적사항 조회 완료, 의정활동 조회 중...");
        const analysis = await analyzeMember(
          api,
          { name: String(target.HG_NM ?? ""), monaCode: String(target.MONA_CD ?? "") },
          params.age ?? CURRENT_AGE,
          todayKst(),
        );
        await sendProgress(extra, 2, 2, "종합 분석 완료");

        // 조건에 맞는 의원이 여럿이면 첫 번째만 분석했다는 것과 나머지 후보를 함께 알린다 (동명이인·부분 일치)
        const several = total > 1
          ? {
              candidates: rows.map((r) => formatRow(r, SUMMARY_FIELDS)),
              notice: `조건에 맞는 의원이 ${String(total)}명입니다. 첫 번째(${String(target.HG_NM ?? "")})만 분석했습니다. 다른 의원은 candidates를 보고 party·district 조건을 더해 다시 조회하세요.`,
            }
          : {};
        return json({ total, analyzed: String(target.HG_NM ?? ""), member, ...analysis, ...several });
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}
