/**
 * 검색 경로별 조건표, 영문 검색, 통계 보조 표의 실패 알림 (1.1.7)
 *
 * 1.1.6 검토에서 나온, 정상처럼 보이지만 틀린 응답을 막는다:
 *   - 처리 완료·최근 본회의 검색에 committee를 줘도 전체 위원회 목록이 온다 (인자 이름이 달랐다)
 *   - 영문 검색이 제목 조건을 반영하지 않고, 처리된 의안을 "계류"로 표시한다
 *   - 통계의 계류·역대 표 조회가 실패해도 OK로 온다
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { findCatalogEntry } from "../../src/api/catalog.js";
import { API_CODES, CURRENT_AGE } from "../../src/api/codes.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { ignoredArgs } from "../../src/tools/lite/bill-args.js";
import { SEARCH_ROUTES, buildQuery, selectSearchRoute } from "../../src/tools/lite/bill-search.js";
import { codeOf, stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

const ENGLISH = "ENBCONFBILL";
const COMMITTEE_PENDING = "ndiwuqmpambgvnfsj";
const PAST_AGE = CURRENT_AGE - 1;
const row = { BILL_ID: "PRC_1", BILL_NO: "2223414", BILL_NAME: "소득세법 일부개정법률안", CURR_COMMITTEE: "교육위원회" };
const sentTo = (urls: readonly URL[], code: string): URLSearchParams =>
  (urls.find((u) => codeOf(u) === code) ?? new URL("http://none")).searchParams;

describe("검색 경로 조건표", () => {
  it.each(Object.values(SEARCH_ROUTES))("$key: 보내는 인자 이름이 모두 그 API의 명세에 있다", (route) => {
    const entry = findCatalogEntry(route.apiCode);
    // 명세가 없는 API는 대조할 수 없다. 있는 API는 하나도 빠짐없이 맞아야 한다.
    if (!entry || entry.params.length === 0) return;
    const known = entry.params.map((p) => p.name);
    const sent = [...Object.values(route.conditions), ...(route.age === "none" ? [] : [route.age])];
    expect(known).toEqual(expect.arrayContaining(sent));
  });

  it.each([
    [{}, "member"], [{ status: "all", committee: "교육위" }, "member"],
    [{ status: "pending" }, "pending"], [{ status: "pending", committee: "교육위" }, "committeePending"],
    [{ status: "processed" }, "processed"], [{ status: "recent" }, "recent"],
    [{ status: "recent", lang: "en" }, "recentEnglish"], [{ status: "processed", lang: "en" }, "processed"],
    [{ bill_type: "all", status: "recent", lang: "en" }, "all"],
  ])("%j → %s", (args, key) => {
    expect(selectSearchRoute(args).key).toBe(key);
  });

  it("표에 없는 조건은 상위 API에 보내지 않는다", () => {
    const query = buildQuery(SEARCH_ROUTES.recentEnglish, { bill_name: "Act", proposer: "홍", committee: "교육위", age: PAST_AGE }, 100);
    expect(query).toEqual({ BILL_NM: "Act" });
  });
});

describe("assembly_bill 검색 — 위원회 조건", () => {
  const runner = createToolRunner(testConfig());
  const args = { age: CURRENT_AGE, bill_name: "소득세법", committee: "교육위원회", strict: true, page_size: 5 };

  it.each([
    ["processed", API_CODES.BILL_PROCESSED, "CURR_COMMITTEE"],
    ["recent", API_CODES.RECENT_PLENARY_BILLS, "CURR_COMMITTEE"],
    ["pending", COMMITTEE_PENDING, "CURR_COMMITTEE"],
    ["all", API_CODES.MEMBER_BILLS, "COMMITTEE"],
  ])("status=%s는 소관위를 %s의 %s로 보낸다", async (status, code, name) => {
    const urls = stubUpstream({ [code]: [row] });
    const { payload } = await runner.run("assembly_bill", { ...args, status });
    expect(payload.status).toBe("OK");
    const sent = sentTo(urls, code);
    // 위원회명은 부분 일치를 위해 "위원회"를 뗀 형태로 나간다 (기존 정규화)
    expect(sent.get(name)).toBe("교육");
    // 다른 이름으로는 보내지 않는다 (무시되는 이름이 섞이면 조건이 빠진 것을 알 수 없다)
    expect(sent.has(name === "COMMITTEE" ? "CURR_COMMITTEE" : "COMMITTEE")).toBe(false);
    expect(sent.get("BILL_NAME")).toBe("소득세법");
  });

  it("통합 검색은 JRCMIT_NM으로 보낸다", async () => {
    const urls = stubUpstream({ [API_CODES.ALL_BILLS]: [{ BILL_NO: "1", BILL_NM: "소득세법" }] });
    await runner.run("assembly_bill", { ...args, bill_type: "all" });
    const sent = sentTo(urls, API_CODES.ALL_BILLS);
    expect(sent.get("JRCMIT_NM")).toBe("교육");
    expect(sent.get("BILL_NM")).toBe("소득세법");
    expect(sent.get("ERACO")).toBe(`제${String(CURRENT_AGE)}대`);
  });
});

describe("assembly_bill 검색 — 영문", () => {
  const runner = createToolRunner(testConfig());
  const english = [{ BILL_NM: "Special Act", PPSR_KIND_NM: "Member", PPSL_DT: "2026-01-02", CMIT_NM: "Education Committee", MSESS_RSLN_DT: "2026-03-04", LINK_URL: "https://x" }];

  it("제목은 BILL_NM으로만 보내고 대수는 보내지 않는다", async () => {
    const urls = stubUpstream({ [ENGLISH]: english });
    const { payload } = await runner.run("assembly_bill", { lang: "en", status: "recent", bill_name: "Spec", strict: true });
    expect(payload.status).toBe("OK");
    const sent = sentTo(urls, ENGLISH);
    expect(sent.get("BILL_NM")).toBe("Spec");
    expect(sent.has("BILL_NAME")).toBe(false);
    expect(sent.has("AGE")).toBe(false);
  });

  it("의결일과 위원회를 그대로 싣고, 결과를 계류로 채우지 않는다", async () => {
    stubUpstream({ [ENGLISH]: english });
    const { payload } = await runner.run("assembly_bill", { lang: "en", status: "recent" });
    const item = (payload.items as Record<string, unknown>[])[0];
    expect(item).toMatchObject({ 의안명: "Special Act", 소관위원회: "Education Committee", 본회의의결일: "2026-03-04", 처리상태: "결과 미제공" });
    expect(String(payload.notice)).toContain("대수를 구분하지 않은");
  });

  it("영문 API가 받지 않는 대수·위원회·제안자는 strict에서 조회 전에 거절한다", async () => {
    const urls = stubUpstream({ [ENGLISH]: english });
    const { payload } = await runner.run("assembly_bill", { lang: "en", status: "recent", bill_name: "Spec", age: CURRENT_AGE, committee: "Education", strict: true });
    expect(payload.status).toBe("INVALID_PARAMETER");
    expect(String(payload.error)).toContain("committee·age");
    expect(urls).toHaveLength(0);
  });

  it("기본 모드에서는 ignored_filters로 알린다", async () => {
    stubUpstream({ [ENGLISH]: english });
    const { payload } = await runner.run("assembly_bill", { lang: "en", status: "recent", age: PAST_AGE, proposer: "Hong" });
    expect(payload.ignored_filters).toEqual(["proposer", "age"]);
  });

  it("국문 검색의 age는 무시된 조건이 아니다", () => {
    expect(ignoredArgs("search", { status: "processed", age: PAST_AGE, committee: "교육위" })).toEqual([]);
    expect(ignoredArgs("search", { status: "recent", lang: "en", keyword: "Spec" })).toEqual([]);
    expect(ignoredArgs("search", { bill_type: "all", committee: "교육위", proposer: "홍" })).toEqual(["proposer"]);
  });
});

describe("assembly_bill 통계 — 보조 표의 실패", () => {
  const runner = createToolRunner(testConfig());
  const HISTORICAL = API_CODES.DISCOVERED_역대_의안_통계;
  const PENDING_STATS = "BILLCNTRSVT";
  const tables = {
    [API_CODES.BILL_STATS_MAIN]: [{ DIV_NM: "계" }], [API_CODES.BILL_STATS_PROPOSER]: [{ DIV_NM: "의원" }],
    [API_CODES.BILL_STATS_COMMITTEE]: [{ CMIT_NM: "법사위" }], [API_CODES.BILL_STATS_LAW_DIV]: [{ DIV_NM: "법률안" }],
    [API_CODES.BILL_STATS_LAW_COMMITTEE]: [{ CMIT_NM: "법사위" }],
  };

  it("계류 표 조회가 실패하면 INCOMPLETE와 실패한 표를 알리고, 성공한 표는 그대로 준다", async () => {
    stubUpstream({ ...tables, [PENDING_STATS]: new Error("network down") });
    const { payload } = await runner.run("assembly_bill", { mode: "stats", stats_detail: true });
    expect(payload.status).toBe("INCOMPLETE");
    expect((payload.pending_stats as Record<string, unknown>).error).toContain("network down");
    expect((payload.main as { items: unknown[] }).items).toHaveLength(1);
  });

  it("역대 표 조회가 실패해도 INCOMPLETE로 알린다", async () => {
    stubUpstream({ ...tables, [HISTORICAL]: new Error("network down") });
    const { payload } = await runner.run("assembly_bill", { mode: "stats", age: PAST_AGE - 1 });
    expect(payload.status).toBe("INCOMPLETE");
    expect((payload.historical_stats as Record<string, unknown>).error).toBeDefined();
  });

  it("정상 조회했는데 자료가 없으면 OK이고 null과 사유를 남긴다", async () => {
    stubUpstream(tables);
    const past = await runner.run("assembly_bill", { mode: "stats", age: PAST_AGE });
    expect(past.payload.status).toBe("OK");
    expect(past.payload.historical_stats).toBeNull();
    expect(String(past.payload.notice)).toContain("historical_stats");

    const current = await runner.run("assembly_bill", { mode: "stats", stats_detail: true });
    expect(current.payload.status).toBe("OK");
    expect(current.payload.pending_stats).toBeNull();
  });

  it("현재 대수에서는 역대 표를 부르지 않는다 (대상이 아니다)", async () => {
    const urls = stubUpstream(tables);
    const { payload } = await runner.run("assembly_bill", { mode: "stats" });
    expect(urls.map(codeOf)).not.toContain(HISTORICAL);
    expect("historical_stats" in payload).toBe(false);
  });
});
