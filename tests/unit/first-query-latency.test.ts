/**
 * 첫 조회 지연 (1.1.15에 남긴 것을 1.1.16에서 처리)
 *
 * 한 해의 첫 조회는 상위 API에서 수천~수만 행을 내려받는 시간이 거의 전부다. 줄일 수 있는 것은 두 가지다.
 *   1. 전체가 예산 안이면 구간이 정해지는 대로 나머지 쪽을 받기 시작한다 (모든 구간의 첫 쪽을 기다리지 않는다).
 *   2. 끝난 지 오래된 기간의 수집 결과는 오래 둔다 (2분마다 첫 조회를 되풀이하지 않는다).
 */
import { describe, expect, it, vi } from "vitest";
import { type ApiClient } from "../../src/api/client.js";
import { collectionTtl } from "../../src/tools/lite/meeting-agenda.js";
import { collectByPrefix } from "../../src/tools/lite/meeting-collect.js";

type Params = Readonly<Record<string, string | number>>;

/** 2024년: 1·2월은 2,500행(3쪽), 나머지는 100행. 합 6,000행이라 연 접두는 월로 나뉜다. */
const totalOf = (prefix: string): number => {
  if (prefix === "2024") return 6000;
  return prefix === "2024-01" || prefix === "2024-02" ? 2500 : 100;
};

interface Timed {
  readonly api: ApiClient;
  readonly order: readonly string[];
  /** 12월의 첫 쪽이, 1월의 2쪽 요청을 보지 못한 채 기다리다 풀렸는지 */
  readonly waitedOut: () => boolean;
}

/** 12월의 첫 쪽은 1월의 2쪽이 요청될 때까지 응답하지 않는 상위 API */
function timedApi(): Timed {
  const order: string[] = [];
  let waitedOut = false;
  let seen: (() => void) | undefined;
  const januaryPage2 = new Promise<void>((resolve) => { seen = resolve; });
  const fetchOpenAssembly = async (_code: string, params: Params = {}): Promise<{ totalCount: number; rows: unknown[] }> => {
    const prefix = String(params.CONF_DATE);
    const page = Number(params.pIndex);
    const label = `${prefix} p${String(page)}`;
    order.push(label);
    if (label === "2024-01 p2") seen?.();
    if (label === "2024-12 p1") {
      await Promise.race([januaryPage2, new Promise<void>((resolve) => setTimeout(() => { waitedOut = true; resolve(); }, 150))]);
    }
    const total = totalOf(prefix);
    const start = (page - 1) * 1000;
    return { totalCount: total, rows: Array.from({ length: Math.max(0, Math.min(1000, total - start)) }, (_, i) => ({ n: `${prefix}#${String(start + i)}` })) };
  };
  return { api: { fetchOpenAssembly } as unknown as ApiClient, order, waitedOut: () => waitedOut };
}

const options = (api: ApiClient, budget: number): Parameters<typeof collectByPrefix<string>>[0] => ({
  api,
  apiCode: "X",
  prefixes: ["2024"],
  range: { from: "2024-01-01", to: "2024-12-31" },
  queriesFor: (prefix: string) => [prefix],
  paramsOf: (prefix: string) => ({ CONF_DATE: prefix }),
  budget,
});

describe("전체가 예산 안이면 나머지 쪽을 일찍 받는다", () => {
  it("느린 구간의 첫 쪽을 기다리지 않고 다른 구간의 2쪽을 요청한다", async () => {
    const timed = timedApi();
    const result = await collectByPrefix(options(timed.api, 25_000));
    expect(timed.waitedOut()).toBe(false);
    expect(result.collected).toHaveLength(12);
    expect(result.resumeFrom).toBeUndefined();
  });

  it("일찍 받아도 결과는 같다: 모든 행을 한 번씩, 쪽마다 한 번만 요청한다", async () => {
    const timed = timedApi();
    const result = await collectByPrefix(options(timed.api, 25_000));
    const rows = result.collected.flatMap((c) => c.result?.rows ?? []).map((row) => String((row as { n: string }).n));
    expect(rows).toHaveLength(6000);
    expect(new Set(rows).size).toBe(6000);
    expect(new Set(timed.order).size).toBe(timed.order.length);
    expect(result.requests).toBe(timed.order.length);
    expect(result.collected.every((c) => c.result?.complete === true)).toBe(true);
  });

  it("예산을 넘는 기간은 받을 구간이 정해진 뒤에만 나머지 쪽을 받는다 (버릴 구간을 받지 않는다)", async () => {
    const timed = timedApi();
    const result = await collectByPrefix(options(timed.api, 2600));
    // 1월(2,500행)만 예산 안이다. 2월의 2·3쪽은 요청하지 않는다.
    expect(timed.waitedOut()).toBe(true);
    expect(result.collected.map((c) => c.query)).toEqual(["2024-01"]);
    expect(result.resumeFrom).toBe("2024-02-01");
    expect(timed.order.filter((label) => label.startsWith("2024-02 p") && label !== "2024-02 p1")).toEqual([]);
  });
});

