import { describe, it, expect } from "vitest";
import { handleEnglish, handleHistory } from "../../src/tools/lite/member-history.js";
import { createFakeApi } from "./helpers/fake-api.js";

const ALL = "ALLNAMEMBER";
const STATS = {
  election_info: "nokivirranikoinnk",
  speakers: "nubbgpxmawmzkclkc",
  party_election_result: "nedjqrnlavrvcycue",
  reelection_status: "ngdeoqgoablceakpp",
  women_members: "nmkjkjpwaxfhwdnjl",
} as const;

const kim = {
  NAAS_NM: "김영삼", PLPT_NM: "민주당", ELECD_NM: "부산 서구", GTELT_ERACO: "제3대, 제13대", RLCT_DIV_NM: "9선",
  NAAS_CD: "K1", NAAS_CH_NM: "金泳三", NAAS_EN_NM: "KIM YOUNGSAM", BIRDY_DT: "1927-12-20", NTR_DIV: "남",
};
const lee = { NAAS_NM: "이철", PLPT_NM: "민주당", GTELT_ERACO: "제12대, 제14대", NAAS_CD: "L1" };

describe("handleHistory — 의원 검색", () => {
  it("이름·정당·위원회를 통합 API 인자로 보내고 업스트림 총건수를 쓴다", async () => {
    const fake = createFakeApi({ [ALL]: { totalCount: 45, rows: [kim, lee] } });
    const result = await handleHistory(fake.api, { name: "이", party: "민주당", committee: "법사위", page: 2 }, 20);
    expect(fake.calls).toEqual([{
      code: ALL, params: { NAAS_NM: "이", PLPT_NM: "민주당", BLNG_CMIT_NM: "법사위", pIndex: 2, pSize: 20 },
    }]);
    expect(result).toMatchObject({ scope: "history", total: 45, returned: 2 });
    expect((result.items as unknown[])[0]).toEqual({
      이름: "김영삼", 정당: "민주당", 선거구: "부산 서구", 당선대수: "제3대, 제13대", 재선구분: "9선", 의원코드: "K1",
    });
  });

  it("결과가 한 명이면 상세 필드를 담는다", async () => {
    const fake = createFakeApi({ [ALL]: [kim] });
    const result = await handleHistory(fake.api, { name: "김영삼" }, 20);
    expect(result.items).toMatchObject([{ 이름: "김영삼", 한자: "金泳三", 영문: "KIM YOUNGSAM", 생년월일: "1927-12-20", 성별: "남" }]);
  });

  it("한 페이지에 한 명이어도 전체가 여러 명이면 요약만 담는다", async () => {
    const fake = createFakeApi({ [ALL]: { totalCount: 45, rows: [kim] } });
    const result = await handleHistory(fake.api, { party: "민주당", page: 3 }, 1);
    expect((result.items as Record<string, unknown>[])[0]).not.toHaveProperty("한자");
  });

  it("age는 당선대수에 정확히 일치하는 의원만 남긴다", async () => {
    const fake = createFakeApi({ [ALL]: [kim, lee] });
    const age13 = await handleHistory(fake.api, { party: "민주당", age: 13 }, 20);
    expect(fake.calls).toEqual([{ code: ALL, params: { PLPT_NM: "민주당", pIndex: 1, pSize: 1000 } }]);
    expect(age13).toMatchObject({ age: 13, total: 1, returned: 1, items: [{ 이름: "김영삼", 한자: "金泳三" }] });
    expect(age13).not.toHaveProperty("notice");
    // "제2대"가 "제12대"에 부분 일치하면 안 된다
    const age2 = await handleHistory(fake.api, { party: "민주당", age: 2 }, 20);
    expect(age2).toMatchObject({ total: 0, items: [] });
  });

  it("age로 거른 결과를 페이지로 나눈다", async () => {
    const rows = ["가", "나", "다"].map((name) => ({ NAAS_NM: name, GTELT_ERACO: "제14대" }));
    const fake = createFakeApi({ [ALL]: [...rows, kim] });
    const result = await handleHistory(fake.api, { party: "민주당", age: 14, page: 2 }, 2);
    expect(result).toMatchObject({ total: 3, returned: 1, items: [{ 이름: "다" }] });
  });

  it("전체를 받지 못했으면 안내를 붙인다", async () => {
    const fake = createFakeApi({ [ALL]: { totalCount: 300, rows: [kim] } });
    const result = await handleHistory(fake.api, { party: "민주당", age: 13 }, 20);
    expect(result.notice).toContain("일부일 수 있습니다");
  });

  // 업스트림은 대수 조건을 받지 않으므로 첫 페이지만 거르면 뒤쪽 의원이 사라진다
  it("age로 거를 때 업스트림의 뒤쪽 페이지에 있는 의원도 찾는다", async () => {
    const everyone = [...Array.from({ length: 1500 }, () => lee), kim];
    const fake = createFakeApi({
      [ALL]: (p) => {
        const size = Number(p.pSize);
        const start = (Number(p.pIndex ?? 1) - 1) * size;
        return { totalCount: everyone.length, rows: everyone.slice(start, start + size) };
      },
    });
    const result = await handleHistory(fake.api, { party: "민주당", age: 13 }, 20);
    expect(result).toMatchObject({ total: 1, items: [{ 이름: "김영삼" }] });
  });
});

