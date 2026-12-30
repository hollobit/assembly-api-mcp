/**
 * 계약 21 — 이어 받는 값은 "같은 목록"에서만 통한다 (1.1.17 검토의 재현)
 *
 *   - 연구자료: 기관 장애 뒤의 cursor가 그 기관의 전체 건수를 잃어, 복구된 뒤 자료 수가 달라져도 그대로 이어 받았다
 *     (27행을 받았는데 고유 자료는 26개). 예산정책처만 받던 cursor를 전체 검색에 넘겨도 받아들였다.
 *   - 회의 목록: 쪽을 넘기는 사이 목록이 새로 수집되면 총수가 같아도 앞쪽 회의가 다시 나오고 새 회의가 빠졌다.
 *   - 의안 상세: 대안반영폐기된 원안에 표결·요약만 고르면 원안의 의원별 표결을 권했다.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { type ApiClient } from "../../src/api/client.js";
import { createCache, resetSharedCaches } from "../../src/api/cache.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { queryMark } from "../../src/tools/full/research-cursor.js";
import { handleMeeting } from "../../src/tools/lite/session-meeting.js";
import { wrapSuccess } from "../../src/tools/shared/envelope.js";
import { hintsFor } from "../../src/tools/shared/hints.js";
import { withNextStep } from "../../src/tools/shared/next-step.js";
import { codeOf, testConfig } from "./helpers/upstream.js";

type Payload = Record<string, unknown>;
const MARK = queryMark("경제");
const BUDGET = "ALLNABOPBLM";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
  resetSharedCaches();
});

const runner = createToolRunner(testConfig({ profile: "full" }));

describe("계약 21 — 연구자료: 실패한 기관도 직전 총수를 지닌 채 이어 받는다", () => {
  /** 예산정책처는 총 budgetTotal건(끝에서부터 번호가 맞도록), 다른 기관은 3건. failing이면 예산정책처만 오류 */
  function stub(state: { budgetTotal: number; failing: boolean }): void {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const code = codeOf(url);
      const budget = code === BUDGET;
      if (budget && state.failing) return new Response(JSON.stringify({ RESULT: { CODE: "ERROR-337", MESSAGE: "limit" } }));
      const size = Number(url.searchParams.get("pSize"));
      const start = (Number(url.searchParams.get("pIndex")) - 1) * size;
      const total = budget ? state.budgetTotal : 3;
      const all = Array.from({ length: total }, (_, i) => ({ MTR_TTL: `경제${String(i + 1 + (budget ? 26 - total : 0))}`, LINK_URL: `https://example.invalid/${code}/${String(i)}` }));
      const rows = all.slice(start, start + size);
      if (rows.length === 0) return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "empty" } }));
      return new Response(JSON.stringify({ [code]: [{ head: [{ list_total_count: total }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: rows }] }));
    });
  }

  async function failThenRecover(after: number): Promise<{ failure: Payload; last: Payload; isError: boolean }> {
    const state = { budgetTotal: 26, failing: false };
    stub(state);
    const first = (await runner.run("research_data", { keyword: "경제", source: "all", page_size: 25 })).payload;
    expect((first.next_args as Payload).cursor).toBe(`library:3/3,research:3/3,budget:25/26,publications:3/3,future:3/3;q=${MARK}`);
    state.failing = true;
    const failure = (await runner.run("research_data", first.next_args as Payload)).payload;
    state.failing = false;
    state.budgetTotal = after;
    resetSharedCaches();
    const { payload: last, isError } = await runner.run("research_data", { keyword: "경제", source: "all", page_size: 25, cursor: failure.retry_cursor });
    return { failure, last, isError };
  }

  it("실패한 응답의 retry_cursor와 묶음에 직전 총수가 남고, total도 줄지 않는다", async () => {
    const { failure } = await failThenRecover(26);
    expect(failure.status).toBe("INCOMPLETE");
    expect(failure.retry_cursor).toBe(`library:3/3,research:3/3,budget:25/26,publications:3/3,future:3/3;q=${MARK}`);
    expect(failure.budget).toMatchObject({ offset: 25, known_total: 26 });
    expect(failure.total).toBe(38);
  });

  it("복구된 뒤 자료 수가 그대로면 남은 한 건을 이어 받는다", async () => {
    const { last, isError } = await failThenRecover(26);
    expect(isError).toBe(false);
    expect(last.status).toBe("OK");
    expect(((last.budget as Payload).items as Payload[]).map((item) => item["제목"])).toEqual(["경제26"]);
  });

  it.each([[25, "첫 행 삭제"], [27, "맨 앞에 새 행"]])("복구된 뒤 자료가 %i건이면(%s) 이어 주지 않고 처음부터 받게 한다", async (after) => {
    const { last, isError } = await failThenRecover(after);
    expect(isError).toBe(true);
    expect(last.status).toBe("INVALID_PARAMETER");
    expect(last.next_args).toBeUndefined();
    expect(String(last.error)).toContain(`전체 26건 → ${String(after)}건`);
  });

  it("처음부터 실패해 건수를 모르는 기관은 known_total 없이 남는다", async () => {
    const state = { budgetTotal: 26, failing: true };
    stub(state);
    const { payload } = await runner.run("research_data", { keyword: "경제", page_size: 25 });
    expect(payload.budget).not.toHaveProperty("known_total");
    expect(payload.retry_cursor).toBe(`library:3/3,research:3/3,budget:0,publications:3/3,future:3/3;q=${MARK}`);
  });
});

