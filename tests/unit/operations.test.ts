/**
 * 운영 관련 동작 — 서버 키 공유 정책, 캐시 크기 상한, 세션별 로그 전달
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCache, resetSharedCaches, sharedCache } from "../../src/api/cache.js";
import { mcpLogger } from "../../src/api/mcp-logger.js";
import { runWithRequestNotes } from "../../src/api/request-context.js";
import { DEFAULT_HTTP_CONFIG, httpConfig, loadConfig, loadRemoteConfig, overrideConfigFromParams } from "../../src/config.js";
import { buildInstructions } from "../../src/instructions.js";
import { testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  resetSharedCaches();
});

describe("서버 키 공유 정책", () => {
  const withServerKey = testConfig({ apiKeys: { ...testConfig().apiKeys, assemblyApiKey: "server-key" } });

  it("기본은 키 없는 접속에 서버 키를 빌려주고, 그 사실을 표시한다", () => {
    const session = overrideConfigFromParams(withServerKey, {});
    expect(session.apiKeys.assemblyApiKey).toBe("server-key");
    expect(session.usingSharedKey).toBe(true);
  });

  it("사용자가 키를 보내면 그 키를 쓰고 공유로 표시하지 않는다", () => {
    const session = overrideConfigFromParams(withServerKey, { key: "mine" });
    expect(session.apiKeys.assemblyApiKey).toBe("mine");
    expect(session.usingSharedKey).toBe(false);
  });

  it("공유를 끄면 키 없는 접속은 체험 모드가 된다", () => {
    const base = { ...withServerKey, http: { ...DEFAULT_HTTP_CONFIG, shareServerKey: false } };
    const session = overrideConfigFromParams(base, {});
    expect(session.apiKeys.assemblyApiKey).toBe("");
    expect(session.usingSharedKey).toBe(false);
    expect(overrideConfigFromParams(base, { key: "mine" }).apiKeys.assemblyApiKey).toBe("mine");
  });

  it("서버에 키가 없으면 공유로 표시하지 않는다", () => {
    const base = testConfig({ apiKeys: { ...testConfig().apiKeys, assemblyApiKey: "" } });
    expect(overrideConfigFromParams(base, {}).usingSharedKey).toBe(false);
  });

  it("공용 키 접속에는 instructions에 한도 공유 안내가 붙는다", () => {
    expect(buildInstructions("lite", { sharedKey: true })).toContain("공용 키");
    expect(buildInstructions("lite")).not.toContain("공용 키");
  });
});

describe("loadConfig", () => {
  it("HTTP 운영 설정을 환경 변수에서 읽는다", () => {
    vi.stubEnv("SHARE_SERVER_KEY", "false");
    vi.stubEnv("TRUST_PROXY", "true");
    vi.stubEnv("MAX_SESSIONS_PER_IP", "3");
    vi.stubEnv("REQUESTS_PER_MINUTE", "0");
    expect(httpConfig(loadConfig())).toEqual({
      ...DEFAULT_HTTP_CONFIG, shareServerKey: false, trustProxy: "xff", maxSessionsPerIp: 3, requestsPerMinute: 0,
    });
  });

  it("remote는 전송 방식만 HTTP로 바꾼 같은 설정이다", () => {
    vi.stubEnv("MCP_TRANSPORT", "stdio");
    const local = loadConfig();
    const remote = loadRemoteConfig();
    expect(remote.server.transport).toBe("http");
    expect({ ...remote, server: { ...remote.server, transport: "stdio" } }).toEqual(local);
  });

  it("http를 생략한 설정에는 기본값을 쓴다", () => {
    expect(httpConfig({})).toBe(DEFAULT_HTTP_CONFIG);
  });
});

describe("캐시 크기 상한", () => {
  const enabled = { enabled: true, ttlStatic: 60, ttlDynamic: 60 };
  const text = (chars: number): string => "가".repeat(chars);

  it("전체 크기가 상한을 넘으면 오래된 것부터 버린다", () => {
    const cache = createCache(enabled, { maxEntries: 100, maxBytes: 1_000 });
    cache.set("a", text(100), 60); // 약 204바이트
    cache.set("b", text(100), 60);
    cache.set("c", text(100), 60);
    cache.set("d", text(100), 60);
    cache.set("e", text(100), 60);
    expect(cache.get("a")).toBeUndefined();
    expect(cache.get("e")).toBeDefined();
    expect(cache.stats().bytes).toBeLessThanOrEqual(1_000);
  });

  it("혼자 상한의 큰 몫을 차지하는 응답은 보관하지 않는다", () => {
    const cache = createCache(enabled, { maxEntries: 100, maxBytes: 1_000 });
    cache.set("small", text(10), 60);
    cache.set("huge", text(400), 60);
    expect(cache.get("huge")).toBeUndefined();
    expect(cache.get("small")).toBeDefined();
  });

  it("같은 키를 다시 넣거나 지우면 크기 합계가 맞게 줄어든다", () => {
    const cache = createCache(enabled, { maxEntries: 100, maxBytes: 10_000 });
    cache.set("a", text(100), 60);
    cache.set("a", text(10), 60);
    expect(cache.stats()).toMatchObject({ size: 1, bytes: 24 });
    cache.invalidate("a");
    expect(cache.stats()).toMatchObject({ size: 0, bytes: 0 });
  });

  it("개수 상한도 지킨다", () => {
    const cache = createCache(enabled, { maxEntries: 2, maxBytes: 10_000 });
    cache.set("a", 1, 60);
    cache.set("b", 2, 60);
    cache.set("c", 3, 60);
    expect(cache.stats().size).toBe(2);
    expect(cache.get("a")).toBeUndefined();
  });

  it("공유 캐시는 키 유무별로 따로이고, 같은 종류끼리는 하나다", () => {
    const keyed = sharedCache(enabled, false);
    expect(sharedCache(enabled, false)).toBe(keyed);
    expect(sharedCache(enabled, true)).not.toBe(keyed);
    keyed.set("x", [1, 2, 3], 60);
    expect(sharedCache(enabled, true).get("x")).toBeUndefined();
  });
});

describe("세션별 로그 전달", () => {
  it("도구 실행 중의 로그는 그 요청의 클라이언트에게만 간다", async () => {
    vi.spyOn(process.stderr, "write").mockReturnValue(true);
    const a: string[] = [];
    const b: string[] = [];
    const sender = (sink: string[]) => async (params: { data: unknown }) => { sink.push(String(params.data)); };

    await Promise.all([
      runWithRequestNotes(async () => { await Promise.resolve(); mcpLogger.log("info", "t", "A의 로그"); }, sender(a)),
      runWithRequestNotes(async () => { mcpLogger.log("info", "t", "B의 로그"); }, sender(b)),
    ]);
    expect(a).toEqual(["A의 로그"]);
    expect(b).toEqual(["B의 로그"]);
  });

  it("요청 밖의 로그는 stderr에만 남고, 전달 함수가 던져도 조회를 막지 않는다", async () => {
    const stderr = vi.spyOn(process.stderr, "write").mockReturnValue(true);
    expect(() => { mcpLogger.log("info", "t", "밖"); }).not.toThrow();
    expect(stderr).toHaveBeenCalled();

    const broken = (() => { throw new Error("연결 없음"); }) as unknown as Parameters<typeof runWithRequestNotes>[1];
    await expect(runWithRequestNotes(async () => { mcpLogger.log("info", "t", "x"); return 1; }, broken)).resolves.toMatchObject({ result: 1 });
  });
});
