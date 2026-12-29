/**
 * assembly_bill의 추적 모드 — 키워드별 법안 검색 + (선택) 처리 경과·회의
 *
 * 처리 경과는 의안번호로 확정한 그 의안의 기록만 붙인다.
 * 의안 심사정보(BILLJUDGE)는 필터를 무시하고 전체 목록을 주므로 쓰지 않는다.
 */

import type { ServerNotification } from "@modelcontextprotocol/sdk/types.js";
import { type ApiClient, type ApiResult } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { mcpLogger } from "../../api/mcp-logger.js";
import { formatLifecycle, resolveBill } from "../shared/bill-lookup.js";
import { type BillSection, type Coverage, fetchCommitteeMeetings, fetchMinutes } from "../shared/bill-sections.js";

type Row = Readonly<Record<string, unknown>>;

const MAX_KEYWORDS = 5;
const DEFAULT_TRACK_PAGE_SIZE = 10;
/** 처리 경과·회의를 함께 조회하는 상위 건수 */
const TRACK_TOP_N = 5;
const SECTION_PAGE_SIZE = 20;

/** bill_type → 통합 API의 제안자 구분(PPSR_KND). all은 구분 없이 찾는다. */
export const PROPOSER_KIND_BY_TYPE: Readonly<Record<string, string | undefined>> = {
  alternative: "위원장",
  government: "정부",
  all: undefined,
};

export interface ProgressSender {
  sendNotification: (notification: ServerNotification) => Promise<void>;
  _meta?: { progressToken?: string | number };
}

export interface TrackParams {
  readonly keywords: string;
  readonly age?: number;
  readonly include_history?: boolean;
  readonly page_size?: number;
  readonly bill_type?: string;
  /** 추적 모드가 받지 않아 적용하지 못한 인자 이름 */
  readonly ignored?: readonly string[];
}

interface TextResult {
  content: { type: "text"; text: string }[];
  isError?: true;
}

interface BillSummary {
  readonly billId: string;
  readonly billNo: string;
  readonly billName: string;
  readonly status: string;
  readonly proposer: string;
  readonly proposeDate: string;
  readonly coProposers?: string;
}

/** 검색에서 찾은 의안 1건. 통합 API 행은 처리 경과를 이미 담고 있다. */
interface TrackHit {
  readonly bill: BillSummary;
  readonly lifecycleRow?: Row;
}

interface BillHistory {
  readonly billNo: string;
  readonly lifecycle: PromiseSettledResult<Record<string, unknown>>;
  readonly meetings: PromiseSettledResult<BillSection<unknown>>;
  readonly minutes: PromiseSettledResult<BillSection<unknown>>;
}

async function sendProgress(
  extra: ProgressSender,
  progress: number,
  total: number,
  message: string,
): Promise<void> {
  const token = extra._meta?.progressToken;
  if (token === undefined) return;
  try {
    await extra.sendNotification({
      method: "notifications/progress",
      params: { progressToken: token, progress, total, message },
    });
  } catch {
    // 진행 알림은 부가 기능이라 실패해도 조회를 막지 않는다
  }
}

function errorResult(message: string): TextResult {
  return {
    content: [{ type: "text" as const, text: JSON.stringify({ error: message, code: "INVALID_PARAMETER" }) }],
    isError: true,
  };
}

/**
 * 본회의 결과가 없어도 법사위·소관위에서 끝난 의안(대안반영폐기 등)은 계류가 아니다.
 * 발의법률안 API와 통합 API의 필드명을 모두 본다.
 */
function trackStatus(row: Row): string {
  const plenary = row.PROC_RESULT_CD ?? row.PROC_RESULT ?? row.RGS_CONF_RSLT ?? row.RESULT;
  if (plenary) return String(plenary);
  const law = row.LAW_PROC_RSLT ?? row.LAW_PROC_RESULT_CD;
  if (law) return `법사위 ${String(law)}`;
  const committee = row.JRCMIT_PROC_RSLT ?? row.CMT_PROC_RESULT_CD;
  return committee ? `소관위 ${String(committee)}` : "계류";
}

/** 발의법률안 API와 통합 API의 필드명 차이를 한 모양으로 맞춘다. */
function extractBillSummary(row: Row): BillSummary {
  return {
    billNo: String(row.BILL_NO ?? row.BILL_ID ?? ""),
    // 회의·회의록 API는 의안번호가 아니라 의안ID(PRC_…)로 조회한다
    billId: String(row.BILL_ID ?? ""),
    billName: String(row.BILL_NAME ?? row.BILL_NM ?? ""),
    status: trackStatus(row),
    proposer: String(row.PROPOSER ?? row.RST_PROPOSER ?? row.PPSR_NM ?? ""),
    proposeDate: String(row.PROPOSE_DT ?? row.PPSL_DT ?? ""),
    coProposers: String(row.PUBL_PROPOSER ?? ""),
  };
}

