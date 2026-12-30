/**
 * 날짜 접두로 나눠 받는 조회의 수집기
 *
 * 회의 목록 API는 날짜를 접두(YYYY, YYYY-MM, YYYY-MM-DD)로만 받고, 한 해의 안건 행은 2만 건을 넘는다.
 * 접두마다 고정 상한을 두면 "2025"는 5,000행에서 끊기고 "2025-01"~"2025-12"는 다 받는 식으로,
 * 같은 기간을 어떻게 적었느냐에 따라 결과가 달라진다. 그래서 상한을 접두가 아니라 기간에 건다:
 *   1. 접두마다 첫 쪽을 받아 전체 건수를 본다.
 *   2. 한 번에 받기에 많으면 더 잘게 나눈다 (연 → 월 → 일).
 *   3. 앞에서부터 한 응답의 행 예산만큼만 받고, 남은 기간은 어디서부터인지 돌려준다.
 * 받은 구간은 늘 앞에서부터 이어진 한 덩어리라, 남은 기간을 이어 조회하면 같은 집합이 된다.
 */

import { type ApiClient, type ApiResult } from "../../api/client.js";
import { fetchFirstPage, fetchRemaining, isSampled, type FetchAllResult } from "../shared/fetch-all.js";
import { childPrefixes, periodEdge, type DateRange } from "./meeting-period.js";

/** 이 건수를 넘는 연·월 접두는 더 잘게 나눠 받는다 */
const SPLIT_ABOVE: Readonly<Record<number, number>> = { 4: 5000, 7: 10_000 };
/** 더 나눌 수 없는 구간(하루)에서 받을 행의 상한 */
const MAX_LEAF_ROWS = 20_000;
/**
 * 한 응답을 만들려고 받는 안건 행의 예산. 회의가 가장 많은 해도 한 번에 받을 수 있게 잡되
 * (2025년 22,792행, 2026년 22,295행), 응답이 10초를 넘지 않게 그보다 많이 받지는 않는다.
 * 넘으면 앞 구간만 받고 이어 받을 날짜를 알린다.
 */
export const MAX_ROWS_PER_RESPONSE = 25_000;

/** 상위 API에 동시에 보내는 요청 수. 한 해를 받으면 수십 쪽이 되는데, 한꺼번에 보내면 응답이 느려져 시간 초과가 난다 */
const MAX_CONCURRENT_REQUESTS = 6;

export type QueryParams = Readonly<Record<string, string | number>>;

/**
 * 같은 API 클라이언트를 쓰되 동시에 나가는 요청 수를 묶고, 실패한 요청은 한 번 더 보낸다
 * (수십 쪽 가운데 한 쪽의 일시적인 시간 초과로 한 해의 결과가 "일부 실패"가 되지 않게).
 */
function throttled(api: ApiClient, limit: number): { readonly api: ApiClient; readonly sent: () => number } {
  let active = 0;
  let sent = 0;
  const waiting: (() => void)[] = [];
  const release = (): void => {
    active -= 1;
    waiting.shift()?.();
  };
  const acquire = (): Promise<void> => new Promise((resolve) => {
    const start = (): void => {
      active += 1;
      resolve();
    };
    if (active < limit) start();
    else waiting.push(start);
  });
  const fetchOpenAssembly: ApiClient["fetchOpenAssembly"] = async (code, params) => {
    await acquire();
    sent += 1;
    try {
      return await api.fetchOpenAssembly(code, params).catch(() => api.fetchOpenAssembly(code, params));
    } finally {
      release();
    }
  };
  return { api: { ...api, fetchOpenAssembly }, sent: () => sent };
}

export interface Collected<Q> {
  readonly query: Q;
  /** 조회에 성공했을 때만 */
  readonly result?: FetchAllResult;
  /** 조회에 실패했을 때만 */
  readonly error?: unknown;
}

export interface PrefixCollection<Q> {
  /** 받은 구간의 조회 결과 (이른 구간부터) */
  readonly collected: readonly Collected<Q>[];
  /** 행 예산 때문에 받지 않은 첫날. 다 받았으면 없다 */
  readonly resumeFrom?: string;
  /** 상위 API에 보낸 요청 수 */
  readonly requests: number;
}

interface Probe<Q> {
  readonly query: Q;
  readonly first?: ApiResult;
  readonly error?: unknown;
}

interface Leaf<Q> {
  readonly prefix: string;
  readonly probes: readonly Probe<Q>[];
  /** 이 구간을 받는 데 드는 행 수 */
  readonly cost: number;
}

export interface CollectOptions<Q> {
  readonly api: ApiClient;
  readonly apiCode: string;
  /** 이른 순의 날짜 접두 */
  readonly prefixes: readonly string[];
  readonly range: DateRange;
  /** 접두 하나에 보낼 조회들 (대수·검색 조건별) */
  readonly queriesFor: (prefix: string) => readonly Q[];
  readonly paramsOf: (query: Q) => QueryParams;
  readonly budget?: number;
}

