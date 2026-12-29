/**
 * 인메모리 TTL 캐시
 *
 * API 응답을 캐싱하여 불필요한 네트워크 요청을 줄입니다.
 * 각 엔트리는 TTL(초) 후 자동 만료됩니다.
 */

import type { CacheConfig } from "../config.js";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface CacheEntry<T> {
  readonly data: T;
  readonly expiresAt: number;
  readonly staleAt?: number;
  /** 대략의 메모리 사용량 (바이트) */
  readonly bytes: number;
}

export interface CacheLimits {
  readonly maxEntries: number;
  /** 보관하는 응답 전체의 대략적인 크기 상한 */
  readonly maxBytes: number;
}

export const DEFAULT_CACHE_LIMITS: CacheLimits = {
  maxEntries: 500,
  maxBytes: 24 * 1024 * 1024,
};

/** 한 항목이 전체 상한에서 차지할 수 있는 최대 비율의 역수 (이보다 크면 캐시하지 않는다) */
const MAX_ENTRY_SHARE = 4;

/** 값의 대략적인 메모리 크기. JS 문자열은 글자당 2바이트로 본다. */
function approximateBytes(data: unknown): number {
  try {
    return (JSON.stringify(data)?.length ?? 0) * 2;
  } catch {
    return 0;
  }
}

export interface CacheStats {
  readonly size: number;
  readonly bytes: number;
  readonly hits: number;
  readonly misses: number;
}

export interface Cache {
  get<T>(key: string): T | undefined;
  /** Stale-While-Revalidate: 만료 데이터 즉시 반환, revalidateFn을 백그라운드 실행 */
  getOrRevalidate<T>(key: string, revalidateFn: () => Promise<T>, ttlSeconds: number): T | undefined;
  set<T>(key: string, data: T, ttlSeconds: number): void;
  invalidate(key: string): void;
  clear(): void;
  stats(): CacheStats;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createCache(config: CacheConfig, limits: CacheLimits = DEFAULT_CACHE_LIMITS): Cache {
  const store = new Map<string, CacheEntry<unknown>>();
  let totalBytes = 0;
  let hits = 0;
  let misses = 0;

  function isExpired(entry: CacheEntry<unknown>): boolean {
    return Date.now() > entry.expiresAt;
  }

  /** 백그라운드 갱신 진행 중인 키 (중복 갱신 방지) */
  const revalidating = new Set<string>();

  function get<T>(key: string): T | undefined {
    if (!config.enabled) {
      misses += 1;
      return undefined;
    }

    const entry = store.get(key);
    if (!entry) {
      misses += 1;
      return undefined;
    }

    if (isExpired(entry)) {
      remove(key);
      misses += 1;
      return undefined;
    }

    // LRU: move to end of Map insertion order (most recently used)
    store.delete(key);
    store.set(key, entry);

    hits += 1;
    return entry.data as T;
  }

  function getOrRevalidate<T>(
    key: string,
    revalidateFn: () => Promise<T>,
    ttlSeconds: number,
  ): T | undefined {
    if (!config.enabled) return undefined;

    const entry = store.get(key);
    if (!entry) return undefined;

    // 아직 유효 — 일반 get과 동일
    if (!isExpired(entry)) {
      store.delete(key);
      store.set(key, entry);
      hits += 1;
      return entry.data as T;
    }

    // 만료됨 — stale 데이터 즉시 반환하면서 백그라운드 갱신
    hits += 1;

    if (!revalidating.has(key)) {
      revalidating.add(key);
      revalidateFn()
        .then((freshData) => {
          set(key, freshData, ttlSeconds);
        })
        .catch(() => {
          // 갱신 실패 시 stale 데이터 유지 (TTL 연장). 그 사이 지워졌으면 되살리지 않는다.
          if (store.get(key) === entry) store.set(key, { ...entry, expiresAt: Date.now() + 60_000 });
        })
        .finally(() => {
          revalidating.delete(key);
        });
    }

    return entry.data as T;
  }

  /** 항목을 빼고 크기 합계를 맞춘다 */
  function remove(key: string): void {
    const entry = store.get(key);
    if (!entry) return;
    store.delete(key);
    totalBytes -= entry.bytes;
  }

  function evictOldest(): void {
    // Map은 삽입 순서를 유지 — 첫 번째 엔트리가 가장 오래됨
    const oldest = store.keys().next().value;
    if (oldest !== undefined) remove(oldest);
  }

  function set<T>(key: string, data: T, ttlSeconds: number): void {
    if (!config.enabled) return;

    const bytes = approximateBytes(data);
    remove(key);
    // 혼자서 상한의 큰 몫을 차지하는 응답은 보관하지 않는다
    if (bytes > limits.maxBytes / MAX_ENTRY_SHARE) return;

    // LRU: 개수나 크기 상한을 넘으면 가장 오래된 것부터 뺀다
    while (store.size > 0 && (store.size >= limits.maxEntries || totalBytes + bytes > limits.maxBytes)) {
      evictOldest();
    }

    store.set(key, { data, expiresAt: Date.now() + ttlSeconds * 1000, bytes });
    totalBytes += bytes;
  }

  function invalidate(key: string): void {
    remove(key);
  }

  function clear(): void {
    store.clear();
    totalBytes = 0;
    hits = 0;
    misses = 0;
  }

  function stats(): CacheStats {
    return { size: store.size, bytes: totalBytes, hits, misses };
  }

  return { get, getOrRevalidate, set, invalidate, clear, stats };
}

// ---------------------------------------------------------------------------
// Shared caches (HTTP 서버)
// ---------------------------------------------------------------------------

const sharedCaches = new Map<string, Cache>();

/**
 * HTTP 서버의 모든 세션이 함께 쓰는 캐시.
 *
 * 국회 자료는 누가 조회하든 같으므로 세션마다 따로 둘 이유가 없다. 따로 두면
 * 세션 수만큼 메모리를 쓰고 서버 시작 때의 사전 로드도 아무 세션에 쓰이지 않는다.
 * 체험 모드(5건만 받음)의 결과는 전체 결과와 섞이면 안 되므로 따로 둔다.
 */
export function sharedCache(config: CacheConfig, keyless: boolean): Cache {
  const name = `${keyless ? "keyless" : "keyed"}:${String(config.enabled)}`;
  const existing = sharedCaches.get(name);
  if (existing) return existing;
  const created = createCache(config);
  sharedCaches.set(name, created);
  return created;
}

/** 테스트용: 공유 캐시를 모두 버린다 */
export function resetSharedCaches(): void {
  sharedCaches.clear();
}

// ---------------------------------------------------------------------------
// Cache key builder
// ---------------------------------------------------------------------------

export function buildCacheKey(
  apiCode: string,
  params: Record<string, string | number>,
): string {
  const sortedEntries = Object.entries(params)
    .filter(([key]) => key !== "KEY")
    .sort(([a], [b]) => a.localeCompare(b));
  // 값에 "&"나 "="가 들어 있어도 다른 요청과 키가 겹치지 않도록 구조 그대로 직렬화한다
  return `${apiCode}:${JSON.stringify(sortedEntries)}`;
}
