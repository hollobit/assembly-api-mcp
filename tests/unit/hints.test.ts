import { describe, it, expect } from "vitest";
import { hintsFor } from "../../src/tools/shared/hints.js";

const rows = (n: number): Record<string, unknown>[] => Array.from({ length: n }, () => ({}));

/** query_assembly의 next는 다음 페이지 안내뿐이다 */
function nextPage(args: Record<string, unknown>, total: number, returned: number): readonly string[] | undefined {
  return hintsFor("query_assembly", args, { total, items: rows(returned) }, "lite").next;
}

describe("다음 페이지 안내", () => {
  it.each([
    ["첫 쪽", {}, 45, 20, ["다음 페이지: page=2"]],
    ["중간 쪽", { page: 2 }, 45, 20, ["다음 페이지: page=3"]],
    ["마지막 쪽", { page: 3 }, 45, 5, []],
    ["딱 나누어떨어지는 마지막 쪽", { page: 2 }, 40, 20, []],
    ["page_size 지정", { page: 2, page_size: 5 }, 11, 5, ["다음 페이지: page=3, page_size=5"]],
    ["page_size 지정 마지막 쪽", { page: 3, page_size: 5 }, 11, 1, []],
    ["빈 결과", {}, 45, 0, []],
  ])("%s", (_label, args, total, returned, expected) => {
    expect(nextPage(args, total, returned)).toEqual(expected);
  });

  // 도구는 page_size를 최대 100으로 줄여 조회한다: 2쪽까지 200건을 받았고 100건이 남았다
  it("page_size가 최대값을 넘어도 남은 쪽을 안내한다", () => {
    expect(nextPage({ page: 2, page_size: 500 }, 300, 100)).toEqual(["다음 페이지: page=3, page_size=100"]);
  });
});

describe("도구별 안내", () => {
  it("의원 1명이면 이름을 넣은 분석·법안 호출을 준다", () => {
    const { next } = hintsFor("assembly_member", {}, { total: 1, member: { 이름: "박주민" } }, "lite");
    expect(next).toEqual([
      expect.stringContaining('assembly_member(name="박주민", analyze=true)'),
      expect.stringContaining('assembly_bill(proposer="박주민")'),
    ]);
  });

  it("이미 분석한 결과에는 분석을 다시 권하지 않는다", () => {
    const { next } = hintsFor("assembly_member", {}, { member: { 이름: "박주민" }, bills: {} }, "lite");
    expect(next?.join()).not.toContain("analyze=true");
  });

  it("법안 상세는 표결을, full에서는 bill_detail도 안내한다", () => {
    const payload = { total: 1, items: [{ 의안번호: "2203072", 의안ID: "PRC_1" }] };
    const lite = hintsFor("assembly_bill", { bill_id: "PRC_1" }, payload, "lite").next ?? [];
    const full = hintsFor("assembly_bill", { bill_id: "PRC_1" }, payload, "full").next ?? [];
    expect(lite).toEqual([
      expect.stringContaining('assembly_session(type="vote", bill_id="2203072")'),
      expect.stringContaining("include_summary=true"),
    ]);
    expect(full).toHaveLength(3);
    expect(full[2]).toContain('bill_detail(bill_id="2203072"');
    // 제안이유를 이미 받았으면 다시 권하지 않는다
    const withSummary = hintsFor("assembly_bill", { bill_id: "PRC_1", include_summary: true }, payload, "lite").next ?? [];
    expect(withSummary).toHaveLength(1);
  });

  it("회의록 목록은 첫 회의의 conf_id를 넣고, 상세에서는 넣지 않는다", () => {
    const payload = { mode: "meeting", total: 1, items: [{ 회의록ID: "50" }] };
    expect(hintsFor("assembly_session", {}, payload, "lite").next).toEqual([expect.stringContaining('conf_id="50"')]);
    expect(hintsFor("assembly_session", { conf_id: "50" }, payload, "lite").next).toEqual([]);
  });

  it("위원회의 위원 명단 도구는 프로필에 맞춘다", () => {
    const payload = { type: "committee", total: 1, items: [{ 위원회명: "법제사법위원회" }] };
    expect(hintsFor("assembly_org", {}, payload, "lite").next?.[0]).toContain("assembly_org(");
    expect(hintsFor("assembly_org", {}, payload, "full").next?.[0]).toContain("committee_detail(");
  });

  it("discover_apis는 찾은 코드로 이어지는 호출을 준다", () => {
    const { next } = hintsFor("discover_apis", { keyword: "청원" }, { items: [{ api_code: "PTTRCP" }] }, "lite");
    expect(next).toEqual([
      expect.stringContaining('discover_apis(api_code="PTTRCP")'), expect.stringContaining('query_assembly(api_code="PTTRCP"'),
    ]);
  });

  it("모르는 도구는 빈 안내다", () => {
    expect(hintsFor("no_such_tool", {}, { total: 0 }, "lite")).toEqual({});
  });
});

describe("의안 상세: 대안반영폐기된 원안에는 표결 조회를 권하지 않는다 (1.1.16 검토)", () => {
  const next = (payload: Record<string, unknown>): string => (hintsFor("bill_detail", { bill_id: "2203072" }, payload, "full").next ?? []).join("\n");

  it.each([
    ["처리상태", { detail: { 처리상태: "본회의 대안반영폐기" } }],
    ["본회의 결과", { lifecycle: { 본회의_결과: "대안반영폐기" } }],
    ["소관위 처리결과", { lifecycle: { 소관위_처리결과: "대안반영폐기" } }],
  ])("%s로 알 수 있으면 대안에서 표결했다고 안내한다", (_label, payload) => {
    const lines = next(payload);
    expect(lines).not.toContain('type="vote"');
    expect(lines).toContain("대안");
    expect(lines).toContain('bill_type="alternative"');
  });

  // 1.1.17 검토: 표결·요약·회의록만 고른 응답에는 detail도 lifecycle도 없어 원안의 표결 조회를 권했다
  it("도구가 늘 싣는 disposition으로 알고, 대안을 같은 대수에서 찾는 인자를 준다", () => {
    const search = { committee: "과학기술정보방송통신위원회", age: 22, bill_type: "alternative" };
    const lines = next({ vote: null, disposition: { 처리상태: "본회의 대안반영폐기", 대안반영폐기: true, 대안_검색: search } });
    expect(lines).not.toContain('type="vote"');
    expect(lines).toContain(`assembly_bill(${JSON.stringify(search)})`);
    expect(lines).toContain('"age":22');
  });

  it("disposition이 대안반영폐기가 아니면 표결 조회를 안내한다", () => {
    expect(next({ disposition: { 처리상태: "본회의 원안가결", 대안반영폐기: false } })).toContain('type="vote"');
  });

  it("그 밖의 의안에는 전과 같이 표결 조회를 안내한다", () => {
    expect(next({ detail: { 처리상태: "본회의 원안가결" } })).toContain('assembly_session(type="vote", bill_id="2203072")');
    expect(next({})).toContain('type="vote"');
  });
});
