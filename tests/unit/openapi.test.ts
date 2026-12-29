import { describe, it, expect } from "vitest";
import { buildToolArgs } from "../../src/openapi/router.js";
import { ROUTES, httpStatusFor, pathParamNames, pathPattern, type RouteDef } from "../../src/openapi/routes.js";
import { generateOpenApiSpec } from "../../src/openapi/spec.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { VERSION } from "../../src/version.js";
import { testConfig } from "./helpers/upstream.js";

const runner = createToolRunner(testConfig({ profile: "full" }));

function route(operationId: string): RouteDef {
  const found = ROUTES.find((r) => r.operationId === operationId);
  if (!found) throw new Error(`경로가 없습니다: ${operationId}`);
  return found;
}

describe("routes", () => {
  it("pathParamNames는 경로 인자 이름을 순서대로 준다", () => {
    expect(pathParamNames("/api/a/{x}/b/{y_z}")).toEqual(["x", "y_z"]);
    expect(pathParamNames("/api/a")).toEqual([]);
  });

  it("pathPattern은 한 토막만, 전체 일치로 잡는다", () => {
    const pattern = pathPattern("/api/legislators/{name}/analysis");
    expect("/api/legislators/%EA%B0%80/analysis".match(pattern)?.[1]).toBe("%EA%B0%80");
    expect(pattern.test("/api/legislators/a/b/analysis")).toBe(false);
    expect(pattern.test("/api/legislators//analysis")).toBe(false);
    expect(pattern.test("/x/api/legislators/a/analysis")).toBe(false);
    expect(pattern.test("/api/legislators/a/analysis/more")).toBe(false);
  });

  it("경로의 점은 글자 그대로다", () => {
    expect(pathPattern("/a.b").test("/a.b")).toBe(true);
    expect(pathPattern("/a.b").test("/axb")).toBe(false);
  });

  it("고정 경로가 같은 자리의 경로 인자보다 먼저 온다", () => {
    const first = (path: string): string | undefined => ROUTES.find((r) => pathPattern(r.path).test(path))?.operationId;
    expect(first("/api/bills/review")).toBe("getBillReview");
    expect(first("/api/bills/history")).toBe("getBillHistory");
    expect(first("/api/bills/2203072")).toBe("getBillDetail");
  });

  it("모든 경로의 도구와 고정 인자가 실제 스키마에 있다", () => {
    for (const def of ROUTES) {
      const schema = runner.schema(def.tool);
      expect(schema, def.path).toBeDefined();
      for (const [name, value] of Object.entries(def.fixed ?? {})) {
        expect(schema?.[name]?.safeParse(value).success, `${def.path} ${name}`).toBe(true);
      }
    }
  });

  it.each([
    ["OK", false, 200], ["NOT_FOUND", false, 200], ["LIMITED", false, 200], ["MISSING_PARAMETER", true, 400],
    ["INVALID_PARAMETER", true, 400], ["AUTH_ERROR", true, 401], ["UNKNOWN_API", true, 404], ["UNKNOWN_TOOL", true, 404],
    ["RATE_LIMITED", true, 429], ["UPSTREAM_ERROR", true, 502], ["NETWORK_ERROR", true, 502], ["REQUEST_TIMEOUT", true, 504],
    ["UNKNOWN", true, 500], [undefined, true, 500],
  ])("httpStatusFor(%s, %s) = %i", (status, isError, expected) => {
    expect(httpStatusFor(status, isError)).toBe(expected);
  });
});

