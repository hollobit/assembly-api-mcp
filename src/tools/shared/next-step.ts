/**
 * 다음에 실행할 한 단계 (next_args)
 *
 * 목록이 길면 "다음 쪽"이 남고, 기간이 길면 "다음 기간"이 남는다. 둘이 함께 남았을 때
 * next_args가 다음 기간을 가리키면, 그 값만 따라가는 호출자는 이 기간의 나머지 쪽을 건너뛴다.
 * 그래서 둘을 이름으로 나누고, next_args에는 늘 지금 실행할 한 단계만 싣는다:
 *   - next_page_args: 같은 조건의 다음 쪽 (문장형 next의 쪽 안내와 같은 위치)
 *   - next_period_args: 이 기간을 다 받은 뒤의 다음 기간
 *   - next_args: 다음 쪽이 남았으면 그것, 아니면 다음 기간, 아니면 도구가 준 다음 단계
 * next_args만 반복해 따라가면 전체를 빠짐없이 한 번씩 받는다.
 *
 * 다음 단계는 "이번에 쓴 인자 전부 + 바뀌는 값"이다. 도구는 바뀌는 값만 정하고 나머지는 여기서 채운다
 * (도구마다 옮겨 적을 인자를 손으로 고르면, 새 옵션이 생길 때마다 다음 단계에서 빠진다).
 * 쓰이지 않은 인자(ignored_filters)는 옮기지 않는다.
 *
 * 쪽 위치는 문장형 안내 한 줄에서 읽는다. 응답이 길어 줄인 쪽은 그 줄이 이미 줄어든 크기에 맞는
 * 위치로 바뀌어 있으므로, 문장과 구조화된 값이 서로 다른 곳을 가리킬 수 없다.
 */

import { NEXT_PAGE_PREFIX, type Payload } from "./envelope.js";

type Args = Readonly<Record<string, unknown>>;

const PAGE = /(?<![a-z_])page=(\d+)/;
const PAGE_SIZE = /page_size=(\d+)/;

function isArgs(value: unknown): value is Args {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** 이번 호출이 실제로 쓴 인자 (값이 없거나 쓰이지 않은 것은 뺀다) */
function usedArgs(payload: Payload, args: Args): Args {
  const ignored = new Set(Array.isArray(payload.ignored_filters) ? payload.ignored_filters.map(String) : []);
  return Object.fromEntries(Object.entries(args).filter(([key, value]) => value !== undefined && !ignored.has(key)));
}

function pageStep(payload: Payload, used: Args): Args | undefined {
  const lines = Array.isArray(payload.next) ? (payload.next as readonly unknown[]) : [];
  const line = lines.find((l): l is string => typeof l === "string" && l.startsWith(NEXT_PAGE_PREFIX));
  const page = line ? PAGE.exec(line)?.[1] : undefined;
  if (!line || page === undefined) return undefined;
  const size = PAGE_SIZE.exec(line)?.[1];
  return { ...used, page: Number(page), ...(size !== undefined ? { page_size: Number(size) } : {}) };
}

/**
 * 쪽을 넘기는 동안 같은 목록을 쓰게 하는 표시. 도구가 collection.snapshot으로 주면 다음 쪽에만 싣는다
 * (다음 기간과 새 검색은 다른 목록이므로 싣지 않는다).
 */
function snapshotOf(payload: Payload): string | undefined {
  const collection = payload.collection;
  const snapshot = isArgs(collection) ? collection.snapshot : undefined;
  return typeof snapshot === "string" ? snapshot : undefined;
}

/** 봉투까지 만든 응답에 다음 단계들을 맞춰 싣는다. */
export function withNextStep(payload: Payload, args: Args): Payload {
  const used = usedArgs(payload, args);
  const { page: _page, snapshot: _snapshot, ...firstPage } = used;
  const snapshot = snapshotOf(payload);
  const paged = pageStep(payload, used);
  const nextPage = paged && snapshot ? { ...paged, snapshot } : paged;
  // 다음 기간은 1쪽부터다
  const nextPeriod = isArgs(payload.next_period_args) ? { ...firstPage, ...payload.next_period_args } : undefined;
  // 도구가 undefined로 준 인자는 다음 단계에 쓰지 않는 값이다 (cursor로 넘어가면 page는 뺀다)
  const own = isArgs(payload.next_args)
    ? Object.fromEntries(Object.entries({ ...used, ...payload.next_args }).filter(([, value]) => value !== undefined))
    : undefined;
  const step = nextPage ?? nextPeriod ?? own;
  if (!step) return payload;
  return {
    ...payload,
    ...(nextPage ? { next_page_args: nextPage } : {}),
    ...(nextPeriod ? { next_period_args: nextPeriod } : {}),
    next_args: step,
  };
}
