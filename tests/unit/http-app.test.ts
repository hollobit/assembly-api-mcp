/**
 * HTTP 서버 전체 경로 — 실제 소켓으로 요청을 보내 경로 분기, 세션, 제한을 확인한다.
 */
import http from "node:http";
import { type AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type AppConfig, DEFAULT_HTTP_CONFIG } from "../../src/config.js";
import { createHttpApp, type HttpApp } from "../../src/server.js";
import { stubUpstream, testConfig } from "./helpers/upstream.js";

interface Reply {
  readonly status: number;
  readonly headers: http.IncomingHttpHeaders;
  readonly text: string;
  readonly json: () => Record<string, unknown>;
}

let server: http.Server | undefined;
let app: HttpApp | undefined;

async function start(overrides: Partial<AppConfig> = {}): Promise<void> {
  app = createHttpApp(testConfig(overrides));
  server = http.createServer(app.handle);
  await new Promise<void>((resolve) => server?.listen(0, "127.0.0.1", resolve));
}

afterEach(async () => {
  vi.restoreAllMocks();
  await app?.close();
  await new Promise<void>((resolve) => (server ? server.close(() => resolve()) : resolve()));
  server = undefined;
  app = undefined;
});

/** fetch는 업스트림 대역이 가로채므로 요청은 node:http로 보낸다 */
function send(path: string, options: http.RequestOptions = {}, body?: string): Promise<Reply> {
  const { port } = server?.address() as AddressInfo;
  return new Promise((resolve, reject) => {
    const req = http.request({ host: "127.0.0.1", port, path, agent: false, ...options }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve({ status: res.statusCode ?? 0, headers: res.headers, text, json: () => JSON.parse(text) as Record<string, unknown> });
      });
    });
    req.on("error", reject);
    req.end(body);
  });
}

const INIT = JSON.stringify({
  jsonrpc: "2.0", id: 1, method: "initialize",
  params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "test", version: "0" } },
});
const MCP_HEADERS = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };

function initialize(headers: Record<string, string> = {}): Promise<Reply> {
  return send("/mcp", { method: "POST", headers: { ...MCP_HEADERS, ...headers } }, INIT);
}

/** 스트림(SSE) 또는 JSON 응답에서 JSON-RPC 메시지를 꺼낸다 */
function rpc(reply: Reply): Record<string, unknown> {
  const line = reply.text.split("\n").find((l) => l.startsWith("data: "));
  return JSON.parse(line ? line.slice(6) : reply.text) as Record<string, unknown>;
}

describe("HTTP 서버 경로", () => {
  it("/health는 버전과 세션 수를 알려 준다", async () => {
    await start();
    const reply = await send("/health");
    expect(reply.status).toBe(200);
    expect(reply.json()).toMatchObject({ status: "ok", sessions: 0 });
    expect(String(reply.json().version)).toMatch(/^\d+\.\d+\.\d+$/);
  });

  it("/는 설정 안내 페이지, 모르는 경로는 404", async () => {
    await start();
    const landing = await send("/");
    expect(landing.status).toBe(200);
    expect(landing.headers["content-type"]).toContain("text/html");
    expect((await send("/nope")).status).toBe(404);
    expect((await send("/api/nope")).status).toBe(404);
  });

  it("REST 경로는 도구 응답을 돌려준다", async () => {
    stubUpstream({ nwvrqwxyaytdsfvhu: [{ HG_NM: "홍길동", POLY_NM: "무소속" }] });
    await start();
    const reply = await send(`/api/members?name=${encodeURIComponent("홍길동")}`);
    expect(reply.status).toBe(200);
    expect(reply.json()).toMatchObject({ success: true });
  });
});

