/**
 * assembly_bill의 통계 모드 (mode="stats")
 *
 * 통계 API마다 다루는 범위가 다르다.
 * - 처리 의안통계 5종: ERACO("제22대") 필수, 그 대수의 표를 준다
 * - 위원회별 계류 표(BILLCNTRSVT): 조건을 받지 않고 항상 현재 대수의 계류 현황만 준다
 * - 역대 의안 통계: ERACO("20대 국회") 형식, 임기가 끝난 대수만 있다
 * 보조 표(계류·역대)도 조회에 실패하면 error를 남겨 응답이 INCOMPLETE가 되게 한다.
 * 범위가 다른 표를 요청한 대수의 표처럼 섞어 싣지 않는다.
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { fetchWhole } from "../shared/fetch-whole.js";

type Row = Readonly<Record<string, unknown>>;
type ToolText = { content: { type: "text"; text: string }[] };

const STATS_API_CODES: readonly { readonly key: string; readonly code: string }[] = [
  { key: "main", code: API_CODES.BILL_STATS_MAIN },
  { key: "committee", code: API_CODES.BILL_STATS_COMMITTEE },
  { key: "proposer", code: API_CODES.BILL_STATS_PROPOSER },
  { key: "law_division", code: API_CODES.BILL_STATS_LAW_DIV },
  { key: "law_committee", code: API_CODES.BILL_STATS_LAW_COMMITTEE },
];

/** 기본 조회 대상 (세부 통계는 응답이 2만 자를 넘어 요청할 때만 조회한다) */
const SUMMARY_STATS: ReadonlySet<string> = new Set(["main", "proposer"]);

const PENDING_STATS_CODE = "BILLCNTRSVT";
const HISTORICAL_STATS_CODE = API_CODES.DISCOVERED_역대_의안_통계;
const STATS_PAGE_SIZE = 100;

const SUMMARY_NOTICE = "총괄·발의주체별 통계입니다. 위원회별·의안종류별·계류 통계는 stats_detail=true로 조회하세요.";

function pendingUnavailable(age: number): string {
  return `위원회별 계류 표(pending_stats)는 현재 대수(제${String(CURRENT_AGE)}대)의 현황만 제공되어 제${String(age)}대 통계에는 싣지 않았습니다. 제${String(age)}대의 계류 건수는 main(총괄) 표를 보세요.`;
}

interface StatTable {
  readonly key: string;
  readonly total: number;
  readonly rows: readonly Row[];
  readonly error?: string;
}

async function loadTable(api: ApiClient, key: string, code: string, eraco: string): Promise<StatTable> {
  try {
    const result = await fetchWhole(api, code, { ERACO: eraco, pSize: STATS_PAGE_SIZE });
    return { key, total: result.totalCount, rows: result.rows };
  } catch (err: unknown) {
    return { key, total: 0, rows: [], error: String(err) };
  }
}

/** 보조 표 조회 결과: 표, 정상 조회했으나 자료 없음(empty), 조회 실패(error) */
type AuxTable = Record<string, unknown> | "empty" | { readonly error: string };

/** 위원회별 계류 표. 현재 대수의 자료뿐이라 범위·출처·조회 시각을 함께 싣는다. */
async function loadPending(api: ApiClient): Promise<AuxTable> {
  try {
    const result = await fetchWhole(api, PENDING_STATS_CODE, { pSize: STATS_PAGE_SIZE });
    if (result.rows.length === 0) return "empty";
    return {
      total: result.totalCount,
      scope: {
        대수: CURRENT_AGE,
        범위: "현재 계류 중인 의안의 위원회별 현황",
        출처: PENDING_STATS_CODE,
        ...(result.fetchedAt ? { 조회시각: result.fetchedAt } : {}),
        참고: "main(총괄) 표와 집계 단위·시점이 달라 계류 합계가 서로 다를 수 있습니다.",
      },
      items: result.rows,
    };
  } catch (err: unknown) {
    // 실패를 "표 없음"으로 감추지 않는다. 나머지 통계는 그대로 내보낸다.
    return { error: String(err) };
  }
}

/** 역대 의안 통계에서 요청한 대수의 행만 고른다. */
async function loadHistorical(api: ApiClient, age: number): Promise<AuxTable> {
  const label = `${String(age)}대 국회`;
  try {
    const result = await fetchWhole(api, HISTORICAL_STATS_CODE, { ERACO: label, pSize: STATS_PAGE_SIZE });
    // 조건을 무시한 응답이 와도 다른 대수의 행을 싣지 않는다
    const rows = result.rows.filter((row) => String(row.ERACO ?? "").trim() === label);
    return rows.length > 0 ? { total: rows.length, items: rows } : "empty";
  } catch (err: unknown) {
    return { error: String(err) };
  }
}

/** 보조 표를 응답 항목으로 옮긴다. 자료 없음은 null과 사유로, 실패는 error로 남긴다. */
function auxSection(
  key: string,
  table: AuxTable | undefined,
  emptyReason: string,
): { readonly fields: Record<string, unknown>; readonly notice?: string } {
  if (table === undefined) return { fields: {} };
  if (table === "empty") return { fields: { [key]: null }, notice: emptyReason };
  return { fields: { [key]: table } };
}

export async function handleStats(
  api: ApiClient,
  params: { readonly age?: number; readonly detail?: boolean },
): Promise<ToolText> {
  const age = params.age ?? CURRENT_AGE;
  const eraco = `제${String(age)}대`;
  const targets = params.detail
    ? STATS_API_CODES
    : STATS_API_CODES.filter(({ key }) => SUMMARY_STATS.has(key));
  const wantsPending = params.detail === true;
  const pendingInScope = age === CURRENT_AGE;

  // 역대 통계는 임기가 끝난 대수만 있어, 현재 대수 이후로는 부르지 않는다
  const wantsHistorical = age < CURRENT_AGE;

  // 통계 API는 서로 의존하지 않으므로 한꺼번에 기다린다
  const [tables, pending, historical] = await Promise.all([
    Promise.all(targets.map(({ key, code }) => loadTable(api, key, code, eraco))),
    wantsPending && pendingInScope ? loadPending(api) : undefined,
    wantsHistorical ? loadHistorical(api, age) : undefined,
  ]);
  const pendingPart = auxSection("pending_stats", pending, "위원회별 계류 표(pending_stats)를 조회했으나 자료가 없었습니다.");
  const historicalPart = auxSection("historical_stats", historical, `역대 의안 통계(historical_stats)에 제${String(age)}대 행이 없었습니다.`);

  const notices = [
    ...(params.detail ? [] : [SUMMARY_NOTICE]),
    ...(wantsPending && !pendingInScope ? [pendingUnavailable(age)] : []),
    ...(pendingPart.notice ? [pendingPart.notice] : []),
    ...(historicalPart.notice ? [historicalPart.notice] : []),
  ];
  const stats: Record<string, unknown> = {
    age,
    ...(notices.length > 0 ? { notice: notices.join(" ") } : {}),
    ...Object.fromEntries(tables.map(({ key, total, rows, error }) =>
      [key, error ? { total, items: rows, error } : { total, items: rows }])),
    ...(wantsPending && !pendingInScope ? { pending_stats: null } : {}),
    ...pendingPart.fields,
    ...historicalPart.fields,
  };

  return { content: [{ type: "text" as const, text: JSON.stringify(stats) }] };
}
