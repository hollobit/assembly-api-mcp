import { describe, it, expect } from "vitest";
import { getPetitionDetail, listPetitions } from "../../src/tools/shared/petitions.js";
import { createFakeApi, LIMITS } from "./helpers/fake-api.js";

const PENDING = "nvqbafvaajdiqhehi";
const PROCESSED = "ncryefyuaflxnqbqo";
const RECEIPT = "PTTRCP";
const DETAIL = "PTTINFODETAIL";
const SPONSORS = "PTTINFOPPSR";

const statusRow = {
  BILL_ID: "PRC_1", BILL_NO: "2200001", BILL_NAME: "가 청원", PROPOSER: "홍길동", APPROVER: "김의원",
  CURR_COMMITTEE: "법사위", PROPOSE_DT: "2026-01-01", LINK_URL: "https://x.kr",
};
const statusItem = {
  청원ID: "PRC_1", 청원번호: "2200001", 청원명: "가 청원", 청원인: "홍길동", 소개의원: "김의원",
  소관위원회: "법사위", 접수일: "2026-01-01", 링크: "https://x.kr",
};

describe("listPetitions — 계류·처리", () => {
  it("기본은 계류이고 BILL_NAME으로 검색한다", async () => {
    const fake = createFakeApi({ [PENDING]: { totalCount: 77, rows: [statusRow] } });
    const result = await listPetitions(fake.api, { keyword: "가", page: 2, page_size: 500 }, LIMITS);
    expect(fake.calls).toEqual([{ code: PENDING, params: { BILL_NAME: "가", pIndex: 2, pSize: 100 } }]);
    expect(result).toEqual({ status: "pending", total: 77, items: [statusItem] });
  });

  it("처리는 AGE를 보내고 처리결과를 담는다", async () => {
    const fake = createFakeApi({ [PROCESSED]: { totalCount: 9, rows: [{ ...statusRow, PROC_RESULT_CD: "채택" }] } });
    const result = await listPetitions(fake.api, { status: "processed" }, LIMITS);
    expect(fake.calls).toEqual([{ code: PROCESSED, params: { AGE: 22, pIndex: 1, pSize: 20 } }]);
    expect(result).toEqual({ status: "processed", total: 9, items: [{ ...statusItem, 처리결과: "채택" }] });

    await listPetitions(fake.api, { status: "processed", age: 21 }, LIMITS);
    expect(fake.calls[1].params.AGE).toBe(21);
  });
});

describe("listPetitions — 전체", () => {
  const rows = [
    { PTT_ID: "1", PTT_NO: "2200001", PTT_NM: "AI 규제 청원", PTTR_NM: "가", PTT_KIND: "국민동의", CITZN_AGM_CNT: 50000, RCP_DT: "2026-01-01" },
    { PTT_ID: "2", PTT_NM: "도로 청원", PTT_KIND: "의원소개", INTD_ASBLM_NM: "김의원" },
    { PTT_ID: "3", PTT_NM: "ai 교육 청원", PTT_KIND: "의원소개" },
  ];

  it("keyword가 없으면 업스트림 페이지와 총건수를 그대로 쓴다", async () => {
    const fake = createFakeApi({ [RECEIPT]: { totalCount: 300, rows: [rows[1]] } });
    const result = await listPetitions(fake.api, { status: "all", page: 2, page_size: 1 }, LIMITS);
    expect(fake.calls).toEqual([{ code: RECEIPT, params: { ERACO: "제22대", pIndex: 2, pSize: 1 } }]);
    expect(result.total).toBe(300);
    expect(result.items).toEqual([{
      청원ID: "2", 청원번호: null, 청원명: "도로 청원", 청원인: null, 소개의원: "김의원", 청원종류: "의원소개",
      동의수: null, 접수일: null, 링크: null,
    }]);
  });

  it("keyword는 PTT_NM에서 대소문자 구분 없이 거르고 거른 건수를 쓴다", async () => {
    const fake = createFakeApi({ [RECEIPT]: rows });
    const result = await listPetitions(fake.api, { status: "all", keyword: "AI", age: 21 }, LIMITS);
    expect(fake.calls[0].params).toEqual({ ERACO: "제21대", pIndex: 1, pSize: 1000 });
    expect(result.notice).toBeUndefined();
    expect(result.total).toBe(2);
    expect(result.items.map((i) => i.청원ID)).toEqual(["1", "3"]);
    expect(result.items[0]).toMatchObject({ 소개의원: "국민동의청원", 동의수: 50000 });
  });

  it("keyword 결과를 페이지로 나누고, 전체를 받지 못했으면 안내한다", async () => {
    const fake = createFakeApi({ [RECEIPT]: { totalCount: 300, rows } });
    const result = await listPetitions(fake.api, { status: "all", keyword: "ai", page: 2, page_size: 1 }, LIMITS);
    expect(result.items.map((i) => i.청원ID)).toEqual(["3"]);
    expect(result.notice).toContain("일부일 수 있습니다");
  });
});

