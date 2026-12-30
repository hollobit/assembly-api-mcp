/**
 * 국회 API 공통 HTTP 클라이언트
 *
 * 한국 공공데이터 API의 3대 quirk를 처리:
 * 1. ServiceKey 이중 인코딩 방지 — URL에 raw string 직접 append
 * 2. HTTP 200 + Body 에러 — resultCode로 성공/실패 판별
 * 3. XML 기본값 — 항상 Type=json 파라미터 추가
 */

import {
  type AppConfig,
  API_BASE_URLS,
  hasAssemblyKey,
} from "../config.js";
import { createHash } from "node:crypto";
import { createCache, sharedCache, buildCacheKey, type Cache } from "./cache.js";
import { mcpLogger } from "./mcp-logger.js";
import { API_CODES } from "./codes.js";
import { RESULT_NO_DATA, RESULT_OK, toApiError } from "./errors.js";
import { noteTruncated } from "./request-context.js";
import { cleanRow } from "./text.js";
import { USER_AGENT } from "../version.js";
import { createMonitor, type Monitor, type ApiCallMetric } from "./monitor.js";
import { createRateLimiter, type RateLimiter } from "./rate-limiter.js";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface AssemblyApiResponse {
  readonly [key: string]: unknown;
}

interface OpenAssemblyRawResponse {
  readonly [apiCode: string]: readonly [
    { readonly head: readonly [{ readonly list_total_count: number }, { readonly RESULT: { readonly CODE: string; readonly MESSAGE: string } }] },
    { readonly row: readonly Record<string, unknown>[] },
  ];
}

