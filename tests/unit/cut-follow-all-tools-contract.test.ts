/**
 * 계약 17 — 줄어든 응답은 어느 도구에서든 이어 받을 수 있고, OK로 나가지 않는다
 *
 * 1.1.14까지는 최상위 items가 줄었을 때만 이어받을 위치를 맞췄다. 쪽으로 넘기는 목록이 다른 곳에 있거나
 * 여러 개인 응답(연구자료의 기관별 목록, 회의 상세의 의안·안건·부록)은 목록마다 따로 줄어든 채
 * 다음 쪽이 원래 크기로 넘어가 그 사이의 행이 빠졌고, 상태는 OK였다.
 *
 * 도구마다 사람이 시험을 떠올려 쓰면 빠지는 곳이 생기므로, 쪽을 받는 모든 시나리오에 같은 질문을 던진다:
 *   - 큰 쪽(100건)으로 시작해 next_args만 따라간 결과가, 작은 쪽(9건)으로 따라간 결과와 같은가
 *   - 무엇이든 뺀 응답이 OK로 나가지 않는가
 * 어느 목록이 쪽으로 넘어가는지는 선언을 읽지 않고 작은 쪽 수집에서 관찰한다(쪽마다 내용이 달라지는 목록).
 * 그래서 새 도구가 쪽 목록 선언(pagedLists)을 빠뜨리면 여기서 걸린다.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { mcpLogger } from "../../src/api/mcp-logger.js";
import { testConfig } from "./helpers/upstream.js";
import { genericRow, SCENARIOS, type Scenario } from "./helpers/probe.js";

type Payload = Record<string, unknown>;
const TOTAL = 120;
const PAD = "가".repeat(400);

const realFetch = globalThis.fetch;

beforeAll(() => {
  vi.spyOn(mcpLogger, "log").mockImplementation(() => undefined);
  // vi.spyOn은 호출과 응답을 모두 기억한다. 수만 번의 큰 응답을 쌓으면 메모리가 모자라므로 함수를 직접 바꾼다.
  globalThis.fetch = (async (input: unknown) => {
    const url = new URL(String(input));
    const code = url.pathname.split("/").at(-1) ?? "";
    const size = Number(url.searchParams.get("pSize") ?? 20);
    const page = Number(url.searchParams.get("pIndex") ?? 1);
    const start = (page - 1) * size;
    const rows = Array.from({ length: Math.max(0, Math.min(size, TOTAL - start)) }, (_, i) => {
      const n = String(start + i + 1);
      return { ...genericRow(url.searchParams, start + i), MTR_TTL: `자료 ${n} ${PAD}`, BILL_NAME: `기본법 ${n} ${PAD}`, BILL_NM: `기본법 ${n} ${PAD}`, TITLE: `제${n}차 ${PAD}`, PTT_NM: `청원 ${n} ${PAD}`, SCH_CN: `일정 ${n} ${PAD}` };
    });
    if (rows.length === 0) return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "해당하는 데이터가 없습니다." } }));
    return new Response(JSON.stringify({ [code]: [{ head: [{ list_total_count: TOTAL }, { RESULT: { CODE: "INFO-000", MESSAGE: "정상" } }] }, { row: rows }] }));
  }) as typeof fetch;
});
afterAll(() => {
  globalThis.fetch = realFetch;
  vi.restoreAllMocks();
});

const runner = createToolRunner(testConfig({ profile: "full" }));

function lists(payload: Payload): Record<string, readonly unknown[]> {
  const out: Record<string, readonly unknown[]> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (["next", "ignored_filters", "ages", "keywords", "fields", "sources"].includes(key)) continue;
    if (Array.isArray(value)) out[key] = value;
    else if (value && typeof value === "object") {
      for (const [inner, v] of Object.entries(value)) if (Array.isArray(v)) out[`${key}.${inner}`] = v;
    }
  }
  return out;
}

interface Followed {
  /** 목록 위치별로 응답마다 받은 행 */
  readonly pages: Readonly<Record<string, readonly (readonly string[])[]>>;
  /** 무엇인가 뺐는데 OK로 나간 응답 수 */
  readonly cutButOk: number;
  readonly cuts: number;
  readonly steps: number;
}

const MAX_STEPS = 300;

/** only를 주면 그 목록만 모은다. 주지 않으면 앞의 두 응답은 모두 모으고, 그 뒤로는 쪽마다 달라진 목록만 모은다. */
async function follow(scenario: Scenario, pageSize: number, only?: readonly string[]): Promise<Followed> {
  const pages: Record<string, string[][]> = {};
  let cutButOk = 0;
  let cuts = 0;
  let steps = 0;
  let args: Payload | undefined = { ...scenario.args, page_size: pageSize };
  for (; args && steps < MAX_STEPS; steps += 1) {
    const { payload } = await runner.run(scenario.tool, args);
    if (payload.truncated !== undefined) {
      cuts += 1;
      if (payload.status === "OK") cutButOk += 1;
    }
    const wanted = only ?? (steps < 2 ? undefined : pagedPaths({ pages, cutButOk, cuts, steps }));
    for (const [path, items] of Object.entries(lists(payload))) {
      if (wanted && !wanted.includes(path)) continue;
      (pages[path] ??= []).push(items.map((item) => JSON.stringify(item)));
    }
    args = payload.next_args as Payload | undefined;
  }
  return { pages, cutButOk, cuts, steps };
}

/** 쪽으로 넘어가는 목록: 작은 쪽 수집에서 쪽마다 내용이 달라진 것 */
function pagedPaths(small: Followed): readonly string[] {
  return Object.entries(small.pages)
    .filter(([, pages]) => pages.length > 1 && pages[0].join("|") !== pages[1].join("|"))
    .map(([path]) => path);
}

const PAGED_SCENARIOS = SCENARIOS.filter((scenario) => runner.schema(scenario.tool)?.page_size !== undefined);

describe("계약 17 — 줄어든 응답은 어느 도구에서든 이어 받을 수 있다", () => {
  it("쪽을 받는 시나리오가 있고, 그 가운데 응답이 줄어드는 것이 있다 (시험이 비어 돌지 않는다)", async () => {
    expect(PAGED_SCENARIOS.length).toBeGreaterThan(30);
    const research = await follow({ tool: "research_data", args: { keyword: "예산" } }, 100);
    expect(research.cuts).toBeGreaterThan(0);
  });

  it.each(PAGED_SCENARIOS.map((scenario) => [`${scenario.tool} ${JSON.stringify(scenario.args)}`, scenario] as const))(
    "%s",
    async (_label, scenario) => {
      const small = await follow(scenario, 9);
      const big = await follow(scenario, 100, pagedPaths(small));
      expect(big.steps, "끝나지 않는 이어 받기").toBeLessThan(MAX_STEPS);
      expect(big.cutButOk, "목록을 뺐는데 status가 OK다").toBe(0);
      for (const path of pagedPaths(small)) {
        const expected = small.pages[path].flat();
        const received = (big.pages[path] ?? []).flat();
        expect(received, `${path}: 큰 쪽으로 이어 받은 행이 작은 쪽으로 받은 행과 다르다`).toEqual(expected);
      }
    },
    60_000,
  );
});
