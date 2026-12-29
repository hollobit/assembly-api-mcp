import { afterEach, describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { coerceValue, createToolRunner } from "../../src/services/tool-runner.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

const FULL = testConfig({ profile: "full" });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("coerceValue", () => {
  it.each([
    ["숫자처럼 보이는 문자열은 문자열 스키마에서 그대로", z.string().optional(), "2203072", "2203072"],
    ["숫자", z.number().optional(), "3", 3],
    ["불리언 true", z.boolean().optional(), "true", true],
    ["불리언 false", z.boolean().optional(), "false", false],
    ["enum", z.enum(["a", "b"]).optional(), "b", "b"],
    ["쉼표 목록", z.array(z.enum(["vote", "meetings"])), "vote, meetings,", ["vote", "meetings"]],
    ["한 개짜리 목록", z.array(z.string()), "vote", ["vote"]],
    ["맞지 않는 숫자는 원문", z.number(), "abc", "abc"],
    ["빈 문자열을 0으로 바꾸지 않는다", z.number(), "", ""],
    ["enum에 없는 값은 원문", z.enum(["a"]), "z", "z"],
  ])("%s", (_label, schema, raw, expected) => {
    expect(coerceValue(schema, raw)).toEqual(expected);
  });
});

describe("createToolRunner", () => {
  it("프로필에 있는 도구만 갖는다", () => {
    const lite = createToolRunner(testConfig());
    expect(lite.has("assembly_bill")).toBe(true);
    expect(lite.has("bill_detail")).toBe(false);
    expect(lite.schema("bill_detail")).toBeUndefined();
    expect(createToolRunner(FULL).has("bill_detail")).toBe(true);
  });

  it("coerce는 스키마에 맞게 바꾸고 모르는 이름과 undefined는 버린다", () => {
    expect(createToolRunner(FULL).coerce("assembly_member", { name: "박주민", page: "2", analyze: "true", junk: "x", party: undefined }))
      .toEqual({ name: "박주민", page: 2, analyze: true });
  });

  it.each(["constructor", "toString"])("coerce는 객체 기본 속성과 같은 이름 %s도 모르는 이름으로 버린다", (name) => {
    expect(createToolRunner(FULL).coerce("assembly_member", { [name]: "x" })).toEqual({});
  });

  it("모르는 도구는 UNKNOWN_TOOL이다", async () => {
    const result = await createToolRunner(testConfig()).run("bill_detail", { bill_id: "1" });
    expect(result).toMatchObject({ isError: true, payload: { status: "UNKNOWN_TOOL", error: expect.stringContaining("bill_detail") } });
  });

  it.each([
    ["형식이 틀린 인자", "assembly_member", { page: "abc" }, "page"],
    ["빠진 필수 인자", "bill_detail", {}, "bill_id"],
    ["목록에 없는 값", "assembly_session", { type: "nope" }, "type"],
  ])("%s는 업스트림을 부르지 않고 INVALID_PARAMETER다", async (_label, tool, args, field) => {
    const urls = stubUpstream();
    const result = await createToolRunner(FULL).run(tool, args);
    expect(result).toMatchObject({ isError: true, payload: { status: "INVALID_PARAMETER", error: expect.stringContaining(field), tool } });
    expect(urls).toHaveLength(0);
  });

  it("도구를 실행해 봉투로 감싼 결과를 돌려준다", async () => {
    const urls = stubUpstream({ ALLSCHEDULE: [{ SCH_DT: "2026-04-15", SCH_TM: "10:00", SCH_CN: "전체회의" }] });
    const result = await createToolRunner(FULL).run("assembly_session", { type: "schedule", date_from: "2026.4.15" });
    expect(urls.map(codeOf)).toEqual(["ALLSCHEDULE"]);
    expect(urls[0].searchParams.get("SCH_DT")).toBe("2026-04-15");
    expect(urls[0].searchParams.get("KEY")).toBe("test-key");
    expect(result).toMatchObject({
      isError: false, payload: { status: "OK", mode: "schedule", total: 1, items: [{ 내용: "전체회의" }] },
    });
  });

  it("업스트림 실패는 isError와 분류된 status로 돌려준다", async () => {
    stubUpstream({ ALLSCHEDULE: new Error("ECONNREFUSED") });
    const result = await createToolRunner(FULL).run("assembly_session", { type: "schedule", date_from: "2026-04-15" });
    expect(result).toMatchObject({ isError: true, payload: { status: "NETWORK_ERROR" } });
  });

  // MCP SDK는 스키마의 default를 채운 인자를 핸들러에 넘긴다. 실행기도 같아야 한다.
  it("생략한 인자에 스키마 기본값을 채워 실행한다", async () => {
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("stop"));
    const runner = createToolRunner(testConfig({ profile: "full", apiKeys: { naboApiKey: "nabo-key" } }));
    await runner.run("get_nabo", { keyword: "예산" });
    const params = new URL(String(spy.mock.calls[0]?.[0])).searchParams;
    expect(params.get("scSw")).toBe("예산");
    expect(params.get("page")).toBe("1");
    expect(params.get("size")).toBe("20");
    expect(params.get("scSort")).toBe("pubDt");
  });
});
