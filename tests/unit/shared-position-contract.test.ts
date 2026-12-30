/**
 * 계약 18 — 여러 목록이 한 쪽 위치를 함께 쓰는 응답 (1.1.14 검토의 재현)
 *
 * 연구자료 '경제'를 100건씩 받으면 656행 중 338행만 왔다. 기관별 목록이 따로 줄어든 채(조사처 50, 예산처 25)
 * 다음 쪽이 101번째로 넘어갔고, 다섯 응답 모두 OK였다. 총수도 쪽마다 줄었다(656 → 646 → 612 → 486).
 *
 * 계약 19 — 진행 중인 요청을 함께 쓰는 범위는 끝난 결과를 함께 쓰는 범위(캐시)와 같다
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiClient, type ApiClient } from "../../src/api/client.js";
import { createCache, resetSharedCaches } from "../../src/api/cache.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { collectAgendaMeetings } from "../../src/tools/lite/meeting-agenda.js";
import { meetingPeriod } from "../../src/tools/lite/session-meeting.js";
import { createFakeApi, type Params } from "./helpers/fake-api.js";
import { codeOf, testConfig } from "./helpers/upstream.js";

type Payload = Record<string, unknown>;

/** '경제' 검색의 기관별 총수와, 제목 길이(예산정책처가 가장 길다) */
const ORGS = {
  library: { code: "ALLNANETPBLM", total: 6, pad: 40 },
  research: { code: "ALLNARSPBLM", total: 126, pad: 130 },
  budget: { code: "ALLNABOPBLM", total: 486, pad: 330 },
  publications: { code: "ALLNASPBLM", total: 4, pad: 40 },
  future: { code: "ALLNAFIPBLM", total: 34, pad: 60 },
} as const;
type Org = keyof typeof ORGS;
const ALL = Object.keys(ORGS) as readonly Org[];
const GRAND_TOTAL = 656;

function stubResearch(totals: Partial<Record<Org, number>> = {}): { count: () => number } {
  let count = 0;
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    count += 1;
    const url = new URL(String(input));
    const code = codeOf(url);
    const org = ALL.find((key) => ORGS[key].code === code);
    if (!org) throw new Error(`unexpected ${code}`);
    const total = totals[org] ?? ORGS[org].total;
    const size = Number(url.searchParams.get("pSize"));
    const start = (Number(url.searchParams.get("pIndex")) - 1) * size;
    const rows = Array.from({ length: Math.max(0, Math.min(size, total - start)) }, (_, i) => ({
      MTR_DIV: "보고서", MTR_TTL: `${org}-${String(start + i + 1)} ${"경제".repeat(ORGS[org].pad / 2)}`, WRT_DT: "2026-01-01", LINK_URL: `https://example.invalid/${org}/${String(start + i + 1)}`,
    }));
    // 끝난 기관의 뒤쪽은 행도 총수도 없이 온다
    if (rows.length === 0) return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "해당하는 데이터가 없습니다." } }));
    return new Response(JSON.stringify({ [code]: [{ head: [{ list_total_count: total }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: rows }] }));
  });
  return { count: () => count };
}

afterEach(() => {
  vi.restoreAllMocks();
  resetSharedCaches();
});

const runner = createToolRunner(testConfig({ profile: "full" }));

interface Collected {
  readonly rows: Readonly<Record<string, readonly string[]>>;
  readonly responses: readonly Payload[];
}

/** next_args만 따라 끝까지 받는다. */
async function collect(args: Payload): Promise<Collected> {
  const rows: Record<string, string[]> = {};
  const responses: Payload[] = [];
  for (let next: Payload | undefined = args; next && responses.length < 200;) {
    const { payload } = await runner.run("research_data", next);
    responses.push(payload);
    for (const org of ALL) {
      const section = payload[org] as { items?: readonly { 제목: string }[] } | undefined;
      (rows[org] ??= []).push(...(section?.items ?? []).map((item) => item.제목.split(" ")[0]));
    }
    next = payload.next_args as Payload | undefined;
  }
  return { rows, responses };
}