describe("계약 21 — 연구자료: cursor는 그것을 받은 기관 범위에서만 쓴다", () => {
  function stub(): void {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const code = codeOf(url);
      const size = Number(url.searchParams.get("pSize"));
      const start = (Number(url.searchParams.get("pIndex")) - 1) * size;
      const rows = Array.from({ length: Math.max(0, Math.min(size, 60 - start)) }, (_, i) => ({ MTR_TTL: `${code}-${String(start + i + 1)}` }));
      if (rows.length === 0) return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "empty" } }));
      return new Response(JSON.stringify({ [code]: [{ head: [{ list_total_count: 60 }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: rows }] }));
    });
  }

  const WIDER: readonly (readonly [string, Payload])[] = [["전체로 넓힘", { source: "all" }], ["source 생략", {}]];
  it.each(WIDER)("예산정책처만 받던 cursor를 넓힌 검색에 넘기면 거절한다 (%s)", async (_label, scope) => {
    stub();
    const first = (await runner.run("research_data", { keyword: "경제", source: "budget", page_size: 25 })).payload;
    const cursor = (first.next_args as Payload).cursor;
    expect(cursor).toBe(`budget:25/60;q=${MARK}`);
    const { payload, isError } = await runner.run("research_data", { keyword: "경제", page_size: 25, cursor, ...scope });
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(String(payload.error)).toContain("다른 검색 대상");
    expect(payload.next_args).toBeUndefined();
  });

  it("같은 범위에서는 그대로 이어 받는다", async () => {
    stub();
    const first = (await runner.run("research_data", { keyword: "경제", source: "budget", page_size: 25 })).payload;
    const { payload } = await runner.run("research_data", first.next_args as Payload);
    expect(((payload.budget as Payload).items as Payload[])[0]["제목"]).toBe(`${BUDGET}-26`);
  });
});

describe("계약 21 — 회의 목록: 쪽을 넘기는 동안 한 시점의 목록만 쓴다", () => {
  const DAY = "2025-01-10";
  const FIRST = { type: "meeting", meeting_type: "위원회", date_from: DAY, date_to: DAY, page_size: 2 };

  function setup(): { run: (args: Payload) => Promise<Payload>; revise: (ids: string) => void; cache: ReturnType<typeof createCache> } {
    let revision = "ABCD";
    const cache = createCache({ enabled: true, ttlDynamic: 3600, ttlStatic: 86_400 });
    const api = {
      keyless: false,
      cache,
      fetchOpenAssembly: async (_code: string, p: Record<string, unknown>) => {
        if (!p.CONF_DATE) return { rows: [], totalCount: 0 };
        const rows = [...revision].map((id) => ({ CONF_ID: id, CONF_DATE: DAY, COMM_NAME: "위원회", SUB_NAME: "안건" }));
        return { rows, totalCount: rows.length };
      },
    } as unknown as ApiClient;
    const run = async (args: Payload): Promise<Payload> => {
      const body = await handleMeeting(api, args as Parameters<typeof handleMeeting>[1], { defaultPageSize: 20, maxPageSize: 100 });
      return withNextStep(wrapSuccess(body, {
        keyless: false, truncated: false, hints: hintsFor("assembly_session", args, body, "full"),
        paging: { page: args.page as number | undefined, pageSize: args.page_size as number | undefined },
      }), args);
    };
    return { run, revise: (ids) => { revision = ids; }, cache };
  }
  const idsOf = (page: Payload): string => (page.items as Payload[]).map((m) => String(m["회의록ID"])).join("");
  const settle = (): Promise<void> => new Promise((done) => { setImmediate(done); });

  /** 보관 시간이 지난 뒤 목록이 바뀐 상태에서 1쪽부터 next_args만 따라간다 */
  async function walkAcrossRefresh(replacement: string): Promise<string[]> {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-30T00:00:00Z"));
    const { run, revise } = setup();
    await run(FIRST);
    vi.setSystemTime(new Date("2026-12-30T06:00:01Z"));
    revise(replacement);
    const pages: string[] = [];
    for (let args: Payload | undefined = FIRST; args && pages.length < 5;) {
      const page = await run(args);
      pages.push(idsOf(page));
      args = page.next_args as Payload | undefined;
      await settle();
    }
    return pages;
  }

  it.each(["ABCD", "XABCD", "XABC", "BCD"])("뒤에서 목록이 %s로 바뀌어도 받던 목록을 끝까지 준다 (중복·누락 없음)", async (replacement) => {
    expect(await walkAcrossRefresh(replacement)).toEqual(["AB", "CD"]);
  });

  it("다음 쪽의 인자에 snapshot이 실리고, 다음 기간과는 섞이지 않는다", async () => {
    const { run } = setup();
    const first = await run(FIRST);
    const snapshot = (first.collection as Payload).snapshot;
    expect(typeof snapshot).toBe("string");
    expect(first.next_page_args).toEqual({ ...FIRST, page: 2, snapshot });
    const second = await run(first.next_args as Payload);
    expect((second.collection as Payload).collected_at).toBe((first.collection as Payload).collected_at);
    expect(second.next_args).toBeUndefined();
  });

  it("받던 목록이 없어졌으면 다른 목록으로 이어 주지 않고 처음부터 받게 한다", async () => {
    const { run, revise, cache } = setup();
    const first = await run(FIRST);
    cache.clear();
    revise("XABC");
    await expect(run(first.next_args as Payload)).rejects.toThrow(/snapshot과 page를 빼고/);
    // 안내대로 처음부터 받으면 새 목록을 빠짐없이 받는다
    const again: string[] = [];
    for (let args: Payload | undefined = FIRST; args && again.length < 5;) {
      const page = await run(args);
      again.push(idsOf(page));
      args = page.next_args as Payload | undefined;
    }
    expect(again.join("").split("").sort().join("")).toBe("ABCX");
  });
});