export interface ApiResult {
  readonly totalCount: number;
  readonly rows: readonly Record<string, unknown>[];
  /** 열린국회정보에서 실제로 받아 온 시각 (ISO 8601). 캐시에서 꺼낸 결과는 처음 받은 시각 그대로다. */
  readonly fetchedAt?: string;
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

const inflightByCache = new WeakMap<Cache, Map<string, Promise<ApiResult>>>();

function inflightOf(cache: Cache): Map<string, Promise<ApiResult>> {
  const existing = inflightByCache.get(cache);
  if (existing) return existing;
  const created = new Map<string, Promise<ApiResult>>();
  inflightByCache.set(cache, created);
  return created;
}

/** 인증키를 드러내지 않고 같은 키인지만 가리는 값 (진행 중인 요청을 함께 쓰는 범위) */
function credentialScopeOf(key: string | undefined): string {
  return createHash("sha256").update(key ?? "").digest("hex").slice(0, 16);
}

export function createApiClient(config: AppConfig) {
  const { assemblyApiKey } = config.apiKeys;
  const keyless = !hasAssemblyKey(config);
  // HTTP 서버는 세션이 많으므로 캐시를 함께 쓴다. stdio는 프로세스가 곧 한 사용자다.
  const cache: Cache = config.server.transport === "http"
    ? sharedCache(config.cache, keyless)
    : createCache(config.cache);
  const monitor: Monitor = createMonitor();
  const rateLimiter: RateLimiter = createRateLimiter();

  /** 거의 변하지 않는 정적 데이터 — ttlStatic(24h) 사용 */
  const STATIC_API_CODES: ReadonlySet<string> = new Set([
    API_CODES.MEMBER_INFO,
    API_CODES.COMMITTEE_INFO,
    API_CODES.META_API_LIST,
    API_CODES.VOTE_PLENARY,
  ]);

  /** 의안 1건을 가리키는 인자. 이런 요청은 캐시하되 수명을 짧게 준다. */
  const SINGLE_BILL_PARAMS: readonly string[] = ["BILL_ID", "BILL_NO"];
  const DEFAULT_BILL_TTL = 300;

  function isSingleBill(params: Record<string, string | number>): boolean {
    return SINGLE_BILL_PARAMS.some((name) => name in params);
  }

  function getTtl(apiCode: string, params: Record<string, string | number>): number {
    // 예전에는 BILL_ID 요청을 아예 캐시하지 않아 같은 의안을 볼 때마다 상위 API를 다시 불렀다.
    // 정적 API라도 의안 1건을 가리키면("아직 표결 전" 같은 빈 결과 포함) 짧게만 둔다.
    if (isSingleBill(params)) return Math.min(config.cache.ttlBill ?? DEFAULT_BILL_TTL, config.cache.ttlDynamic);
    return STATIC_API_CODES.has(apiCode) ? config.cache.ttlStatic : config.cache.ttlDynamic;
  }

  /**
   * 요청 중복 제거: 같은 요청이 진행 중이면 그 Promise를 함께 쓴다 (최대 100건).
   * 범위는 "같은 캐시 + 같은 인증키"다: HTTP 서버에서 같은 키를 쓰는 접속들은 진행 중인 요청도 함께 쓴다.
   * 접속마다 키를 따로 줄 수 있으므로 키가 다르면 합치지 않는다. 합치면 잘못된 키나 한도를 넘긴 키로
   * 시작한 요청의 실패가, 같은 요청을 동시에 보낸 다른 접속에 그대로 전해진다.
   */
  const inflight = inflightOf(cache);
  const credentialScope = credentialScopeOf(assemblyApiKey);
  const MAX_INFLIGHT = 100;

  /**
   * 열린국회정보 API 호출
   *
   * Base URL: https://open.assembly.go.kr/portal/openapi/{apiCode}
   * 인증: KEY 파라미터
   * 응답: JSON (Type=json)
   *
   * 성능 최적화:
   * - Stale-While-Revalidate: TTL 만료 시 stale 데이터 즉시 반환 + 백그라운드 갱신
   * - Request Deduplication: 동일 요청 동시 호출 시 Promise 공유
   */
  async function fetchOpenAssembly(
    apiCode: string,
    params: Record<string, string | number> = {},
  ): Promise<ApiResult> {
    return keyless ? fetchSample(apiCode, params) : fetchCached(apiCode, params);
  }

  /**
   * 체험 모드 조회. 상위 API는 인증키가 없으면 쪽 인자(pIndex, pSize)를 무시하고 늘 같은 앞 5건을 준다.
   * 그대로 두면 2쪽·3쪽을 요청해도 1쪽과 같은 행이 돌아와 수집기가 같은 의안을 되풀이해 모은다.
   * 그래서 1쪽을 받아 그 안에서 요청한 범위만 잘라 주고, 범위를 벗어난 쪽은 빈 결과로 답한다.
   */
  async function fetchSample(
    apiCode: string,
    params: Record<string, string | number>,
  ): Promise<ApiResult> {
    const size = Math.max(1, Number(params.pSize ?? config.apiResponse.defaultPageSize) || 1);
    const page = Math.max(1, Number(params.pIndex ?? 1) || 1);
    const result = await fetchCached(apiCode, { ...params, pIndex: 1 });
    const start = (page - 1) * size;
    const rows = result.rows.slice(start, start + size);
    // 전체가 표본보다 많으면 어느 쪽을 요청했든 일부만 본 것이다 (작은 page_size로 표본 안쪽만 봐도 마찬가지)
    if (result.totalCount > result.rows.length) noteTruncated();
    return { ...result, rows };
  }

  async function fetchCached(
    apiCode: string,
    params: Record<string, string | number>,
  ): Promise<ApiResult> {
    const queryParams: Record<string, string | number> = {
      Type: "json",
      pIndex: 1,
      pSize: config.apiResponse.defaultPageSize,
      ...params,
    };

    const cacheKey = buildCacheKey(apiCode, queryParams);
    const ttl = getTtl(apiCode, queryParams);

    // 1) 유효한 캐시 히트
    const cached = cache.get<ApiResult>(cacheKey);
    if (cached) return cached;

    // 2) Stale-While-Revalidate: 만료 캐시라도 즉시 반환, 백그라운드 갱신.
    //    의안 1건의 처리 경과는 오래된 값을 주면 안 되므로 만료되면 새로 받는다.
    if (!isSingleBill(queryParams)) {
      const fetchFresh = () => doFetch(apiCode, queryParams, cacheKey, ttl);
      const stale = cache.getOrRevalidate<ApiResult>(cacheKey, fetchFresh, ttl);
      if (stale) return stale;
    }

    // 3) 캐시 미스 — 실제 fetch (중복 제거 적용)
    return doFetch(apiCode, queryParams, cacheKey, ttl);
  }

  /** 실제 API 호출 + 중복 제거 */
  async function doFetch(
    apiCode: string,
    queryParams: Record<string, string | number>,
    cacheKey: string,
    ttl: number,
  ): Promise<ApiResult> {
    // 요청 중복 제거: 동일 cacheKey에 대해 진행 중인 Promise 재사용
    const dedupeKey = `${credentialScope}:${cacheKey}`;
    const existing = inflight.get(dedupeKey);
    if (existing) return existing;

    // 동시 요청 수 제한 (메모리 보호)
    if (inflight.size >= MAX_INFLIGHT) {
      return doFetchInner(apiCode, queryParams, cacheKey, ttl);
    }

    const promise = doFetchInner(apiCode, queryParams, cacheKey, ttl);
    inflight.set(dedupeKey, promise);
    // finally()가 만드는 파생 Promise의 거부를 처리하지 않으면 unhandledRejection으로
    // 프로세스가 종료된다. 원본 promise의 거부는 호출자가 받는다.
    promise
      .finally(() => { inflight.delete(dedupeKey); })
      .catch(() => undefined);
    return promise;
  }

  async function doFetchInner(
    apiCode: string,
    queryParams: Record<string, string | number>,
    cacheKey: string,
    ttl: number,
  ): Promise<ApiResult> {
    const entries = Object.entries(queryParams)
      .map(
        ([k, v]) =>
          `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
      )
      .join("&");
    // 키가 없으면 KEY 인자를 빼고 체험 모드(호출당 5건)로 호출한다
    const keyParam = keyless ? "" : `&KEY=${encodeURIComponent(assemblyApiKey)}`;
    const url = `${API_BASE_URLS.openAssembly}/${apiCode}?${entries}${keyParam}`;

    const startTime = Date.now();
    let success = true;
    try {
      rateLimiter.increment();

      const response = await fetchWithErrorHandling(url);
      const result: ApiResult = {
        ...parseOpenAssemblyResponse(response, apiCode),
        fetchedAt: new Date().toISOString(),
      };
      cache.set(cacheKey, result, ttl);
      return result;
    } catch (err: unknown) {
      success = false;
      throw err;
    } finally {
      const metric: ApiCallMetric = {
        apiCode,
        durationMs: Date.now() - startTime,
        timestamp: Date.now(),
        success,
      };
      monitor.record(metric);
    }
  }

  /**
   * 공공데이터포털 API 호출 (data.go.kr 경유)
   *
   * Base URL: http://apis.data.go.kr/9710000/{serviceName}
   * 인증: ServiceKey 파라미터
   */
  async function fetchDataGoKr(
    servicePath: string,
    params: Record<string, string | number> = {},
  ): Promise<unknown> {
    const { dataGoKrServiceKey } = config.apiKeys;
    if (!dataGoKrServiceKey) {
      throw new Error(
        "DATA_GO_KR_SERVICE_KEY가 설정되지 않았습니다.\n" +
          "발급: https://data.go.kr → 회원가입 → API 활용 신청",
      );
    }

    const queryParams: Record<string, string | number> = {
      dataType: "JSON",
      pageNo: 1,
      numOfRows: config.apiResponse.defaultPageSize,
      ...params,
    };

    const entries = Object.entries(queryParams)
      .map(
        ([k, v]) =>
          `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`,
      )
      .join("&");
    const url = `${API_BASE_URLS.dataGoKr}/${servicePath}?${entries}&ServiceKey=${dataGoKrServiceKey}`;

    return fetchWithErrorHandling(url);
  }

  /**
   * 캐시 Warm-up — 정적 API를 사전 로드하여 첫 도구 호출도 캐시 히트
   * 서버 시작 직후 백그라운드에서 실행됩니다.
   */
  /** 정적 API 사전 로드 대상 */
  const WARMUP_TARGETS: ReadonlyArray<{ code: string; params: Record<string, string | number> }> = [
    { code: API_CODES.MEMBER_INFO, params: { pSize: 20 } },
    { code: API_CODES.COMMITTEE_INFO, params: {} },
    { code: API_CODES.META_API_LIST, params: { pSize: 300 } },
  ];

  /**
   * 캐시 Warm-up — 정적 API를 사전 로드하여 첫 도구 호출도 캐시 히트
   * 서버 시작 직후 백그라운드에서 실행됩니다.
   */
  async function warmUp(): Promise<void> {
    const results = await Promise.allSettled(
      WARMUP_TARGETS.map(({ code, params }) => fetchOpenAssembly(code, params)),
    );

    const loaded = results.filter((r) => r.status === "fulfilled").length;
    mcpLogger.log(
      "info",
      "cache",
      `캐시 warm-up 완료: ${loaded}/${WARMUP_TARGETS.length} API 사전 로드`,
    );
  }

  /** 백그라운드 주기 갱신 interval ID (정리용) */
  let refreshTimer: ReturnType<typeof setInterval> | undefined;

  /**
   * 백그라운드 주기 갱신 시작 — 정적 API를 주기적으로 리프레시
   * SWR의 stale 구간 자체를 제거하여 항상 fresh 캐시를 유지합니다.
   */
  function startPeriodicRefresh(intervalMs: number = 30 * 60 * 1000): void {
    if (refreshTimer) return; // 중복 시작 방지

    refreshTimer = setInterval(() => {
      Promise.allSettled(
        WARMUP_TARGETS.map(({ code, params }) => fetchOpenAssembly(code, params)),
      ).then((results) => {
        const loaded = results.filter((r) => r.status === "fulfilled").length;
        mcpLogger.log(
          "debug",
          "cache",
          `주기 갱신 완료: ${loaded}/${WARMUP_TARGETS.length} API 리프레시`,
        );
      });
    }, intervalMs);
    refreshTimer.unref(); // 프로세스 종료를 방해하지 않음
  }

  function stopPeriodicRefresh(): void {
    if (refreshTimer) {
      clearInterval(refreshTimer);
      refreshTimer = undefined;
    }
  }

  return {
    fetchOpenAssembly, fetchDataGoKr, warmUp,
    /** 인증키 없이 체험 모드로 동작 중인지 */
    keyless,
    /** 같은 인증키를 쓰는 클라이언트끼리만 같은 값 (키 자체는 알 수 없다) */
    credentialScope,
    startPeriodicRefresh, stopPeriodicRefresh,
    cache, monitor, rateLimiter,
  };
}

/** createApiClient 반환 타입 */
export type ApiClient = ReturnType<typeof createApiClient>;

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

const FETCH_TIMEOUT_MS = 10_000;

/**
 * DNS 캐시 — open.assembly.go.kr의 DNS 조회 결과를 인메모리 캐시
 * 매 fetch마다 반복되는 DNS 조회(~10ms)를 제거합니다.
 */
const dnsCache = new Map<string, { address: string; expiry: number }>();
const DNS_CACHE_TTL_MS = 5 * 60 * 1000; // 5분
const DNS_CACHE_MAX = 50; // 최대 50개 호스트

// 만료 엔트리 주기 정리 (60초마다)
const dnsCacheCleanup = setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of dnsCache) {
    if (entry.expiry < now) dnsCache.delete(key);
  }
}, 60_000);
dnsCacheCleanup.unref();

async function resolveHost(hostname: string): Promise<string | undefined> {
  const cached = dnsCache.get(hostname);
  if (cached && cached.expiry > Date.now()) return cached.address;
  // 만료 엔트리 즉시 삭제
  if (cached) dnsCache.delete(hostname);

  try {
    const dns = await import("node:dns/promises");
    const { address } = await dns.lookup(hostname);
    // 크기 제한: 오래된 엔트리 제거
    if (dnsCache.size >= DNS_CACHE_MAX) {
      const oldest = dnsCache.keys().next().value;
      if (oldest !== undefined) dnsCache.delete(oldest);
    }
    dnsCache.set(hostname, { address, expiry: Date.now() + DNS_CACHE_TTL_MS });
    return address;
  } catch {
    return undefined;
  }
}

/**
 * Keep-Alive + DNS 프리워밍 적용 fetch
 *
 * Node.js 22 fetch는 내장 undici 기반으로 keep-alive가 기본 활성입니다.
 * DNS 프리워밍: 첫 fetch 전에 DNS를 미리 조회하여 캐시에 올려둡니다.
 * (HTTPS에서 호스트를 IP로 교체하면 SSL 인증서 불일치가 발생하므로
 *  URL은 변경하지 않고 OS DNS 캐시를 활용합니다.)
 */
class HttpStatusError extends Error {
  constructor(status: number, statusText: string) {
    super(`HTTP 오류: ${String(status)} ${statusText}`);
    this.name = "HttpStatusError";
  }
}

async function fetchWithErrorHandling(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  // DNS 프리워밍: OS DNS 캐시를 미리 채움 (URL은 변경하지 않음)
  try {
    const parsed = new URL(url);
    void resolveHost(parsed.hostname);
  } catch {
    // DNS 프리워밍 실패는 무시
  }

  // 제한 시간은 본문을 다 받을 때까지 유지한다. 헤더만 오고 본문이 멈추는 경우도 끊어야 한다.
  let rawText: string;
  try {
    const response = await fetch(url, {
      signal: controller.signal,
      keepalive: true,
      headers: {
        "User-Agent": USER_AGENT,
      },
    });
    if (!response.ok) {
      throw new HttpStatusError(response.status, response.statusText);
    }
    rawText = await response.text();
  } catch (err: unknown) {
    if (err instanceof HttpStatusError) throw new Error(err.message);
    if (err instanceof Error && (err.name === "AbortError" || err.name === "TimeoutError")) {
      throw new Error(`API 요청 시간 초과 (${FETCH_TIMEOUT_MS / 1000}초). 잠시 후 다시 시도하세요.`);
    }
    const message = err instanceof Error ? err.message : String(err);
    throw new Error(`네트워크 오류: ${message}`);
  } finally {
    clearTimeout(timer);
  }

  // BOM 제거 + trim
  const text = rawText.replace(/^\uFEFF/, "").trim();

  // XML 응답이 돌아온 경우 (JSON 요청했으나 서버가 XML 반환)
  if (text.startsWith("<") || text.includes("<?xml")) {
    const codeMatch = text.match(/<CODE>([^<]+)<\/CODE>/);
    const msgMatch = text.match(/<MESSAGE>([^<]+)<\/MESSAGE>/);
    const code = codeMatch?.[1] ?? "unknown";
    const msg = msgMatch?.[1] ?? "알 수 없는 오류 (XML 응답)";
    throw new Error(`API 오류 [${code}]: ${msg}`);
  }

  // 빈 응답 처리
  if (text.length === 0) {
    throw new Error("API 응답이 비어있습니다.");
  }

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`JSON 파싱 실패. 응답: ${text.slice(0, 200)}`);
  }
}

function parseOpenAssemblyResponse(
  raw: unknown,
  apiCode: string,
): ApiResult {
  if (typeof raw !== "object" || raw === null) {
    throw new Error("응답 형식 오류: 객체가 아닙니다.");
  }
  const body = raw as Record<string, unknown>;

  const data = body[apiCode];
  if (Array.isArray(data) && data.length >= 1) {
    return extractFromArrayResponse(data, apiCode);
  }

  // 오류·데이터 없음은 최상위 {"RESULT": {CODE, MESSAGE}} 형태로 온다
  const topResult = readResult(body.RESULT);
  if (topResult) {
    if (topResult.CODE === RESULT_NO_DATA) return { totalCount: 0, rows: [] };
    if (topResult.CODE !== RESULT_OK) {
      throw toApiError(topResult.CODE, topResult.MESSAGE, apiCode);
    }
  }

  // 일부 API는 서비스 코드와 다른 키 이름을 사용 — 배열인 첫 키를 시도
  for (const value of Object.values(body)) {
    if (Array.isArray(value) && value.length >= 1) {
      return extractFromArrayResponse(value, apiCode);
    }
  }

  throw new Error(
    `응답 형식 오류 (${apiCode}): 예상한 구조가 아닙니다. 키: ${Object.keys(body).join(", ")}`,
  );
}

function readResult(
  value: unknown,
): { readonly CODE: string; readonly MESSAGE: string } | undefined {
  if (typeof value !== "object" || value === null) return undefined;
  const r = value as Record<string, unknown>;
  if (typeof r.CODE !== "string") return undefined;
  return { CODE: r.CODE, MESSAGE: typeof r.MESSAGE === "string" ? r.MESSAGE : "" };
}

function extractFromArrayResponse(
  data: readonly unknown[],
  apiCode: string,
): ApiResult {
  // 열린국회정보 응답 구조: [{head: [...]}, {row: [...]}]
  const headPart = data[0] as
    | { readonly head?: readonly Record<string, unknown>[] }
    | undefined;
  const rowPart = data[1] as
    | { readonly row?: readonly Record<string, unknown>[] }
    | undefined;
  const rows = (rowPart?.row ?? []).map(cleanRow);

  const head = headPart?.head;
  if (!head || head.length < 2) {
    return { totalCount: rows.length, rows };
  }

  // head[0] = {list_total_count: N}, head[1] = {RESULT: {CODE, MESSAGE}}
  const totalCount = head[0].list_total_count;
  const result = readResult(head[1].RESULT);

  if (result && result.CODE === RESULT_NO_DATA) {
    return { totalCount: 0, rows: [] };
  }
  if (result && result.CODE !== RESULT_OK) {
    throw toApiError(result.CODE, result.MESSAGE, apiCode);
  }

  return {
    totalCount: typeof totalCount === "number" ? totalCount : rows.length,
    rows,
  };
}