const sequence = (org: Org, total: number = ORGS[org].total): string[] => Array.from({ length: total }, (_, i) => `${org}-${String(i + 1)}`);

describe("계약 18 — 연구자료: 기관별 목록이 줄어도 같은 위치에서 이어 받는다", () => {
  const cases: readonly (readonly [string, Payload, readonly Org[]])[] = [
    ["기본 100건씩", { page_size: 100 }, ALL],
    ["기본 25건씩", { page_size: 25 }, ALL],
    ["all 97건씩", { source: "all", page_size: 97 }, ALL],
    ["all_integrated 99건씩", { source: "all_integrated", page_size: 99 }, ALL],
    ["all 50건씩", { source: "all", page_size: 50 }, ALL],
    ["budget 100건씩", { source: "budget", page_size: 100 }, ["budget"]],
    ["research 100건씩", { source: "research", page_size: 100 }, ["research"]],
    ["future 100건씩", { source: "future", page_size: 100 }, ["future"]],
    ["기본 크기", {}, ALL],
  ];

  it.each(cases)("%s: 모든 기관의 모든 행을 순서대로 한 번씩 받는다", async (_label, args, orgs) => {
    stubResearch();
    const { rows, responses } = await collect({ keyword: "경제", ...args });
    for (const org of orgs) expect(rows[org], org).toEqual(sequence(org));
    expect(responses.at(-1)?.next_args, "마지막 응답에 다음 단계가 남았다").toBeUndefined();
  });

  it("100건씩: 줄어든 응답은 TRUNCATED이고, 기관마다 같은 건수까지만 남긴다", async () => {
    stubResearch();
    const { responses } = await collect({ keyword: "경제", page_size: 100 });
    const cut = responses.filter((r) => r.truncated !== undefined);
    expect(cut.length).toBeGreaterThan(0);
    for (const response of cut) {
      expect(response.status).toBe("TRUNCATED");
      const lengths = ALL.map((org) => ((response[org] as { items: unknown[] }).items).length);
      const longest = Math.max(...lengths);
      // 남긴 건수보다 짧은 목록은 그 기관의 자료가 끝난 것이다
      const page = Number((response.next_page_args as Payload).page);
      const size = Number((response.next_page_args as Payload).page_size);
      expect((page - 1) * size, "다음 쪽이 가장 길게 남긴 목록의 다음 행이 아니다").toBe(responseStart(response, responses) + longest);
    }
    expect(responses.filter((r) => r.truncated === undefined).every((r) => r.status === "OK")).toBe(true);
  });

  it("줄어든 쪽은 길이 제한을 넘지 않고, 절반으로 자를 때보다 많이 담는다", async () => {
    stubResearch();
    const { responses } = await collect({ keyword: "경제", source: "budget", page_size: 100 });
    expect(JSON.stringify(responses[0]).length).toBeLessThanOrEqual(40_000);
    expect((responses[0].budget as { items: unknown[] }).items.length).toBeGreaterThan(50);
    // 1.1.14는 100 → 50 → 25로 잘랐고 10쪽이 필요했다
    expect(responses.length).toBeLessThan(10);
  });

  it("total은 어느 쪽에서든 1쪽과 같다 (끝난 기관을 0으로 세지 않는다)", async () => {
    stubResearch();
    const { responses } = await collect({ keyword: "경제", page_size: 25 });
    expect(responses).toHaveLength(20);
    expect(responses.map((r) => r.total)).toEqual(Array.from({ length: 20 }, () => GRAND_TOTAL));
    expect((responses[19].library as Payload).total).toBe(6);
  });

  it("2쪽에서 끝나는 검색도 마지막 쪽 total이 받은 행 수와 맞는다 ('인공지능' 45행)", async () => {
    const totals = { library: 3, research: 30, budget: 8, publications: 2, future: 2 };
    stubResearch(totals);
    const { rows, responses } = await collect({ keyword: "인공지능", page_size: 25 });
    expect(responses.map((r) => r.total)).toEqual([45, 45]);
    expect(Object.values(rows).flat()).toHaveLength(45);
  });

  it("2쪽부터 요청해도 total은 전체다", async () => {
    stubResearch();
    const { payload } = await runner.run("research_data", { keyword: "경제", page_size: 25, page: 7 });
    expect(payload.total).toBe(GRAND_TOTAL);
  });
});

