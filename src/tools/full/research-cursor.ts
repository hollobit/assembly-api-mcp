/**
 * 연구자료의 기관별 이어받기 위치 (cursor)
 *
 * 다섯 기관의 목록은 길이가 크게 다르다('경제': 6·126·486·4·34건). 한 쌍의 page/page_size를 다섯 목록이 함께 쓰면,
 * 응답이 길어 줄였을 때 모든 목록을 같은 위치에 맞춰야 하고, 한 번 줄어든 쪽 크기(37건)가 끝까지 이어진다
 * (기관 하나만 남은 뒤에도 한 응답에 37건씩만 실려 656행을 받는 데 14번이 든다).
 * 그래서 이어받을 위치를 기관마다 따로 둔다: "library:6/6,budget:37/486" = 기관:받은 건수/전체.
 * 받은 건수는 쪽 크기와 무관한 행 위치라, 남은 기관만으로 응답 길이를 채울 수 있다.
 *
 * 전체 건수를 함께 적는 까닭: 응답의 total은 처음과 같아야 하고, 받는 도중에 자료가 바뀌었는지 알아야 한다.
 *
 * cursor는 "그 검색의, 그 시점의 목록"에서만 뜻이 있다. 다른 검색어에 넘기거나 그 사이 자료 수가 바뀌면
 * 적힌 위치는 엉뚱한 행을 가리킨다. 1.1.16은 적힌 전체 건수를 그대로 믿어, 검색어만 바꿔 넘기면
 * 0행과 똑같은 cursor를 OK로 되풀이했다(자동 수집기가 끝나지 않는다). 그래서:
 *   - cursor 끝에 검색어의 지문(;q=…)을 적고, 다른 검색어에 쓰이면 거절한다.
 *   - 적힌 전체 건수가 지금의 건수와 다르면 거절한다(다 받은 기관도 확인한다).
 * 거절은 INVALID_PARAMETER이고 next_args를 싣지 않는다. 처음부터 다시 받아야 한다.
 */

import { createHash } from "node:crypto";
import { type ApiClient } from "../../api/client.js";
import { invalidParameter } from "../../api/errors.js";

export interface Position {
  /** 이미 받은 행 수 (다음에 받을 행의 0부터 센 위치) */
  readonly offset: number;
  /** 이 기관의 전체 건수. 호출자가 손으로 적은 cursor에는 없을 수 있다. */
  readonly total?: number;
}

const POSITIONS = "[a-z]+:\\d+(\\/\\d+)?(,[a-z]+:\\d+(\\/\\d+)?)*";
export const CURSOR_PATTERN = new RegExp(`^${POSITIONS}(;q=[0-9a-f]{8})?$`);

const RESTART = "cursor를 빼고 같은 조건으로 처음부터 다시 받으세요. 순서가 달라졌을 수 있으니 이미 받은 행과 합치지 마세요.";

/** 이어받을 수 없게 된 cursor로 생긴 오류. 한 기관에서만 나도 응답 전체를 거절해야 한다(같은 cursor를 되풀이하지 않도록). */
const staleCursorErrors = new WeakSet<object>();

export function staleCursor(reason: string): Error {
  const error = invalidParameter(`${reason} ${RESTART}`);
  staleCursorErrors.add(error);
  return error;
}

export function isStaleCursor(error: unknown): boolean {
  return typeof error === "object" && error !== null && staleCursorErrors.has(error);
}

/** 검색어의 지문. cursor가 어느 검색의 것인지 가린다(띄어쓰기 앞뒤는 무시). */
export function queryMark(keyword: string): string {
  return createHash("sha256").update(keyword.trim()).digest("hex").slice(0, 8);
}

export interface ParsedCursor<K extends string> {
  readonly positions: ReadonlyMap<K, Position>;
  /** cursor에 적힌 검색어 지문. 손으로 적은 cursor에는 없을 수 있다. */
  readonly mark?: string;
}

/** "budget:37/486,research:37;q=1a2b3c4d" → 기관별 위치와 검색어 지문. 모르는 기관이 있으면 예외. */
export function parseCursor<K extends string>(cursor: string, keys: readonly K[]): ParsedCursor<K> {
  if (!CURSOR_PATTERN.test(cursor)) {
    throw invalidParameter(`cursor 형식이 잘못되었습니다: "${cursor}". 응답의 next_args.cursor를 그대로 넘기세요 (예: budget:37/486).`);
  }
  const [body, mark] = cursor.split(";q=");
  const positions = new Map(body.split(",").map((part): [K, Position] => {
    const [key, numbers] = part.split(":");
    if (!keys.includes(key as K)) {
      throw invalidParameter(`cursor에 이 검색 대상에 없는 기관이 있습니다: "${key}". 쓸 수 있는 값: ${keys.join(", ")}`);
    }
    const [offset, total] = numbers.split("/").map(Number);
    return [key as K, { offset, ...(total !== undefined ? { total } : {}) }];
  }));
  return { positions, ...(mark !== undefined ? { mark } : {}) };
}

export function formatCursor(positions: readonly (readonly [string, Position])[], keyword: string): string {
  const body = positions
    .map(([key, { offset, total }]) => `${key}:${String(offset)}${total !== undefined ? `/${String(total)}` : ""}`)
    .join(",");
  return `${body};q=${queryMark(keyword)}`;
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
  if (offset % count === 0) {
    const result = await page(offset / count + 1, count);
    return { rows: result.rows, total: result.totalCount };
  }
  // 체험 모드는 앞의 표본 몇 건만 받을 수 있다. 그 표본 안에서 위치만큼 건너뛴다
  // (쪽 번호로 바꿔 물으면 이미 본 앞 행을 다시 준다).
  if (api.keyless) {
    const sample = await page(1, offset + count);
    return { rows: sample.rows.slice(offset, offset + count), total: sample.totalCount };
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
