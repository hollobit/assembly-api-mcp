import { describe, it, expect } from "vitest";
import {
  ageFromBillNo,
  fetchProposers,
  formatBillCore,
  formatLifecycle,
  isBillNo,
  resolveBill,
  summarizeStatus,
} from "../../src/tools/shared/bill-lookup.js";
import { createFakeApi } from "./helpers/fake-api.js";

describe("isBillNo / ageFromBillNo", () => {
  it.each([
    ["2203072", true], [" 2203072 ", true], ["170123", true],
    ["12345", false], ["123456789", false], ["PRC_A1B2", false], ["", false],
  ])("isBillNo(%j) = %s", (value, expected) => {
    expect(isBillNo(value)).toBe(expected);
  });

  it("7자리 번호의 앞 두 자리가 대수다", () => {
    expect(ageFromBillNo("2203072")).toBe(22);
    expect(ageFromBillNo("1900001")).toBe(19);
  });

  it("17대까지 쓰인 6자리 번호도 앞 두 자리가 대수다", () => {
    expect(ageFromBillNo("178162")).toBe(17);
  });

  it("추정할 수 없으면 기본값을 쓴다", () => {
    expect(ageFromBillNo("")).toBe(22);
    expect(ageFromBillNo("", 20)).toBe(20);
    expect(ageFromBillNo("0012345", 20)).toBe(20);
    expect(ageFromBillNo("22030720", 20)).toBe(20);
    expect(ageFromBillNo("PRC_A1B", 20)).toBe(20);
  });
});

describe("resolveBill", () => {
  it("의안번호는 ALLBILL에 BILL_NO로 조회한다", async () => {
    const row = { BILL_ID: "PRC_1", BILL_NO: "2103072" };
    const fake = createFakeApi({ ALLBILL: [row] });
    expect(await resolveBill(fake.api, " 2103072 ")).toEqual({ row, billId: "PRC_1", billNo: "2103072", age: 21, ageKnown: true });
    expect(fake.calls).toEqual([{ code: "ALLBILL", params: { BILL_NO: "2103072", pSize: 1 } }]);
  });

  it("대수는 행의 표기(ERACO)를 먼저 읽고, 알 수 없으면 현재 대수로 가정했다고 표시한다", async () => {
    const written = createFakeApi({ BILLINFODETAIL: [{ ERACO: "제20대", BILL_NO: "2203072" }] });
    expect(await resolveBill(written.api, "PRC_1")).toMatchObject({ age: 20, ageKnown: true });
    const unknown = createFakeApi({ BILLINFODETAIL: [{ BILL_NM: "법률안" }] });
    expect(await resolveBill(unknown.api, "PRC_1")).toMatchObject({ ageKnown: false });
  });

  it("의안ID는 BILLINFODETAIL에 BILL_ID로 조회한다", async () => {
    const fake = createFakeApi({ BILLINFODETAIL: [{ BILL_NO: "2203072" }] });
    expect(await resolveBill(fake.api, "PRC_1")).toMatchObject({ billId: "PRC_1", billNo: "2203072", age: 22 });
    expect(fake.calls).toEqual([{ code: "BILLINFODETAIL", params: { BILL_ID: "PRC_1", pSize: 1 } }]);
  });

  it("없으면 undefined, API 오류는 던진다", async () => {
    expect(await resolveBill(createFakeApi().api, "PRC_X")).toBeUndefined();
    expect(await resolveBill(createFakeApi().api, "2299999")).toBeUndefined();
    await expect(resolveBill(createFakeApi({ ALLBILL: new Error("down") }).api, "2203072")).rejects.toThrow("down");
  });
});

