import http from "node:http";
import { type AddressInfo } from "node:net";
import { gunzipSync } from "node:zlib";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";
import { type AppConfig } from "../../src/config.js";
import { handleRestRequest } from "../../src/openapi/router.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

interface HttpResult {
  readonly status: number;
  readonly headers: http.IncomingHttpHeaders;
  readonly raw: Buffer;
  readonly body: Record<string, unknown>;
}

let server: http.Server;
let config: AppConfig;

beforeEach(async () => {
  config = testConfig();
  server = http.createServer((req, res) => {
    void handleRestRequest(req, res, config).then((handled) => {
      if (!handled) res.writeHead(418).end();
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
});

afterEach(async () => {
  vi.restoreAllMocks();
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

/** fetch는 업스트림 대역으로 바꿔 두므로 요청은 node:http로 보낸다 */
function request(path: string, options: http.RequestOptions = {}): Promise<HttpResult> {
  const { port } = server.address() as AddressInfo;
  return new Promise((resolve, reject) => {
    http.request({ host: "127.0.0.1", port, path, agent: false, ...options }, (res) => {
      const chunks: Buffer[] = [];
      res.on("data", (chunk: Buffer) => chunks.push(chunk));
      res.on("end", () => {
        const raw = Buffer.concat(chunks);
        const text = (res.headers["content-encoding"] === "gzip" ? gunzipSync(raw) : raw).toString("utf8");
        resolve({
          status: res.statusCode ?? 0, headers: res.headers, raw,
          body: text ? (JSON.parse(text) as Record<string, unknown>) : {},
        });
      });
    }).on("error", reject).end();
  });
}

const MEMBER_API = "nwvrqwxyaytdsfvhu";
const members = [{ HG_NM: "가의원", MONA_CD: "A" }, { HG_NM: "나의원", MONA_CD: "B" }];

describe("handleRestRequest — 성공", () => {
  it("200과 {success, data: 봉투}를 돌려주고 공유 캐시를 허용한다", async () => {
    const urls = stubUpstream({ [MEMBER_API]: { totalCount: 45, rows: members } });
    const res = await request("/api/members?party=%EA%B5%AD%ED%9E%98&page_size=2");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: "OK", total: 45, returned: 2 } });
    expect(res.headers["cache-control"]).toBe("public, max-age=3600");
    expect(res.headers["access-control-allow-origin"]).toBe("*");
    expect(urls[0].searchParams.get("POLY_NM")).toBe("국민의힘");
    expect(urls[0].searchParams.get("pSize")).toBe("2");
  });

  it("없는 결과는 404가 아니라 200과 NOT_FOUND다", async () => {
    stubUpstream();
    const res = await request("/api/members?name=x");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ success: true, data: { status: "NOT_FOUND" } });
  });

  it("한글 경로 인자를 풀어 도구에 넘긴다", async () => {
    const urls = stubUpstream();
    await request(`/api/legislators/${encodeURIComponent("박주민")}/analysis`);
    expect(urls[0].searchParams.get("HG_NM")).toBe("박주민");
  });

  it("query 경로는 나머지 인자를 업스트림에 전달한다", async () => {
    const urls = stubUpstream({ PTTCNTMAIN: [{ RCP_CNT: 1 }] });
    const res = await request(`/api/query/PTTCNTMAIN?ERACO=${encodeURIComponent("제22대")}`);
    expect(res.body).toMatchObject({ success: true, data: { api: "PTTCNTMAIN", total: 1 } });
    expect(codeOf(urls[0])).toBe("PTTCNTMAIN");
    expect(urls[0].searchParams.get("ERACO")).toBe("제22대");
  });

  it("gzip을 받는 요청에는 압축해 보낸다", async () => {
    const res = await request("/openapi.json", { headers: { "accept-encoding": "gzip" } });
    expect(res.headers["content-encoding"]).toBe("gzip");
    expect(res.raw.length).toBeLessThan(JSON.stringify(res.body).length);
    expect(res.body.openapi).toBe("3.1.0");
  });
});

describe("handleRestRequest — 인증키", () => {
  it.each([
    ["apikey 헤더", "/api/members", { apikey: "USER" }],
    ["x-api-key 헤더", "/api/members", { "x-api-key": "USER" }],
    ["Bearer 헤더", "/api/members", { authorization: "Bearer USER" }],
    ["key 쿼리", "/api/members?key=USER", {}],
  ])("%s의 키로 호출하고 공유 캐시에 남기지 않는다", async (_label, path, headers) => {
    const urls = stubUpstream({ [MEMBER_API]: members });
    const res = await request(path, { headers });
    expect(res.headers["cache-control"]).toContain("private");
    expect(res.headers["cache-control"]).toContain("no-store");
    expect(urls[0].searchParams.getAll("KEY")).toEqual(["USER"]);
    expect(urls[0].searchParams.has("key")).toBe(false);
    expect(JSON.stringify(res.body)).not.toContain("USER");
  });

  it("키가 없으면 체험 모드로 응답한다", async () => {
    config = testConfig({ apiKeys: { assemblyApiKey: "" } });
    const urls = stubUpstream({ [MEMBER_API]: { totalCount: 300, rows: members } });
    const res = await request("/api/members");
    expect(urls[0].searchParams.has("KEY")).toBe(false);
    expect(res.body).toMatchObject({ data: { status: "LIMITED", notice: expect.stringContaining("체험 모드") } });
  });
});

describe("handleRestRequest — 오류", () => {
  it("Full 전용 경로는 lite에서 403, profile=full이면 통과한다", async () => {
    const urls = stubUpstream();
    const denied = await request("/api/petitions");
    expect(denied.status).toBe(403);
    expect(denied.body).toMatchObject({ success: false, error: expect.stringContaining("profile=full") });
    expect(urls).toHaveLength(0);
    expect((await request("/api/petitions?profile=full")).status).toBe(200);
  });

  it("없는 경로는 404다", async () => {
    const res = await request("/api/nope");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it("GET이 아니면 405, OPTIONS는 204다", async () => {
    expect((await request("/api/members", { method: "POST" })).status).toBe(405);
    const preflight = await request("/api/members", { method: "OPTIONS" });
    expect(preflight.status).toBe(204);
    expect(preflight.headers["access-control-allow-headers"]).toContain("apikey");
  });

  it("필수 인자가 빠지면 400이고 업스트림을 부르지 않는다", async () => {
    const urls = stubUpstream();
    const res = await request("/api/query/PTTCNTMAIN");
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, status: "MISSING_PARAMETER", error: expect.stringContaining("ERACO") });
    expect(res.headers["cache-control"]).toBe("no-cache");
    expect(urls).toHaveLength(0);
  });

  it("형식이 틀린 인자는 400이다", async () => {
    const res = await request("/api/members?page=abc");
    expect(res.status).toBe(400);
    expect(res.body.status).toBe("INVALID_PARAMETER");
  });

  it("업스트림에 닿지 못하면 502다", async () => {
    stubUpstream({ [MEMBER_API]: new Error("ECONNREFUSED") });
    const res = await request("/api/members");
    expect(res.status).toBe(502);
    expect(res.body).toMatchObject({ success: false, status: "NETWORK_ERROR" });
  });

  it("업스트림이 5xx로 답하면 502다", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 503, statusText: "Service Unavailable" }));
    const res = await request("/api/members");
    expect(res.status).toBe(502);
    expect(res.body.status).toBe("UPSTREAM_ERROR");
  });

  it("퍼센트 인코딩이 깨진 경로는 서버 오류가 아니라 400이다", async () => {
    stubUpstream();
    expect((await request("/api/legislators/%ZZ/analysis")).status).toBe(400);
  });

  it("/api가 아닌 경로는 처리하지 않고 넘긴다", async () => {
    expect((await request("/mcp")).status).toBe(418);
  });
});