function deduplicate(hits: readonly TrackHit[]): readonly TrackHit[] {
  const seen = new Set<string>();
  return hits.filter(({ bill }) => {
    if (!bill.billNo || seen.has(bill.billNo)) return false;
    seen.add(bill.billNo);
    return true;
  });
}

function searchKeyword(
  api: ApiClient,
  keyword: string,
  age: number,
  pageSize: number,
  billType: string | undefined,
): Promise<ApiResult> {
  if (billType === undefined) {
    return api.fetchOpenAssembly(API_CODES.MEMBER_BILLS, { AGE: age, BILL_NAME: keyword, pSize: pageSize });
  }
  const kind = PROPOSER_KIND_BY_TYPE[billType];
  return api.fetchOpenAssembly(API_CODES.ALL_BILLS, {
    ERACO: `제${String(age)}대`,
    BILL_NM: keyword,
    ...(kind ? { PPSR_KND: kind } : {}),
    pSize: pageSize,
  });
}

/** 의안번호로 그 의안의 행을 확정한다. 다른 의안이 돌아오면 쓰지 않는다. */
async function lifecycleSource(api: ApiClient, hit: TrackHit): Promise<{ row: Row; billId: string }> {
  if (hit.lifecycleRow) return { row: hit.lifecycleRow, billId: hit.bill.billId };
  const resolved = await resolveBill(api, hit.bill.billNo);
  if (!resolved) throw new Error("의안번호로 의안을 찾지 못했습니다.");
  return { row: resolved.row, billId: resolved.billId || hit.bill.billId };
}

/** 한 의안의 처리 경과·소관위 회의·회의록을 동시에 조회한다. */
async function loadHistory(api: ApiClient, hit: TrackHit): Promise<BillHistory> {
  const source = lifecycleSource(api, hit);
  const billId: Promise<string> = hit.bill.billId
    ? Promise.resolve(hit.bill.billId)
    : source.then((s) => {
        if (!s.billId) throw new Error("의안ID를 확인하지 못했습니다.");
        return s.billId;
      });
  const [lifecycle, meetings, minutes] = await Promise.allSettled([
    source.then((s) => formatLifecycle(s.row)),
    billId.then((id) => fetchCommitteeMeetings(api, id, SECTION_PAGE_SIZE)),
    billId.then((id) => fetchMinutes(api, id, SECTION_PAGE_SIZE)),
  ]);
  return { billNo: hit.bill.billNo, lifecycle, meetings, minutes };
}

type SectionKey = "lifecycle" | "meetings" | "minutes";

/** 성공한 조회는 의안번호별로 모으고, 실패는 건수와 로그로 남긴다. */
function collect(
  histories: readonly BillHistory[],
  key: SectionKey,
  label: string,
): { readonly values: Record<string, unknown>; readonly failed: number } {
  const values: Record<string, unknown> = {};
  let failed = 0;
  for (const history of histories) {
    const settled = history[key];
    if (settled.status === "rejected") {
      failed += 1;
      const reason: unknown = settled.reason;
      mcpLogger.log(
        "warning",
        "assembly-bill-track",
        `${label} 조회 실패 [${history.billNo}]: ${reason instanceof Error ? reason.message : String(reason)}`,
      );
    } else if (key === "lifecycle") {
      values[history.billNo] = settled.value;
    } else {
      const rows = (settled.value as BillSection<unknown>).rows;
      if (rows.length > 0) values[history.billNo] = rows;
    }
  }
  return { values, failed };
}

/** 의안별 회의 목록 가운데 일부만 담긴 것이 있으면 합계와 해당 의안번호를 알린다. */
function sectionCoverage(
  histories: readonly BillHistory[],
  key: "meetings" | "minutes",
  name: string,
): Readonly<Record<string, Coverage & { readonly partial_bills: readonly string[] }>> {
  const loaded = histories.flatMap((h) => {
    const settled = h[key];
    return settled.status === "fulfilled" ? [{ billNo: h.billNo, section: settled.value }] : [];
  });
  const partial = loaded.filter(({ section }) => section.total > section.rows.length);
  if (partial.length === 0) return {};
  return {
    [name]: {
      total: loaded.reduce((sum, { section }) => sum + section.total, 0),
      returned: loaded.reduce((sum, { section }) => sum + section.rows.length, 0),
      partial_bills: partial.map(({ billNo }) => billNo),
    },
  };
}

function orUndefined(values: Record<string, unknown>): Record<string, unknown> | undefined {
  return Object.keys(values).length > 0 ? values : undefined;
}

