/**
 * 긴 응답을 줄일 때 "쪽으로 이어 받는 목록"을 맞추는 곳.
 *
 * 한 요청의 page/page_size는 응답 안의 쪽 목록 모두에 함께 걸린다. 최상위 items 하나일 때도 있고,
 * 기관별 목록 다섯 개(연구자료)나 의안·안건·부록 세 개(회의 상세)일 때도 있다.
 * 목록마다 따로 줄이면 다음 쪽 한 위치로는 모두를 이어 받을 수 없다
 * (한 목록은 50건, 다른 목록은 25건이 남았는데 다음 쪽이 101번째부터면 그 사이가 빠진다).
 * 그래서 쪽 목록은 늘 같은 건수(keep)까지만 남기고, 다음 쪽은 모든 목록의 keep 다음 행에서 시작한다.
 *
 * 남길 건수는 "줄인 뒤 최종 응답"의 길이로 정한다. 목록이 줄면 딸린 자료(설명서 등)도 줄기 때문에,
 * 줄이기 전 길이로 절반씩 자르면 필요 이상으로 줄어 요청 횟수가 늘어난다.
 */

export type Payload = Record<string, unknown>;

/** hints.ts의 다음 페이지 안내 접두어 */
export const NEXT_PAGE_PREFIX = "다음 페이지";

/** 목록의 위치: "items" 또는 "budget.items" */
export type ListPath = string;

export function listAt(payload: Payload, path: ListPath): readonly unknown[] | undefined {
  const [first, second] = path.split(".");
  const top = payload[first];
  if (second === undefined) return Array.isArray(top) ? top : undefined;
  if (!top || typeof top !== "object" || Array.isArray(top)) return undefined;
  const inner = (top as Payload)[second];
  return Array.isArray(inner) ? inner : undefined;
}

function withList(payload: Payload, path: ListPath, list: readonly unknown[]): Payload {
  const [first, second] = path.split(".");
  if (second === undefined) return { ...payload, [first]: list };
  return { ...payload, [first]: { ...(payload[first] as Payload), [second]: list } };
}

/** 쪽 목록을 모두 앞에서 keep건까지만 남긴다. */
export function cutLists(payload: Payload, paths: readonly ListPath[], keep: number): Payload {
  return paths.reduce((current, path) => {
    const list = listAt(current, path);
    return list && list.length > keep ? withList(current, path, list.slice(0, keep)) : current;
  }, payload);
}

/** {items: [...]} 모양의 묶음이 여러 개인 응답(기관별 목록 등)에서 묶음마다의 목록 위치 */
export function sectionLists(payload: Payload): readonly ListPath[] {
  return Object.entries(payload)
    .filter(([, value]) => value !== null && typeof value === "object" && !Array.isArray(value) && Array.isArray((value as Payload).items))
    .map(([key]) => `${key}.items`);
}

/** fits(k)가 참인 가장 큰 k (1..max). 없으면 0. fits는 k가 작을수록 참이라고 본다. */
export function largestFit(max: number, fits: (keep: number) => boolean): number {
  let low = 0;
  let high = max;
  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (fits(mid)) low = mid;
    else high = mid - 1;
  }
  return low;
}

/**
 * 목록을 줄인 뒤 이어받을 위치를 계산한다.
 *
 * 쪽은 (쪽 번호, 쪽 크기)로만 가리킬 수 있어, 다음 행의 위치가 새 쪽 크기로 나누어떨어져야 한다.
 * 남은 건수를 그대로 두고 맞는 크기를 찾으면 없을 때가 있고, 그때 같은 범위를 처음부터 다시 받게 하면
 * 이 응답과 다음 응답에 같은 행이 실린다(받은 것을 버려야 한다는 것을 자동 수집기는 알 수 없다).
 * 그래서 순서를 뒤집는다: 다음 위치를 나누는 크기가 나오도록 남길 건수(keep)를 조금 더 줄인다.
 * 이어 받는 응답은 늘 이 응답의 다음 행부터 시작한다. keep은 fit의 절반보다 많다.
 */
export function resumeAfterCut(
  page: number,
  pageSize: number,
  fit: number,
): { readonly keep: number; readonly pageSize: number; readonly page: number } {
  const start = (page - 1) * pageSize;
  for (let size = fit; size > 1; size -= 1) {
    const keep = fit - ((start + fit) % size);
    if (keep >= size) return { keep, pageSize: size, page: (start + keep) / size + 1 };
  }
  return { keep: fit, pageSize: 1, page: start + fit + 1 };
}

export interface PagedFitInput {
  readonly payload: Payload;
  /** 이 응답에서 page/page_size로 이어 받는 목록들 */
  readonly paths: readonly ListPath[];
  readonly page: number;
  /** 요청한 쪽 크기. 주지 않은 1쪽 요청은 가장 긴 목록의 길이가 곧 쪽 크기다. */
  readonly pageSize: number | undefined;
  readonly maxChars: number;
  /** 줄인 목록에 딸린 값을 다시 맞추는 도구의 마무리 (없으면 그대로) */
  readonly finish: (payload: Payload) => Payload;
  /** 다음 위치를 도구가 목록마다 따로 싣는다. 쪽 경계에 맞출 필요가 없으니 길이에 맞는 만큼 다 남긴다. */
  readonly ownResume?: boolean;
}

export interface PagedFit {
  readonly payload: Payload;
  /** 목록마다 이 쪽에서 뺀 건수 */
  readonly omitted: Readonly<Record<ListPath, number>>;
  /** 이어받기 안내 한 줄. 다음 위치를 도구가 싣는 응답에는 없다. */
  readonly line?: string;
}

/** 줄인 응답에 덧붙는 안내(truncated, 다음 쪽 줄)의 자리 */
const NOTE_RESERVE = 700;

function lengthOf(payload: Payload): number {
  return JSON.stringify(payload).length;
}

/**
 * 응답이 길면 쪽 목록을 같은 건수로 줄이고 이어받을 위치를 정한다.
 * 줄일 필요가 없거나 쪽으로 이어받을 수 없으면 undefined (다른 방법으로 줄인다).
 */
export function fitPagedLists(input: PagedFitInput): PagedFit | undefined {
  const { payload, paths, page, maxChars, finish } = input;
  const lengths = paths.map((path) => listAt(payload, path)?.length ?? 0);
  const longest = Math.max(0, ...lengths);
  const pageSize = input.pageSize ?? (page === 1 || input.ownResume ? longest : undefined);
  if (longest < 2 || pageSize === undefined) return undefined;
  if (lengthOf(finish(payload)) <= maxChars) return undefined;

  const fits = (keep: number): boolean => lengthOf(finish(cutLists(payload, paths, keep))) + NOTE_RESERVE <= maxChars;
  // 1건만 남겨도 길면 목록 밖의 값이 긴 것이다. 1건을 남기고 나머지는 다른 목록을 줄여 맞춘다.
  const fit = Math.max(1, largestFit(longest - 1, fits));
  const resume = input.ownResume ? { keep: fit } : resumeAfterCut(page, pageSize, fit);
  const omitted = Object.fromEntries(
    paths.map((path, i) => [path, lengths[i] - resume.keep] as const).filter(([, cut]) => cut > 0),
  );
  return {
    payload: cutLists(payload, paths, resume.keep),
    omitted,
    ...("page" in resume ? { line: `${NEXT_PAGE_PREFIX}: page_size=${String(resume.pageSize)}, page=${String(resume.page)}` } : {}),
  };
}