/** 응답이 시작한 행 위치: 앞선 응답들이 예산정책처(가장 긴 목록)에서 남긴 건수의 합 */
function responseStart(response: Payload, all: readonly Payload[]): number {
  return all.slice(0, all.indexOf(response)).reduce((sum, r) => sum + (r.budget as { items: unknown[] }).items.length, 0);
}

describe("계약 18 — 회의 상세: 의안·안건·부록이 줄어도 같은 위치에서 이어 받는다", () => {
  it("긴 의안 목록을 100건씩 요청해도 next_args만 따라 318건을 순서대로 받는다", async () => {
    const totals: Readonly<Record<string, number>> = { VCONFBILLLIST: 318, VCONFBLLLIST: 140, VCONFATTAPPENDIXLIST: 0 };
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const code = codeOf(url);
      if (code === "VCONFDETAIL") {
        return new Response(JSON.stringify({ [code]: [{ head: [{ list_total_count: 1 }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: [{ CONF_ID: "N053823", ERACO: "제22대", CONF_DT: "2025-11-20" }] }] }));
      }
      const total = totals[code] ?? 0;
      const size = Number(url.searchParams.get("pSize"));
      const start = (Number(url.searchParams.get("pIndex")) - 1) * size;
      const rows = Array.from({ length: Math.max(0, Math.min(size, total - start)) }, (_, i) => ({
        BILL_ID: `PRC_${String(start + i + 1)}`, BILL_NM: `${code}-${String(start + i + 1)} ${LONG_NAME}`, BLL_NM: `${code}-${String(start + i + 1)} ${LONG_NAME}`, LINK_URL: "https://example.invalid/b",
      }));
      if (rows.length === 0) return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "없음" } }));
      return new Response(JSON.stringify({ [code]: [{ head: [{ list_total_count: total }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: rows }] }));
    });
    const bills: string[] = [];
    const agenda: string[] = [];
    const statuses: string[] = [];
    let cutNotice = "";
    for (let next: Payload | undefined = { type: "meeting", conf_id: "N053823", page_size: 100 }, steps = 0; next && steps < 100; steps += 1) {
      const { payload } = await runner.run("assembly_session", next);
      statuses.push(String(payload.status));
      if (payload.truncated !== undefined) cutNotice = String(payload.notice);
      bills.push(...(payload.bills as { 의안ID: string }[]).map((b) => b.의안ID));
      agenda.push(...(payload.agenda as string[]).map((name) => name.split(" ")[0]));
      next = payload.next_args as Payload | undefined;
    }
    expect(bills).toEqual(Array.from({ length: 318 }, (_, i) => `PRC_${String(i + 1)}`));
    expect(agenda).toEqual(Array.from({ length: 140 }, (_, i) => `VCONFBLLLIST-${String(i + 1)}`));
    expect(statuses).not.toContain("OK");
    // 줄기 전의 위치를 가리키는 "다음 쪽: page=2, page_size=100" 안내가 남으면 안 된다
    expect(cutNotice).toContain("next_args");
    expect(cutNotice).not.toContain("page_size=100");
  });
});

