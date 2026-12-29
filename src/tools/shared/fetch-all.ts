/**
 * 조건에 맞는 행을 여러 페이지에 걸쳐 모두 받는다.
 *
 * 서버가 걸러 주지 않는 조건을 클라이언트에서 걸러야 할 때 쓴다.
 * 상한(maxRows)을 넘으면 받은 만큼만 돌려주고 complete=false 로 알린다.
 */

import { type ApiClient, type ApiResult } from "../../api/client.js";
import { noteShortfall } from "../../api/request-context.js";

type Row = Readonly<Record<string, unknown>>;

/** 열린국회정보 1회 요청 최대 건수 */
export const UPSTREAM_PAGE_LIMIT = 1000;
const DEFAULT_MAX_ROWS = 5000;

export interface FetchAllResult {
  readonly rows: readonly Row[];
  /** 서버가 알려 준 전체 건수 */
  readonly totalCount: number;
  /** 전체를 다 받았는지 (체험 모드나 상한 초과면 false) */
  readonly complete: boolean;
}

/** 다 받지 못했으면 요청 메모에 남긴다 (응답이 TRUNCATED가 된다). */
function noted(apiCode: string, result: FetchAllResult): FetchAllResult {
  if (!result.complete) noteShortfall(apiCode, result.totalCount, result.rows.length);
  return result;
}

/** 첫 쪽이 한도보다 적게 왔는데 전체는 더 많다: 상위 API가 일부만 준다 (체험 모드 등). 더 받아도 같은 결과다. */
export function isSampled(first: ApiResult): boolean {
  return first.rows.length < UPSTREAM_PAGE_LIMIT && first.rows.length < first.totalCount;
}

/** 첫 쪽만 받는다. 전체 건수를 먼저 보고 더 받을지, 구간을 나눌지 정할 때 쓴다. */
export function fetchFirstPage(
  api: ApiClient,
  apiCode: string,
  params: Readonly<Record<string, string | number>>,
): Promise<ApiResult> {
  return api.fetchOpenAssembly(apiCode, { ...params, pIndex: 1, pSize: UPSTREAM_PAGE_LIMIT });
}

/** 이미 받은 첫 쪽에 이어 나머지 쪽을 받는다. */
export async function fetchRemaining(
  api: ApiClient,
  apiCode: string,
  params: Readonly<Record<string, string | number>>,
  first: ApiResult,
  maxRows: number = DEFAULT_MAX_ROWS,
): Promise<FetchAllResult> {
  const wanted = Math.min(first.totalCount, maxRows);
  if (first.rows.length >= wanted || first.rows.length < UPSTREAM_PAGE_LIMIT) {
    return noted(apiCode, { rows: first.rows, totalCount: first.totalCount, complete: first.rows.length >= first.totalCount });
  }

  const pageCount = Math.ceil(wanted / UPSTREAM_PAGE_LIMIT);
  const rest = await Promise.all(
    Array.from({ length: pageCount - 1 }, (_, i) =>
      api.fetchOpenAssembly(apiCode, { ...params, pIndex: i + 2, pSize: UPSTREAM_PAGE_LIMIT }),
    ),
  );
  const rows = [...first.rows, ...rest.flatMap((page) => page.rows)];
  return noted(apiCode, { rows, totalCount: first.totalCount, complete: rows.length >= first.totalCount });
}

export async function fetchAllRows(
  api: ApiClient,
  apiCode: string,
  params: Readonly<Record<string, string | number>>,
  maxRows: number = DEFAULT_MAX_ROWS,
): Promise<FetchAllResult> {
  return fetchRemaining(api, apiCode, params, await fetchFirstPage(api, apiCode, params), maxRows);
}

export const INCOMPLETE_NOTICE =
  "전체 자료를 다 받지 못해 결과가 일부일 수 있습니다. 조건을 좁혀 다시 조회하세요.";
