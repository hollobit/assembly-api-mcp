import { type IncomingMessage } from "node:http";
import { describe, it, expect } from "vitest";
import { parseSessionParams, readHeaderKey } from "../../src/request-params.js";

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
