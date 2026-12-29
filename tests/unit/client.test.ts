import { describe, it, expect, vi, beforeEach } from "vitest";
import { createApiClient } from "../../src/api/client.js";
import { type AppConfig } from "../../src/config.js";

function createTestConfig(overrides: Partial<AppConfig["apiKeys"]> = {}): AppConfig {
  return {
    apiKeys: {
      assemblyApiKey: "test-assembly-key",
      dataGoKrServiceKey: "test-data-go-kr-key",
      nanetApiKey: undefined,
      naboApiKey: undefined,
      lawmakingOc: undefined,
      ...overrides,
    },
    server: { transport: "stdio", port: 3000, logLevel: "info" },
    cache: { enabled: false, ttlStatic: 86400, ttlDynamic: 3600 },
    apiResponse: { defaultType: "json", defaultPageSize: 20, maxPageSize: 100 },
    profile: "lite",
  };
}

describe("createApiClient", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  describe("fetchOpenAssembly", () => {
    it("성공적인 API 응답을 파싱한다", async () => {
      const mockResponse = {
        TEST_API: [
          {
            head: [
              { list_total_count: 2 },
              { RESULT: { CODE: "INFO-000", MESSAGE: "정상 처리되었습니다." } },
            ],
          },
          {
            row: [
              { NAME: "홍길동", PARTY: "테스트당" },
              { NAME: "김철수", PARTY: "테스트당" },
            ],
          },
        ],
      };

      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify(mockResponse), { status: 200 }),
      );

      const client = createApiClient(createTestConfig());
      const result = await client.fetchOpenAssembly("TEST_API");

      expect(result.totalCount).toBe(2);
      expect(result.rows).toHaveLength(2);
      expect(result.rows[0]).toHaveProperty("NAME", "홍길동");
    });

    it("API 에러코드를 올바르게 처리한다", async () => {
      const mockResponse = {
        TEST_API: [
          {
            head: [
              { list_total_count: 0 },
              { RESULT: { CODE: "ERROR-290", MESSAGE: "인증키 오류" } },
            ],
          },
          { row: [] },
        ],
      };

      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify(mockResponse), { status: 200 }),
      );

      const client = createApiClient(createTestConfig());
      await expect(client.fetchOpenAssembly("TEST_API")).rejects.toThrow(
        "ERROR-290",
      );
    });

    it("네트워크 오류를 처리한다", async () => {
      vi.spyOn(globalThis, "fetch").mockRejectedValue(
        new Error("Connection refused"),
      );

      const client = createApiClient(createTestConfig());
      await expect(client.fetchOpenAssembly("TEST_API")).rejects.toThrow(
        "네트워크 오류",
      );
    });

    it("XML 응답을 에러로 처리한다", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(
          '<?xml version="1.0"?><RESULT><CODE>ERROR-290</CODE><MESSAGE>인증키 오류</MESSAGE></RESULT>',
          { status: 200 },
        ),
      );

      const client = createApiClient(createTestConfig());
      await expect(client.fetchOpenAssembly("TEST_API")).rejects.toThrow(
        "ERROR-290",
      );
    });

    /** 빈 정상 응답을 돌려주고, 호출된 URL을 반환한다 */
    async function requestedUrl(assemblyApiKey: string): Promise<{ url: URL; raw: string; keyless: boolean }> {
      const spy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify({ TEST: [{ head: [{ list_total_count: 0 }, { RESULT: { CODE: "INFO-000", MESSAGE: "OK" } }] }, { row: [] }] }), { status: 200 }),
      );
      const client = createApiClient(createTestConfig({ assemblyApiKey }));
      await client.fetchOpenAssembly("TEST", { AGE: 22 });
      const raw = String(spy.mock.calls[0]?.[0]);
      return { url: new URL(raw), raw, keyless: client.keyless };
    }

    it("KEY를 URL 인코딩해 붙인다", async () => {
      const { url, raw, keyless } = await requestedUrl("abc+def/ghi=");
      expect(raw).toContain("&KEY=abc%2Bdef%2Fghi%3D");
      expect(url.searchParams.get("KEY")).toBe("abc+def/ghi=");
      expect(keyless).toBe(false);
    });

    it.each(["", "sample"])("키가 %j이면 KEY 인자 없이 체험 모드로 호출한다", async (key) => {
      const { url, keyless } = await requestedUrl(key);
      expect(url.searchParams.has("KEY")).toBe(false);
      expect(url.searchParams.get("AGE")).toBe("22");
      expect(keyless).toBe(true);
    });

    it("구조를 알 수 없는 빈 응답은 0건이 아니라 형식 오류로 던진다", async () => {
      vi.spyOn(globalThis, "fetch").mockResolvedValue(
        new Response(JSON.stringify({}), { status: 200 }),
      );

      const client = createApiClient(createTestConfig());
      await expect(client.fetchOpenAssembly("EMPTY_API")).rejects.toThrow(
        "응답 형식 오류",
      );
    });
  });

  describe("fetchDataGoKr", () => {
    it("ServiceKey가 없으면 에러를 던진다", async () => {
      const client = createApiClient(
        createTestConfig({ dataGoKrServiceKey: undefined }),
      );
      await expect(client.fetchDataGoKr("test/path")).rejects.toThrow(
        "DATA_GO_KR_SERVICE_KEY",
      );
    });
  });
});
