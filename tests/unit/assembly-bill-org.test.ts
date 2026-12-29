import { afterEach, describe, it, expect, vi } from "vitest";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("assembly_bill", () => {
  const runner = createToolRunner(testConfig());

  it("keyword는 bill_name과 같고, 둘 다 있으면 bill_name을 쓴다", async () => {
    const urls = stubUpstream();
    await runner.run("assembly_bill", { keyword: "교육" });
    await runner.run("assembly_bill", { keyword: "교육", bill_name: "예산" });
    const names = urls.flatMap((u) => u.searchParams.getAll("BILL_NAME"));
    expect(names).toEqual(["교육", "예산"]);
  });

  it("mode=track인데 keywords가 없으면 무관한 전체 법안을 결과로 주지 않는다", async () => {
    stubUpstream({ nzmimeepazxkubdpn: { totalCount: 9000, rows: [{ BILL_NAME: "무관한 법안", BILL_NO: "1" }] }, ALLBILL: { totalCount: 9000, rows: [{ BILL_NM: "무관한 법안", BILL_NO: "1" }] } });
    const { payload } = await runner.run("assembly_bill", { mode: "track" });
    expect(JSON.stringify(payload)).not.toContain("무관한 법안");
  });

  it("통계는 기본으로 총괄·발의주체별만 조회하고 안내한다", async () => {
    const urls = stubUpstream({ BILLCNTMAIN: [{ N: 1 }], BILLCNTPRPSR: [{ N: 2 }] });
    const { payload } = await runner.run("assembly_bill", { mode: "stats" });
    const codes = urls.map(codeOf);
    expect(codes).toEqual(expect.arrayContaining(["BILLCNTMAIN", "BILLCNTPRPSR"]));
    expect(codes).not.toContain("BILLCNTCMIT");
    expect(urls[0].searchParams.get("ERACO")).toBe("제22대");
    expect(payload).toMatchObject({ status: "OK", main: { total: 1 }, proposer: { total: 1 } });
    expect(payload.notice).toContain("stats_detail=true");
  });

  it("stats_detail=true면 세부 통계까지 조회하고 안내를 뺀다", async () => {
    const urls = stubUpstream({ BILLCNTMAIN: [{ N: 1 }], BILLCNTRSVT: [{ N: 3 }] });
    const { payload } = await runner.run("assembly_bill", { mode: "stats", stats_detail: true });
    expect(urls.map(codeOf)).toEqual(expect.arrayContaining(["BILLCNTCMIT", "BILLCNTLAWCMIT", "BILLCNTLAWDIV", "BILLCNTRSVT"]));
    expect(payload).toMatchObject({ pending_stats: { total: 1 } });
    expect(payload).not.toHaveProperty("notice");
  });
});

describe("assembly_org type=lawmaking", () => {
  const runner = createToolRunner(testConfig({ apiKeys: { lawmakingOc: "oc" } }));

  async function requestedUrl(args: Record<string, unknown>): Promise<URL> {
    const spy = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("<result></result>"));
    await runner.run("assembly_org", { type: "lawmaking", category: "legislation", ...args });
    return new URL(String(spy.mock.calls[0]?.[0]));
  }

  it("keyword만 주면 입법현황에서 법령명으로 찾는다", async () => {
    const url = await requestedUrl({ keyword: "교육" });
    expect(url.pathname).toMatch(/\/govLmSts\.xml$/);
    expect(url.searchParams.get("lsNmKo")).toBe("교육");
  });

  it.each([{ lm_pln_yy: "2026" }, { srch_txt: "교육" }, { search_knd: "1" }])("입법계획 인자 %j가 있으면 입법계획을 조회한다", async (args) => {
    expect((await requestedUrl(args)).pathname).toMatch(/\/lmPln\.xml$/);
  });
});
