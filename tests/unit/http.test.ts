/**
 * HTTP 서버 보조 모듈 — 접속자 주소, 주소별 요청 수 제한, 세션 보관소
 */
import { type IncomingMessage } from "node:http";
import { describe, expect, it } from "vitest";
import { proxyTrustFromEnv } from "../../src/config.js";
import { clientIp } from "../../src/http/client-ip.js";
import { createIpRateLimiter } from "../../src/http/rate-limit.js";
import { createSessionStore } from "../../src/http/sessions.js";

function request(headers: Record<string, string | string[]>, remoteAddress?: string): IncomingMessage {
  return { headers, socket: { remoteAddress } } as unknown as IncomingMessage;
}

describe("clientIp", () => {
  it("프록시를 믿지 않으면 헤더를 무시하고 소켓 주소를 쓴다", () => {
    expect(clientIp(request({ "x-forwarded-for": "1.2.3.4", "fly-client-ip": "5.6.7.8" }, "10.0.0.1"), "none")).toBe("10.0.0.1");
  });

  it("fly: Fly-Client-IP만 읽는다", () => {
    expect(clientIp(request({ "x-forwarded-for": "1.2.3.4", "fly-client-ip": "5.6.7.8" }, "10.0.0.1"), "fly")).toBe("5.6.7.8");
    expect(clientIp(request({ "fly-client-ip": "2001:db8::1" }, "10.0.0.1"), "fly")).toBe("2001:db8::1");
    expect(clientIp(request({ "x-forwarded-for": "1.2.3.4" }, "10.0.0.1"), "fly")).toBe("10.0.0.1");
  });

  it("xff: X-Forwarded-For의 맨 오른쪽 주소만 읽고, 꾸며 넣은 Fly-Client-IP는 무시한다", () => {
    expect(clientIp(request({ "x-forwarded-for": "6.6.6.6, 9.9.9.9", "fly-client-ip": "5.6.7.8" }, "10.0.0.1"), "xff")).toBe("9.9.9.9");
    expect(clientIp(request({ "x-forwarded-for": ["7.7.7.7", "8.8.8.8"] }, "10.0.0.1"), "xff")).toBe("8.8.8.8");
    expect(clientIp(request({ "fly-client-ip": "5.6.7.8" }, "10.0.0.1"), "xff")).toBe("10.0.0.1");
  });

  it("주소 형식이 아니거나 헤더가 없으면 소켓 주소, 그것도 없으면 unknown", () => {
    expect(clientIp(request({}, "10.0.0.1"), "fly")).toBe("10.0.0.1");
    expect(clientIp(request({ "x-forwarded-for": "9".repeat(200) }, "10.0.0.1"), "xff")).toBe("10.0.0.1");
    expect(clientIp(request({ "fly-client-ip": "아무말" }, "10.0.0.1"), "fly")).toBe("10.0.0.1");
    expect(clientIp(request({}), "xff")).toBe("unknown");
  });

  it("TRUST_PROXY 값 해석", () => {
    expect(proxyTrustFromEnv("fly")).toBe("fly");
    expect(proxyTrustFromEnv("true")).toBe("xff");
    expect(proxyTrustFromEnv("XFF")).toBe("xff");
    expect(proxyTrustFromEnv(undefined)).toBe("none");
    expect(proxyTrustFromEnv("false")).toBe("none");
  });
});

describe("createIpRateLimiter", () => {
  it("1분 안에 한도까지만 허용하고, 남은 시간을 알려 준다", () => {
    const limiter = createIpRateLimiter(2);
    expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.check("a", 1_000).allowed).toBe(true);
    expect(limiter.check("a", 2_000)).toEqual({ allowed: false, retryAfterSeconds: 58 });
  });

  it("창이 지나면 다시 허용한다", () => {
    const limiter = createIpRateLimiter(1);
    limiter.check("a", 0);
    expect(limiter.check("a", 59_999).allowed).toBe(false);
    expect(limiter.check("a", 60_000).allowed).toBe(true);
  });

  it("주소마다 따로 센다", () => {
    const limiter = createIpRateLimiter(1);
    limiter.check("a", 0);
    expect(limiter.check("b", 0).allowed).toBe(true);
  });

  it("한도가 0이면 제한하지 않고 기억도 하지 않는다", () => {
    const limiter = createIpRateLimiter(0);
    for (let i = 0; i < 1000; i++) expect(limiter.check("a", 0).allowed).toBe(true);
    expect(limiter.size()).toBe(0);
  });

  it("기억하는 주소 수에 상한이 있다", () => {
    const limiter = createIpRateLimiter(5);
    for (let i = 0; i < 10_050; i++) limiter.check(`ip-${String(i)}`, 0);
    expect(limiter.size()).toBe(10_000);
  });
});

describe("createSessionStore", () => {
  const session = (log: string[], name: string) => ({ close: async () => { log.push(name); } });
  const limits = { maxSessions: 3, maxSessionsPerIp: 2, ttlMs: 1_000 };

  it("한 주소가 상한을 넘으면 그 주소의 가장 오래 쓰지 않은 세션을 닫는다", () => {
    const closed: string[] = [];
    const store = createSessionStore<ReturnType<typeof session>>(limits);
    store.add("a1", session(closed, "a1"), "A", 1);
    store.add("a2", session(closed, "a2"), "A", 2);
    store.add("b1", session(closed, "b1"), "B", 0);

    expect(store.makeRoom("A")).toEqual(["a1"]);
    expect(closed).toEqual(["a1"]);
    expect(store.touch("b1")).toBeDefined();
    expect(store.size()).toBe(2);
  });

  it("전체가 가득 차면 가장 오래 쓰지 않은 세션을 닫는다", () => {
    const closed: string[] = [];
    const store = createSessionStore<ReturnType<typeof session>>(limits);
    store.add("a", session(closed, "a"), "A", 5);
    store.add("b", session(closed, "b"), "B", 1);
    store.add("c", session(closed, "c"), "C", 3);

    expect(store.makeRoom("D")).toEqual(["b"]);
    expect(store.size()).toBe(2);
  });

  it("touch는 사용 시각을 갱신해 닫힐 차례를 미룬다", () => {
    const closed: string[] = [];
    const store = createSessionStore<ReturnType<typeof session>>(limits);
    store.add("a1", session(closed, "a1"), "A", 1);
    store.add("a2", session(closed, "a2"), "A", 2);
    store.touch("a1", 10);
    expect(store.makeRoom("A")).toEqual(["a2"]);
    expect(store.touch("없는세션")).toBeUndefined();
  });

  it("sweep은 TTL이 지난 세션만 닫는다", () => {
    const closed: string[] = [];
    const store = createSessionStore<ReturnType<typeof session>>(limits);
    store.add("old", session(closed, "old"), "A", 0);
    store.add("new", session(closed, "new"), "B", 900);
    expect(store.sweep(1_500)).toEqual(["old"]);
    expect(store.size()).toBe(1);
  });

  it("닫다가 실패해도 보관소에서는 빠진다", async () => {
    const store = createSessionStore<{ close: () => Promise<void> }>(limits);
    store.add("x", { close: async () => { throw new Error("이미 닫힘"); } }, "A", 0);
    expect(store.sweep(5_000)).toEqual(["x"]);
    await store.closeAll();
    expect(store.size()).toBe(0);
  });

  it("forget은 닫지 않고 빼기만 한다", () => {
    const closed: string[] = [];
    const store = createSessionStore<ReturnType<typeof session>>(limits);
    store.add("a", session(closed, "a"), "A");
    store.forget("a");
    expect(store.size()).toBe(0);
    expect(closed).toEqual([]);
  });
});