describe("getPetitionDetail", () => {
  const detailRow = {
    PTT_ID: "PRC_1", PTT_NO: "2200001", PTT_NM: "가 청원", PTT_KIND: "의원소개", PTTR_NM: "홍길동",
    INTD_ASBLM_NM: "상세의원", RCP_DT: "2026-01-01", JRCMIT_NM: "법사위", RGS_CONF_RSLT: "채택",
  };

  it("청원ID는 바로 상세를 조회하고 소개의원을 합친다", async () => {
    const fake = createFakeApi({
      [DETAIL]: [detailRow],
      [SPONSORS]: [{ INTD_ASBLM_NM: "김의원" }, { INTD_ASBLM_NM: "" }, { INTD_ASBLM_NM: "이의원" }],
    });
    const result = await getPetitionDetail(fake.api, "PRC_1");
    expect(fake.calls).toEqual([
      { code: DETAIL, params: { PTT_ID: "PRC_1" } },
      { code: SPONSORS, params: { PTT_ID: "PRC_1", pSize: 100 } },
    ]);
    expect(result).toMatchObject({
      total: 1,
      items: [{
        청원ID: "PRC_1", 청원번호: "2200001", 청원명: "가 청원", 소개의원: "김의원, 이의원", 접수일: "2026-01-01",
        심사경과: { 소관위원회: "법사위", 소관위_회부일: null, 본회의_결과: "채택" },
        링크: "https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_1",
      }],
    });
  });

  it("소개의원 조회가 실패하면 상세의 값을 쓴다", async () => {
    const fake = createFakeApi({ [DETAIL]: [detailRow], [SPONSORS]: new Error("x") });
    expect(await getPetitionDetail(fake.api, "PRC_1")).toMatchObject({ items: [{ 소개의원: "상세의원" }] });
  });

  it.each([
    ["계류", { [PENDING]: [{ BILL_ID: "PRC_P" }], [PROCESSED]: [{ BILL_ID: "PRC_D" }] }, "PRC_P"],
    ["처리", { [PROCESSED]: [{ BILL_ID: "PRC_D" }] }, "PRC_D"],
  ])("청원번호는 %s 현황에서 청원ID를 찾는다", async (_label, stubs, expectedId) => {
    const fake = createFakeApi({ ...stubs, [DETAIL]: [detailRow] });
    await getPetitionDetail(fake.api, " 2200001 ");
    expect(fake.paramsOf(PENDING)).toEqual([{ BILL_NO: "2200001", pSize: 1 }]);
    expect(fake.paramsOf(PROCESSED)).toEqual([{ AGE: 22, BILL_NO: "2200001", pSize: 1 }]);
    expect(fake.paramsOf(DETAIL)).toEqual([{ PTT_ID: expectedId }]);
  });

  it("처리현황의 AGE는 번호의 대수를 쓰고, age를 주면 그 값을 쓴다", async () => {
    const fake = createFakeApi();
    await getPetitionDetail(fake.api, "2100123");
    await getPetitionDetail(fake.api, "2100123", 20);
    expect(fake.paramsOf(PROCESSED).map((p) => p.AGE)).toEqual([21, 20]);
  });

  it("번호를 찾지 못하면 상세를 부르지 않고 0건이다", async () => {
    const fake = createFakeApi();
    expect(await getPetitionDetail(fake.api, "2299999"))
      .toEqual({ total: 0, items: [], query: { petition_id: "2299999" } });
    expect(fake.codes()).not.toContain(DETAIL);
  });

  it("상세 행이 없으면 0건이다", async () => {
    expect(await getPetitionDetail(createFakeApi().api, "PRC_X"))
      .toEqual({ total: 0, items: [], query: { petition_id: "PRC_X" } });
  });
});