function buildNotice(
  params: TrackParams,
  pageSize: number,
  hasMore: boolean,
  withoutHistory: number,
): string | undefined {
  const parts = [
    ...(withoutHistory > 0
      ? [`처리 경과·회의는 앞의 ${String(TRACK_TOP_N)}건만 조회했습니다. 나머지 ${String(withoutHistory)}건(coverage.histories.not_loaded)은 심사 전이라는 뜻이 아니니 assembly_bill(bill_id=의안번호)로 따로 조회하세요.`]
      : []),
    ...(params.ignored && params.ignored.length > 0
      ? [`추적 모드(keywords)에서는 ${params.ignored.join("·")} 조건이 적용되지 않습니다. 이 조건으로 찾으려면 keywords 없이 bill_name으로 검색하세요.`]
      : []),
    ...(hasMore
      ? [`키워드마다 앞에서 ${String(pageSize)}건씩만 모았습니다(키워드별 전체 건수: keyword_totals). 전체 목록은 assembly_bill(bill_name=…, page=…)로 넘겨 보세요.`]
      : []),
  ];
  return parts.length > 0 ? parts.join(" ") : undefined;
}

export async function handleTrack(
  api: ApiClient,
  params: TrackParams,
  extra: ProgressSender,
  maxPageSize: number,
): Promise<TextResult> {
  const age = params.age ?? CURRENT_AGE;
  const includeHistory = params.include_history ?? false;
  const pageSize = Math.max(1, Math.min(params.page_size ?? DEFAULT_TRACK_PAGE_SIZE, maxPageSize));
  const totalSteps = includeHistory ? 3 : 2;

  const keywordList = params.keywords.split(",").map((k) => k.trim()).filter((k) => k.length > 0);
  if (keywordList.length === 0) return errorResult("검색 키워드를 입력해 주세요.");
  if (keywordList.length > MAX_KEYWORDS) {
    return errorResult(`키워드는 최대 ${String(MAX_KEYWORDS)}개까지 입력 가능합니다. (입력: ${String(keywordList.length)}개)`);
  }

  await sendProgress(extra, 1, totalSteps, `키워드 ${String(keywordList.length)}개 법안 검색 중...`);
  const searchResults = await Promise.all(
    keywordList.map((keyword) => searchKeyword(api, keyword, age, pageSize, params.bill_type)),
  );

  // 통합 API(bill_type 지정) 행에는 처리 경과가 들어 있어 다시 조회할 필요가 없다
  const carriesLifecycle = params.bill_type !== undefined;
  // 체험 모드처럼 상위 API가 요청보다 많이 주는 경우에도 키워드별 상한을 지킨다
  const kept = searchResults.map((r) => r.rows.slice(0, pageSize));
  const hits = deduplicate(
    kept.flatMap((rows) =>
      rows.map((row) => ({ bill: extractBillSummary(row), ...(carriesLifecycle ? { lifecycleRow: row } : {}) })),
    ),
  );
  const keywordTotals = Object.fromEntries(keywordList.map((k, i) => [k, searchResults[i].totalCount]));
  const hasMore = searchResults.some((r, i) => r.totalCount > kept[i].length);

  await sendProgress(extra, 2, totalSteps, `법안 ${String(hits.length)}건 발견`);

  const histories = includeHistory
    ? await Promise.all(hits.slice(0, TRACK_TOP_N).map((hit) => loadHistory(api, hit)))
    : [];
  const notLoaded = includeHistory ? hits.slice(TRACK_TOP_N).map((hit) => hit.bill.billNo) : [];
  if (includeHistory) await sendProgress(extra, totalSteps, totalSteps, "법안 추적 완료");

  const lifecycle = collect(histories, "lifecycle", "처리 경과");
  const meetings = collect(histories, "meetings", "위원회 회의");
  const minutes = collect(histories, "minutes", "회의록");
  const sectionErrors = Object.fromEntries(
    ([["histories", lifecycle.failed], ["committee_meetings", meetings.failed], ["bill_meetings", minutes.failed]] as const)
      .filter(([, count]) => count > 0)
      .map(([section, count]) => [section, `${String(count)}건의 조회가 실패했습니다.`]),
  );
  const coverage = {
    ...(notLoaded.length > 0
      ? { histories: { total: hits.length, returned: histories.length, not_loaded: notLoaded } }
      : {}),
    ...sectionCoverage(histories, "meetings", "committee_meetings"),
    ...sectionCoverage(histories, "minutes", "bill_meetings"),
  };
  const notice = buildNotice(params, pageSize, hasMore, notLoaded.length);

  return {
    content: [{
      type: "text" as const,
      text: JSON.stringify({
        keywords: keywordList,
        age,
        total: hits.length,
        keyword_totals: keywordTotals,
        items: hits.map((hit) => hit.bill),
        histories: orUndefined(lifecycle.values),
        committee_meetings: orUndefined(meetings.values),
        bill_meetings: orUndefined(minutes.values),
        ...(Object.keys(coverage).length > 0 ? { coverage } : {}),
        ...(params.ignored && params.ignored.length > 0 ? { ignored_filters: params.ignored } : {}),
        ...(Object.keys(sectionErrors).length > 0 ? { section_errors: sectionErrors } : {}),
        ...(notice ? { notice } : {}),
      }),
    }],
  };
}
