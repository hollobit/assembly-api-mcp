import { describe, it, expect } from "vitest";
import { analyzeMember } from "../../src/tools/lite/member-analysis.js";
import { createFakeApi, type Stub } from "./helpers/fake-api.js";

const CODE = {
  bills: "nzmimeepazxkubdpn",
  plenary: "ncocpgfiaoituanbr",
  memberVote: "nojepdqqaweusdfbi",
  career: "nexgtxtmaamffofof",
  committeeCareer: "nyzrglyvagmrypezq",
  sns: "negnlnyvatsjwocar",
  reports: "nmfcjtvmajsbhhckf",
  speeches: "npeslxqbanwkimebr",
  petitions: "NAMEMBERLEGIPTT",
} as const;
const MEMBER = { name: "홍길동", monaCode: "M1" };
const TODAY = "2026-04-15";

function fullStubs(): Record<string, Stub> {
  return {
    [CODE.bills]: { totalCount: 42, rows: [{ BILL_ID: "PRC_B", BILL_NO: "1", BILL_NAME: "가법", COMMITTEE: "법사위", PROPOSE_DT: "2026-01-01", RST_PROPOSER: "홍길동" }] },
    [CODE.plenary]: [
      { BILL_ID: "PRC_1", BILL_NO: "1", BILL_NAME: "표결법", PROC_DT: "2026-03-01", PROC_RESULT_CD: "원안가결" },
      { BILL_NO: "2", BILL_NAME: "의안ID 없는 안건" },
      { BILL_ID: "PRC_3", BILL_NO: "3", BILL_NAME: "기록 없는 법" },
    ],
    [CODE.memberVote]: (p) => (p.BILL_ID === "PRC_1" ? [{ RESULT_VOTE_MOD: "찬성" }] : []),
    [CODE.career]: [{ FRTO_DATE: "2020~2024", PROFILE_SJ: "제21대 국회의원" }],
    [CODE.committeeCareer]: [{ FRTO_DATE: "2024~", PROFILE_SJ: "법사위원" }],
    [CODE.sns]: [{ T_URL: " https://x.com/a ", F_URL: "", Y_URL: null, B_URL: "https://blog" }],
    [CODE.reports]: { totalCount: 6, rows: [{ TITLE: "의정보고", PUBLISHER: "홍길동", PUBLISH_DT: "2026-01", DETAIL_VIEW_URL: "https://r" }] },
    [CODE.speeches]: { totalCount: 8, rows: [{ TITLE: "본회의", TAKING_DATE: "2026-02-01", ESSENTIAL_PERSON: " 홍길동 ", LINK_URL: "https://v" }] },
    [CODE.petitions]: { totalCount: 2, rows: [{ PTT_NO: "9", PTT_TTL: "나 청원", RCP_DT: "2026-02-02", JRCMIT_NM: "행안위", LINK_URL: "https://p" }] },
  };
}

