import { type IncomingMessage } from "node:http";
import { describe, it, expect } from "vitest";
import { isPlaceholderKey, parseSessionParams, readHeaderKey } from "../../src/request-params.js";

function request(url: string | undefined, headers: IncomingMessage["headers"] = {}): IncomingMessage {
  return { url, headers } as IncomingMessage;
}

describe("readHeaderKey", () => {
  it.each([
    [{ apikey: " A " }, "A"],
    [{ "x-api-key": "X" }, "X"],
    [{ "x-api-key": ["X1", "X2"] }, "X1"],
    [{ authorization: "Bearer B" }, "B"],
    [{ authorization: "bearer  B " }, "B"],
    [{ authorization: "Basic abc" }, undefined],
    [{ authorization: "Bearer " }, undefined],
    [{ apikey: "  ", "x-api-key": "X" }, "X"],
    [{ apikey: "A", "x-api-key": "X", authorization: "Bearer B" }, "A"],
    [{ "x-api-key": "X", authorization: "Bearer B" }, "X"],
    [{}, undefined],
  ])("%j → %s", (headers, expected) => {
    expect(readHeaderKey(request("/", headers))).toBe(expected);
  });
});

describe("parseSessionParams", () => {
  it("쿼리에서 key와 profile을 읽는다", () => {
    expect(parseSessionParams(request("/mcp?key=K%2B1&profile=full"))).toEqual({ key: "K+1", profile: "full" });
  });

  it("헤더의 키가 쿼리보다 우선한다", () => {
    expect(parseSessionParams(request("/mcp?key=Q", { apikey: "H" })).key).toBe("H");
  });

  it.each(["/mcp", "/mcp?key=", "/mcp?key=%20", undefined])("키가 없으면 undefined다: %s", (url) => {
    expect(parseSessionParams(request(url))).toEqual({ key: undefined, profile: undefined });
  });
});

describe("자리표시자 키", () => {
  it.each(["${user_config.api_key}", "<YOUR_KEY>", "YOUR_API_KEY", "your-api-key", "발급받은_인증키", "sample", "undefined"])(
    "%s 는 키가 없는 것으로 본다",
    (value) => {
      expect(isPlaceholderKey(value)).toBe(true);
      expect(readHeaderKey(request("/", { apikey: value }))).toBeUndefined();
      expect(readHeaderKey(request("/", { authorization: `Bearer ${value}` }))).toBeUndefined();
      expect(parseSessionParams(request(`/mcp?key=${encodeURIComponent(value)}`)).key).toBeUndefined();
    },
  );

  it("실제 키처럼 생긴 값은 그대로 쓴다", () => {
    expect(isPlaceholderKey("0123456789abcdef0123456789abcdef")).toBe(false);
    expect(isPlaceholderKey("sample-key-1")).toBe(false);
  });

  it("자리표시자 헤더가 있어도 쿼리의 실제 키는 쓴다", () => {
    expect(parseSessionParams(request("/mcp?key=REAL", { apikey: "${user_config.api_key}" })).key).toBe("REAL");
  });
});