describe("handleHistory — 통계", () => {
  it("조건도 대수도 없으면 선거 정보만 조회한다", async () => {
    const rows = [{ ERACO: "제21대" }, { ERACO: "제22대" }];
    const fake = createFakeApi({ [STATS.election_info]: rows });
    const result = await handleHistory(fake.api, {}, 20);
    expect(fake.calls).toEqual([{ code: STATS.election_info, params: { pSize: 300 } }]);
    expect(result).toEqual({
      scope: "history", election_info: { 설명: "선거일·의원정수·임기", total: 2, items: rows },
    });
  });

  it("대수를 주면 다섯 통계를 각자의 대수 필드로 거르고 실패는 격리한다", async () => {
    const fake = createFakeApi({
      [STATS.election_info]: [{ ERACO: "제2대" }, { ERACO: "제21대" }],
      [STATS.speakers]: [{ UNIT_NM: "제21대", CHM_PN: "의장" }],
      [STATS.party_election_result]: [{ ORD_NO: "제21대" }, { ORD_NO: "제20대" }],
      [STATS.reelection_status]: new Error("재선 실패"),
      [STATS.women_members]: [{ ERACO: "제20대" }],
    });
    const result = await handleHistory(fake.api, { age: 21 }, 20);
    expect([...fake.codes()].sort()).toEqual(Object.values(STATS).sort());
    expect(result).toMatchObject({
      age: 21,
      election_info: { total: 1, items: [{ ERACO: "제21대" }] },
      speakers: { total: 1 },
      party_election_result: { total: 1 },
      reelection_status: { error: expect.stringContaining("재선 실패") },
      women_members: { total: 0, items: [] },
    });
  });
});

describe("handleEnglish", () => {
  it("이름을 대문자로 바꿔 NAAS_EN_NM으로 조회한다", async () => {
    const fake = createFakeApi({
      ENNAMEMBER: { totalCount: 3, rows: [{ NAAS_EN_NM: "PARK JUMIN", PLPT_NM: "DP", CMIT_NM: "Judiciary", GTELT_TMS: "20,21,22" }] },
    });
    const result = await handleEnglish(fake.api, { name: "Park Jumin", page: 2 }, 5);
    expect(fake.calls).toEqual([{ code: "ENNAMEMBER", params: { NAAS_EN_NM: "PARK JUMIN", pIndex: 2, pSize: 5 } }]);
    expect(result).toMatchObject({
      lang: "en", total: 3, returned: 1,
      items: [{ name: "PARK JUMIN", party: "DP", committees: "Judiciary", terms: "20,21,22", email: null }],
    });
  });

  it("이름이 없으면 이름 조건 없이 조회한다", async () => {
    const fake = createFakeApi();
    await handleEnglish(fake.api, {}, 20);
    expect(fake.calls[0].params).toEqual({ pIndex: 1, pSize: 20 });
  });
});
