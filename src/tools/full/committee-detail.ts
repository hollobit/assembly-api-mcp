/**
 * 위원회 통합 상세 도구 (Full 전용)
 *
 * - committee_detail: 위원회 현황 + 위원 명단 통합 조회
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../../config.js";
import { createApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { formatToolError } from "../helpers.js";
import { registerAssemblyTool } from "../shared/register.js";
import { pageSizeParam } from "../shared/paging.js";
import { fetchWhole } from "../shared/fetch-whole.js";
import { noteIgnored } from "../../api/request-context.js";

/** 위원 명단은 전체(약 450명)를 받아 위원회로 거른다 */
const ALL_MEMBERS_FETCH_SIZE = 1000;

export function registerCommitteeDetailTool(
  server: McpServer,
  config: AppConfig,
): void {
  const api = createApiClient(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "committee_detail",
      title: "위원회 상세·위원 명단",
      description: "위원회 상세정보를 조회합니다. 위원회 현황, 위원 명단을 통합 반환.",
    },
    {
      committee_name: z.string().optional().describe("위원회명 (생략 시 전체 목록)"),
      include_members: z.boolean().optional().describe("위원 명단 포함 여부 (committee_name 지정 시 기본: true)"),
      include_resources: z.boolean().optional().describe("위원회 부가정보 포함 여부"),
      age: z.number().optional().describe("대수 (예: 22)"),
      page_size: pageSizeParam("페이지 크기 (기본: 100, 최대: 100)"),
    },
    async (params) => {
      try {
        const pSize = Math.min(params.page_size ?? 100, config.apiResponse.maxPageSize);

        // 위원회 목록은 역대 위원회까지 360개가 넘는다. 이름으로 거르려면 전부 받아야 한다 (page_size는 부가 목록의 크기다).
        const committeeParams: Record<string, string | number> = { pSize: ALL_MEMBERS_FETCH_SIZE };
        if (params.age) committeeParams.AGE = params.age;

        // 이름으로 거르려면 목록 전체가 필요하다. 한 쪽만 보고 "없음"이라 답하지 않는다.
        const committeeResult = await fetchWhole(
          api,
          API_CODES.COMMITTEE_INFO,
          committeeParams,
        );

        let committees = committeeResult.rows;

        if (params.committee_name) {
          const nameLower = params.committee_name.toLowerCase();
          committees = committees.filter((row) =>
            String(row.COMMITTEE_NAME ?? "").toLowerCase().includes(nameLower),
          );
        }

        const formatted = committees.map((row) => ({
          위원회구분: row.CMT_DIV_NM,
          위원회명: row.COMMITTEE_NAME,
          위원회코드: row.HR_DEPT_CD,
          위원장: row.HG_NM,
          간사: row.HG_NM_LIST,
          정원: row.LIMIT_CNT,
          현원: row.CURR_CNT,
        }));

        const shouldIncludeMembers = params.include_members
          ?? (params.committee_name !== undefined && committees.length > 0);

        let members: readonly Record<string, unknown>[] = [];
        let amendmentTargets: readonly Record<string, unknown>[] = [];
        // 앞의 page_size건만 싣는 목록의 전체 건수 (더 있으면 응답에 함께 적는다)
        let amendmentTotal = 0;
        let resourceTotal = 0;
        // 실패한 부가 조회. 빈 결과와 구분해 알린다.
        const sectionErrors: Record<string, string> = {};
        const reason = (err: unknown): string => (err instanceof Error ? err.message : String(err));

        // 위원회 지정 시 위원 명단 + 개정대상 법률 현황을 병렬 조회
        if (params.committee_name && committees.length > 0) {
          const parallelFetches: Promise<{ rows: readonly Record<string, unknown>[] }>[] = [];

          // 위원 명단
          if (shouldIncludeMembers) {
            parallelFetches.push(
              fetchWhole(api, API_CODES.COMMITTEE_MEMBERS, { pSize: ALL_MEMBERS_FETCH_SIZE }),
            );
          } else {
            parallelFetches.push(Promise.resolve({ rows: [] }));
          }

          // 개정대상 법률 현황
          parallelFetches.push(api.fetchOpenAssembly("CLAWSTATE", { pSize }).then((r) => {
            amendmentTotal = r.totalCount;
            return r;
          }));

          const [memberResult, amendmentResult] = await Promise.allSettled(parallelFetches);

          if (shouldIncludeMembers && memberResult.status === "fulfilled") {
            // 위원 명단의 위원회 이름은 DEPT_NM에 있다
            const committeeNames = new Set(committees.map((c) => String(c.COMMITTEE_NAME ?? "")));
            const dept = (row: Readonly<Record<string, unknown>>): string => String(row.DEPT_NM ?? row.HR_DEPT_NM ?? "");
            const filteredMembers = memberResult.value.rows.filter((row) => committeeNames.has(dept(row)));
            members = filteredMembers.map((row) => ({
              위원회: dept(row),
              이름: row.HG_NM,
              정당: row.POLY_NM,
              선거구: row.ORIG_NM,
              직위: row.JOB_RES_NM,
            }));
          }

          if (shouldIncludeMembers && memberResult.status === "rejected") {
            sectionErrors.members = reason(memberResult.reason);
          }

          if (amendmentResult.status === "fulfilled") {
            amendmentTargets = amendmentResult.value.rows;
          } else {
            sectionErrors.amendment_targets = reason(amendmentResult.reason);
          }
        } else if (shouldIncludeMembers && committees.length > 0) {
          const memberParams: Record<string, string | number> = { pSize: ALL_MEMBERS_FETCH_SIZE };
          const memberResult = await fetchWhole(
            api,
            API_CODES.COMMITTEE_MEMBERS,
            memberParams,
          );
          // 위원 명단의 위원회 이름은 DEPT_NM에 있다. 찾은 위원회의 위원만 남긴다.
          const wanted = new Set(committees.map((c) => String(c.COMMITTEE_NAME ?? "")));
          const deptOf = (row: Readonly<Record<string, unknown>>): string => String(row.DEPT_NM ?? row.HR_DEPT_NM ?? "");
          members = memberResult.rows.filter((row) => wanted.has(deptOf(row))).map((row) => ({
            위원회: deptOf(row),
            이름: row.HG_NM,
            정당: row.POLY_NM,
            선거구: row.ORIG_NM,
            직위: row.JOB_RES_NM,
          }));
        }

        // 위원회 자료실 (옵션). 위원회를 지정했을 때만 조회한다.
        if (params.include_resources && !params.committee_name) noteIgnored("include_resources");
        let resources: readonly Record<string, unknown>[] = [];
        if (params.include_resources && params.committee_name && committees.length > 0) {
          try {
            const resourceResult = await api.fetchOpenAssembly("nbiwfpqbaipwgkhfr", { pSize });
            resources = resourceResult.rows;
            resourceTotal = resourceResult.totalCount;
          } catch (err: unknown) {
            sectionErrors.resources = reason(err);
          }
        }

        const response: Record<string, unknown> = {
          total: formatted.length,
          committees: formatted,
        };

        if (Object.keys(sectionErrors).length > 0) {
          response.section_errors = sectionErrors;
        }
        if (members.length > 0) {
          response.members = members;
          response.member_count = members.length;
        }
        if (amendmentTargets.length > 0) {
          response.amendment_targets = amendmentTargets;
          if (amendmentTotal > amendmentTargets.length) response.amendment_targets_total = amendmentTotal;
        }
        if (resources.length > 0) {
          response.resources = resources;
          if (resourceTotal > resources.length) response.resources_total = resourceTotal;
        }

        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify(response),
          }],
        };
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}
