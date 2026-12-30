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
import { queryMark } from "../../src/tools/full/research-cursor.js";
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
const MARK = queryMark("경제");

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

  it("100건씩: 줄어든 응답은 TRUNCATED이고, cursor는 기관마다 실제로 실린 행의 다음을 가리킨다", async () => {
    stubResearch();
    const { responses } = await collect({ keyword: "경제", page_size: 100 });
    const cut = responses.filter((r) => r.truncated !== undefined);
    expect(cut.length).toBeGreaterThan(0);
    const received: Record<string, number> = Object.fromEntries(ALL.map((org) => [org, 0]));
    for (const response of responses) {
      for (const org of ALL) received[org] += ((response[org] as { items: unknown[] }).items).length;
      const cursor = (response.next_args as Payload | undefined)?.cursor;
      if (cursor !== undefined) expect(cursor).toBe(`${ALL.map((org) => `${org}:${String(received[org])}/${String(ORGS[org].total)}`).join(",")};q=${MARK}`);
      expect(response.status).toBe(response.truncated !== undefined ? "TRUNCATED" : "OK");
      expect(JSON.stringify(response).length).toBeLessThanOrEqual(40_000);
    }
    // 이어받기는 쪽 번호가 아니라 cursor로 한다 (page+1은 줄어든 목록을 건너뛴다)
    expect(responses.every((r) => r.next_page_args === undefined)).toBe(true);
    expect((responses[0].next_args as Payload).page).toBeUndefined();
  });

  it("기관마다 위치가 따로라, 짧은 기관이 끝나면 남은 기관이 응답을 채운다 (1.1.15는 14번, 이제 9번 안)", async () => {
    stubResearch();
    const { responses } = await collect({ keyword: "경제", page_size: 100 });
    expect(responses.length).toBeLessThanOrEqual(9);
    // 예산정책처만 남은 뒤의 응답은 첫 응답(다섯 기관이 나눠 쓴 37건)보다 많이 싣는다
    const budgetOnly = responses.filter((r) => ALL.every((org) => org === "budget" || ((r[org] as { items: unknown[] }).items).length === 0));
    expect(budgetOnly.length).toBeGreaterThan(0);
    const first = ((responses[0].budget as { items: unknown[] }).items).length;
    expect(((budgetOnly[0].budget as { items: unknown[] }).items).length).toBeGreaterThan(first);
  });

  it("다 받은 기관은 행을 다시 받지 않고 건수만 확인하며, 그 기관의 total은 그대로 싣는다", async () => {
    stubResearch();
    const spy = vi.mocked(globalThis.fetch);
    const { payload } = await runner.run("research_data", { keyword: "경제", page_size: 50, cursor: "library:6/6,research:50/126,budget:50/486,publications:4/4,future:34/34" });
    const pages = spy.mock.calls.map((call) => new URL(String(call[0]))).map((url) => `${codeOf(url)} p${String(url.searchParams.get("pIndex"))}`);
    // 다 받은 세 기관은 1쪽(처음 받은 쪽이라 캐시에 있다)으로 건수만 보고, 읽는 중인 두 기관은 2쪽을 받는다
    expect(pages.sort()).toEqual([`${ORGS.budget.code} p2`, `${ORGS.future.code} p1`, `${ORGS.library.code} p1`, `${ORGS.publications.code} p1`, `${ORGS.research.code} p2`].sort());
    expect(payload.total).toBe(GRAND_TOTAL);
    expect(payload.library).toMatchObject({ total: 6, offset: 6, items: [] });
    expect(((payload.research as { items: { 제목: string }[] }).items)[0].제목.startsWith("research-51 ")).toBe(true);
  });

  it("쪽 경계가 아닌 위치도 그 행부터 받는다 (전체 건수 없이 손으로 적은 cursor)", async () => {
    stubResearch();
    const { payload } = await runner.run("research_data", { keyword: "경제", source: "budget", page_size: 20, cursor: "budget:37" });
    const titles = ((payload.budget as { items: { 제목: string }[] }).items).map((item) => item.제목.split(" ")[0]);
    expect(titles).toEqual(Array.from({ length: 20 }, (_, i) => `budget-${String(38 + i)}`));
    expect(payload.total).toBe(486);
    expect((payload.next_args as Payload).cursor).toBe(`budget:57/486;q=${MARK}`);
  });

  it("cursor와 page를 함께 주면 cursor를 쓰고 page는 무시했다고 알린다", async () => {
    stubResearch();
    const { payload } = await runner.run("research_data", { keyword: "경제", source: "future", page_size: 10, page: 3, cursor: "future:10/34" });
    expect(((payload.future as { items: { 제목: string }[] }).items)[0].제목.startsWith("future-11 ")).toBe(true);
    expect(payload.ignored_filters).toContain("page");
    expect((payload.next_args as Payload).page).toBeUndefined();
  });

  it("page로 넘기던 호출은 그대로 된다 (2쪽 25건씩 = 26번째부터)", async () => {
    stubResearch();
    const { payload } = await runner.run("research_data", { keyword: "경제", source: "research", page_size: 25, page: 2 });
    const titles = ((payload.research as { items: { 제목: string }[] }).items).map((item) => item.제목.split(" ")[0]);
    expect(titles).toEqual(Array.from({ length: 25 }, (_, i) => `research-${String(26 + i)}`));
    expect((payload.next_args as Payload).cursor).toBe(`research:50/126;q=${MARK}`);
  });

  it.each([
    ["형식이 아닌 값", "budget=37"],
    ["검색 대상에 없는 기관", "library:3/6"],
  ])("잘못된 cursor(%s)는 INVALID_PARAMETER다", async (_label, cursor) => {
    stubResearch();
    const { payload, isError } = await runner.run("research_data", { keyword: "경제", source: "budget", cursor });
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
  });

  /** 한 기관의 조회만 실패하게 한다 */
  function failing(org: Org): void {
    const real = vi.mocked(globalThis.fetch).getMockImplementation();
    vi.mocked(globalThis.fetch).mockImplementation(async (input, init) => {
      if (codeOf(new URL(String(input))) === ORGS[org].code) throw new Error("boom");
      return real!(input, init);
    });
  }

  it("한 기관이 실패하면 그 기관은 같은 위치로 cursor에 남아 다시 묻는다", async () => {
    stubResearch();
    failing("future");
    const { payload } = await runner.run("research_data", { keyword: "경제", page_size: 10 });
    expect(payload.status).toBe("INCOMPLETE");
    expect((payload.next_args as Payload).cursor).toBe(`library:6/6,research:10/126,budget:10/486,publications:4/4,future:0;q=${MARK}`);
  });

  it("실패한 기관만 남으면 next_args를 싣지 않고 retry_cursor를 준다 (실패가 이어져도 같은 요청을 되풀이하지 않는다)", async () => {
    stubResearch({ research: 3, budget: 3 });
    failing("future");
    const { payload } = await runner.run("research_data", { keyword: "경제", page_size: 10 });
    expect(payload.status).toBe("INCOMPLETE");
    expect(payload.next_args).toBeUndefined();
    expect(payload.retry_cursor).toBe(`library:6/6,research:3/3,budget:3/3,publications:4/4,future:0;q=${MARK}`);
  });

  it("체험 모드는 이어받을 수 없으므로 cursor를 싣지 않는다", async () => {
    stubResearch();
    const keyless = createToolRunner(testConfig({ profile: "full", apiKeys: { assemblyApiKey: "" } }));
    const { payload } = await keyless.run("research_data", { keyword: "경제" });
    expect(payload.next_args).toBeUndefined();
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

describe("계약 20 — cursor는 그 검색의 그 목록에서만 쓴다 (1.1.16 검토: 0행과 같은 cursor를 OK로 되풀이)", () => {
  const AI = { library: 3, research: 30, budget: 8, publications: 2, future: 2 };
  const ECONOMY_FIRST = "library:6/6,research:36/126,budget:36/486,publications:4/4,future:34/34";

  it("다른 검색어로 받은 cursor는 거절하고 다음 단계를 싣지 않는다", async () => {
    stubResearch();
    const first = (await runner.run("research_data", { keyword: "경제", page_size: 100 })).payload;
    stubResearch(AI);
    const { payload, isError } = await runner.run("research_data", { keyword: "인공지능", page_size: 100, cursor: (first.next_args as Payload).cursor });
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(String(payload.error)).toContain("다른 검색어");
    expect(payload.next_args).toBeUndefined();
  });

  it("지문 없는 cursor도 전체 건수가 지금과 다르면 거절한다 (보고서의 재현 입력)", async () => {
    stubResearch(AI);
    const { payload, isError } = await runner.run("research_data", { keyword: "인공지능", page_size: 100, cursor: ECONOMY_FIRST });
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(String(payload.error)).toContain("처음부터 다시");
    expect(payload.next_args).toBeUndefined();
  });

  it.each([
    ["줄었다 (26 → 25건): 빈 응답을 되풀이하지 않는다", 25],
    ["늘었다 (26 → 27건): 마지막 1건을 모른 채 끝내지 않는다", 27],
  ])("받는 도중 자료가 %s", async (_label, now) => {
    stubResearch({ budget: 26 });
    const first = (await runner.run("research_data", { keyword: "경제", source: "budget", page_size: 25 })).payload;
    expect((first.next_args as Payload).cursor).toBe(`budget:25/26;q=${MARK}`);
    vi.restoreAllMocks();
    stubResearch({ budget: now });
    const { payload, isError } = await runner.run("research_data", first.next_args as Payload);
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(payload.next_args).toBeUndefined();
  });

  it("다 받은 기관에 자료가 더해져도 알아챈다", async () => {
    stubResearch({ library: 7 });
    const { payload, isError } = await runner.run("research_data", { keyword: "경제", page_size: 50, cursor: `library:6/6,research:50/126,budget:50/486,publications:4/4,future:34/34;q=${MARK}` });
    expect(isError).toBe(true);
    expect(String(payload.error)).toContain("국회도서관");
  });

  it("자료가 그대로면 같은 cursor는 늘 같은 다음 행을 준다 (정상 이어받기는 그대로)", async () => {
    stubResearch();
    const { payload } = await runner.run("research_data", { keyword: "경제", page_size: 100, cursor: `${ECONOMY_FIRST};q=${MARK}` });
    expect(payload.status).toBe("TRUNCATED");
    expect(((payload.research as { items: { 제목: string }[] }).items)[0].제목.startsWith("research-37 ")).toBe(true);
    expect((payload.next_args as Payload).cursor).not.toBe(`${ECONOMY_FIRST};q=${MARK}`);
  });

  it("next_args를 따라가는 동안 cursor는 한 번도 되풀이되지 않는다", async () => {
    stubResearch();
    const { responses } = await collect({ keyword: "경제", page_size: 100 });
    const cursors = responses.map((r) => (r.next_args as Payload | undefined)?.cursor).filter((c) => c !== undefined);
    expect(new Set(cursors).size).toBe(cursors.length);
  });

  it("체험 모드에서 직접 준 위치는 표본 안에서 그만큼 건너뛴다 (앞 5건을 다시 주지 않는다)", async () => {
    // 체험 모드의 상위 API는 쪽 인자를 보지 않고 늘 앞 5건을 준다
    vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify({
      ALLNABOPBLM: [{ head: [{ list_total_count: 486 }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: Array.from({ length: 5 }, (_, i) => ({ MTR_TTL: `budget-${String(i + 1)}` })) }],
    })));
    const keyless = createToolRunner(testConfig({ profile: "full", apiKeys: { assemblyApiKey: "" } }));
    const { payload } = await keyless.run("research_data", { keyword: "경제", source: "budget", page_size: 5, cursor: "budget:2/486" });
    expect(((payload.budget as { items: { 제목: string }[] }).items).map((item) => item.제목)).toEqual(["budget-3", "budget-4", "budget-5"]);
    expect(payload.status).toBe("LIMITED");
    expect(payload.next_args).toBeUndefined();
  });
});

describe("연구자료: 원자료에 두 번 실린 같은 기록", () => {
  /** 입법조사처의 3·4번째 행이 같은 기록인 원자료 */
  function stubWithDuplicate(): void {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const code = codeOf(url);
      const size = Number(url.searchParams.get("pSize"));
      const start = (Number(url.searchParams.get("pIndex")) - 1) * size;
      const all = Array.from({ length: 6 }, (_, i) => {
        const n = i === 3 ? 3 : i + 1;
        return { MTR_DIV: "보고서", MTR_TTL: `자료 ${String(n)}`, WRT_DT: "2014-02-05", LINK_URL: `https://example.invalid/${String(n)}` };
      });
      const rows = code === ORGS.research.code ? all.slice(start, start + size) : [];
      if (rows.length === 0) return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "해당하는 데이터가 없습니다." } }));
      return new Response(JSON.stringify({ [code]: [{ head: [{ list_total_count: 6 }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: rows }] }));
    });
  }

  it("행은 그대로 싣고(total·cursor와 맞게) 같은 기록의 수를 duplicate_rows로 알린다", async () => {
    stubWithDuplicate();
    const { payload } = await runner.run("research_data", { keyword: "경제", source: "research", page_size: 5 });
    const section = payload.research as { items: unknown[]; total: number; duplicate_rows?: number };
    expect(section.items).toHaveLength(5);
    expect(section.total).toBe(6);
    expect(section.duplicate_rows).toBe(1);
    expect((payload.next_args as Payload).cursor).toBe(`research:5/6;q=${MARK}`);
  });

  it("중복이 없는 목록에는 표시하지 않는다", async () => {
    stubResearch();
    const { payload } = await runner.run("research_data", { keyword: "경제", page_size: 10 });
    for (const org of ALL) expect(payload[org]).not.toHaveProperty("duplicate_rows");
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
    // 목록이 남은 쪽은 TRUNCATED, 목록을 끝낸 마지막 쪽만 OK다 (1.1.16은 다 받은 마지막 쪽도 TRUNCATED였다)
    expect(statuses.slice(0, -1)).not.toContain("OK");
    expect(statuses.at(-1)).toBe("OK");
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