describe("계약 19 — 진행 중인 요청은 캐시를 함께 쓰는 범위에서 합친다", () => {
  const body = JSON.stringify({ X: [{ head: [{ list_total_count: 1 }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: [{ A: 1 }] }] });
  const httpConfig = (key: string) => testConfig({ cache: { enabled: true, ttlStatic: 3600, ttlDynamic: 3600 }, apiKeys: { assemblyApiKey: key } });

  it("HTTP 서버의 서로 다른 접속(클라이언트)이 같은 요청을 동시에 보내면 상위 API를 한 번만 부른다", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(body));
    const [first, second] = [createApiClient(httpConfig("k")), createApiClient(httpConfig("k"))];
    const results = await Promise.all([first.fetchOpenAssembly("X", { A: 1 }), second.fetchOpenAssembly("X", { A: 1 })]);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(results.map((r) => r.totalCount)).toEqual([1, 1]);
  });

  it("인증키가 다른 접속끼리는 합치지 않는다 (다른 접속의 키 문제로 실패한 요청을 넘겨받지 않는다)", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => (
      String(input).includes("KEY=bad")
        ? new Response(JSON.stringify({ RESULT: { CODE: "ERROR-290", MESSAGE: "인증키가 유효하지 않습니다." } }))
        : new Response(body)
    ));
    const results = await Promise.allSettled([
      createApiClient(httpConfig("bad")).fetchOpenAssembly("X", { A: 1 }),
      createApiClient(httpConfig("good")).fetchOpenAssembly("X", { A: 1 }),
    ]);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(results.map((r) => r.status)).toEqual(["rejected", "fulfilled"]);
  });

  it("회의 수집도 인증키가 다른 접속끼리는 합치지 않는다", async () => {
    const stubs = { [AGENDA]: (p: Params) => (String(p.CONF_DATE) === "2023" ? [{ CONF_ID: "N1", CONF_DATE: "2023-03-02", TITLE: "제1차", CMIT_NM: "법제사법위원회", SUB_NAME: "안건" }] : []) };
    const cache = createCache({ enabled: true, ttlStatic: 3600, ttlDynamic: 3600 });
    const sessions = [createFakeApi(stubs), createFakeApi(stubs)];
    const apis = sessions.map((fake, i) => ({ ...fake.api, cache, keyless: false, credentialScope: `key${String(i)}` }) as unknown as ApiClient);
    const params = { meeting_type: "위원회", date_from: "2023" };
    await Promise.all(apis.map((api) => collectAgendaMeetings(api, params, meetingPeriod(params))));
    expect(sessions[0].calls.length).toBeGreaterThan(0);
    expect(sessions[1].calls.length).toBe(sessions[0].calls.length);
  });

  it("인증 범위가 다르면(키 있음·체험 모드) 합치지 않는다", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(body));
    await Promise.all([createApiClient(httpConfig("k")).fetchOpenAssembly("X", { A: 1 }), createApiClient(httpConfig("")).fetchOpenAssembly("X", { A: 1 })]);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("stdio는 클라이언트마다 캐시가 따로이므로 합치지 않는다", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(body));
    const stdio = { ...httpConfig("k"), server: { transport: "stdio" as const, port: 0, logLevel: "info" as const } };
    await Promise.all([createApiClient(stdio).fetchOpenAssembly("X", { A: 1 }), createApiClient(stdio).fetchOpenAssembly("X", { A: 1 })]);
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("회의 수집도 캐시를 함께 쓰는 서로 다른 클라이언트 사이에서 한 번만 한다", async () => {
    const stubs = { [AGENDA]: (p: Params) => (String(p.CONF_DATE) === "2023" ? [{ CONF_ID: "N1", CONF_DATE: "2023-03-02", TITLE: "제1차", CMIT_NM: "법제사법위원회", SUB_NAME: "안건" }] : []) };
    const cache = createCache({ enabled: true, ttlStatic: 3600, ttlDynamic: 3600 });
    const sessions = [createFakeApi(stubs), createFakeApi(stubs)];
    const apis = sessions.map((fake) => ({ ...fake.api, cache, keyless: false }) as unknown as ApiClient);
    const params = { meeting_type: "위원회", date_from: "2023" };
    const period = meetingPeriod(params);
    const alone = createFakeApi(stubs);
    await collectAgendaMeetings({ ...alone.api, cache: createCache({ enabled: true, ttlStatic: 3600, ttlDynamic: 3600 }), keyless: false } as unknown as ApiClient, params, period);
    await Promise.all(apis.map((api) => collectAgendaMeetings(api, params, period)));
    expect(sessions[0].calls.length + sessions[1].calls.length).toBe(alone.calls.length);
  });
});

const AGENDA = "ncwgseseafwbuheph";
const LONG_NAME = "조세특례제한법 일부개정법률안".repeat(25);
