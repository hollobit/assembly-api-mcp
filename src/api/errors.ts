/**
 * 열린국회정보 API 오류 분류
 *
 * 열린국회정보는 오류와 "데이터 없음"을 모두 HTTP 200 +
 * 최상위 `{"RESULT": {"CODE", "MESSAGE"}}` 로 돌려준다.
 * 이 모듈은 그 코드를 사용자가 조치할 수 있는 종류로 분류한다.
 */

export type ApiErrorKind =
  | "AUTH"
  | "UNKNOWN_SERVICE"
  | "MISSING_PARAM"
  | "INVALID_PARAM"
  | "RATE_LIMIT"
  | "UPSTREAM"
  | "TIMEOUT"
  | "NETWORK";

interface ErrorCodeInfo {
  readonly kind: ApiErrorKind;
  readonly message: string;
}

/** 정상 처리 */
export const RESULT_OK = "INFO-000";
/** 조건에 맞는 데이터 없음 (오류 아님) */
export const RESULT_NO_DATA = "INFO-200";

const KEY_GUIDE =
  "https://open.assembly.go.kr → 마이페이지 → OPEN API → 인증키 발급";

export const ASSEMBLY_RESULT_CODES: Readonly<Record<string, ErrorCodeInfo>> = {
  "ERROR-290": {
    kind: "AUTH",
    message: `인증키가 유효하지 않습니다. ASSEMBLY_API_KEY 값을 확인하세요. 발급: ${KEY_GUIDE}`,
  },
  "INFO-100": {
    kind: "AUTH",
    message: `인증키 사용이 제한되었습니다. 열린국회정보에서 키 상태를 확인하세요. (${KEY_GUIDE})`,
  },
  "INFO-300": {
    kind: "AUTH",
    message: "관리자에 의해 인증키 사용이 제한되었습니다. 열린국회정보에 문의하세요.",
  },
  "ERROR-300": {
    kind: "MISSING_PARAM",
    message: "이 API에 필요한 필수 요청인자가 빠졌습니다.",
  },
  "ERROR-310": {
    kind: "UNKNOWN_SERVICE",
    message: "존재하지 않는 API 코드입니다. discover_apis로 올바른 코드를 확인하세요.",
  },
  "ERROR-333": {
    kind: "INVALID_PARAM",
    message: "요청 위치(pIndex) 값의 형식이 올바르지 않습니다.",
  },
  "ERROR-336": {
    kind: "INVALID_PARAM",
    message: "한 번에 최대 1,000건까지만 요청할 수 있습니다.",
  },
  "ERROR-337": {
    kind: "RATE_LIMIT",
    message: "일별 호출 한도를 초과했습니다. 내일 다시 시도하세요.",
  },
  "ERROR-500": { kind: "UPSTREAM", message: "열린국회정보 서버 오류입니다. 잠시 후 다시 시도하세요." },
  "ERROR-600": { kind: "UPSTREAM", message: "열린국회정보 데이터베이스 연결 오류입니다. 잠시 후 다시 시도하세요." },
  "ERROR-601": { kind: "UPSTREAM", message: "열린국회정보 내부 질의 오류입니다. 잠시 후 다시 시도하세요." },
};

export class AssemblyApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly resultCode: string;
  readonly apiCode: string;

  constructor(
    kind: ApiErrorKind,
    resultCode: string,
    apiCode: string,
    message: string,
  ) {
    super(message);
    this.name = "AssemblyApiError";
    this.kind = kind;
    this.resultCode = resultCode;
    this.apiCode = apiCode;
  }
}

/** RESULT 코드를 AssemblyApiError로 변환한다. */
export function toApiError(
  resultCode: string,
  upstreamMessage: string,
  apiCode: string,
): AssemblyApiError {
  const info = ASSEMBLY_RESULT_CODES[resultCode];
  const kind = info?.kind ?? "UPSTREAM";
  const description = info?.message ?? upstreamMessage;
  return new AssemblyApiError(
    kind,
    resultCode,
    apiCode,
    `API 오류 [${resultCode}] (${apiCode}): ${description}`,
  );
}

/** 임의의 오류에서 종류를 추출한다 (분류 불가 시 undefined). */
export function errorKind(err: unknown): ApiErrorKind | undefined {
  return err instanceof AssemblyApiError ? err.kind : undefined;
}

/**
 * 인자 값이 잘못됐을 때 던지는 오류.
 * 메시지에 입력값을 싣더라도 문구 추정에 기대지 않고 INVALID_PARAMETER로 분류된다.
 */
export function invalidParameter(message: string): AssemblyApiError {
  return new AssemblyApiError("INVALID_PARAM", "INVALID_PARAMETER", "", message);
}
