/**
 * 의안 통합 상세 도구 (Full 전용)
 *
 * - bill_detail: 의안 기본정보 + 심사경과 + 제안자 + 회의 + 회의록 + 표결 + 예결산 + 제안이유 통합 조회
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
  assertBillAge,
  resolveBill,
  fetchProposers,
  formatBillCore,
  formatLifecycle,
  summarizeStatus,
  type ResolvedBill,
} from "../shared/bill-lookup.js";
import {
  coverageOf,
  type Coverage,
  fetchBillSummary,
  fetchCommitteeMeetings,
  fetchLawCommitteeMeetings,
  fetchMinutes,
} from "../shared/bill-sections.js";
import { lawNameOf } from "../lite/bill-suggest.js";
import { pageSizeParam } from "../shared/paging.js";
import { registerAssemblyTool } from "../shared/register.js";
import { fetchWhole } from "../shared/fetch-whole.js";

const ALL_FIELDS = [
  "detail", "lifecycle", "proposers", "meetings", "minutes", "vote", "budget", "summary",
  // v0.7 이하 호환: review/history는 lifecycle과 같은 데이터를 가리킨다
  "review", "history",
] as const;
type BillField = (typeof ALL_FIELDS)[number];

/** summary(제안이유)는 길어서 요청할 때만 조회한다 */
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
      description: "의안 1건의 모든 정보를 한 번에 조회합니다. 기본정보, 심사경과(소관위→법사위→본회의→공포), 제안자 명단, 위원회·법사위 회의, 회의록, 본회의 표결, 예결산 심사를 통합 반환. fields에 summary를 넣으면 제안이유 및 주요내용도 준다.",
    },
    {
      bill_id: z.string().describe("의안 ID(PRC_…) 또는 의안번호(예: 2203072)"),
      fields: z
        .array(z.enum(ALL_FIELDS))
        .optional()
        .describe("조회 항목 (기본: summary를 뺀 전체). detail, lifecycle, proposers, meetings, minutes, vote, budget, summary(제안이유 및 주요내용 — 조문 전문은 아님)"),
      age: z.number().optional().describe("대수. 생략을 권장(의안에서 자동 판별). 의안의 실제 대수와 다르면 INVALID_PARAMETER"),
      page_size: pageSizeParam("제안자·회의 목록 최대 건수 (기본: 100, 최대: 100)"),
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
        // 의안의 실제 대수와 다른 age는 표결을 빈 결과로 만들므로 받지 않는다
        assertBillAge(bill, params.age);
        const age = bill.ageKnown ? bill.age : params.age ?? bill.age;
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
  const { billId, billNo } = bill;
  const skip = Promise.resolve(undefined);
  const wantsSummary = selected.has("summary");

  const [proposers, meetings, minutes, vote, budget, summary] = await Promise.allSettled([
    selected.has("proposers") && billId ? fetchProposers(api, billId, pSize) : skip,
    selected.has("meetings") && billId ? fetchMeetings(api, billId, pSize) : skip,
    selected.has("minutes") && billId ? loadMinutes(api, billId, pSize) : skip,
    selected.has("vote") && billId ? fetchVote(api, billId, age) : skip,
    selected.has("budget") && billId ? fetchBudget(api, billId) : skip,
    // 등록된 제안이유가 없으면 null (조회 실패와 구분된다)
    wantsSummary ? loadSummary(api, billNo) : skip,
  ]);

  const sections: readonly (readonly [string, PromiseSettledResult<unknown>])[] = [
    ["proposers", proposers],
    ["meetings", unwrap(meetings)],
    ["minutes", unwrap(minutes)],
    ["vote", vote],
    ["budget", budget],
    ["summary", summary],
  ];

  const coverage = {
    ...(proposers.status === "fulfilled" && proposers.value
      ? coverageOf("proposers", proposers.value.total, proposers.value.items.length)
      : {}),
    ...loadedCoverage(meetings),
    ...loadedCoverage(minutes),
  };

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
    // 어떤 항목을 골랐든 싣는다: 안내(next)가 표시 항목과 따로 처리 결과를 알아야 한다
    disposition: dispositionOf(bill, age),
    ...(selected.has("detail") ? { detail: detailCore(bill, wantsSummary) } : {}),
    ...(selected.has("lifecycle") ? { lifecycle: formatLifecycle(bill.row) } : {}),
    ...settled,
    // 목록을 page_size에서 끊었으면 전체 건수와 담은 건수를 알린다 (다 본 것으로 읽히지 않게)
    ...(Object.keys(coverage).length > 0 ? { coverage } : {}),
  };
}

const ABSORBED = "대안반영폐기";

/**
 * 이 의안이 어떻게 끝났는지. fields로 무엇을 골랐든 싣는다.
 * 대안에 반영되어 폐기된 원안은 본회의에서 표결하지 않는다(표결은 대안에서 한다). 표결만 고른 응답이
 * 이 사실을 모르면 빈 표결을 "표결 없음"으로 읽거나 원안에 의원별 표결을 다시 묻게 된다.
 */

