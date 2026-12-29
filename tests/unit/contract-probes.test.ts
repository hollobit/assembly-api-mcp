/**
 * 예상 문제 탐침 (helpers/probe.ts)
 *
 * 시나리오마다 그 도구가 부르는 상위 API를 하나씩 실패시키거나 "더 있음"으로 바꾼 뒤,
 * 응답이 그 사실을 드러내는지 본다. 드러내지 않는 조합은 KNOWN_*에 사유와 함께 적힌 것만 허용한다.
 * 새 도구·모드가 같은 실수를 하면 여기서 걸린다.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { testConfig } from "./helpers/upstream.js";
import {
  EVERY, expandScenarios, FAILURES, fingerprint, label, OTHER_UPSTREAM_SCENARIOS, pageHints, revealsFailure, revealsTruncation, SCENARIOS, sentinelFor,
  installProbeUpstream, type Behavior, type ProbeUpstream, type Scenario,
} from "./helpers/probe.js";

let upstream: ProbeUpstream;
beforeAll(() => {
  upstream = installProbeUpstream();
});
afterAll(() => {
  vi.restoreAllMocks();
});

const runner = createToolRunner(testConfig({ profile: "full" }));

const keylessRunner = createToolRunner(testConfig({
  profile: "full",
  apiKeys: { assemblyApiKey: "", lawmakingOc: "probe", naboApiKey: "probe" },
}));
const keyedRunner = createToolRunner(testConfig({ profile: "full", apiKeys: { lawmakingOc: "probe", naboApiKey: "probe" } }));

async function run(scenario: Scenario, target?: string, behavior: Behavior = "normal", using = runner) {
  const calls = upstream.arrange(target, behavior);
  const { payload } = await using.run(scenario.tool, { ...scenario.args });
  return { payload, calls };
}

/** 시나리오가 정상 실행에서 부르는 상위 API (목록 조회만: pSize가 1보다 큰 호출) */
async function probe(behavior: Behavior, reveals: (payload: Record<string, unknown>) => boolean, listOnly: boolean): Promise<string[]> {
  const hidden: string[] = [];
  for (const scenario of SCENARIOS) {
    const base = await run(scenario);
    const codes = [...new Set(base.calls.filter((c) => !listOnly || c.pageSize === undefined || c.pageSize > 1).map((c) => c.code))];
    for (const code of codes) {
      const { payload } = await run(scenario, code, behavior);
      if (!reveals(payload)) hidden.push(label(scenario, code));
    }
  }
  return hidden;
}

/** 검토를 거쳐 허용한 조합: "도구 인자 ← 코드" 문자열의 일부와 사유 */
const KNOWN_HIDDEN_FAILURES: readonly (readonly [string, string])[] = [];
const KNOWN_HIDDEN_TRUNCATIONS: readonly (readonly [string, string])[] = [
  ["\"analyze\":true … ← ncocpgfiaoituanbr", "recent_votes는 이름 그대로 최근 10건만 보는 표본이다"],
  ["\"analyze\":true … ← negnlnyvatsjwocar", "SNS는 의원당 1행만 쓴다"],
  ["← VCONFDETAIL", "회의록ID 하나로 찾는 단건 조회"],
  ["← PTTINFODETAIL", "청원ID 하나로 찾는 단건 조회"],
];

/** 조회 조건이 아닌 인자: 쪽·출력 형식·엄격 모드 */
const NOT_A_CONDITION = new Set(["page", "page_size", "strict"]);
const KNOWN_OK_WHEN_EMPTY: readonly (readonly [string, string])[] = [];
const KNOWN_SAME_PAGE: readonly (readonly [string, string])[] = [];
const KNOWN_KEYLESS: readonly (readonly [string, string])[] = [
  ["bill_detail … \"fields\":[\"detail\"] … status", "의안 하나를 ID로 찾는 조회뿐이라 표본 한도에 걸리지 않는다"],
  ["bill_detail … \"fields\":[\"summary\",\"vote\"] … status", "의안 하나를 ID로 찾는 조회뿐이라 표본 한도에 걸리지 않는다"],
];
const KNOWN_IGNORED_ARGS: readonly (readonly [string, string])[] = [
  ["committee_detail {\"committee_name\":\"법제사법위원회\"} + include_members", "위원회를 지정하면 위원 명단이 기본으로 붙는다 (기본값과 같은 값)"],
];

