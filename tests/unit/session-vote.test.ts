import { describe, it, expect } from "vitest";
import { findCatalogEntry } from "../../src/api/catalog.js";
import { handleVote } from "../../src/tools/lite/session-vote.js";
import { createFakeApi, LIMITS } from "./helpers/fake-api.js";

const SUMMARY = "ncocpgfiaoituanbr";
const MEMBER_VOTE = "nojepdqqaweusdfbi";
const BILL_ID = "PRC_A1B2";
const BILL_DETAIL = "BILLINFODETAIL";

const summaryRow = {
  BILL_ID, BILL_NO: "2203072", BILL_NAME: "테스트법", CURR_COMMITTEE: "법사위", PROC_DT: "2026-04-01",
  PROC_RESULT_CD: "원안가결", MEMBER_TCNT: 300, VOTE_TCNT: 4, YES_TCNT: 2, NO_TCNT: 1, BLANK_TCNT: 1,
};
const memberRows = [
  { HG_NM: "가", POLY_NM: "갑당", RESULT_VOTE_MOD: "찬성" },
  { HG_NM: "나", POLY_NM: "갑당", RESULT_VOTE_MOD: "찬성" },
  { HG_NM: "다", POLY_NM: "을당", RESULT_VOTE_MOD: "반대" },
  { HG_NM: "라", POLY_NM: "을당", RESULT_VOTE_MOD: "기권" },
  { HG_NM: "마", POLY_NM: "갑당", RESULT_VOTE_MOD: "불참" },
];
const counts = {
  의안ID: BILL_ID, 의안번호: "2203072", 의안명: "테스트법", 소관위원회: "법사위", 의결일: "2026-04-01",
  결과: "원안가결", 재적: 300, 투표: 4, 찬성: 2, 반대: 1, 기권: 1,
};

describe("handleVote — 의안 1건", () => {
  it("의안ID로 집계와 의원별 표결을 함께 조회한다", async () => {
    const fake = createFakeApi({ [BILL_DETAIL]: [{ BILL_ID, BILL_NO: "2203072" }], [SUMMARY]: [summaryRow], [MEMBER_VOTE]: memberRows });
    const result = await handleVote(fake.api, { bill_id: BILL_ID }, LIMITS);

    expect(fake.calls).toHaveLength(3);
    expect(fake.calls[0]).toEqual({ code: BILL_DETAIL, params: { BILL_ID, pSize: 1 } });
    expect(fake.paramsOf(SUMMARY)).toEqual([{ AGE: 22, BILL_ID, pSize: 1 }]);
    expect(fake.paramsOf(MEMBER_VOTE)).toEqual([{ AGE: 22, BILL_ID, pSize: 400 }]);
    expect(result).toEqual({
      total: 1,
      items: [counts],
      member_votes: {
        집계: { 찬성: 2, 반대: 1, 기권: 1, 불참: 1 },
        정당별: { 갑당: { 찬성: 2, 불참: 1 }, 을당: { 반대: 1, 기권: 1 } },
        반대: ["다(을당)"],
        기권: ["라(을당)"],
        불참: ["마(갑당)"],
      },
    });
  });

  it("의안ID도 의안을 먼저 찾아 실제 대수로 조회한다", async () => {
    const fake = createFakeApi({ [BILL_DETAIL]: [{ BILL_ID, BILL_NO: "2103072" }], [SUMMARY]: [summaryRow] });
    await handleVote(fake.api, { bill_id: BILL_ID }, LIMITS);
    expect(fake.paramsOf(SUMMARY)[0].AGE).toBe(21);
    expect(fake.paramsOf(MEMBER_VOTE)[0].AGE).toBe(21);
  });

  it("의안 조회가 실패하면, age를 준 의안ID만 계속 조회한다", async () => {
    const fake = createFakeApi({ [BILL_DETAIL]: new Error("의안 실패"), ALLBILL: new Error("의안 실패"), [SUMMARY]: [summaryRow] });
    const result = await handleVote(fake.api, { bill_id: BILL_ID, age: 21 }, LIMITS);
    expect(result.total).toBe(1);
    expect(fake.paramsOf(SUMMARY)).toEqual([{ AGE: 21, BILL_ID, pSize: 1 }]);
    await expect(handleVote(fake.api, { bill_id: BILL_ID }, LIMITS)).rejects.toThrow("의안 실패");
    await expect(handleVote(fake.api, { bill_id: "2203072", age: 22 }, LIMITS)).rejects.toThrow("의안 실패");
  });

  it("의안ID를 찾지 못하면 현재 대수로 표결을 조회한다", async () => {
    const fake = createFakeApi({ [SUMMARY]: [summaryRow] });
    const result = await handleVote(fake.api, { bill_id: ` ${BILL_ID} ` }, LIMITS);
    expect(fake.paramsOf(SUMMARY)).toEqual([{ AGE: 22, BILL_ID, pSize: 1 }]);
    expect(result.total).toBe(1);
  });

  it("의안의 실제 대수와 다른 age는 거절한다 (표결이 빈 결과로 보이지 않게)", async () => {
    const fake = createFakeApi({ [BILL_DETAIL]: [{ BILL_ID, BILL_NO: "2203072" }], [SUMMARY]: [summaryRow] });
    await expect(handleVote(fake.api, { bill_id: BILL_ID, age: 21 }, LIMITS)).rejects.toThrow("제22대 의안인데 age=21");
    expect(fake.paramsOf(SUMMARY)).toHaveLength(0);
  });

  it("의안의 대수와 같은 age는 그대로 받는다", async () => {
    const fake = createFakeApi({ [BILL_DETAIL]: [{ BILL_ID, BILL_NO: "2203072" }], [SUMMARY]: [summaryRow] });
    await handleVote(fake.api, { bill_id: BILL_ID, age: 22 }, LIMITS);
    expect(fake.paramsOf(SUMMARY)[0].AGE).toBe(22);
    expect(fake.paramsOf(MEMBER_VOTE)[0].AGE).toBe(22);
  });

  it("의안번호는 먼저 의안ID로 바꾸고 대수를 번호에서 읽는다", async () => {
    const fake = createFakeApi({
      ALLBILL: [{ BILL_ID, BILL_NO: "2103072" }],
      [SUMMARY]: [summaryRow],
      [MEMBER_VOTE]: memberRows,
    });
    const result = await handleVote(fake.api, { bill_id: "2103072" }, LIMITS);
    expect(fake.calls[0]).toEqual({ code: "ALLBILL", params: { BILL_NO: "2103072", pSize: 1 } });
    expect(fake.paramsOf(SUMMARY)).toEqual([{ AGE: 21, BILL_ID, pSize: 1 }]);
    expect(fake.paramsOf(MEMBER_VOTE)).toEqual([{ AGE: 21, BILL_ID, pSize: 400 }]);
    expect(result.total).toBe(1);
  });

  it("없는 의안번호면 표결 API를 부르지 않고 0건이다", async () => {
    const fake = createFakeApi();
    const result = await handleVote(fake.api, { bill_id: "2299999" }, LIMITS);
    expect(fake.codes()).toEqual(["ALLBILL"]);
    expect(result).toMatchObject({ total: 0, items: [], query: { bill_id: "2299999" } });
  });

  it("의원별 표결 API가 실패해도 집계는 돌려주고 실패를 section_errors에 남긴다", async () => {
    const fake = createFakeApi({ [SUMMARY]: [summaryRow], [MEMBER_VOTE]: new Error("boom") });
    expect(await handleVote(fake.api, { bill_id: BILL_ID }, LIMITS))
      .toEqual({ total: 1, items: [counts], section_errors: { member_votes: "boom" } });
  });

  it("집계 행이 없으면 total 0이다", async () => {
    const fake = createFakeApi({ [MEMBER_VOTE]: memberRows });
    expect(await handleVote(fake.api, { bill_id: BILL_ID }, LIMITS))
      .toEqual({ total: 0, items: [], query: { bill_id: BILL_ID, age: 22 } });
  });

  it("집계 API 실패는 그대로 던진다", async () => {
    const fake = createFakeApi({ [SUMMARY]: new Error("집계 실패") });
    await expect(handleVote(fake.api, { bill_id: BILL_ID }, LIMITS)).rejects.toThrow("집계 실패");
  });
});