describe("summarizeStatus", () => {
  const steps = [
    [{}, "접수"],
    [{ JRCMIT_CMMT_DT: "d" }, "소관위 회부"],
    [{ JRCMIT_PRSNT_DT: "d" }, "소관위 심사 중"],
    [{ JRCMIT_PROC_RSLT: "대안반영폐기" }, "소관위 대안반영폐기"],
    [{ LAW_PROC_RSLT: "수정가결" }, "법사위 수정가결"],
    [{ RGS_CONF_RSLT: "원안가결" }, "본회의 원안가결"],
    [{ GVRN_TRSF_DT: "d" }, "정부이송"],
    [{ PROM_DT: "d" }, "공포"],
  ] as const;

  it("단계가 쌓일 때마다 가장 나중 단계를 고른다", () => {
    steps.forEach(([, expected], i) => {
      const row = Object.assign({}, ...steps.slice(0, i + 1).map(([r]) => r)) as Record<string, unknown>;
      expect(summarizeStatus(row)).toBe(expected);
    });
  });
});

describe("formatLifecycle / formatBillCore", () => {
  it("빈 문자열과 누락은 null이 되고 단계별 필드를 옮긴다", () => {
    const life = formatLifecycle({
      JRCMIT_NM: "법사위", JRCMIT_CMMT_DT: "2026-01-02", LAW_PROC_DT: "", RGS_RSLN_DT: "2026-03-01", PROM_NO: "20001",
    });
    expect(life).toMatchObject({
      소관위원회: "법사위", 소관위_회부일: "2026-01-02", 법사위_처리일: null, 본회의_의결일: "2026-03-01",
      공포일: null, 공포번호: "20001",
    });
    expect(Object.values(life)).not.toContain(undefined);
  });

  it("BILLINFODETAIL 필드로 기본정보를 만든다", () => {
    const row = {
      BILL_NM: "가법", BILL_KND: "법률안", PPSR: "홍길동의원 등 10인", PPSR_KIND: "의원",
      PPSL_DT: "2026-01-01", JRCMIT_NM: "법사위", JRCMIT_CMMT_DT: "2026-01-02",
    };
    expect(formatBillCore({ row, billId: "PRC_1", billNo: "2203072", age: 22, ageKnown: true })).toMatchObject({
      의안ID: "PRC_1", 의안번호: "2203072", 의안명: "가법", 의안종류: "법률안", 제안자: "홍길동의원 등 10인",
      제안자구분: "의원", 제안일: "2026-01-01", 대수: 22, 소관위원회: "법사위", 처리상태: "소관위 회부",
      상세링크: "https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_1",
    });
  });

  it("ALLBILL의 다른 필드명(PPSR_NM, PPSR_KND)과 ID 없는 경우를 처리한다", () => {
    const core = formatBillCore({
      row: { PPSR_NM: "정부", PPSR_KND: "정부", LINK_URL: "https://x.kr" }, billId: "", billNo: "", age: 22, ageKnown: false,
    });
    expect(core).toMatchObject({
      의안ID: null, 의안번호: null, 제안자: "정부", 제안자구분: "정부", 상세링크: "https://x.kr",
    });
  });
});

describe("fetchProposers", () => {
  it("BILL_ID로 조회해 총건수와 명단을 돌려준다", async () => {
    const fake = createFakeApi({
      BILLINFOPPSR: { totalCount: 12, rows: [{ PPSR_NM: "홍길동", PPSR_POLY_NM: "갑당", REP_DIV: "대표발의", PPSR_ROLE: "", NASS_CD: "X1" }] },
    });
    expect(await fetchProposers(fake.api, "PRC_1", 50)).toEqual({
      total: 12,
      items: [{ 이름: "홍길동", 정당: "갑당", 대표구분: "대표발의", 역할: null, 의원코드: "X1" }],
    });
    expect(fake.calls).toEqual([{ code: "BILLINFOPPSR", params: { BILL_ID: "PRC_1", pSize: 50 } }]);
  });

  it.each([[0, 1], [1000, 300]])("limit %i은 pSize %i로 보정한다", async (limit, pSize) => {
    const fake = createFakeApi();
    await fetchProposers(fake.api, "PRC_1", limit);
    expect(fake.calls[0].params.pSize).toBe(pSize);
  });
});
