import { describe, it, expect, vi, beforeEach } from "vitest";
import { createApiClient } from "../../src/api/client.js";
import { AssemblyApiError } from "../../src/api/errors.js";
import { type AppConfig } from "../../src/config.js";

function createTestConfig(cacheEnabled = false): AppConfig {
  return {
    apiKeys: {
      assemblyApiKey: "test-assembly-key",
      dataGoKrServiceKey: undefined,
      nanetApiKey: undefined,
      naboApiKey: undefined,
    },
    server: { transport: "stdio", port: 3000, logLevel: "info" },
    cache: { enabled: cacheEnabled, ttlStatic: 86400, ttlDynamic: 3600 },
    apiResponse: { defaultType: "json", defaultPageSize: 20, maxPageSize: 100 },
  } as AppConfig;
}

function mockJson(body: unknown): void {
  vi.spyOn(globalThis, "fetch").mockImplementation(
    async () => new Response(JSON.stringify(body), { status: 200 }),
  );
}

function topLevelResult(code: string, message: string): unknown {
  return { RESULT: { CODE: code, MESSAGE: message } };
}

describe("열린국회정보 최상위 RESULT 응답 처리", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("INFO-200(데이터 없음)은 오류가 아니라 0건이다", async () => {
    mockJson(topLevelResult("INFO-200", "해당하는 데이터가 없습니다."));
    const client = createApiClient(createTestConfig());
    const result = await client.fetchOpenAssembly("ANY");
    expect(result).toMatchObject({ totalCount: 0, rows: [] });
    expect(result.fetchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it.each([
    ["ERROR-290", "AUTH", "인증키"],
    ["ERROR-310", "UNKNOWN_SERVICE", "존재하지 않는 API 코드"],
    ["ERROR-300", "MISSING_PARAM", "필수 요청인자"],
    ["ERROR-336", "INVALID_PARAM", "1,000건"],
    ["ERROR-337", "RATE_LIMIT", "한도"],
    ["ERROR-500", "UPSTREAM", "서버 오류"],
  ])("%s 는 %s 오류로 던진다 (0건으로 바꾸지 않는다)", async (code, kind, text) => {
    mockJson(topLevelResult(code, "upstream message"));
    const client = createApiClient(createTestConfig());
    const promise = client.fetchOpenAssembly("SOMEAPI");
    await expect(promise).rejects.toBeInstanceOf(AssemblyApiError);
    await expect(promise).rejects.toMatchObject({ kind, resultCode: code, apiCode: "SOMEAPI" });
    await expect(promise).rejects.toThrow(text);
  });

  it("알 수 없는 오류 코드는 원본 메시지를 담아 UPSTREAM으로 던진다", async () => {
    mockJson(topLevelResult("ERROR-999", "처음 보는 오류"));
    const client = createApiClient(createTestConfig());
    await expect(client.fetchOpenAssembly("X")).rejects.toMatchObject({
      kind: "UPSTREAM",
      message: expect.stringContaining("처음 보는 오류"),
    });
  });

  it("예상 밖 구조는 0건이 아니라 형식 오류로 던진다", async () => {
    mockJson({ unexpected: "shape" });
    const client = createApiClient(createTestConfig());
    await expect(client.fetchOpenAssembly("X")).rejects.toThrow("응답 형식 오류");
  });

  it("서비스 코드와 다른 키로 온 정상 응답도 파싱한다", async () => {
    mockJson({
      otherKey: [
        { head: [{ list_total_count: 7 }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] },
        { row: [{ A: 1 }] },
      ],
    });
    const client = createApiClient(createTestConfig());
    const result = await client.fetchOpenAssembly("X");
    expect(result.totalCount).toBe(7);
    expect(result.rows).toHaveLength(1);
  });
});

describe("API 호출 실패가 프로세스를 죽이지 않는다", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("실패한 호출은 unhandledRejection을 남기지 않는다", async () => {
    const unhandled: unknown[] = [];
    const onUnhandled = (reason: unknown): void => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", onUnhandled);
    try {
      vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("ECONNREFUSED"));
      // 캐시를 켜야 중복 제거(inflight) 경로를 탄다
      const client = createApiClient(createTestConfig(true));
      await expect(client.fetchOpenAssembly("X", { A: 1 })).rejects.toThrow("네트워크 오류");
      // unhandledRejection은 다음 매크로태스크에서 발생한다
      await new Promise((resolve) => setTimeout(resolve, 20));
      expect(unhandled).toEqual([]);
    } finally {
      process.off("unhandledRejection", onUnhandled);
    }
  });

  it("동시에 같은 요청을 보내면 한 번만 호출하고 모두 같은 오류를 받는다", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("boom"));
    const client = createApiClient(createTestConfig(true));
    const results = await Promise.allSettled([
      client.fetchOpenAssembly("X", { A: 1 }),
      client.fetchOpenAssembly("X", { A: 1 }),
    ]);
    expect(results.map((r) => r.status)).toEqual(["rejected", "rejected"]);
    expect(spy).toHaveBeenCalledTimes(1);
  });
});