describe("analyzeMember", () => {
  it("모든 섹션을 채운다", async () => {
    const result = await analyzeMember(createFakeApi(fullStubs()).api, MEMBER, 22, TODAY);
    expect(result).toEqual({
      bills: {
        total: 42,
        items: [{ 의안ID: "PRC_B", 의안번호: "1", 의안명: "가법", 소관위원회: "법사위", 제안일: "2026-01-01", 처리상태: "계류", 대표발의자: "홍길동" }],
      },
      recent_votes: [
        { 의안번호: "1", 의안명: "표결법", 의결일: "2026-03-01", 결과: "원안가결", 의원표결: "찬성" },
        { 의안번호: "3", 의안명: "기록 없는 법", 의결일: null, 결과: null, 의원표결: "기록 없음" },
      ],
      career: [{ 기간: "2020~2024", 내용: "제21대 국회의원" }],
      committee_career: [{ 기간: "2024~", 내용: "법사위원" }],
      sns: { X: "https://x.com/a", 블로그: "https://blog" },
      reports: { total: 6, items: [{ 제목: "의정보고", 발행: "홍길동", 일시: "2026-01", 링크: "https://r" }] },
      speeches: { total: 8, items: [{ 회의: "본회의", 일자: "2026-02-01", 발언: "홍길동", 영상: "https://v" }] },
      petitions: {
        total: 2,
        items: [{ 청원번호: "9", 청원명: "나 청원", 접수일: "2026-02-02", 소관위원회: "행안위", 의결결과: null, 링크: "https://p" }],
      },
    });
  });

  it("API마다 맞는 인자를 보낸다", async () => {
    const fake = createFakeApi(fullStubs());
    await analyzeMember(fake.api, MEMBER, 22, TODAY);
    expect(fake.paramsOf(CODE.bills)).toEqual([{ AGE: 22, PROPOSER: "홍길동", pSize: 10 }]);
    expect(fake.paramsOf(CODE.plenary)).toEqual([{ AGE: 22, pSize: 10 }]);
    // 의안ID가 없는 안건은 묻지 않는다
    expect(fake.paramsOf(CODE.memberVote)).toEqual([
      { AGE: 22, BILL_ID: "PRC_1", MONA_CD: "M1", pSize: 1 },
      { AGE: 22, BILL_ID: "PRC_3", MONA_CD: "M1", pSize: 1 },
    ]);
    expect(fake.paramsOf(CODE.career)).toEqual([{ MONA_CD: "M1", pSize: 300 }]);
    expect(fake.paramsOf(CODE.committeeCareer)).toEqual([{ MONA_CD: "M1", pSize: 300 }]);
    expect(fake.paramsOf(CODE.sns)).toEqual([{ MONA_CD: "M1" }]);
    expect(fake.paramsOf(CODE.reports)).toEqual([{ PUBLISHER: "홍길동", pSize: 5 }]);
    expect(fake.paramsOf(CODE.speeches)).toEqual([{ CT1: 22, TAKING_DATE: "2026", ESSENTIAL_PERSON: "홍길동", pSize: 5 }]);
    expect(fake.paramsOf(CODE.petitions)).toEqual([{ NAAS_CD: "M1", pSize: 5 }]);
  });

  it("안건별 표결 조회가 실패하면 '기록 없음'이 아니라 '조회 실패'로 표시한다", async () => {
    const fake = createFakeApi({
      ...fullStubs(),
      [CODE.memberVote]: (p) => {
        if (p.BILL_ID === "PRC_3") throw new Error("x");
        return [{ RESULT_VOTE_MOD: "반대" }];
      },
    });
    const result = await analyzeMember(fake.api, MEMBER, 22, TODAY);
    expect(result.recent_votes).toMatchObject([{ 의원표결: "반대" }, { 의원표결: "조회 실패" }]);
  });

  it("하위 조회 하나가 실패하면 그 섹션만 비고 section_errors에 남는다", async () => {
    const fake = createFakeApi({ ...fullStubs(), [CODE.career]: new Error("경력 실패") });
    const result = await analyzeMember(fake.api, MEMBER, 22, TODAY);
    expect(result.section_errors).toEqual({ career: expect.stringContaining("경력 실패") });
    expect(result.career).toEqual([]);
    expect(result).toMatchObject({ bills: { total: 42 }, petitions: { total: 2 } });
    expect(result.recent_votes).toHaveLength(2);
  });

  it("본회의 목록 조회가 실패하면 recent_votes만 빈다", async () => {
    const fake = createFakeApi({ ...fullStubs(), [CODE.plenary]: new Error("표결 실패") });
    const result = await analyzeMember(fake.api, MEMBER, 22, TODAY);
    expect(result.recent_votes).toEqual([]);
    expect(result.section_errors).toEqual({ votes: expect.stringContaining("표결 실패") });
  });

  it("의원코드가 없으면 이름으로 조회하고 청원은 부르지 않는다", async () => {
    const fake = createFakeApi(fullStubs());
    const result = await analyzeMember(fake.api, { name: "홍길동", monaCode: "" }, 22, TODAY);
    expect(fake.paramsOf(CODE.career)).toEqual([{ HG_NM: "홍길동", pSize: 300 }]);
    expect(fake.paramsOf(CODE.memberVote)[0]).toMatchObject({ HG_NM: "홍길동" });
    expect(fake.codes()).not.toContain(CODE.petitions);
    expect(result.section_errors).toEqual({ petitions: expect.stringContaining("의원코드 없음") });
  });

  it("SNS가 없으면 null이다", async () => {
    const result = await analyzeMember(createFakeApi().api, MEMBER, 22, TODAY);
    expect(result.sns).toBeNull();
    expect(result).not.toHaveProperty("section_errors");
  });
});