function dispositionOf(bill: ResolvedBill, age: number): Record<string, unknown> {
  const { row } = bill;
  const status = summarizeStatus(row);
  const absorbed = [status, row.JRCMIT_PROC_RSLT, row.RGS_CONF_RSLT].some((value) => String(value ?? "").includes(ABSORBED));
  if (!absorbed) return { 처리상태: status, 대안반영폐기: false };
  const committee = String(row.JRCMIT_NM ?? "").trim();
  const lawName = lawNameOf(String(row.BILL_NM ?? row.BILL_NAME ?? ""));
  // 원안과 대안을 잇는 자료는 없다. 대안은 원안과 이름이 다를 수 있어(제정안은 특히) 법률명으로는 놓친다.
  // 같은 대수, 같은 소관위원회의 대안 목록을 주고 소관위 처리일로 고르게 한다.
  const search = committee ? { committee, age, bill_type: "alternative" } : lawName ? { bill_name: lawName, age, bill_type: "alternative" } : undefined;
  return {
    처리상태: status,
    대안반영폐기: true,
    ...(row.JRCMIT_PROC_DT ? { 소관위_처리일: row.JRCMIT_PROC_DT } : {}),
    ...(search ? { 대안_검색: search } : {}),
  };
}

/** 목록 값과, 일부만 담았을 때의 범위 */
interface Loaded {
  readonly value: unknown;
  readonly coverage: Readonly<Record<string, Coverage>>;
}

function unwrap(result: PromiseSettledResult<Loaded | undefined>): PromiseSettledResult<unknown> {
  return result.status === "fulfilled" ? { status: "fulfilled", value: result.value?.value } : result;
}

function loadedCoverage(result: PromiseSettledResult<Loaded | undefined>): Readonly<Record<string, Coverage>> {
  return result.status === "fulfilled" && result.value ? result.value.coverage : {};
}

/** 제안이유를 함께 주는 응답에는 "따로 조회하라"는 안내를 빼고, 아니면 이 도구의 호출법으로 안내한다. */
function detailCore(bill: ResolvedBill, wantsSummary: boolean): Record<string, unknown> {
  const { 본문안내: _guide, ...core } = formatBillCore(bill);
  return wantsSummary
    ? core
    : { ...core, 본문안내: '제안이유·주요내용은 bill_detail(bill_id=…, fields=["summary"])로 조회합니다. 조문 전문은 상세링크의 의안원문에서 확인하세요.' };
}

async function loadSummary(api: ApiClient, billNo: string): Promise<{ text: string | null }> {
  if (!billNo) throw new Error("의안번호를 확인하지 못해 제안이유를 조회하지 못했습니다.");
  return { text: (await fetchBillSummary(api, billNo)) ?? null };
}

// -- fetchers ----------------------------------------------------------------

async function fetchMeetings(api: ApiClient, billId: string, pSize: number): Promise<Loaded> {
  const [committee, law] = await Promise.all([
    fetchCommitteeMeetings(api, billId, pSize),
    fetchLawCommitteeMeetings(api, billId, pSize),
  ]);
  return {
    value: { committee_meetings: committee.rows, law_committee_meetings: law.rows },
    coverage: {
      ...coverageOf("meetings.committee_meetings", committee.total, committee.rows.length),
      ...coverageOf("meetings.law_committee_meetings", law.total, law.rows.length),
    },
  };
}

async function loadMinutes(api: ApiClient, billId: string, pSize: number): Promise<Loaded> {
  const minutes = await fetchMinutes(api, billId, pSize);
  return { value: minutes.rows, coverage: coverageOf("minutes", minutes.total, minutes.rows.length) };
}

async function fetchVote(
  api: ApiClient,
  billId: string,
  age: number,
): Promise<Record<string, unknown> | null> {
  const result = await api.fetchOpenAssembly(API_CODES.VOTE_BY_BILL, {
    AGE: age,
    BILL_ID: billId,
    pSize: 1,
  });
  const row: Row | undefined = result.rows[0];
  // 본회의 표결 기록이 없는 의안(계류 중, 위원회에서 끝남)은 null로 알린다. 조회 실패는 error로 구분된다.
  if (!row) return null;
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

const BUDGET_FETCH_SIZE = 100;

async function fetchBudget(
  api: ApiClient,
  billId: string,
): Promise<Record<string, unknown> | undefined> {
  const [review, preliminary] = await Promise.allSettled([
    fetchWhole(api, "BUDGETJUDGE", { BILL_ID: billId, pSize: BUDGET_FETCH_SIZE }),
    fetchWhole(api, "BUDGETADJUDGE", { BILL_ID: billId, pSize: BUDGET_FETCH_SIZE }),
  ]);
  // 둘 중 하나라도 실패하면 "예산 심사 없음"이나 반쪽 결과로 답하지 않는다
  const failed = [review, preliminary].find((r): r is PromiseRejectedResult => r.status === "rejected");
  if (failed) throw failed.reason instanceof Error ? failed.reason : new Error(String(failed.reason));
  const reviewRows = review.status === "fulfilled" ? review.value.rows : [];
  const preliminaryRows = preliminary.status === "fulfilled" ? preliminary.value.rows : [];
  if (reviewRows.length === 0 && preliminaryRows.length === 0) return undefined;
  return { review: reviewRows, preliminary: preliminaryRows };
}