describe("수집 결과를 두는 시간", () => {
  const TODAY = "2026-12-30";
  it.each([
    ["지난 해", "2024-12-31", 21_600],
    ["91일 전에 끝난 기간", "2026-09-30", 21_600],
    ["90일 전에 끝난 기간 (회의록이 뒤늦게 올라올 수 있다)", "2026-10-01", 120],
    ["오늘까지", "2026-12-30", 120],
    ["앞날까지", "2027-01-31", 120],
    ["날짜가 아닌 값", "", 120],
  ])("%s", (_label, to, seconds) => expect(collectionTtl(to, TODAY)).toBe(seconds));
});

describe("보관 시간이 지난 수집 결과는 우선 주고 뒤에서 새로 받는다", () => {
  // 지연 import: 위 시험과 달리 캐시와 시계를 함께 다룬다
  const setup = async (): Promise<{ ask: (page?: number) => Promise<Record<string, unknown>>; calls: () => number }> => {
    const { createCache } = await import("../../src/api/cache.js");
    const { handleMeeting } = await import("../../src/tools/lite/session-meeting.js");
    let calls = 0;
    const cache = createCache({ enabled: true, ttlStatic: 86_400, ttlDynamic: 3600 });
    const fetchOpenAssembly = async (): Promise<{ totalCount: number; rows: unknown[] }> => {
      calls += 1;
      return { totalCount: 1, rows: [{ CONFER_NUM: "N1", CONF_DATE: "2026-12-01", TITLE: "제1차", COMM_NAME: "정무위원회", SUB_NAME: "법률안", DAE_NUM: 22 }] };
    };
    const api = { fetchOpenAssembly, cache, keyless: false } as unknown as ApiClient;
    const ask = (page: number = 1): Promise<Record<string, unknown>> =>
      handleMeeting(api, { type: "meeting", meeting_type: "위원회", date_from: "2026-12", page } as Parameters<typeof handleMeeting>[1], { defaultPageSize: 20, maxPageSize: 100 });
    return { ask, calls: () => calls };
  };
  const cacheOf = (payload: Record<string, unknown>): unknown => (payload.collection as { cache: string }).cache;

  it("새로 받음 → 캐시 → 지난 캐시(뒤에서 갱신) → 한도를 넘으면 새로 받음", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    try {
      vi.setSystemTime(new Date("2026-12-30T00:00:00Z"));
      const { ask, calls } = await setup();
      const first = await ask();
      const cold = calls();
      expect(cacheOf(first)).toBe("miss");
      expect((first.collection as { collected_at: string }).collected_at).toBe("2026-12-30T00:00:00.000Z");

      vi.setSystemTime(new Date("2026-12-30T00:01:00Z"));
      expect(cacheOf(await ask())).toBe("hit");
      expect(calls()).toBe(cold);

      // 2분이 지났다: 기다리지 않고 지난 결과를 받고, 뒤에서 한 번 새로 받는다
      vi.setSystemTime(new Date("2026-12-30T00:10:00Z"));
      const stale = await ask();
      expect(cacheOf(stale)).toBe("stale");
      expect((stale.collection as { collected_at: string }).collected_at).toBe("2026-12-30T00:00:00.000Z");
      await vi.waitFor(async () => expect(cacheOf(await ask())).toBe("hit"));
      // 갱신은 한 번만 일어난다 (지난 결과를 받는 요청이 겹쳐도)
      expect(calls()).toBe(cold * 2);
      const refreshed = await ask();
      expect((refreshed.collection as { collected_at: string }).collected_at.startsWith("2026-12-30T00:10:0")).toBe(true);

      // 한 시간 넘게 지난 결과는 쓰지 않는다
      vi.setSystemTime(new Date("2026-12-30T02:00:00Z"));
      const late = await ask();
      expect(cacheOf(late)).toBe("miss");
      expect((late.collection as { collected_at: string }).collected_at).toBe("2026-12-30T02:00:00.000Z");
    } finally {
      vi.useRealTimers();
    }
  });
});
