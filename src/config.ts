/**
 * 환경 변수 기반 설정 관리
 *
 * .env 파일 또는 시스템 환경 변수에서 인증키와 서버 설정을 로드합니다.
 * 필수 키가 없으면 명확한 에러 메시지와 발급 안내를 제공합니다.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ApiKeyConfig {
  /** 열린국회정보 API 키 (필수) */
  readonly assemblyApiKey: string;
  /** 공공데이터포털 ServiceKey (선택) */
  readonly dataGoKrServiceKey: string | undefined;
  /** 국회도서관 API 키 (선택) */
  readonly nanetApiKey: string | undefined;
  /** 국회예산정책처 API 키 (선택) */
  readonly naboApiKey: string | undefined;
  /** 국민참여입법센터 OC (선택, 정보공개 서비스 신청 ID) */
  readonly lawmakingOc: string | undefined;
}

export interface ServerConfig {
  /** MCP 전송 모드 */
  readonly transport: "stdio" | "http";
  /** HTTP 모드 포트 */
  readonly port: number;
  /** 로그 레벨 */
  readonly logLevel: "debug" | "info" | "warn" | "error";
}

export interface CacheConfig {
  /** 캐시 활성화 여부 */
  readonly enabled: boolean;
  /** 정적 데이터 TTL (초) */
  readonly ttlStatic: number;
  /** 동적 데이터 TTL (초) */
  readonly ttlDynamic: number;
  /** 의안 1건 조회(BILL_ID·BILL_NO 지정) TTL (초). 심사 중인 의안은 자주 바뀌어 짧게 둔다. 생략 시 300 */
  readonly ttlBill?: number;
}

export interface ApiResponseConfig {
  /** 기본 응답 포맷 */
  readonly defaultType: "json" | "xml";
  /** 기본 페이지 크기 */
  readonly defaultPageSize: number;
  /** 최대 페이지 크기 */
  readonly maxPageSize: number;
}

/** none: 소켓 주소만 / fly: Fly-Client-IP / xff: X-Forwarded-For의 맨 오른쪽 값 */
export type ProxyTrust = "none" | "fly" | "xff";

export interface HttpConfig {
  /** 사용자 키가 없는 접속에 서버의 ASSEMBLY_API_KEY를 빌려줄지 */
  readonly shareServerKey: boolean;
  /** 프록시가 넣어 준 접속자 주소 헤더 중 어느 것을 믿을지. 헤더 하나만 믿는다. */
  readonly trustProxy: ProxyTrust;
  /** 동시에 유지하는 MCP 세션 수 */
  readonly maxSessions: number;
  /** 한 주소가 동시에 가질 수 있는 MCP 세션 수 */
  readonly maxSessionsPerIp: number;
  /** 한 주소가 1분에 보낼 수 있는 요청 수 (0이면 제한 없음) */
  readonly requestsPerMinute: number;
}

export const DEFAULT_HTTP_CONFIG: HttpConfig = {
  shareServerKey: true,
  trustProxy: "none",
  maxSessions: 200,
  maxSessionsPerIp: 20,
  requestsPerMinute: 120,
};

export interface AppConfig {
  readonly apiKeys: ApiKeyConfig;
  readonly server: ServerConfig;
  readonly cache: CacheConfig;
  readonly apiResponse: ApiResponseConfig;
  /** MCP 도구 프로필: lite(6개 도구) 또는 full(11개 도구) */
  readonly profile: "lite" | "full";
  /** HTTP 서버 운영 설정 (생략하면 DEFAULT_HTTP_CONFIG) */
  readonly http?: HttpConfig;
  /** 이 설정의 국회 인증키가 사용자 것이 아니라 서버가 빌려준 것인지 */
  readonly usingSharedKey?: boolean;
}