const unexplained = (found: readonly string[], known: readonly (readonly [string, string])[]): string[] =>
  // 사유 앞의 문자열은 " … "로 나눈 조각이 모두 들어 있으면 맞는 것으로 본다
  found.filter((line) => !known.some(([parts]) => parts.split(" … ").every((part) => line.includes(part))));

const ALL = expandScenarios((tool) => runner.schema(tool));
const isError = (payload: Record<string, unknown>): boolean => payload.code !== undefined || payload.error !== undefined;

/**
 * 조합 전체에 대한 탐침. 기본 시나리오 탐침과 같은 질문을, 인자를 하나씩 더한 모든 호출에 던진다.
 * 정상 대역에서 이미 오류인 조합(함께 쓸 수 없는 인자)은 거절된 것이므로 대상에서 뺀다.
 */
describe("예상 문제 탐침 — 인자 조합 전체", () => {
  it("조합이 충분히 만들어진다", () => {
    expect(ALL.length).toBeGreaterThan(1000);
  });

  it("어떤 조합도 처리되지 않은 예외로 끝나지 않는다", async () => {
    const crashed: string[] = [];
    for (const scenario of ALL) {
      try {
        const { payload } = await run(scenario);
        if (typeof payload.status !== "string") crashed.push(`${label(scenario, "-")} → status 없음`);
        if (/TypeError|ReferenceError|Cannot read|undefined is not|is not a function|is not iterable/.test(JSON.stringify(payload))) {
          crashed.push(`${label(scenario, "-")} → ${String(payload.error).slice(0, 100)}`);
        }
      } catch (err: unknown) {
        crashed.push(`${label(scenario, "-")} → throw ${String(err).slice(0, 100)}`);
      }
    }
    expect(crashed).toEqual([]);
  }, 120_000);

  it.each(FAILURES)("상위 서비스가 통째로 실패하면(%s) 어떤 조합도 OK·없음으로 답하지 않는다", async (behavior) => {
    const hidden: string[] = [];
    for (const scenario of ALL) {
      const base = await run(scenario);
      if (isError(base.payload) || base.calls.length === 0) continue;
      const { payload } = await run(scenario, EVERY, behavior);
      if (!revealsFailure(payload)) hidden.push(`${label(scenario, EVERY)} → ${String(payload.status)}`);
    }
    expect(hidden).toEqual([]);
  }, 120_000);

  it("상위 API 하나가 실패하면 어떤 조합도 OK로 답하지 않는다", async () => {
    const hidden: string[] = [];
    for (const scenario of ALL) {
      const base = await run(scenario);
      if (isError(base.payload)) continue;
      for (const code of new Set(base.calls.map((c) => c.code))) {
        const { payload } = await run(scenario, code, "fail");
        if (!revealsFailure(payload)) hidden.push(label(scenario, code));
      }
    }
    expect(unexplained(hidden, KNOWN_HIDDEN_FAILURES)).toEqual([]);
  }, 300_000);

  it("상위 API가 더 많이 갖고 있으면 어떤 조합도 일부만 받은 사실을 드러낸다", async () => {
    const hidden: string[] = [];
    for (const scenario of ALL) {
      const base = await run(scenario);
      if (isError(base.payload)) continue;
      for (const code of new Set(base.calls.filter((c) => c.pageSize === undefined || c.pageSize > 1).map((c) => c.code))) {
        const { payload } = await run(scenario, code, "more");
        if (!revealsTruncation(payload)) hidden.push(label(scenario, code));
      }
    }
    expect(unexplained(hidden, KNOWN_HIDDEN_TRUNCATIONS)).toEqual([]);
  }, 300_000);

  it("자료가 하나도 없으면 어떤 조합도 OK로 답하지 않는다", async () => {
    const wrong: string[] = [];
    for (const scenario of ALL) {
      const { payload } = await run(scenario, EVERY, "empty");
      if (["OK", "TRUNCATED"].includes(String(payload.status))) wrong.push(`${label(scenario, EVERY)} → ${String(payload.status)}`);
    }
    expect(unexplained(wrong, KNOWN_OK_WHEN_EMPTY)).toEqual([]);
  }, 120_000);

  it("체험 모드에서는 어떤 조합도 OK로 답하지 않고 다음 쪽을 안내하지 않는다", async () => {
    const wrong: string[] = [];
    for (const scenario of ALL) {
      const { payload } = await run(scenario, EVERY, "sample", keylessRunner);
      if (isError(payload)) continue;
      if (payload.status === "OK") wrong.push(`${label(scenario, "status")} → OK`);
      if (pageHints(payload).length > 0) wrong.push(`${label(scenario, "next")} → ${pageHints(payload).join(" / ").slice(0, 120)}`);
    }
    expect(unexplained(wrong, KNOWN_KEYLESS)).toEqual([]);
  }, 120_000);

  it("다음 쪽 안내는 어떤 조합에서도 받은 page_size를 싣고, 지금 쪽보다 뒤를 가리킨다", async () => {
    const wrong: string[] = [];
    for (const scenario of ALL) {
      const { payload } = await run(scenario, EVERY, "more");
      const page = typeof scenario.args.page === "number" ? scenario.args.page : 1;
      for (const line of pageHints(payload).filter((l) => !l.startsWith("next_args"))) {
        // 다른 도구를 부르라는 안내(assembly_bill(…, page=…) 같은 예시)는 이 호출의 다음 쪽이 아니다
        if (!line.startsWith("다음 페이지") && !line.includes("다음 쪽: ")) continue;
        const next = Number(/page=(\d+)/.exec(line)?.[1]);
        if (next !== page + 1) wrong.push(`${label(scenario, "next")} → ${line.slice(0, 100)}`);
        // 응답이 길어 줄여 보낸 때에는 줄인 크기를 싣는다. 어느 쪽이든 크기가 빠지면 안 된다.
        if (typeof scenario.args.page_size === "number" && !line.includes("page_size=")) {
          wrong.push(`${label(scenario, "page_size")} → ${line.slice(0, 100)}`);
        }
      }
    }
    expect(wrong).toEqual([]);
  }, 120_000);
});

