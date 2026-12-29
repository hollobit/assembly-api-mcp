/**
 * CLI — 인자 해석, 표, 명령 실행 (네트워크 없이)
 */
import { describe, expect, it } from "vitest";
import { API_CODES, CURRENT_AGE } from "../../src/api/codes.js";
import { type LawmakingClient } from "../../src/api/lawmaking.js";
import { type NaboClient } from "../../src/api/nabo.js";
import { intFlag, parseArgs, textFlag, UsageError } from "../../src/cli/args.js";
import { lawmakingRows } from "../../src/cli/commands/external.js";
import { type CliContext } from "../../src/cli/context.js";
import { EXIT_FAILED, EXIT_OK, EXIT_USAGE, runCli } from "../../src/cli/run.js";
import { displayWidth, EMPTY_TABLE, formatTable } from "../../src/cli/table.js";
import { type ToolRunner } from "../../src/services/tool-runner.js";
import { createFakeApi, type Stub } from "./helpers/fake-api.js";

describe("parseArgs", () => {
  it("명령, 위치 인자, 옵션을 나눈다", () => {
    expect(parseArgs(["bills", "x", "--name", "교육", "--size=5", "--yes"])).toEqual({
      command: "bills",
      positional: ["x"],
      flags: { name: "교육", size: "5", yes: "true" },
    });
  });

  it("인자가 없으면 help", () => {
    expect(parseArgs([]).command).toBe("help");
  });

  it("값에 =가 들어 있어도 첫 =에서만 나눈다", () => {
    expect(parseArgs(["call", "--q=a=b"]).flags.q).toBe("a=b");
  });

  it("__proto__ 같은 이름도 평범한 옵션으로 다룬다", () => {
    const { flags } = parseArgs(["x", "--__proto__", "1"]);
    expect(Object.hasOwn(flags, "__proto__")).toBe(true);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("이름 없는 --는 사용법 오류", () => {
    expect(() => parseArgs(["x", "--"])).toThrow(UsageError);
  });
});

describe("intFlag · textFlag", () => {
  it("없으면 기본값, 정수가 아니면 사용법 오류", () => {
    expect(intFlag({}, "size", 20)).toBe(20);
    expect(intFlag({ size: "7" }, "size", 20)).toBe(7);
    expect(() => intFlag({ size: "abc" }, "size", 20)).toThrow(UsageError);
    expect(() => intFlag({ size: "0" }, "size", 20)).toThrow(UsageError);
    expect(() => intFlag({ size: "1.5" }, "size", 20)).toThrow(UsageError);
  });

  it("값 없이 쓴 스위치는 문자열 옵션으로 치지 않는다", () => {
    expect(textFlag({ name: "true" }, "name")).toBeUndefined();
    expect(textFlag({ name: "홍길동" }, "name")).toBe("홍길동");
    expect(textFlag({}, "toString")).toBeUndefined();
  });
});

describe("formatTable", () => {
  it("빈 목록은 안내 문구", () => {
    expect(formatTable([], ["A"])).toBe(EMPTY_TABLE);
  });

  it("한글은 두 칸으로 세어 열을 맞춘다", () => {
    expect(displayWidth("가a")).toBe(3);
    const lines = formatTable([{ A: "가나", B: "x" }, { A: "abcd", B: "y" }], ["A", "B"]).split("\n");
    expect(lines.map((line) => displayWidth(line))).toEqual([8, 8, 8, 8]);
  });

  it("긴 값은 줄이고 줄바꿈은 공백으로 바꾼다", () => {
    const table = formatTable([{ A: "가".repeat(40) }, { A: "a\nb" }], ["A"]);
    const [, , long, multi] = table.split("\n");
    expect(long.trimEnd().endsWith("...")).toBe(true);
    expect(displayWidth(long.trimEnd())).toBeLessThanOrEqual(40);
    expect(multi.trimEnd()).toBe("a b");
  });
});

describe("lawmakingRows", () => {
  it("result.list의 첫 목록을 꺼내고, 구조가 다르면 빈 목록", () => {
    expect(lawmakingRows({ result: { list: { apiList: [{ a: 1 }] } } })).toEqual([{ a: 1 }]);
    expect(lawmakingRows({ result: { list: { apiList: "x" } } })).toEqual([]);
    expect(lawmakingRows({})).toEqual([]);
    expect(lawmakingRows(undefined)).toEqual([]);
  });
});

// ---------------------------------------------------------------------------
// 명령 실행
// ---------------------------------------------------------------------------

interface Harness {
  readonly run: (argv: readonly string[]) => Promise<number>;
  readonly out: () => string;
  readonly err: () => string;
  readonly fake: ReturnType<typeof createFakeApi>;
  readonly lawmakingCalls: Record<string, unknown>[];
  readonly toolCalls: { name: string; args: Record<string, unknown> }[];
}

function harness(stubs: Readonly<Record<string, Stub>> = {}, toolError = false): Harness {
  const fake = createFakeApi(stubs);
  const outLines: string[] = [];
  const errLines: string[] = [];
  const lawmakingCalls: Record<string, unknown>[] = [];
  const toolCalls: { name: string; args: Record<string, unknown> }[] = [];

  const lawmaking = {
    getLegislationNotices: async (params: Record<string, unknown>) => {
      lawmakingCalls.push(params);
      return { result: { list: { apiList: [{ lsNm: "인공지능 기본법", "@_x": 1 }] } } };
    },
    getLegislations: async (params: Record<string, unknown>) => {
      lawmakingCalls.push(params);
      return { result: { list: { apiList: [] } } };
    },
  } as unknown as LawmakingClient;

  const nabo = {
    searchReports: async () => { throw new Error("NABO_API_KEY가 설정되지 않았습니다."); },
  } as unknown as NaboClient;

  const schema = { name: {}, page_size: {}, bill_id: {} } as unknown as ReturnType<ToolRunner["schema"]>;
  const tools: ToolRunner = {
    list: () => [{ name: "assembly_member", title: "국회의원 검색", description: "첫 줄\n둘째 줄" }],
    has: (name) => name === "assembly_member",
    schema: () => schema,
    coerce: (_name, raw) => ({ ...raw }),
    run: async (name, args) => {
      toolCalls.push({ name, args: { ...args } });
      return toolError
        ? { isError: true, payload: { status: "AUTH_ERROR" } }
        : { isError: false, payload: { status: "OK", total: 1 } };
    },
  };

  const ctx: CliContext = {
    api: () => fake.api,
    lawmaking: () => lawmaking,
    nabo: () => nabo,
    tools: () => tools,
    out: (line) => { outLines.push(line); },
  };
  const io = { out: ctx.out, err: (line: string) => { errLines.push(line); } };
  return {
    run: (argv) => runCli(argv, io, ctx),
    out: () => outLines.join("\n"),
    err: () => errLines.join("\n"),
    fake,
    lawmakingCalls,
    toolCalls,
  };
}

describe("runCli", () => {
  it("help는 도움말을 보여 주고 0", async () => {
    const h = harness();
    expect(await h.run(["help"])).toBe(EXIT_OK);
    expect(h.out()).toContain("call <도구>");
  });

  it("모르는 명령은 사용법 오류(2)", async () => {
    const h = harness();
    expect(await h.run(["nope"])).toBe(EXIT_USAGE);
    expect(h.err()).toContain("알 수 없는 명령어: nope");
    expect(await h.run(["constructor"])).toBe(EXIT_USAGE);
  });

  it("members는 준 조건만 API 인자로 보낸다", async () => {
    const h = harness({ [API_CODES.MEMBER_INFO]: [{ HG_NM: "박주민", POLY_NM: "더불어민주당" }] });
    expect(await h.run(["members", "--name", "박주민", "--size", "3"])).toBe(EXIT_OK);
    expect(h.fake.paramsOf(API_CODES.MEMBER_INFO)[0]).toEqual({ pSize: 3, HG_NM: "박주민" });
    expect(h.out()).toContain("총 1명");
    expect(h.out()).toContain("박주민");
  });

  it("bills는 대수를 생략하면 현재 국회", async () => {
    const h = harness();
    await h.run(["bills", "--name", "교육", "--bill-no", "2204567"]);
    expect(h.fake.paramsOf(API_CODES.MEMBER_BILLS)[0]).toEqual({
      AGE: CURRENT_AGE, pSize: 20, BILL_NO: "2204567", BILL_NAME: "교육",
    });
  });

  it("recent는 최근 본회의 처리 API를 쓴다", async () => {
    const h = harness();
    await h.run(["recent", "--age", "21"]);
    expect(h.fake.paramsOf(API_CODES.RECENT_PLENARY_BILLS)[0]).toEqual({ AGE: 21, pSize: 20 });
  });

  it("숫자 옵션이 틀리면 조회하지 않고 사용법 오류", async () => {
    const h = harness();
    expect(await h.run(["votes", "--size", "많이"])).toBe(EXIT_USAGE);
    expect(h.fake.calls).toHaveLength(0);
  });

  it("bill-detail은 ID가 없으면 사용법 오류, 못 찾으면 1", async () => {
    const h = harness();
    expect(await h.run(["bill-detail"])).toBe(EXIT_USAGE);
    expect(await h.run(["bill-detail", "PRC_X"])).toBe(EXIT_FAILED);
    expect(h.out()).toContain("찾을 수 없습니다");
  });

  it("activity는 의원을 찾은 뒤 발의 법안을 조회한다", async () => {
    const h = harness({
      [API_CODES.MEMBER_INFO]: [{ HG_NM: "박주민", POLY_NM: "더불어민주당", ORIG_NM: "서울", REELE_GBN_NM: "3선", CMITS: "법사위" }],
      [API_CODES.MEMBER_BILLS]: { totalCount: 42, rows: [{ BILL_NO: "1", BILL_NAME: "법" }] },
    });
    expect(await h.run(["activity", "--name", "박주민"])).toBe(EXIT_OK);
    expect(h.fake.paramsOf(API_CODES.MEMBER_BILLS)[0]).toMatchObject({ PROPOSER: "박주민", pSize: 10 });
    expect(h.out()).toContain("총 42건");
  });

  it("조회가 실패하면 메시지를 보여 주고 1", async () => {
    const h = harness({ [API_CODES.BILL_PENDING]: new Error("인증키가 유효하지 않습니다") });
    expect(await h.run(["pending"])).toBe(EXIT_FAILED);
    expect(h.err()).toContain("인증키가 유효하지 않습니다");
  });

  it("test는 실패한 API가 있으면 1", async () => {
    const h = harness({ [API_CODES.MEMBER_INFO]: [{ HG_NM: "a" }], [API_CODES.BILL_PENDING]: new Error("x") });
    expect(await h.run(["test"])).toBe(EXIT_FAILED);
    expect(h.out()).toMatch(/결과: 1\/11/);
  });

  it("lawmaking notice는 --diff를 차수로, --keyword를 법령명으로 보낸다", async () => {
    const h = harness();
    expect(await h.run(["lawmaking", "--type", "notice", "--diff", "2", "--keyword", "인공지능"])).toBe(EXIT_OK);
    expect(h.lawmakingCalls[0]).toMatchObject({ diff: "2", lsNm: "인공지능" });
  });

  it("lawmaking --key는 검색어이고 차수는 기본 0", async () => {
    const h = harness();
    await h.run(["lawmaking", "--key", "교육"]);
    expect(h.lawmakingCalls[0]).toMatchObject({ diff: "0", lsNm: "교육" });
  });

  it("lawmaking의 모르는 타입은 가능한 값을 알려 준다", async () => {
    const h = harness();
    expect(await h.run(["lawmaking", "--type", "toString"])).toBe(EXIT_USAGE);
    expect(h.err()).toContain("notice");
  });

  it("cross는 한 소스가 실패해도 나머지를 보여 준다", async () => {
    const h = harness({ [API_CODES.MEMBER_BILLS]: { totalCount: 3, rows: [{ BILL_NO: "1", BILL_NAME: "AI법" }] } });
    expect(await h.run(["cross", "--keyword", "AI"])).toBe(EXIT_OK);
    expect(h.out()).toContain("의안 검색 (총 3건)");
    expect(h.out()).toContain("입법예고 (총 1건)");
    expect(h.out()).toContain("NABO_API_KEY가 설정되지 않았습니다");
    expect(h.fake.paramsOf(API_CODES.MEMBER_BILLS)[0]).toMatchObject({ AGE: CURRENT_AGE, BILL_NAME: "AI", pSize: 5 });
  });

  it("cross는 고른 소스가 모두 실패하면 1, 모르는 소스는 사용법 오류", async () => {
    const h = harness();
    expect(await h.run(["cross", "--keyword", "AI", "--sources", "nabo"])).toBe(EXIT_FAILED);
    expect(await h.run(["cross", "--keyword", "AI", "--sources", "naver"])).toBe(EXIT_USAGE);
    expect(await h.run(["cross"])).toBe(EXIT_USAGE);
  });

  it("tools는 도구 설명의 첫 줄만 보여 준다", async () => {
    const h = harness();
    await h.run(["tools"]);
    expect(h.out()).toContain("assembly_member");
    expect(h.out()).toContain("첫 줄");
    expect(h.out()).not.toContain("둘째 줄");
  });

  it("call은 붙임표 인자를 밑줄로 바꿔 도구를 실행하고 JSON을 출력한다", async () => {
    const h = harness();
    expect(await h.run(["call", "assembly_member", "--name", "박주민", "--page-size", "5"])).toBe(EXIT_OK);
    expect(h.toolCalls[0]).toEqual({ name: "assembly_member", args: { name: "박주민", page_size: "5" } });
    expect(JSON.parse(h.out())).toEqual({ status: "OK", total: 1 });
  });

  it("call은 모르는 도구·인자를 실행 전에 알려 준다", async () => {
    const h = harness();
    expect(await h.run(["call"])).toBe(EXIT_USAGE);
    expect(await h.run(["call", "nope"])).toBe(EXIT_USAGE);
    expect(await h.run(["call", "assembly_member", "--nmae", "x"])).toBe(EXIT_USAGE);
    expect(h.err()).toContain("nmae");
    expect(h.toolCalls).toHaveLength(0);
  });

  it("call은 도구가 오류를 돌려주면 1", async () => {
    const h = harness({}, true);
    expect(await h.run(["call", "assembly_member"])).toBe(EXIT_FAILED);
    expect(JSON.parse(h.out()).status).toBe("AUTH_ERROR");
  });
});