describe("MCP 세션", () => {
  it("초기화하면 세션이 생기고, 그 세션 ID로 도구 목록을 받는다", async () => {
    await start();
    const init = await initialize();
    expect(init.status).toBe(200);
    const sessionId = String(init.headers["mcp-session-id"]);
    expect(rpc(init)).toMatchObject({ result: { serverInfo: { name: "assembly-api-mcp" } } });
    expect(app?.sessionCount()).toBe(1);

    const list = await send(
      "/mcp",
      { method: "POST", headers: { ...MCP_HEADERS, "mcp-session-id": sessionId } },
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    );
    const tools = (rpc(list).result as { tools: { name: string }[] }).tools.map((tool) => tool.name);
    expect(tools).toHaveLength(6);
    expect(tools).toContain("assembly_bill");
  });

  it("?profile=full이면 도구 11개", async () => {
    await start();
    const init = await send("/mcp?profile=full", { method: "POST", headers: MCP_HEADERS }, INIT);
    const list = await send(
      "/mcp",
      { method: "POST", headers: { ...MCP_HEADERS, "mcp-session-id": String(init.headers["mcp-session-id"]) } },
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    );
    expect((rpc(list).result as { tools: unknown[] }).tools).toHaveLength(11);
  });

  it("모르는 세션 ID는 404, 세션 ID 없는 GET은 400", async () => {
    await start();
    const unknown = await send("/mcp", { method: "POST", headers: { ...MCP_HEADERS, "mcp-session-id": "nope" } }, INIT);
    expect(unknown.status).toBe(404);
    expect((await send("/mcp", { method: "GET", headers: MCP_HEADERS })).status).toBe(400);
  });

  it("한 주소의 세션 수가 상한을 넘으면 오래된 세션을 닫는다", async () => {
    await start({ http: { ...DEFAULT_HTTP_CONFIG, maxSessionsPerIp: 2 } });
    const first = String((await initialize()).headers["mcp-session-id"]);
    await initialize();
    await initialize();
    expect(app?.sessionCount()).toBe(2);

    const reused = await send(
      "/mcp",
      { method: "POST", headers: { ...MCP_HEADERS, "mcp-session-id": first } },
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
    );
    expect(reused.status).toBe(404);
  });

  it("서버 키를 빌려 쓰는 접속에는 한도 공유를 안내하고, 자기 키를 보내면 안내하지 않는다", async () => {
    await start();
    const shared = rpc(await initialize()).result as { instructions: string };
    expect(shared.instructions).toContain("공용 키");
    const own = rpc(await initialize({ apikey: "my-own-key" })).result as { instructions: string };
    expect(own.instructions).not.toContain("공용 키");
  });
});

describe("브라우저 클라이언트 (CORS)", () => {
  it("사전 요청에 204와 허용 헤더로 답하고 요청 수로 세지 않는다", async () => {
    await start({ http: { ...DEFAULT_HTTP_CONFIG, requestsPerMinute: 1 } });
    for (let i = 0; i < 3; i += 1) {
      const reply = await send("/mcp", { method: "OPTIONS", headers: { origin: "https://example.com", "access-control-request-method": "POST" } });
      expect(reply.status).toBe(204);
      expect(reply.headers["access-control-allow-origin"]).toBe("*");
      expect(String(reply.headers["access-control-allow-headers"])).toContain("Mcp-Session-Id");
    }
    expect(app?.sessionCount()).toBe(0);
  });

  it("초기화 응답과 오류 응답에도 CORS 헤더가 붙고 세션 ID를 읽을 수 있다", async () => {
    await start({ http: { ...DEFAULT_HTTP_CONFIG, requestsPerMinute: 1 } });
    const ok = await initialize();
    expect(ok.headers["access-control-allow-origin"]).toBe("*");
    expect(String(ok.headers["access-control-expose-headers"])).toContain("Mcp-Session-Id");
    const limited = await initialize();
    expect(limited.status).toBe(429);
    expect(limited.headers["access-control-allow-origin"]).toBe("*");
  });
});

