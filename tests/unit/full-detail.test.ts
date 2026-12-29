/**
 * Full 프로필 상세 도구 — committee_detail, bill_detail
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { API_CODES } from "../../src/api/codes.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const runner = createToolRunner(testConfig({ profile: "full" }));

describe("committee_detail", () => {
  const committees = [
    { COMMITTEE_NAME: "국방위원회", HR_DEPT_CD: "1", LIMIT_CNT: 17, CURR_CNT: 17 },
    { COMMITTEE_NAME: "정무위원회", HR_DEPT_CD: "2", LIMIT_CNT: 24, CURR_CNT: 24 },
  ];
  const members = [
    { DEPT_NM: "국방위원회", HG_NM: "김국방", POLY_NM: "가당", ORIG_NM: "서울", JOB_RES_NM: "위원장" },
    { DEPT_NM: "정무위원회", HG_NM: "이정무", POLY_NM: "나당", ORIG_NM: "부산", JOB_RES_NM: "위원" },
    { DEPT_NM: "국방위원회", HG_NM: "박국방", POLY_NM: "나당", ORIG_NM: "대구", JOB_RES_NM: "위원" },
  ];

  it("위원회 이름을 주면 그 위원회의 위원만 돌려준다", async () => {
    stubUpstream({ [API_CODES.COMMITTEE_INFO]: committees, [API_CODES.COMMITTEE_MEMBERS]: members });
    const { payload } = await runner.run("committee_detail", { committee_name: "국방위", include_members: true });
    expect(payload.status).toBe("OK");
    expect(payload.member_count).toBe(2);
    expect((payload.members as Record<string, unknown>[]).map((m) => m["이름"])).toEqual(["김국방", "박국방"]);
    expect((payload.committees as unknown[])).toHaveLength(1);
  });

  it("위원 명단은 전체를 받아 거른다 (기본 페이지 크기로 자르지 않는다)", async () => {
    const urls = stubUpstream({ [API_CODES.COMMITTEE_INFO]: committees, [API_CODES.COMMITTEE_MEMBERS]: members });
    await runner.run("committee_detail", { committee_name: "국방위", include_members: true });
    const memberCall = urls.find((url) => codeOf(url) === API_CODES.COMMITTEE_MEMBERS);
    expect(Number(memberCall?.searchParams.get("pSize"))).toBeGreaterThanOrEqual(500);
  });

  it("이름 없이 부르면 전체 위원회 목록을 준다", async () => {
    stubUpstream({ [API_CODES.COMMITTEE_INFO]: committees });
    const { payload } = await runner.run("committee_detail", {});
    expect(payload.total).toBe(2);
    expect(payload.members).toBeUndefined();
  });

  it("없는 위원회는 NOT_FOUND", async () => {
    stubUpstream({ [API_CODES.COMMITTEE_INFO]: committees });
    const { payload } = await runner.run("committee_detail", { committee_name: "없는위원회" });
    expect(payload.status).toBe("NOT_FOUND");
  });

  it("업스트림 오류는 오류 상태로 돌려준다", async () => {
    stubUpstream({ [API_CODES.COMMITTEE_INFO]: new Error("fetch failed") });
    const { payload, isError } = await runner.run("committee_detail", {});
    expect(isError).toBe(true);
    expect(payload.status).toBe("NETWORK_ERROR");
  });
});

describe("bill_detail", () => {
  it("bill_id가 없으면 인자 오류", async () => {
    stubUpstream();
    const { payload, isError } = await runner.run("bill_detail", {});
    expect(isError).toBe(true);
    expect(String(payload.status)).toMatch(/PARAMETER/);
  });

  it("의안을 찾지 못하면 NOT_FOUND", async () => {
    stubUpstream();
    const { payload } = await runner.run("bill_detail", { bill_id: "2299999" });
    expect(payload.status).toBe("NOT_FOUND");
  });
});

describe("빠뜨림 없는 응답", () => {
  const committees = [{ COMMITTEE_NAME: "국방위원회", HR_DEPT_CD: "1" }];

  it("committee_detail: 위원 명단 조회가 실패하면 INCOMPLETE와 section_errors로 알린다", async () => {
    stubUpstream({ [API_CODES.COMMITTEE_INFO]: committees, [API_CODES.COMMITTEE_MEMBERS]: new Error("fetch failed") });
    const { payload } = await runner.run("committee_detail", { committee_name: "국방위", include_members: true });
    expect(payload.status).toBe("INCOMPLETE");
    expect(payload.section_errors).toHaveProperty("members");
    expect((payload.committees as unknown[])).toHaveLength(1);
  });

  it("assembly_bill 추적: 심사 이력 조회가 실패하면 INCOMPLETE", async () => {
    stubUpstream({
      nzmimeepazxkubdpn: [{ BILL_ID: "PRC_1", BILL_NO: "2200001", BILL_NAME: "인공지능법" }],
      [API_CODES.BILL_REVIEW]: new Error("fetch failed"),
    });
    const { payload } = await runner.run("assembly_bill", { keywords: "인공지능", include_history: true });
    expect(payload.status).toBe("INCOMPLETE");
    expect(payload.section_errors).toHaveProperty("history");
    expect(payload.total).toBe(1);
  });

  it("assembly_bill: bill_type과 함께 준 status는 적용되지 않는다고 알린다", async () => {
    stubUpstream({ ALLBILLV2: [{ BILL_NO: "1", BILL_NM: "법" }] });
    const { payload } = await runner.run("assembly_bill", { bill_type: "all", status: "pending", proposer: "홍길동" });
    expect(String(payload.notice)).toContain("proposer·status");
  });

  it("assembly_session 회의록: 6개월을 넘는 범위는 조회한 해를 알린다", async () => {
    stubUpstream();
    const { payload } = await runner.run("assembly_session", { type: "meeting", date_from: "2024-06-01", date_to: "2026-12-31" });
    expect(String(payload.notice)).toContain("2024년 회의만");
  });
});