const costOf = (first: ApiResult | undefined): number =>
  (first ? (isSampled(first) ? first.rows.length : first.totalCount) : 0);

/** 접두 하나의 조회들을 첫 쪽만 받아 전체 건수를 본다. */
function probe<Q>(options: CollectOptions<Q>, prefix: string): Promise<readonly Probe<Q>[]> {
  const { api, apiCode, queriesFor, paramsOf } = options;
  return Promise.all(queriesFor(prefix).map((query): Promise<Probe<Q>> =>
    fetchFirstPage(api, apiCode, paramsOf(query)).then((first) => ({ query, first }), (error: unknown) => ({ query, error }))));
}

const leafOf = <Q>(prefix: string, probes: readonly Probe<Q>[]): Leaf<Q> =>
  ({ prefix, probes, cost: probes.reduce((sum, p) => sum + costOf(p.first), 0) });

/** 첫 쪽을 본 접두를 한 번에 받을 수 있는 구간들로 푼다. */
async function expand<Q>(options: CollectOptions<Q>, prefix: string, probes: readonly Probe<Q>[]): Promise<readonly Leaf<Q>[]> {
  const limit = SPLIT_ABOVE[prefix.length];
  // 일부만 주는 상위 API(체험 모드)는 잘게 나눠도 더 받지 못한다. 요청만 늘어나므로 나누지 않는다.
  const tooMany = limit !== undefined && probes.some((p) => p.first && !isSampled(p.first) && p.first.totalCount > limit);
  const children = tooMany ? childPrefixes(prefix, options.range) : [];
  if (children.length === 0) return [leafOf(prefix, probes)];
  return (await Promise.all(children.map(async (child) => expand(options, child, await probe(options, child))))).flat();
}

/**
 * 접두들을 구간으로 푼다. 예산을 넘긴 뒤의 접두는 풀지 않는다: 어차피 이번 응답에 담지 못하는데,
 * 풀려면 해마다 열두 달의 첫 쪽(각 1,000행)을 받아야 한다. 풀지 않은 접두는 이어 받을 날짜를 정하는 데만 쓴다.
 */
async function resolveInOrder<Q>(options: CollectOptions<Q>, budget: number): Promise<readonly Leaf<Q>[]> {
  const { prefixes } = options;
  const top = await Promise.all(prefixes.map((prefix) => probe(options, prefix)));
  const leaves: Leaf<Q>[] = [];
  let spent = 0;
  let index = 0;
  for (; index < prefixes.length && spent <= budget; index += 1) {
    const expanded = await expand(options, prefixes[index], top[index]);
    leaves.push(...expanded);
    spent += expanded.reduce((sum, leaf) => sum + leaf.cost, 0);
  }
  // 여기까지 왔으면 앞 구간들이 이미 예산을 넘겼다. 남은 접두는 받지 않을 구간으로 둔다
  const beyond = prefixes.slice(index).map((prefix, i): Leaf<Q> => ({ ...leafOf(prefix, top[index + i]), cost: budget + 1 }));
  return [...leaves, ...beyond];
}

/** 앞에서부터 예산 안에 드는 구간만 고른다. 첫 구간은 예산을 넘어도 받는다 (아무것도 못 받는 응답은 없게). */
function withinBudget<Q>(leaves: readonly Leaf<Q>[], budget: number): readonly Leaf<Q>[] {
  const costs = leaves.map((leaf) => leaf.cost);
  const firstOver = leaves.findIndex((_, i) => i > 0 && costs.slice(0, i + 1).reduce((sum, c) => sum + c, 0) > budget);
  return firstOver === -1 ? leaves : leaves.slice(0, firstOver);
}

export async function collectByPrefix<Q>(options: CollectOptions<Q>): Promise<PrefixCollection<Q>> {
  const { apiCode, paramsOf, budget = MAX_ROWS_PER_RESPONSE } = options;
  const { api, sent } = throttled(options.api, MAX_CONCURRENT_REQUESTS);
  const leaves = await resolveInOrder({ ...options, api }, budget);
  const kept = withinBudget(leaves, budget);
  const collected = await Promise.all(kept.flatMap((leaf) => leaf.probes.map((probe): Promise<Collected<Q>> => {
    const { query, first, error } = probe;
    if (!first) return Promise.resolve({ query, error });
    return fetchRemaining(api, apiCode, paramsOf(query), first, MAX_LEAF_ROWS)
      .then((result) => ({ query, result }), (failure: unknown) => ({ query, error: failure }));
  })));
  const next = leaves[kept.length];
  return { collected, requests: sent(), ...(next ? { resumeFrom: periodEdge(next.prefix, "first") } : {}) };
}