/** HTTP 운영 설정. 테스트처럼 http를 생략한 설정에는 기본값을 쓴다. */
export function httpConfig(config: Pick<AppConfig, "http">): HttpConfig {
  return config.http ?? DEFAULT_HTTP_CONFIG;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function optionalEnv(name: string): string | undefined {
  const value = process.env[name];
  if (!value || value.trim() === "") return undefined;
  return value.trim();
}

function envOrDefault(name: string, defaultValue: string): string {
  return optionalEnv(name) ?? defaultValue;
}

function envIntOrDefault(name: string, defaultValue: number): number {
  const raw = optionalEnv(name);
  if (raw === undefined) return defaultValue;
  const parsed = parseInt(raw, 10);
  if (Number.isNaN(parsed)) {
    throw new Error(`환경 변수 ${name}의 값 "${raw}"은(는) 유효한 정수가 아닙니다.`);
  }
  return parsed;
}

function envBoolOrDefault(name: string, defaultValue: boolean): boolean {
  const raw = optionalEnv(name);
  if (raw === undefined) return defaultValue;
  return raw === "true" || raw === "1";
}

function parseProfile(raw: string): "lite" | "full" {
  if (raw === "lite" || raw === "full") return raw;
  process.stderr.write(
    `[assembly-api-mcp] 경고: MCP_PROFILE="${raw}"은(는) 유효하지 않습니다. "lite" 또는 "full"만 가능합니다. 기본값 "lite"를 사용합니다.\n`,
  );
  return "lite";
}

// ---------------------------------------------------------------------------
// API key
// ---------------------------------------------------------------------------

/** 인증키 없음 (체험 모드) */
export const NO_API_KEY = "";

/** 과거 문서가 안내하던 공용 키. 열린국회정보가 더 이상 받지 않아 키 없음으로 취급한다. */
const LEGACY_SAMPLE_KEY = "sample";

/** 인증키 없이 호출할 때 열린국회정보가 돌려주는 최대 건수 (pIndex·pSize 무시) */
export const KEYLESS_ROW_LIMIT = 5;

export const API_KEY_GUIDE =
  "https://open.assembly.go.kr → 회원가입 → 마이페이지 → OPEN API → 인증키 발급 (무료)";

/** 실제 인증키가 설정되어 있는지 */
export function hasAssemblyKey(config: Pick<AppConfig, "apiKeys">): boolean {
  const key = config.apiKeys.assemblyApiKey.trim();
  return key !== NO_API_KEY && key.toLowerCase() !== LEGACY_SAMPLE_KEY;
}

// ---------------------------------------------------------------------------
// Config loader
// ---------------------------------------------------------------------------

type Transport = ServerConfig["transport"];
type LogLevel = ServerConfig["logLevel"];
type ResponseType = ApiResponseConfig["defaultType"];

/** TRUST_PROXY: fly = Fly-Client-IP만, xff(또는 true) = X-Forwarded-For만, 그 밖은 믿지 않음 */
export function proxyTrustFromEnv(value: string | undefined): ProxyTrust {
  const text = value?.trim().toLowerCase();
  if (text === "fly") return "fly";
  if (text === "xff" || text === "true" || text === "1") return "xff";
  return DEFAULT_HTTP_CONFIG.trustProxy;
}

function loadHttpConfig(): HttpConfig {
  return {
    shareServerKey: envBoolOrDefault("SHARE_SERVER_KEY", DEFAULT_HTTP_CONFIG.shareServerKey),
    trustProxy: proxyTrustFromEnv(process.env.TRUST_PROXY),
    maxSessions: envIntOrDefault("MAX_SESSIONS", DEFAULT_HTTP_CONFIG.maxSessions),
    maxSessionsPerIp: envIntOrDefault("MAX_SESSIONS_PER_IP", DEFAULT_HTTP_CONFIG.maxSessionsPerIp),
    requestsPerMinute: envIntOrDefault("REQUESTS_PER_MINUTE", DEFAULT_HTTP_CONFIG.requestsPerMinute),
  };
}

/**
 * 환경 변수에서 설정을 읽는다.
 * 인증키가 없어도 시작한다 (체험 모드: 호출당 5건). 안내는 호출 시점에 한다.
 */
export function loadConfig(transport?: Transport): AppConfig {
  return {
    apiKeys: {
      assemblyApiKey: optionalEnv("ASSEMBLY_API_KEY") ?? NO_API_KEY,
      dataGoKrServiceKey: optionalEnv("DATA_GO_KR_SERVICE_KEY"),
      nanetApiKey: optionalEnv("NANET_API_KEY"),
      naboApiKey: optionalEnv("NABO_API_KEY"),
      lawmakingOc: optionalEnv("LAWMKING_OC"),
    },
    server: {
      transport: transport ?? (envOrDefault("MCP_TRANSPORT", "stdio") as Transport),
      port: envIntOrDefault("MCP_PORT", 3000),
      logLevel: envOrDefault("LOG_LEVEL", "info") as LogLevel,
    },
    cache: {
      enabled: envBoolOrDefault("CACHE_ENABLED", true),
      ttlStatic: envIntOrDefault("CACHE_TTL_STATIC", 86400),
      ttlDynamic: envIntOrDefault("CACHE_TTL_DYNAMIC", 3600),
      ttlBill: envIntOrDefault("CACHE_TTL_BILL", 300),
    },
    apiResponse: {
      defaultType: envOrDefault("DEFAULT_RESPONSE_TYPE", "json") as ResponseType,
      defaultPageSize: envIntOrDefault("DEFAULT_PAGE_SIZE", 20),
      maxPageSize: envIntOrDefault("MAX_PAGE_SIZE", 100),
    },
    profile: parseProfile(envOrDefault("MCP_PROFILE", "lite")),
    http: loadHttpConfig(),
  };
}

/** 원격 서버 모드(`remote` 명령): 전송 방식만 HTTP로 고정한 같은 설정 */
export function loadRemoteConfig(): AppConfig {
  return loadConfig("http");
}

/**
 * 접속(세션·요청)마다의 설정을 만든다. 원본은 바꾸지 않는다.
 *
 * 사용자가 키를 보내면 그 키를 쓴다. 보내지 않았을 때 서버 키를 빌려줄지는
 * http.shareServerKey가 정한다. 빌려주지 않으면 체험 모드(호출당 5건)가 된다.
 */
export function overrideConfigFromParams(
  base: AppConfig,
  params: { key?: string; profile?: string; lawmakingOc?: string },
): AppConfig {
  const serverKeyAvailable = hasAssemblyKey(base);
  const share = httpConfig(base).shareServerKey;
  const assemblyApiKey = params.key ?? (share ? base.apiKeys.assemblyApiKey : NO_API_KEY);
  return {
    ...base,
    apiKeys: {
      ...base.apiKeys,
      assemblyApiKey,
      lawmakingOc: params.lawmakingOc ?? base.apiKeys.lawmakingOc,
    },
    profile: params.profile ? parseProfile(params.profile) : base.profile,
    usingSharedKey: params.key === undefined && share && serverKeyAvailable,
  };
}

// ---------------------------------------------------------------------------
// API Base URLs
// ---------------------------------------------------------------------------

export const API_BASE_URLS = {
  /** 열린국회정보 */
  openAssembly: "https://open.assembly.go.kr/portal/openapi",
  /** 공공데이터포털 -국회 */
  dataGoKr: "http://apis.data.go.kr/9710000",
  /** 국회도서관 */
  nanet: "https://www.nanet.go.kr",
  /** 국회예산정책처 */
  nabo: "https://www.nabo.go.kr",
  /** 국민참여입법센터 */
  lawmaking: "https://opinion.lawmaking.go.kr/rest",
} as const;
