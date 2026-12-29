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

describe("assembly_bill bill_type (의안정보 통합 검색)", () => {
  const runner = createToolRunner(testConfig());
  const row = {
    BILL_ID: "PRC_X", BILL_NO: "2223723", BILL_KND: "법률안", BILL_NM: "인공지능 활용 촉진법 전부개정법률안(대안)",
    PPSR_KND: "위원장", PPSR_NM: "산업통상자원중소벤처기업위원장", PPSL_DT: "2026-12-08",
    JRCMIT_NM: "산업통상자원중소벤처기업위원회", RGS_CONF_RSLT: "원안가결", RGS_RSLN_DT: "2026-12-10",
  };

  it("alternative는 법안명을 전달하고 제안자를 위원장으로 좁힌다", async () => {
    const urls = stubUpstream({ ALLBILLV2: [row] });
    const { payload } = await runner.run("assembly_bill", { bill_name: "인공지능", bill_type: "alternative", committee: "산업통상자원중소벤처기업위원회" });
    const q = urls[0].searchParams;
    expect(codeOf(urls[0])).toBe("ALLBILLV2");
    expect(q.get("BILL_NM")).toBe("인공지능");
    expect(q.get("PPSR_KND")).toBe("위원장");
    expect(q.get("ERACO")).toBe("제22대");
    expect(q.get("JRCMIT_NM")).toBe("산업통상자원중소벤처기업위원회");
    expect((payload.items as Record<string, unknown>[])[0]).toMatchObject({
      의안번호: "2223723", 의안명: row.BILL_NM, 제안자: row.PPSR_NM, 제안자구분: "위원장",
      소관위원회: row.JRCMIT_NM, 제안일: "2026-12-08", 처리상태: "원안가결", 처리일: "2026-12-10",
    });
  });

  it("government는 정부, all은 제안자 구분 없이 찾는다", async () => {
    const urls = stubUpstream({ ALLBILLV2: [row] });
    await runner.run("assembly_bill", { bill_name: "예산", bill_type: "government", age: 21 });
    await runner.run("assembly_bill", { bill_name: "예산", bill_type: "all" });
    expect(urls[0].searchParams.get("PPSR_KND")).toBe("정부");
    expect(urls[0].searchParams.get("ERACO")).toBe("제21대");
    expect(urls[1].searchParams.has("PPSR_KND")).toBe(false);
  });

  it("proposer는 거르지 못한다고 알린다", async () => {
    stubUpstream({ ALLBILLV2: [row] });
    const { payload } = await runner.run("assembly_bill", { proposer: "홍길동", bill_type: "all" });
    expect(String(payload.notice)).toContain("proposer");
  });

  it("기본 검색은 대안·정부안까지 넓히는 호출을 next로 알려 준다", async () => {
    stubUpstream({ nzmimeepazxkubdpn: [{ BILL_NO: "1", BILL_NAME: "인공지능법" }] });
    const found = await runner.run("assembly_bill", { bill_name: "인공지능" });
    expect((found.payload.next as string[]).join("\n")).toContain('bill_type="all"');

    stubUpstream({});
    const empty = await runner.run("assembly_bill", { bill_name: "없는법" });
    expect(empty.payload.status).toBe("NOT_FOUND");
    expect(String(empty.payload.hint)).toContain('bill_type="all"');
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