describe("MCP 요청 본문", () => {
  it("JSON이 아니면 400, 너무 크면 413", async () => {
    await start();
    expect((await send("/mcp", { method: "POST", headers: MCP_HEADERS }, "{아님")).status).toBe(400);
    const huge = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { pad: "x".repeat(1_100_000) } });
    expect((await send("/mcp", { method: "POST", headers: MCP_HEADERS }, huge)).status).toBe(413);
    expect(app?.sessionCount()).toBe(0);
  });

  it("초기화가 아닌 요청은 세션 자리를 차지하지 않는다", async () => {
    await start();
    await send("/mcp", { method: "POST", headers: MCP_HEADERS }, JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }));
    expect(app?.sessionCount()).toBe(0);
  });

  it("동시에 여러 접속이 와도 주소당 세션 상한을 넘지 않는다", async () => {
    await start({ http: { ...DEFAULT_HTTP_CONFIG, maxSessionsPerIp: 2 } });
    await Promise.all(Array.from({ length: 8 }, () => initialize()));
    expect(app?.sessionCount()).toBeLessThanOrEqual(2);
  });

  it("묶음은 메시지 수만큼 요청으로 세고, 너무 큰 묶음은 거절한다", async () => {
    await start({ http: { ...DEFAULT_HTTP_CONFIG, requestsPerMinute: 5 } });
    const sessionId = String((await initialize()).headers["mcp-session-id"]);
    const batch = (count: number): string =>
      JSON.stringify(Array.from({ length: count }, (_, i) => ({ jsonrpc: "2.0", id: i + 10, method: "tools/list" })));
    const post = (body: string): Promise<Reply> =>
      send("/mcp", { method: "POST", headers: { ...MCP_HEADERS, "mcp-session-id": sessionId } }, body);

    expect((await post(batch(21))).status).toBe(400);
    // 여기까지 요청 2건. 5개짜리 묶음은 5건으로 세어 한도(5)를 넘는다.
    const limited = await post(batch(5));
    expect(limited.status).toBe(429);
    expect(limited.json()).toMatchObject({ status: "RATE_LIMITED" });
  });
});

describe("주소별 요청 수 제한", () => {
  it("한도를 넘으면 429와 Retry-After를 돌려주고, /health는 세지 않는다", async () => {
    stubUpstream();
    await start({ http: { ...DEFAULT_HTTP_CONFIG, requestsPerMinute: 2 } });
    for (let i = 0; i < 5; i++) expect((await send("/health")).status).toBe(200);
    expect((await send("/api/members?name=a")).status).toBe(200);
    expect((await send("/openapi.json")).status).toBe(200);

    const limited = await send("/api/members?name=a");
    expect(limited.status).toBe(429);
    expect(Number(limited.headers["retry-after"])).toBeGreaterThan(0);
    expect(limited.json()).toMatchObject({ success: false, status: "RATE_LIMITED" });
    expect((await initialize()).status).toBe(429);
  });

  it("프록시를 믿으면 전달된 주소별로 따로 센다", async () => {
    stubUpstream();
    await start({ http: { ...DEFAULT_HTTP_CONFIG, requestsPerMinute: 1, trustProxy: "fly" } });
    const from = (ip: string): Promise<Reply> => send("/api/members?name=a", { headers: { "fly-client-ip": ip } });
    expect((await from("1.1.1.1")).status).toBe(200);
    expect((await from("1.1.1.1")).status).toBe(429);
    expect((await from("2.2.2.2")).status).toBe(200);
  });

  it("프록시를 믿지 않으면 헤더로 제한을 피할 수 없다", async () => {
    stubUpstream();
    await start({ http: { ...DEFAULT_HTTP_CONFIG, requestsPerMinute: 1 } });
    const from = (ip: string): Promise<Reply> => send("/api/members?name=a", { headers: { "x-forwarded-for": ip } });
    expect((await from("1.1.1.1")).status).toBe(200);
    expect((await from("2.2.2.2")).status).toBe(429);
  });
});
