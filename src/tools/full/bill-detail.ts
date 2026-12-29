/**
 * 의안 통합 상세 도구 (Full 전용)
 *
 * - bill_detail: 의안 기본정보 + 심사경과 + 제안자 + 회의 + 회의록 + 표결 + 예결산 통합 조회
 *
 * 의안ID/의안번호 해석과 기본정보·심사경과는 shared/bill-lookup.ts 를 사용한다.
 * (BILLJUDGE·BILLRCP는 BILL_ID 필터를 무시하므로 사용하지 않는다.)
 */

import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../../config.js";
import { createApiClient, type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { formatToolError } from "../helpers.js";
import {
  resolveBill,
  fetchProposers,
  formatBillCore,
  formatLifecycle,
  type ResolvedBill,
} from "../shared/bill-lookup.js";
import { registerAssemblyTool } from "../shared/register.js";

const ALL_FIELDS = [
  "detail", "lifecycle", "proposers", "meetings", "minutes", "vote", "budget",
  // v0.7 이하 호환: review/history는 lifecycle과 같은 데이터를 가리킨다
  "review", "history",
] as const;
type BillField = (typeof ALL_FIELDS)[number];

const DEFAULT_FIELDS: readonly BillField[] = [
  "detail", "lifecycle", "proposers", "meetings", "minutes", "vote", "budget",
];

type Row = Readonly<Record<string, unknown>>;

export function registerBillDetailTool(
  server: McpServer,
  config: AppConfig,
): void {
  const api = createApiClient(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "bill_detail",
      title: "법안 심층 조회",
      description: "의안 1건의 모든 정보를 한 번에 조회합니다. 기본정보, 심사경과(소관위→법사위→본회의→공포), 제안자 명단, 위원회·법사위 회의, 회의록, 본회의 표결, 예결산 심사를 통합 반환.",
    },
    {
      bill_id: z.string().describe("의안 ID(PRC_…) 또는 의안번호(예: 2203072)"),
      fields: z
        .array(z.enum(ALL_FIELDS))
        .optional()
        .describe("조회 항목 (기본: 전체). detail, lifecycle, proposers, meetings, minutes, vote, budget"),
      age: z.number().optional().describe("대수 (생략 시 의안번호에서 자동 판별)"),
      page_size: z.number().optional().describe("제안자·회의 목록 최대 건수 (기본: 100, 최대: 100)"),
    },
    async (params) => {
      try {
        const bill = await resolveBill(api, params.bill_id);
        if (!bill) {
          return {
            content: [{
              type: "text" as const,
              text: JSON.stringify({ total: 0, query: { bill_id: params.bill_id } }),
            }],
          };
        }

        const pSize = Math.min(params.page_size ?? 100, config.apiResponse.maxPageSize);
        const age = params.age ?? bill.age;
        const selected = normalizeFields(params.fields);
        const response = await buildResponse(api, bill, selected, age, pSize);

        return {
          content: [{ type: "text" as const, text: JSON.stringify(response) }],
        };
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}

/** review/history(구 항목명)를 lifecycle로 접는다. */
function normalizeFields(
  fields: readonly BillField[] | undefined,
): ReadonlySet<BillField> {
  const requested = fields && fields.length > 0 ? fields : DEFAULT_FIELDS;
  return new Set(
    requested.map((f) => (f === "review" || f === "history" ? "lifecycle" : f)),
  );
}

async function buildResponse(
  api: ApiClient,
  bill: ResolvedBill,
  selected: ReadonlySet<BillField>,
  age: number,
  pSize: number,
): Promise<Record<string, unknown>> {
  const { billId } = bill;
  const skip = Promise.resolve(undefined);

  const [proposers, meetings, minutes, vote, budget] = await Promise.allSettled([
    selected.has("proposers") && billId ? fetchProposers(api, billId, pSize) : skip,
    selected.has("meetings") && billId ? fetchMeetings(api, billId, pSize) : skip,
    selected.has("minutes") && billId ? fetchMinutes(api, billId, pSize) : skip,
    selected.has("vote") && billId ? fetchVote(api, billId, age) : skip,
    selected.has("budget") && billId ? fetchBudget(api, billId) : skip,
  ]);

  const sections: readonly (readonly [string, PromiseSettledResult<unknown>])[] = [
    ["proposers", proposers],
    ["meetings", meetings],
    ["minutes", minutes],
    ["vote", vote],
    ["budget", budget],
  ];

  const settled: Record<string, unknown> = {};
  for (const [key, result] of sections) {
    if (result.status === "rejected") {
      settled[key] = { error: String(result.reason) };
    } else if (result.value !== undefined) {
      settled[key] = result.value;
    }
  }

  return {
    bill_id: billId,
    ...(selected.has("detail") ? { detail: formatBillCore(bill) } : {}),
    ...(selected.has("lifecycle") ? { lifecycle: formatLifecycle(bill.row) } : {}),
    ...settled,
  };
}

// -- fetchers ----------------------------------------------------------------

async function fetchMeetings(
  api: ApiClient,
  billId: string,
  pSize: number,
): Promise<Record<string, unknown>> {
  const [committee, law] = await Promise.all([
    api.fetchOpenAssembly(API_CODES.BILL_COMMITTEE_CONF, { BILL_ID: billId, pSize }),
    api.fetchOpenAssembly(API_CODES.BILL_LAW_COMMITTEE_CONF, { BILL_ID: billId, pSize }),
  ]);

  return {
    committee_meetings: committee.rows.map((r) => ({
      회의명: r.JRCMIT_CONF_NM ?? null,
      회의일: r.JRCMIT_CONF_DT ?? null,
      결과: r.JRCMIT_CONF_RSLT ?? null,
    })),
    law_committee_meetings: law.rows.map((r) => ({
      회의명: r.LWCMIT_CONF_NM ?? null,
      회의일: r.LWCMIT_CONF_DT ?? null,
      결과: r.LWCMIT_CONF_RSLT ?? null,
    })),
  };
}

async function fetchMinutes(
  api: ApiClient,
  billId: string,
  pSize: number,
): Promise<readonly Record<string, unknown>[]> {
  const result = await api.fetchOpenAssembly("VCONFBILLCONFLIST", { BILL_ID: billId, pSize });
  return result.rows.map((r) => ({
    회의종류: r.CONF_KND ?? null,
    회기: r.SESS ?? null,
    차수: r.DGR ?? null,
    회의일: formatCompactDate(r.CONF_DT),
    회의록ID: r.CONF_ID ?? null,
    회의록URL: r.DOWN_URL ?? null,
  }));
}

async function fetchVote(
  api: ApiClient,
  billId: string,
  age: number,
): Promise<Record<string, unknown> | undefined> {
  const result = await api.fetchOpenAssembly(API_CODES.VOTE_BY_BILL, {
    AGE: age,
    BILL_ID: billId,
    pSize: 1,
  });
  const row: Row | undefined = result.rows[0];
  if (!row) return undefined;
  return {
    표결일: row.PROC_DT ?? null,
    결과: row.PROC_RESULT_CD ?? null,
    재적: row.MEMBER_TCNT ?? null,
    투표: row.VOTE_TCNT ?? null,
    찬성: row.YES_TCNT ?? null,
    반대: row.NO_TCNT ?? null,
    기권: row.BLANK_TCNT ?? null,
  };
}

async function fetchBudget(
  api: ApiClient,
  billId: string,
): Promise<Record<string, unknown> | undefined> {
  const [review, preliminary] = await Promise.allSettled([
    api.fetchOpenAssembly("BUDGETJUDGE", { BILL_ID: billId }),
    api.fetchOpenAssembly("BUDGETADJUDGE", { BILL_ID: billId }),
  ]);
  const reviewRows = review.status === "fulfilled" ? review.value.rows : [];
  const preliminaryRows = preliminary.status === "fulfilled" ? preliminary.value.rows : [];
  if (reviewRows.length === 0 && preliminaryRows.length === 0) return undefined;
  return { review: reviewRows, preliminary: preliminaryRows };
}

/** "20241126        " → "2024-11-26" */
function formatCompactDate(value: unknown): string | null {
  const text = String(value ?? "").trim();
  if (/^\d{8}$/.test(text)) {
    return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`;
  }
  return text || null;
}
