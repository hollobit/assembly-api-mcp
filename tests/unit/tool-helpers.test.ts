import { describe, it, expect } from "vitest";
import { AssemblyApiError, toApiError, type ApiErrorKind } from "../../src/api/errors.js";
import { formatToolError, toolErrorCode } from "../../src/tools/helpers.js";
import { expandDate } from "../../src/tools/lite/session-schedule.js";

const KINDS: readonly (readonly [ApiErrorKind, string])[] = [
  ["AUTH", "AUTH_ERROR"],
  ["UNKNOWN_SERVICE", "UNKNOWN_API"],
  ["MISSING_PARAM", "MISSING_PARAMETER"],
  ["INVALID_PARAM", "INVALID_PARAMETER"],
  ["RATE_LIMIT", "RATE_LIMITED"],
  ["UPSTREAM", "UPSTREAM_ERROR"],
  ["TIMEOUT", "REQUEST_TIMEOUT"],
  ["NETWORK", "NETWORK_ERROR"],
];

describe("toolErrorCode", () => {
  it.each(["2026/04/15", "2026-13", "2026-02-30"])("날짜 입력 오류 %s는 INVALID_PARAMETER다", (value) => {
    let caught: unknown;
    try {
      expandDate(value);
    } catch (err: unknown) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(Error);
    expect(toolErrorCode(caught)).toBe("INVALID_PARAMETER");
  });

  it.each(KINDS)("AssemblyApiError %s → %s (메시지보다 종류가 우선)", (kind, code) => {
    expect(toolErrorCode(new AssemblyApiError(kind, "X", "API", "timeout 인증키 rate"))).toBe(code);
  });

  it.each([
    ["ERROR-290", "AUTH_ERROR"],
    ["ERROR-300", "MISSING_PARAMETER"],
    ["ERROR-310", "UNKNOWN_API"],
    ["ERROR-337", "RATE_LIMITED"],
    ["ERROR-999", "UPSTREAM_ERROR"],
  ])("업스트림 결과 코드 %s → %s", (resultCode, code) => {
    expect(toolErrorCode(toApiError(resultCode, "메시지", "API"))).toBe(code);
  });

  it.each([
    ["ASSEMBLY_API_KEY가 없습니다", "AUTH_ERROR"],
    ["인증키가 필요합니다", "AUTH_ERROR"],
    ["Request timeout", "REQUEST_TIMEOUT"],
    ["요청 시간 초과", "REQUEST_TIMEOUT"],
    ["The operation was aborted", "REQUEST_TIMEOUT"],
    ["rate limit exceeded", "RATE_LIMITED"],
    ["429 Too Many Requests", "RATE_LIMITED"],
    ["호출 횟수를 넘었습니다", "RATE_LIMITED"],
    ["날짜 형식이 올바르지 않습니다", "INVALID_PARAMETER"],
    ["조회 기간이 너무 깁니다", "INVALID_PARAMETER"],
    ["date_from이 date_to보다 늦습니다.", "INVALID_PARAMETER"],
    ["failed to generate output", "UNKNOWN"],
    ["separate operation failed (code 14290)", "UNKNOWN"],
    ["알 수 없는 문제", "UNKNOWN"],
  ])("일반 오류는 메시지로 추정한다: %s → %s", (message, code) => {
    expect(toolErrorCode(new Error(message))).toBe(code);
  });

  it("Error가 아닌 값도 처리한다", () => {
    expect(toolErrorCode("timeout")).toBe("REQUEST_TIMEOUT");
    expect(toolErrorCode(undefined)).toBe("UNKNOWN");
  });
});

describe("formatToolError", () => {
  it("메시지와 코드를 JSON으로 담고 isError를 세운다", () => {
    const result = formatToolError(toApiError("ERROR-310", "", "BADAPI"));
    expect(result.isError).toBe(true);
    expect(result.content).toHaveLength(1);
    expect(JSON.parse(result.content[0].text)).toEqual({
      error: expect.stringContaining("BADAPI"),
      code: "UNKNOWN_API",
    });
  });

  it("문자열 예외를 그대로 메시지로 쓴다", () => {
    expect(JSON.parse(formatToolError("raw").content[0].text)).toEqual({ error: "raw", code: "UNKNOWN" });
  });
});
