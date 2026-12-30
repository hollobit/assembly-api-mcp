/**
 * 약칭 검색의 정식 법률명 후보 (1.1.14 검토 5절: "인공지능기본법"은 0건, 정식명은 40건)
 */
import { describe, expect, it } from "vitest";
import { type ApiClient } from "../../src/api/client.js";
import { API_CODES } from "../../src/api/codes.js";
import { lawNameOf, splitAbbreviation, suggestLawNames } from "../../src/tools/lite/bill-suggest.js";
import { handleSearch } from "../../src/tools/lite/bill-search.js";
import { finalize } from "../../src/tools/shared/register.js";
import { createFakeApi, type Params, type Row } from "./helpers/fake-api.js";
import { testConfig } from "./helpers/upstream.js";

const AI_ACT = "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법";
const BILLS: readonly Row[] = [
  { BILL_NM: `${AI_ACT} 일부개정법률안` },
  { BILL_NM: `${AI_ACT} 일부개정법률안(대안)` },
  { BILL_NM: "인공지능기술 기본법안" },
  { BILL_NM: "인공지능산업 육성 및 신뢰 확보에 관한 법률안" },
  { BILL_NM: "중대재해 처벌 등에 관한 법률 일부개정법률안" },
];
/** 통합 검색은 의안명 부분 일치다 */
const allBills = (p: Params): readonly Row[] => BILLS.filter((row) => String(row.BILL_NM).includes(String(p.BILL_NM)));

async function search(api: ApiClient, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const result = await handleSearch(api, args, 100);
  const done = finalize({ name: "assembly_bill", title: "", description: "", paged: true }, testConfig(), args, result);
  return JSON.parse(done.content[0].text) as Record<string, unknown>;
}

describe("약칭 나누기와 법률명 뽑기", () => {
  it.each([
    ["인공지능기본법", { core: "인공지능", kind: "기본법" }],
    ["전세사기 특별법", { core: "전세사기", kind: "특별법" }],
    ["중대재해처벌법", { core: "중대재해처벌", kind: "법" }],
  ])("%s", (name, parts) => expect(splitAbbreviation(name)).toEqual(parts));

  it.each(["인공지능", "법", "A법", "Framework Act"])("법 이름 꼴이 아니면 나누지 않는다: %s", (name) => {
    expect(splitAbbreviation(name)).toBeUndefined();
  });

  it.each([
    [`${AI_ACT} 일부개정법률안(대안)`, AI_ACT],
    ["국회법 전부개정법률안", "국회법"],
    ["인공지능기술 기본법안", "인공지능기술 기본법"],
    ["인공지능산업 육성 및 신뢰 확보에 관한 법률안", "인공지능산업 육성 및 신뢰 확보에 관한 법률"],
  ])("%s → %s", (bill, law) => expect(lawNameOf(bill)).toBe(law));
});

describe("0건인 의안명 검색", () => {
  it("약칭이면 핵심어가 들어 있고 같은 종류로 끝나는 법률명을 많은 순으로 제안한다", async () => {
    const { api } = createFakeApi({ [API_CODES.ALL_BILLS]: allBills });
    const payload = await search(api, { bill_name: "인공지능기본법" });
    expect(payload.status).toBe("NOT_FOUND");
    expect(payload.total).toBe(0);
    expect(payload.suggestions).toEqual([{ bill_name: AI_ACT, bills: 2 }, { bill_name: "인공지능기술 기본법", bills: 1 }]);
    expect(String(payload.hint)).toContain(`assembly_bill(bill_name="${AI_ACT}")`);
  });

  it("정식명에서 띄어 쓰인 약칭은 핵심어 앞부분으로 한 번 더 찾는다", async () => {
    const fake = createFakeApi({ [API_CODES.ALL_BILLS]: allBills });
    expect(await suggestLawNames(fake.api, "중대재해처벌법")).toEqual([{ bill_name: "중대재해 처벌 등에 관한 법률", bills: 1 }]);
    expect(fake.paramsOf(API_CODES.ALL_BILLS).map((p) => p.BILL_NM)).toEqual(["중대재해처벌", "중대재해"]);
  });

  it("후보가 없으면 suggestions를 싣지 않는다", async () => {
    const { api } = createFakeApi({ [API_CODES.ALL_BILLS]: allBills });
    const payload = await search(api, { bill_name: "김영란법" });
    expect(payload.status).toBe("NOT_FOUND");
    expect(payload.suggestions).toBeUndefined();
  });

  it("결과가 있거나, 법 이름 꼴이 아니거나, 영문 검색이거나, 2쪽이면 후보를 찾지 않는다", async () => {
    const fake = createFakeApi({ [API_CODES.MEMBER_BILLS]: [{ BILL_NAME: "국회법 일부개정법률안" }], [API_CODES.ALL_BILLS]: allBills });
    await search(fake.api, { bill_name: "국회법" });
    const empty = createFakeApi({ [API_CODES.ALL_BILLS]: allBills });
    await search(empty.api, { bill_name: "인공지능" });
    await search(empty.api, { bill_name: "Framework Act", status: "recent", lang: "en" });
    await search(empty.api, { bill_name: "인공지능기본법", page: 2 });
    expect(fake.codes()).not.toContain(API_CODES.ALL_BILLS);
    expect(empty.codes()).not.toContain(API_CODES.ALL_BILLS);
  });

  it("후보 찾기가 실패해도 원래의 0건 응답은 그대로 나간다", async () => {
    const { api } = createFakeApi({ [API_CODES.ALL_BILLS]: new Error("down") });
    const payload = await search(api, { bill_name: "인공지능기본법" });
    expect(payload.status).toBe("NOT_FOUND");
    expect(payload.suggestions).toBeUndefined();
  });

  it("지정한 대수에서 찾는다", async () => {
    const fake = createFakeApi({ [API_CODES.ALL_BILLS]: allBills });
    await search(fake.api, { bill_name: "인공지능기본법", age: 21 });
    expect(fake.paramsOf(API_CODES.ALL_BILLS)[0].ERACO).toBe("제21대");
  });
});
