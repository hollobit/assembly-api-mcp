/**
 * 대수 검증과 체험 모드의 쪽 처리 (1.1.5)
 *
 * 1.1.4 검토에서 나온, 정상처럼 보이지만 틀린 응답을 막는다:
 *   - 21대를 지정했는데 22대 계류안이 OK로 온다 (계류 API가 AGE를 무시한다)
 *   - 22대 의안에 age=21을 주면 표결이 빠진 채 OK로 온다
 *   - 인증키 없이 2쪽·3쪽을 요청해도 1쪽과 같은 5건이 온다
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_CODES, CURRENT_AGE } from "../../src/api/codes.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

type Dict = Record<string, unknown>;
const NAME = "기본법";
const PAST_AGE = CURRENT_AGE - 1;
const pendingRows = [{ BILL_ID: "PRC_1", BILL_NO: "2224068", BILL_NAME: NAME, AGE: String(CURRENT_AGE) }];
const COMMITTEE_PENDING = "ndiwuqmpambgvnfsj";

describe("assembly_bill — 계류 의안의 대수", () => {
  const runner = createToolRunner(testConfig());

  it("지난 대수의 계류 의안을 요청하면 상위 API를 부르지 않고 거절한다", async () => {
    const urls = stubUpstream({ [API_CODES.BILL_PENDING]: pendingRows });
    const { payload, isError } = await runner.run("assembly_bill", { age: PAST_AGE, status: "pending", bill_name: NAME });
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(String(payload.error)).toContain(`제${String(CURRENT_AGE)}대`);
    expect(urls).toHaveLength(0);
  });

  it("위원회를 함께 줘도 거절한다", async () => {
    const urls = stubUpstream({ [COMMITTEE_PENDING]: pendingRows });
    const { payload } = await runner.run("assembly_bill", { age: PAST_AGE, status: "pending", bill_name: NAME, committee: "과학기술정보방송통신위원회" });
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(urls).toHaveLength(0);
  });

  it.each([{}, { age: CURRENT_AGE }])("현재 대수(%j)는 그대로 조회한다", async (age) => {
    stubUpstream({ [API_CODES.BILL_PENDING]: pendingRows, [COMMITTEE_PENDING]: pendingRows });
    const plain = await runner.run("assembly_bill", { ...age, status: "pending", bill_name: NAME });
    const committee = await runner.run("assembly_bill", { ...age, status: "pending", bill_name: NAME, committee: "과방위" });
    expect(plain.payload.status).toBe("OK");
    expect(committee.payload.status).toBe("OK");
  });

  it("지난 대수라도 계류가 아닌 검색은 받는다", async () => {
    stubUpstream({ [API_CODES.BILL_PROCESSED]: pendingRows });
    const { payload } = await runner.run("assembly_bill", { age: PAST_AGE, status: "processed", bill_name: NAME });
    expect(payload.status).toBe("OK");
  });
});

describe("assembly_bill — strict", () => {
  const runner = createToolRunner(testConfig());
  const allRows = [{ BILL_ID: "PRC_1", BILL_NO: "2224068", BILL_NM: NAME }];

  it("strict=true면 적용되지 않는 조건이 있을 때 조회하지 않고 거절한다", async () => {
    const urls = stubUpstream({ [API_CODES.ALL_BILLS]: allRows });
    const { payload } = await runner.run("assembly_bill", { bill_name: NAME, bill_type: "all", status: "pending", strict: true });
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(String(payload.error)).toContain("status");
    expect(urls).toHaveLength(0);
  });

  it("추적 모드에서도 거절한다", async () => {
    const urls = stubUpstream({ [API_CODES.MEMBER_BILLS]: pendingRows });
    const { payload } = await runner.run("assembly_bill", { keywords: NAME, status: "pending", strict: true });
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(urls).toHaveLength(0);
  });

  it("strict가 없으면 예전처럼 경고만 하고, 무시된 조건이 없으면 strict여도 조회한다", async () => {
    stubUpstream({ [API_CODES.ALL_BILLS]: allRows });
    const warned = await runner.run("assembly_bill", { bill_name: NAME, bill_type: "all", status: "pending" });
    expect(warned.payload.ignored_filters).toEqual(["status"]);
    const clean = await runner.run("assembly_bill", { bill_name: NAME, bill_type: "all", strict: true });
    expect(clean.payload.status).toBe("OK");
  });
});

describe("bill_detail — 의안과 다른 대수", () => {
  const full = createToolRunner(testConfig({ profile: "full" }));
  const BILL_NO = "2206772";
  const bill = { ERACO: `제${String(CURRENT_AGE)}대`, BILL_ID: "PRC_X", BILL_NO, BILL_NM: NAME };
  const vote = { BILL_ID: "PRC_X", VOTE_TCNT: 264, YES_TCNT: 260, NO_TCNT: 1, BLANK_TCNT: 3 };

  it("age를 생략하거나 맞게 주면 표결 수치가 그대로 온다", async () => {
    for (const age of [{}, { age: CURRENT_AGE }]) {
      const urls = stubUpstream({ [API_CODES.BILL_BY_NO]: [bill], [API_CODES.VOTE_BY_BILL]: [vote] });
      const { payload } = await full.run("bill_detail", { bill_id: BILL_NO, fields: ["detail", "vote"], ...age });
      expect(payload.vote).toMatchObject({ 투표: 264, 찬성: 260, 반대: 1, 기권: 3 });
      expect(urls.find((u) => codeOf(u) === API_CODES.VOTE_BY_BILL)?.searchParams.get("AGE")).toBe(String(CURRENT_AGE));
      vi.restoreAllMocks();
    }
  });

  it("의안의 대수와 다른 age는 표결을 조회하지 않고 거절한다", async () => {
    const urls = stubUpstream({ [API_CODES.BILL_BY_NO]: [bill], [API_CODES.VOTE_BY_BILL]: [vote] });
    const { payload, isError } = await full.run("bill_detail", { bill_id: BILL_NO, fields: ["detail", "vote"], age: PAST_AGE });
    expect(isError).toBe(true);
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(urls.map(codeOf)).not.toContain(API_CODES.VOTE_BY_BILL);
  });

  it("행에 대수 표기도 없고 의안번호로도 알 수 없으면 호출자가 준 age를 믿는다", async () => {
    const urls = stubUpstream({ BILLINFODETAIL: [{ BILL_ID: "PRC_OLD", BILL_NM: NAME }], [API_CODES.VOTE_BY_BILL]: [vote] });
    const { payload } = await full.run("bill_detail", { bill_id: "PRC_OLD", fields: ["vote"], age: PAST_AGE });
    expect(payload.status).toBe("OK");
    expect(urls.find((u) => codeOf(u) === API_CODES.VOTE_BY_BILL)?.searchParams.get("AGE")).toBe(String(PAST_AGE));
  });

  it("표결 기록이 없으면 vote를 빼지 않고 null로 알린다", async () => {
    stubUpstream({ [API_CODES.BILL_BY_NO]: [bill] });
    const { payload } = await full.run("bill_detail", { bill_id: BILL_NO, fields: ["detail", "vote"] });
    expect(payload.vote).toBeNull();
    expect(payload.status).toBe("OK");
  });

  it("표결 조회가 실패하면 null이 아니라 error와 INCOMPLETE로 알린다", async () => {
    stubUpstream({ [API_CODES.BILL_BY_NO]: [bill], [API_CODES.VOTE_BY_BILL]: new Error("연결 실패") });
    const { payload } = await full.run("bill_detail", { bill_id: BILL_NO, fields: ["detail", "vote"] });
    expect((payload.vote as Dict).error).toBeDefined();
    expect(payload.status).toBe("INCOMPLETE");
  });
});

describe("체험 모드 — 쪽 넘기기", () => {
  const keyless = createToolRunner(testConfig({ apiKeys: { assemblyApiKey: "" } }));
  /** 인증키가 없으면 상위 API는 쪽 인자와 무관하게 늘 같은 앞 5건을 준다 */
  const sample = Array.from({ length: 5 }, (_, i) => ({ BILL_ID: `PRC_${String(i)}`, BILL_NO: String(2224001 + i), BILL_NM: NAME }));
  const stub = (): readonly URL[] => stubUpstream({ [API_CODES.ALL_BILLS]: { totalCount: 42, rows: sample } });
  const numbers = (payload: Dict): string[] => (payload.items as Dict[]).map((r) => String(r["의안번호"] ?? r.BILL_NO));
  const search = { bill_name: NAME, bill_type: "all", page_size: 2 };

  it("2건씩 요청하면 쪽마다 서로 다른 행을 주고, 표본을 벗어나면 빈 쪽과 안내를 준다", async () => {
    stub();
    const pages = [];
    for (const page of [1, 2, 3, 4]) pages.push((await keyless.run("assembly_bill", { ...search, page })).payload);

    expect(pages.map(numbers)).toEqual([["2224001", "2224002"], ["2224003", "2224004"], ["2224005"], []]);
    expect(pages[3].status).toBe("LIMITED");
    expect(pages[3].total).toBe(42);
    expect(String(pages[3].hint)).toContain("쪽을 더 넘기지 말고");
    expect(new Set(pages.flatMap(numbers)).size).toBe(5);
  });

  it("전체가 표본 안에 다 들어오면 끝을 넘긴 쪽에 '더 있다'는 안내를 붙이지 않는다", async () => {
    stubUpstream({ [API_CODES.ALL_BILLS]: sample.slice(0, 3) });
    const { payload } = await keyless.run("assembly_bill", { ...search, page: 3 });
    expect(payload.items).toEqual([]);
    expect(String(payload.hint ?? "")).not.toContain("쪽을 더 넘기지 말고");
  });

  it("query_assembly도 같은 규칙을 따른다", async () => {
    stub();
    const args = { api_code: "ALLBILLV2", params: { ERACO: "제22대", BILL_NM: NAME }, page_size: 2 };
    const first = await keyless.run("query_assembly", { ...args, page: 1 });
    const second = await keyless.run("query_assembly", { ...args, page: 2 });
    expect(numbers(first.payload)).toEqual(["2224001", "2224002"]);
    expect(numbers(second.payload)).toEqual(["2224003", "2224004"]);
  });

  it("상위 API에는 늘 1쪽을 요청한다", async () => {
    const urls = stub();
    await keyless.run("assembly_bill", { ...search, page: 3 });
    expect(urls[0].searchParams.get("pIndex")).toBe("1");
  });

  it("인증키가 있으면 쪽 인자를 그대로 보낸다", async () => {
    const urls = stub();
    await createToolRunner(testConfig()).run("assembly_bill", { ...search, page: 3 });
    expect(urls[0].searchParams.get("pIndex")).toBe("3");
  });
});
