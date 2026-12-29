import { describe, it, expect } from "vitest";
import {
  allCatalogEntries,
  findCatalogEntry,
  requiredParams,
  searchCatalog,
  type CatalogEntry,
} from "../../src/api/catalog.js";

const MEMBER_VOTE = { code: "nojepdqqaweusdfbi", infId: "OPR1MQ000998LC12535" };

function mustFind(key: string): CatalogEntry {
  const entry = findCatalogEntry(key);
  if (!entry) throw new Error(`카탈로그에 ${key}가 없습니다`);
  return entry;
}

describe("findCatalogEntry", () => {
  it.each([
    ["코드", MEMBER_VOTE.code],
    ["대문자 코드", MEMBER_VOTE.code.toUpperCase()],
    ["INF_ID", MEMBER_VOTE.infId],
    ["소문자 INF_ID", MEMBER_VOTE.infId.toLowerCase()],
    ["앞뒤 공백", `  ${MEMBER_VOTE.code} `],
  ])("%s로 찾는다", (_label, key) => {
    expect(findCatalogEntry(key)).toMatchObject(MEMBER_VOTE);
  });

  it("없는 코드는 undefined다", () => {
    expect(findCatalogEntry("NO_SUCH_API")).toBeUndefined();
  });

  it("호출 코드는 카탈로그에서 유일하다", () => {
    const codes = allCatalogEntries().flatMap((e) => (e.code ? [e.code.toLowerCase()] : []));
    expect(new Set(codes).size).toBe(codes.length);
  });
});

describe("공식 목록에 없는 보충 항목", () => {
  it("ALLBILLV2는 ERACO가 필수이고 제안자 구분으로 거를 수 있다", () => {
    const entry = mustFind("ALLBILLV2");
    expect(requiredParams(entry).map((p) => p.name)).toEqual(["ERACO"]);
    expect(entry.params.map((p) => p.name)).toContain("PPSR_KND");
  });

  it("BPMBILLSUMMARY는 의안번호가 필수다 (의안ID로는 조회되지 않는다)", () => {
    const entry = mustFind("bpmbillsummary");
    expect(requiredParams(entry).map((p) => p.name)).toEqual(["BILL_NO"]);
    expect(entry.fields.map((f) => f.name)).toContain("SUMMARY");
  });

  it("제안이유로 검색하면 찾을 수 있다", () => {
    expect(searchCatalog({ keyword: "제안이유" }).map((e) => e.code)).toContain("BPMBILLSUMMARY");
  });
});

describe("requiredParams", () => {
  it("PTTCNTMAIN은 ERACO가 필수다", () => {
    expect(requiredParams(mustFind("PTTCNTMAIN")).map((p) => p.name)).toEqual(["ERACO"]);
  });

  it("의원별 표결정보는 BILL_ID와 AGE가 필수다", () => {
    expect(requiredParams(mustFind(MEMBER_VOTE.code)).map((p) => p.name).sort()).toEqual(["AGE", "BILL_ID"]);
  });

  it("필수 인자가 없는 API는 빈 배열이다", () => {
    expect(requiredParams(mustFind("ALLSCHEDULE"))).toEqual([]);
  });
});

describe("searchCatalog", () => {
  it("조건이 없으면 전체를 돌려준다", () => {
    expect(searchCatalog({})).toHaveLength(allCatalogEntries().length);
  });

  it("여러 단어는 순서와 무관하게 모두 포함해야 한다", () => {
    expect(searchCatalog({ keyword: "청원 통계" }).map((e) => e.code)).toEqual(["PTTCNTMAIN"]);
    expect(searchCatalog({ keyword: "  통계   청원 " }).map((e) => e.code)).toEqual(["PTTCNTMAIN"]);
  });

  it("이름에 일치하는 항목이 설명에만 일치하는 항목보다 앞에 온다", () => {
    const flags = searchCatalog({ keyword: "국회의원" }).map((e) => e.name.includes("국회의원"));
    expect(flags).toContain(true);
    expect(flags).toContain(false);
    expect(flags.lastIndexOf(true)).toBeLessThan(flags.indexOf(false));
  });

  it("카테고리는 분류와 기관명 모두에 적용된다", () => {
    const found = searchCatalog({ category: "예산정책처" });
    expect(found.length).toBeGreaterThan(0);
    expect(found.every((e) => `${e.category} ${e.org}`.includes("예산정책처"))).toBe(true);
  });

  it("키워드와 카테고리를 함께 만족해야 한다", () => {
    expect(searchCatalog({ keyword: "청원", category: "국회 민원" }).length).toBeGreaterThan(0);
    expect(searchCatalog({ keyword: "청원", category: "예산정책처" })).toEqual([]);
  });

  it("코드 일부를 대소문자 구분 없이 찾는다", () => {
    expect(searchCatalog({ keyword: "pttcnt" }).map((e) => e.code)).toEqual(["PTTCNTMAIN"]);
  });
});