describe("buildToolArgs", () => {
  it("쿼리를 스키마에 맞게 바꾸고 모르는 인자는 버린다", () => {
    expect(buildToolArgs(runner, route("searchBills"), { keyword: "교육", page: "2", junk: "x" }, {}))
      .toEqual({ keyword: "교육", page: 2 });
  });

  it("고정 인자는 쿼리로 덮어쓸 수 없다", () => {
    expect(buildToolArgs(runner, route("getSchedule"), { type: "vote", keyword: "예산" }, {}))
      .toEqual({ type: "schedule", keyword: "예산" });
  });

  it("경로 인자가 같은 이름의 쿼리보다 우선한다", () => {
    expect(buildToolArgs(runner, route("getBillDetail"), { bill_id: "2200001", fields: "vote" }, { bill_id: "2203072" }))
      .toEqual({ bill_id: "2203072", fields: ["vote"] });
  });

  it("query_assembly는 나머지 인자를 params로 넘긴다", () => {
    expect(buildToolArgs(runner, route("queryAssembly"), { ERACO: "제22대", page_size: "5" }, { api_code: "PTTCNTMAIN" }))
      .toEqual({ api_code: "PTTCNTMAIN", page_size: 5, params: { ERACO: "제22대" } });
  });

  it.each(["queryAssembly", "searchBills"])("%s에 key와 profile을 넘기지 않는다", (operationId) => {
    const args = buildToolArgs(runner, route(operationId), { key: "SECRET", profile: "full", AGE: "22" }, {});
    expect(JSON.stringify(args)).not.toMatch(/SECRET|profile/);
  });
});

interface SpecParam {
  readonly name: string;
  readonly in: string;
  readonly required?: boolean;
  readonly schema: { readonly type: string };
}
interface Operation {
  readonly operationId: string;
  readonly parameters: readonly SpecParam[];
}

function operations(profile: "lite" | "full"): ReadonlyMap<string, Operation> {
  const spec = generateOpenApiSpec("https://x.kr", profile, runner) as { paths: Record<string, { get: Operation }> };
  return new Map(Object.entries(spec.paths).map(([path, item]) => [path, item.get]));
}

describe("generateOpenApiSpec", () => {
  it("버전과 서버 주소를 담는다", () => {
    expect(generateOpenApiSpec("https://x.kr", "lite", runner)).toMatchObject({
      openapi: "3.1.0", info: { version: VERSION }, servers: [{ url: "https://x.kr" }],
    });
  });

  it("lite는 Full 전용 경로를 숨기고 full은 모두 보여 준다", () => {
    const liteRoutes = ROUTES.filter((r) => r.profile === "lite").map((r) => r.path);
    expect([...operations("lite").keys()]).toEqual(liteRoutes);
    expect([...operations("full").keys()]).toEqual(ROUTES.map((r) => r.path));
    expect(liteRoutes).not.toContain("/api/petitions");
  });

  it("operationId와 경로별 인자 이름은 겹치지 않는다", () => {
    const all = [...operations("full").values()];
    expect(new Set(all.map((o) => o.operationId)).size).toBe(all.length);
    for (const op of all) {
      const names = op.parameters.map((p) => p.name);
      expect(new Set(names).size, op.operationId).toBe(names.length);
    }
  });

  it("경로 인자는 필수이고 key는 필수가 아니다", () => {
    for (const [path, op] of operations("full")) {
      const inPath = op.parameters.filter((p) => p.in === "path");
      expect(inPath.map((p) => p.name)).toEqual(pathParamNames(path));
      expect(inPath.every((p) => p.required === true)).toBe(true);
      expect(op.parameters.find((p) => p.name === "key")?.required ?? false).toBe(false);
    }
  });

  it("고정 인자와 params는 노출하지 않고, 스키마의 필수·타입을 따른다", () => {
    const ops = operations("full");
    const find = (path: string, name: string): SpecParam | undefined => ops.get(path)?.parameters.find((p) => p.name === name);
    expect(find("/api/schedule", "type")).toBeUndefined();
    expect(find("/api/query/{api_code}", "params")).toBeUndefined();
    expect(find("/api/bills/review", "bill_id")?.required).toBe(true);
    expect(find("/api/research", "keyword")?.required).toBe(true);
    expect(find("/api/members", "page")).toMatchObject({ required: false, schema: { type: "integer" } });
    expect(find("/api/members", "analyze")?.schema.type).toBe("boolean");
  });
});