describe("handleVote — 목록", () => {
  it("종류를 지정하지 않으면 의안별 표결현황 전체를 본다", async () => {
    const fake = createFakeApi({ [SUMMARY]: { totalCount: 1352, rows: [summaryRow] } });
    const result = await handleVote(fake.api, { age: 21 }, LIMITS);
    expect(fake.calls).toEqual([{ code: SUMMARY, params: { AGE: 21, pIndex: 1, pSize: 20 } }]);
    expect(result).toEqual({
      total: 1352,
      items: [{ 의안ID: BILL_ID, 의안번호: "2203072", 의안명: "테스트법", 소관위원회: "법사위", 의결일: "2026-04-01",
        결과: "원안가결", 투표: 4, 찬성: 2, 반대: 1, 기권: 1 }],
    });
  });

  it("종류별 목록은 업스트림 총건수를 쓰고 행을 정리한다", async () => {
    const fake = createFakeApi({
      nwbpacrgavhjryiph: {
        totalCount: 1315,
        rows: [{ BILL_ID, BILL_NO: "1", BILL_NM: "가법", COMMITTEE_NM: "행안위", RGS_PROC_DT: "2026-01-02",
          PROC_RESULT_CD: "수정가결", VOTE_TCNT: 200, YES_TCNT: 190, NO_TCNT: 5, BLANK_TCNT: 5 }],
      },
    });
    const result = await handleVote(fake.api, { vote_type: "법률안", page: 2, page_size: 500 }, LIMITS);
    expect(fake.calls).toEqual([{ code: "nwbpacrgavhjryiph", params: { AGE: 22, pIndex: 2, pSize: 100 } }]);
    expect(result).toEqual({
      total: 1315,
      items: [{ 의안ID: BILL_ID, 의안번호: "1", 의안명: "가법", 소관위원회: "행안위", 의결일: "2026-01-02",
        결과: "수정가결", 투표: 200, 찬성: 190, 반대: 5, 기권: 5 }],
    });
  });

  // 기대값은 열린국회정보 명세서에서 만든 카탈로그의 API 이름이다
  it.each(["법률안", "예산안", "결산", "기타"])(
    "vote_type=%s 는 카탈로그상 같은 이름의 본회의 처리안건 API를 호출한다",
    async (voteType) => {
      const fake = createFakeApi();
      await handleVote(fake.api, { vote_type: voteType }, LIMITS);
      expect(fake.calls).toHaveLength(1);
      expect(findCatalogEntry(fake.calls[0].code)?.name).toBe(`본회의 처리안건_${voteType}`);
    },
  );
});
