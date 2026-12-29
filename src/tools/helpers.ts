/**
 * 도구 공통 헬퍼 함수
 */

import { errorKind, type ApiErrorKind } from "../api/errors.js";

export interface ToolErrorResult {
  // MCP SDK의 CallToolResult와 맞추기 위한 인덱스 시그니처
  [key: string]: unknown;
  content: { type: "text"; text: string }[];
  isError: true;
}

const KIND_TO_CODE: Readonly<Record<ApiErrorKind, string>> = {
  AUTH: "AUTH_ERROR",
  UNKNOWN_SERVICE: "UNKNOWN_API",
  MISSING_PARAM: "MISSING_PARAMETER",
  INVALID_PARAM: "INVALID_PARAMETER",
  RATE_LIMIT: "RATE_LIMITED",
  UPSTREAM: "UPSTREAM_ERROR",
  TIMEOUT: "REQUEST_TIMEOUT",
  NETWORK: "NETWORK_ERROR",
};

/** 오류를 분류 코드로 바꾼다. 분류할 수 없으면 메시지로 추정한다. */
export function toolErrorCode(err: unknown): string {
  const kind = errorKind(err);
  if (kind) return KIND_TO_CODE[kind];
  const message = (err instanceof Error ? err.message : String(err)).toLowerCase();
  // 다른 기관(NABO, 입법센터) 키가 아예 없는 경우
  if (message.includes("설정되지 않았습니다")) return "MISSING_KEY";
  if (message.includes("필수 인자")) return "MISSING_PARAMETER";
  if (message.includes("api_key") || message.includes("인증키") || message.includes("invalid_key") || message.includes("not_approved")) {
    return "AUTH_ERROR";
  }
  if (/http 오류: 429/.test(message)) return "RATE_LIMITED";
  if (/http 오류: \d{3}/.test(message)) return "UPSTREAM_ERROR";
  if (message.includes("timeout") || message.includes("시간 초과") || message.includes("abort")) {
    return "REQUEST_TIMEOUT";
  }
  if (message.includes("네트워크 오류") || message.includes("econnrefused") || message.includes("fetch failed")) {
    return "NETWORK_ERROR";
  }
  if (/\brate.?limit|too many requests|\b429\b/.test(message) || message.includes("횟수")) return "RATE_LIMITED";
  if (message.includes("올바르지 않습니다") || message.includes("형식이 올바르지") || message.includes("너무 깁니다") || message.includes("보다 늦습니다")) {
    return "INVALID_PARAMETER";
  }
  return "UNKNOWN";
}

/**
 * 도구 에러를 MCP 응답 형식으로 변환합니다.
 */
export function formatToolError(err: unknown): ToolErrorResult {
  const message = err instanceof Error ? err.message : String(err);
  return {
    content: [{ type: "text" as const, text: JSON.stringify({ error: message, code: toolErrorCode(err) }) }],
    isError: true,
  };
}