describe("계약 21 — 의안 상세: 안내는 고른 항목과 따로 처리 결과를 본다", () => {
  const BILL = {
    BILL_ID: "PRC_X", BILL_NO: "2203072", BILL_NM: "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법안(홍길동의원 등 10인)",
    JRCMIT_NM: "과학기술정보방송통신위원회", JRCMIT_PROC_DT: "2024-11-26", JRCMIT_PROC_RSLT: "대안반영폐기", RGS_CONF_RSLT: "대안반영폐기",
  };
  function stub(row: Record<string, unknown>): void {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const code = codeOf(new URL(String(input)));
      if (code !== "ALLBILL") return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "empty" } }));
      return new Response(JSON.stringify({ [code]: [{ head: [{ list_total_count: 1 }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: [row] }] }));
    });
  }

  it.each([["vote"], ["summary"], ["minutes"], ["lifecycle"], ["detail"]])("대안반영폐기된 원안에 fields=[%s]만 골라도 대안의 표결을 보라고 안내한다", async (field) => {
    stub(BILL);
    const { payload } = await runner.run("bill_detail", { bill_id: "2203072", fields: [field] });
    const next = (payload.next as string[]).join("\n");
    expect(payload.disposition).toEqual({
      처리상태: "본회의 대안반영폐기", 대안반영폐기: true, 소관위_처리일: "2024-11-26",
      대안_검색: { committee: "과학기술정보방송통신위원회", age: 22, bill_type: "alternative" },
    });
    expect(next).not.toContain('assembly_session(type="vote"');
    expect(next).toContain("대안에 반영되어 폐기");
    // 대안은 이 의안과 같은 대수에서 찾는다
    expect(next).toContain('"age":22');
    expect(next).toContain('"bill_type":"alternative"');
    expect(next).toContain('"committee":"과학기술정보방송통신위원회"');
    expect(next).toContain("2024-11-26");
  });

  it("소관위원회를 모르면 같은 대수의 법률명으로 찾게 한다", async () => {
    stub({ ...BILL, JRCMIT_NM: "" });
    const { payload } = await runner.run("bill_detail", { bill_id: "2203072", fields: ["vote"] });
    expect((payload.disposition as Payload)["대안_검색"]).toEqual({ bill_name: "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법", age: 22, bill_type: "alternative" });
  });

  it("가결된 의안에는 전과 같이 의원별 표결을 안내한다", async () => {
    stub({ ...BILL, JRCMIT_PROC_RSLT: "원안가결", RGS_CONF_RSLT: "원안가결" });
    const { payload } = await runner.run("bill_detail", { bill_id: "2203072", fields: ["summary"] });
    expect(payload.disposition).toEqual({ 처리상태: "본회의 원안가결", 대안반영폐기: false });
    expect((payload.next as string[]).join("\n")).toContain('assembly_session(type="vote", bill_id="2203072")');
  });
});