describe("예상 문제 탐침", () => {
  it("모든 시나리오가 정상 대역에서 오류 없이 답한다 (탐침이 실제 경로를 지나는지)", async () => {
    const broken: string[] = [];
    for (const scenario of SCENARIOS) {
      const { payload, calls } = await run(scenario);
      if (calls.length === 0 || !["OK", "TRUNCATED"].includes(String(payload.status))) {
        broken.push(`${label(scenario, "-")} → ${String(payload.status)} ${String(payload.error ?? payload.hint ?? "").slice(0, 80)}`);
      }
    }
    expect(broken).toEqual([]);
  });

  it.each(FAILURES)("상위 API 하나가 실패하면(%s) OK로 답하지 않는다", async (behavior) => {
    expect(unexplained(await probe(behavior, revealsFailure, false), KNOWN_HIDDEN_FAILURES)).toEqual([]);
  }, 60_000);

  it.each(FAILURES)("상위 서비스가 통째로 실패하면(%s) 어떤 도구도 OK·없음으로 답하지 않는다", async (behavior) => {
    const hidden: string[] = [];
    // 오류 코드 본문(denied)은 열린국회정보의 형식이라 다른 상위 서비스에는 쓰지 않는다
    for (const scenario of [...SCENARIOS, ...(behavior === "denied" ? [] : OTHER_UPSTREAM_SCENARIOS)]) {
      const { payload } = await run(scenario, EVERY, behavior, keyedRunner);
      if (!revealsFailure(payload)) hidden.push(`${label(scenario, EVERY)} → ${String(payload.status)}`);
    }
    expect(hidden).toEqual([]);
  }, 60_000);

  it("상위 API에 자료가 하나도 없으면 OK가 아니라 없음(NOT_FOUND)이나 오류로 답한다", async () => {
    const wrong: string[] = [];
    for (const scenario of SCENARIOS) {
      const { payload } = await run(scenario, EVERY, "empty");
      if (["OK", "TRUNCATED"].includes(String(payload.status))) wrong.push(`${label(scenario, EVERY)} → ${String(payload.status)}`);
    }
    expect(unexplained(wrong, KNOWN_OK_WHEN_EMPTY)).toEqual([]);
  }, 60_000);

  it("쪽을 넘기면 다른 항목이 온다 (page를 받고도 같은 쪽을 다시 주지 않는다)", async () => {
    const stuck: string[] = [];
    for (const scenario of SCENARIOS) {
      if (!("page" in (runner.schema(scenario.tool) ?? {}))) continue;
      const first = await run({ tool: scenario.tool, args: { ...scenario.args, page: 1, page_size: 2 } }, EVERY, "more");
      const second = await run({ tool: scenario.tool, args: { ...scenario.args, page: 2, page_size: 2 } }, EVERY, "more");
      const items = (p: Record<string, unknown>): string => JSON.stringify(p.items ?? null);
      const told = second.payload.isError === true || second.payload.code !== undefined
        || (Array.isArray(second.payload.ignored_filters) && second.payload.ignored_filters.includes("page"));
      // 상위 요청이 달라졌거나(서버 쪽 넘김) 항목이 달라졌으면(받은 뒤 자르기) 쪽이 넘어간 것이다
      const sameRequests = fingerprint(first.calls, {}) === fingerprint(second.calls, {});
      if (Array.isArray(first.payload.items) && first.payload.items.length > 0 && sameRequests && items(first.payload) === items(second.payload) && !told) {
        stuck.push(label(scenario, "page=2"));
      }
    }
    expect(unexplained(stuck, KNOWN_SAME_PAGE)).toEqual([]);
  }, 60_000);

  it("체험 모드(인증키 없음)에서는 OK로 답하지 않고 갈 수 없는 다음 쪽도 안내하지 않는다", async () => {
    const wrong: string[] = [];
    for (const scenario of SCENARIOS) {
      const { payload } = await run(scenario, EVERY, "sample", keylessRunner);
      const hints = pageHints(payload);
      if (payload.status === "OK") wrong.push(`${label(scenario, "status")} → OK`);
      if (hints.length > 0) wrong.push(`${label(scenario, "next")} → ${hints.join(" / ").slice(0, 140)}`);
    }
    expect(unexplained(wrong, KNOWN_KEYLESS)).toEqual([]);
  }, 60_000);

  it("인자를 더했는데 요청도 응답도 그대로면 안 된다 (조용히 버려진 조건)", async () => {
    const ignored: string[] = [];
    for (const scenario of SCENARIOS) {
      const base = await run(scenario);
      const before = fingerprint(base.calls, base.payload);
      for (const [name, schema] of Object.entries(runner.schema(scenario.tool) ?? {})) {
        if (name in scenario.args || NOT_A_CONDITION.has(name)) continue;
        const value = sentinelFor(name, schema);
        if (value === undefined) continue;
        const { payload, calls } = await run({ tool: scenario.tool, args: { ...scenario.args, [name]: value } });
        if (fingerprint(calls, payload) === before) ignored.push(`${scenario.tool} ${JSON.stringify(scenario.args)} + ${name}`);
      }
    }
    expect(unexplained(ignored, KNOWN_IGNORED_ARGS)).toEqual([]);
  }, 120_000);

  it("다음 쪽 안내는 받은 page_size를 그대로 싣는다", async () => {
    const dropped: string[] = [];
    for (const scenario of SCENARIOS) {
      if (!("page_size" in (runner.schema(scenario.tool) ?? {})) || "page_size" in scenario.args) continue;
      const { payload } = await run({ tool: scenario.tool, args: { ...scenario.args, page_size: 2 } }, undefined, "normal");
      const lines = [...(Array.isArray(payload.next) ? payload.next : []), String(payload.notice ?? "")].map(String);
      const pageHints = lines.filter((line) => /page=\d/.test(line));
      if (pageHints.some((line) => !/page_size=2\b/.test(line))) dropped.push(`${label(scenario, "-")} → ${pageHints.join(" / ").slice(0, 160)}`);
    }
    expect(dropped).toEqual([]);
  }, 60_000);

  it("상위 API가 더 많이 갖고 있으면 일부만 받은 사실을 드러낸다", async () => {
    expect(unexplained(await probe("more", revealsTruncation, true), KNOWN_HIDDEN_TRUNCATIONS)).toEqual([]);
  }, 60_000);
});
