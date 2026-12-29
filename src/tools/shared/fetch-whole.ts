/**
 * 전체가 필요한 목록 받기
 *
 * 합계를 내거나, 받은 뒤에 직접 거르거나, 명단을 통째로 보여 주는 조회는 목록 전체가 있어야 맞다.
 * 한 번에 받을 건수를 넉넉히 잡아도 자료가 늘면 넘칠 수 있고, 그때 받은 만큼만으로 답하면
 * 틀린 합계·빠진 항목이 정상(OK)처럼 나간다.
 *
 * fetchWhole은 상위 API가 알려 준 전체 건수보다 적게 받았으면 요청 메모에 남긴다.
 * 응답 봉투가 그 메모를 coverage로 옮겨 상태가 TRUNCATED가 된다. 호출부는 건수를 따로 비교하지 않아도 된다.
 */

import { type ApiClient, type ApiResult } from "../../api/client.js";
import { noteShortfall } from "../../api/request-context.js";

export async function fetchWhole(
  api: ApiClient,
  apiCode: string,
  params: Readonly<Record<string, string | number>>,
): Promise<ApiResult> {
  const result = await api.fetchOpenAssembly(apiCode, params);
  if (result.totalCount > result.rows.length) noteShortfall(apiCode, result.totalCount, result.rows.length);
  return result;
}
