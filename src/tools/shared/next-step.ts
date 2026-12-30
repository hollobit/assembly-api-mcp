/**
 * 다음에 실행할 한 단계 (next_args)
 *
 * 목록이 길면 "다음 쪽"이 남고, 기간이 길면 "다음 기간"이 남는다. 둘이 함께 남았을 때
 * next_args가 다음 기간을 가리키면, 그 값만 따라가는 호출자는 이 기간의 나머지 쪽을 건너뛴다.
 * 그래서 둘을 이름으로 나누고, next_args에는 늘 지금 실행할 한 단계만 싣는다:
 *   - next_page_args: 같은 조건의 다음 쪽 (문장형 next의 쪽 안내와 같은 위치)
 *   - next_period_args: 이 기간을 다 받은 뒤의 다음 기간
 *   - next_args: 다음 쪽이 남았으면 그것, 아니면 다음 기간
 * next_args만 반복해 따라가면 전체를 빠짐없이 한 번씩 받는다.
 *
 * 쪽 위치는 문장형 안내 한 줄에서 읽는다. 응답이 길어 줄인 쪽은 그 줄이 이미 줄어든 크기에 맞는
 * 위치로 바뀌어 있으므로, 문장과 구조화된 값이 서로 다른 곳을 가리킬 수 없다.
 */

import { NEXT_PAGE_PREFIX, REFETCH_PREFIX, type Payload } from "./envelope.js";

type Args = Readonly<Record<string, unknown>>;

const PAGE = /(?<![a-z_])page=(\d+)/;
const PAGE_SIZE = /page_size=(\d+)/;

function pageStep(payload: Payload, args: Args): Args | undefined {
  const lines = Array.isArray(payload.next) ? (payload.next as readonly unknown[]) : [];
  const line = lines.find((l): l is string => typeof l === "string" && (l.startsWith(NEXT_PAGE_PREFIX) || l.startsWith(REFETCH_PREFIX)));
  const page = line ? PAGE.exec(line)?.[1] : undefined;
  if (!line || page === undefined) return undefined;
  const size = PAGE_SIZE.exec(line)?.[1];
  return { ...args, page: Number(page), ...(size !== undefined ? { page_size: Number(size) } : {}) };
}

function isArgs(value: unknown): value is Args {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** 봉투까지 만든 응답에 next_page_args와 next_args를 맞춰 싣는다. */
export function withNextStep(payload: Payload, args: Args): Payload {
  const nextPage = pageStep(payload, args);
  const nextPeriod = isArgs(payload.next_period_args) ? payload.next_period_args : undefined;
  const step = nextPage ?? nextPeriod;
  if (!step) return payload;
  return { ...payload, ...(nextPage ? { next_page_args: nextPage } : {}), next_args: step };
}
