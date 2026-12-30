/**
 * 연구자료의 기관별 이어받기 위치 (cursor)
 *
 * 다섯 기관의 목록은 길이가 크게 다르다('경제': 6·126·486·4·34건). 한 쌍의 page/page_size를 다섯 목록이 함께 쓰면,
 * 응답이 길어 줄였을 때 모든 목록을 같은 위치에 맞춰야 하고, 한 번 줄어든 쪽 크기(37건)가 끝까지 이어진다
 * (기관 하나만 남은 뒤에도 한 응답에 37건씩만 실려 656행을 받는 데 14번이 든다).
 * 그래서 이어받을 위치를 기관마다 따로 둔다: "library:6/6,budget:37/486" = 기관:받은 건수/전체.
 * 받은 건수는 쪽 크기와 무관한 행 위치라, 남은 기관만으로 응답 길이를 채울 수 있다.
 *
 * 전체 건수를 함께 적는 까닭: 다 받은 기관은 다시 조회하지 않는데, 그래도 응답의 total은 처음과 같아야 한다.
 */

import { type ApiClient } from "../../api/client.js";
import { invalidParameter } from "../../api/errors.js";

export interface Position {
  /** 이미 받은 행 수 (다음에 받을 행의 0부터 센 위치) */
  readonly offset: number;
  /** 이 기관의 전체 건수. 호출자가 손으로 적은 cursor에는 없을 수 있다. */
  readonly total?: number;
}

export const CURSOR_PATTERN = /^[a-z]+:\d+(\/\d+)?(,[a-z]+:\d+(\/\d+)?)*$/;

/** "budget:37/486,research:37" → 기관별 위치. 모르는 기관이 있으면 예외. */
export function parseCursor<K extends string>(cursor: string, keys: readonly K[]): ReadonlyMap<K, Position> {
  if (!CURSOR_PATTERN.test(cursor)) {
    throw invalidParameter(`cursor 형식이 잘못되었습니다: "${cursor}". 응답의 next_args.cursor를 그대로 넘기세요 (예: budget:37/486).`);
  }
  return new Map(cursor.split(",").map((part): [K, Position] => {
    const [key, numbers] = part.split(":");
    if (!keys.includes(key as K)) {
      throw invalidParameter(`cursor에 이 검색 대상에 없는 기관이 있습니다: "${key}". 쓸 수 있는 값: ${keys.join(", ")}`);
    }
    const [offset, total] = numbers.split("/").map(Number);
    return [key as K, { offset, ...(total !== undefined ? { total } : {}) }];
  }));
}

export function formatCursor(positions: readonly (readonly [string, Position])[]): string {
  return positions
    .map(([key, { offset, total }]) => `${key}:${String(offset)}${total !== undefined ? `/${String(total)}` : ""}`)
    .join(",");
}

export interface Window {
  readonly rows: readonly Readonly<Record<string, unknown>>[];
  /** 상위 API가 알려 준 전체 건수. 끝을 지난 위치를 물으면 0이 온다. */
  readonly total: number;
}

export interface WindowRequest {
  readonly code: string;
  readonly keyword: string;
  readonly offset: number;
  readonly count: number;
  /** 쪽 경계에 맞지 않는 위치를 받을 때 쓰는 상위 쪽 크기 */
  readonly block: number;
}

/**
 * offset부터 count건을 받는다. 상위 API는 (쪽 번호, 쪽 크기)로만 받으므로:
 *   - 위치가 쪽 경계면 그 쪽 하나를 받는다 (page/page_size로 넘기는 호출과 같은 요청이라 캐시를 함께 쓴다).
 *   - 아니면 고정 크기(block) 쪽들 가운데 걸치는 것(많아야 둘)을 받아 잘라 낸다.
 *     고정 크기 쪽은 이어 받는 호출들이 계속 다시 쓰므로 대부분 캐시에서 나온다.
 */
export async function fetchWindow(api: ApiClient, request: WindowRequest): Promise<Window> {
  const { code, keyword, offset, count, block } = request;
  const page = (pIndex: number, pSize: number): ReturnType<ApiClient["fetchOpenAssembly"]> =>
    api.fetchOpenAssembly(code, { MTR_TTL: keyword, pIndex, pSize });
  // 체험 모드의 상위 API는 쪽 인자를 보지 않는다. 잘라 낼 것이 없으니 한 번만 묻는다.
  if (offset % count === 0 || api.keyless) {
    const result = await page(Math.floor(offset / count) + 1, count);
    return { rows: result.rows, total: result.totalCount };
  }
  const first = Math.floor(offset / block);
  const last = Math.floor((offset + count - 1) / block);
  const pages = await Promise.all(Array.from({ length: last - first + 1 }, (_, i) => page(first + i + 1, block)));
  const start = offset - first * block;
  return {
    rows: pages.flatMap((result) => result.rows).slice(start, start + count),
    total: Math.max(...pages.map((result) => result.totalCount)),
  };
}
