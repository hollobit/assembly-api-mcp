import { describe, it, expect } from "vitest";
import { MAX_RESPONSE_CHARS, shrinkToFit, wrapError, wrapSuccess } from "../../src/tools/shared/envelope.js";

const KEYED = { keyless: false } as const;
const KEYLESS = { keyless: true } as const;
const HINTS = { next: ["다음 호출"], notFound: "조건을 바꾸세요" } as const;

describe("wrapSuccess — status", () => {
  it("결과가 있으면 OK와 returned, next를 붙인다", () => {
    expect(wrapSuccess({ total: 30, items: [1, 2] }, { ...KEYED, hints: HINTS })).toEqual({
      status: "OK", total: 30, items: [1, 2], returned: 2, next: ["다음 호출"],
    });
  });

  it("결과가 없으면 NOT_FOUND와 조건을 바꾸는 안내를 준다", () => {
    expect(wrapSuccess({ total: 0, items: [] }, { ...KEYED, hints: HINTS })).toEqual({
      status: "NOT_FOUND", total: 0, items: [], returned: 0, hint: "조건을 바꾸세요",
    });
  });

  it("도구가 준 hint와 안내를 함께 전한다", () => {
    const result = wrapSuccess({ total: 0, items: [], hint: "도구 안내" }, { ...KEYED, hints: HINTS });
    expect(result.hint).toBe("도구 안내 조건을 바꾸세요");
  });

  it("total이 모집단 크기인 도구는 matched로 판단한다", () => {
    expect(wrapSuccess({ total: 281, matched: 0, items: [] }, KEYED).status).toBe("NOT_FOUND");
    expect(wrapSuccess({ total: 281, matched: 1, items: [{}] }, KEYED).status).toBe("OK");
  });

  it("total이 0이어도 다른 섹션에 행이 있으면 OK다", () => {
    expect(wrapSuccess({ total: 0, items: [], stats: { items: [1] } }, KEYED).status).toBe("OK");
  });

  it.each([
    ["섹션의 error", { total: 0, library: { error: "boom" }, future: { total: 0, items: [] } }],
    ["section_errors", { total: 0, items: [], section_errors: { votes: "boom" } }],
  ])("빈 결과에 %s가 있으면 NOT_FOUND가 아니라 INCOMPLETE다", (_label, payload) => {
    const result = wrapSuccess(payload, { ...KEYED, hints: HINTS });
    expect(result.status).toBe("INCOMPLETE");
    expect(result.hint).toContain("단정하지 말고");
    expect(result.hint).not.toContain("조건을 바꾸세요");
    expect(result).not.toHaveProperty("next");
  });

  it("행이 있어도 일부 섹션이 실패했으면 INCOMPLETE이고 hint로 알린다", () => {
    const result = wrapSuccess({ total: 3, items: [1, 2, 3], section_errors: { votes: "boom" } }, KEYED);
    expect(result.status).toBe("INCOMPLETE");
    expect(result.hint).toContain("일부 조회가 실패");
  });

  it("section_errors가 비어 있으면 실패로 보지 않는다", () => {
    expect(wrapSuccess({ total: 0, items: [], section_errors: {} }, KEYED).status).toBe("NOT_FOUND");
  });
});

describe("wrapSuccess — 체험 모드에서 일부만 받은 경우", () => {
  it("빈 결과라도 NOT_FOUND가 아니라 LIMITED이고 없다고 단정하지 말라고 알린다", () => {
    const result = wrapSuccess({ total: 0, items: [] }, { keyless: true, truncated: true, hints: { notFound: "조건을 바꾸세요" } });
    expect(result.status).toBe("LIMITED");
    expect(result.hint).toContain("단정하지");
    expect(result.hint).not.toContain("조건을 바꾸세요");
  });

  it("total이 없는 응답도 LIMITED로 표시한다", () => {
    expect(wrapSuccess({ member_votes: { 집계: { 찬성: 5 } } }, { keyless: true, truncated: true }).status).toBe("LIMITED");
  });

  it("다음 페이지 안내를 뺀다", () => {
    const result = wrapSuccess(
      { total: 50, items: [1, 2, 3, 4, 5] },
      { keyless: true, hints: { next: ["다음 페이지: page=2", "상세: x(id=1)"] } },
    );
    expect(result.next).toEqual(["상세: x(id=1)"]);
  });

  it("키가 있으면 truncated 표시를 무시한다", () => {
    expect(wrapSuccess({ total: 0, items: [] }, { keyless: false, truncated: true }).status).toBe("NOT_FOUND");
  });
});

describe("wrapSuccess — 체험 모드와 필드 정리", () => {
  it("키가 없고 일부만 받았으면 LIMITED와 체험 모드 안내를 준다", () => {
    const result = wrapSuccess({ total: 300, items: [1, 2, 3, 4, 5] }, KEYLESS);
    expect(result).toMatchObject({ status: "LIMITED", total: 300, returned: 5 });
    expect(result.notice).toContain("체험 모드");
  });

  it("키가 없어도 전부 받았으면 OK다", () => {
    const result = wrapSuccess({ total: 2, items: [1, 2] }, KEYLESS);
    expect(result.status).toBe("OK");
    expect(result.notice).toContain("체험 모드");
  });

  it("키가 있으면 일부만 받아도 LIMITED가 아니다", () => {
    const result = wrapSuccess({ total: 300, items: [1] }, KEYED);
    expect(result.status).toBe("OK");
    expect(result).not.toHaveProperty("notice");
  });

  it("도구의 notice 뒤에 체험 모드 안내를 잇는다", () => {
    expect(wrapSuccess({ total: 1, items: [1], notice: "도구 안내." }, KEYLESS).notice).toMatch(/^도구 안내\. .*체험 모드/);
  });

  it("도구가 쓰던 status는 filter로 옮긴다", () => {
    expect(wrapSuccess({ status: "pending", total: 1, items: [1] }, KEYED)).toMatchObject({ status: "OK", filter: "pending" });
  });
});

describe("shrinkToFit", () => {
  const long = (n: number): string[] => Array.from({ length: n }, () => "가".repeat(100));

  it("한도 안이면 그대로 둔다", () => {
    const payload = { items: [1, 2, 3] };
    expect(shrinkToFit(payload)).toBe(payload);
    expect(MAX_RESPONSE_CHARS).toBe(40_000);
  });

  it("가장 큰 배열을 앞에서부터 남기고 뺀 건수를 기록한다", () => {
    const items = Array.from({ length: 40 }, (_, i) => `${i}-${"가".repeat(100)}`);
    const payload = { items, small: [1, 2, 3] };
    const result = shrinkToFit(payload, 1500);
    const kept = result.items as string[];
    expect(kept).toEqual(items.slice(0, kept.length));
    expect(result.small).toEqual([1, 2, 3]);
    expect(result.truncated).toMatchObject({ omitted: { items: 40 - kept.length } });
    expect(JSON.stringify({ items: kept, small: [1, 2, 3] }).length).toBeLessThanOrEqual(1500);
    expect(payload.items).toHaveLength(40);
  });

  it("한 단계 아래 배열도 줄이고 경로로 기록한다", () => {
    const result = shrinkToFit({ bills: { total: 40, items: long(40) }, career: long(2) }, 1500);
    const bills = result.bills as { total: number; items: string[] };
    expect(bills.total).toBe(40);
    expect(bills.items.length).toBeLessThan(40);
    expect(result.career).toHaveLength(2);
    expect(result.truncated).toMatchObject({ omitted: { "bills.items": 40 - bills.items.length } });
  });

  it("줄일 배열이 없으면 멈추고 truncated를 붙이지 않는다", () => {
    const payload = { text: "가".repeat(500), items: ["하나"] };
    expect(shrinkToFit(payload, 100)).toEqual(payload);
  });

  it("wrapSuccess가 maxChars를 적용한다", () => {
    expect(wrapSuccess({ total: 40, items: long(40) }, { ...KEYED, maxChars: 1500 })).toHaveProperty("truncated");
  });
});

describe("wrapError", () => {
  it.each([
    ["AUTH_ERROR", "인증키를 확인"], ["MISSING_PARAMETER", "discover_apis"], ["INVALID_PARAMETER", "YYYY-MM-DD"],
    ["UNKNOWN_API", "discover_apis"], ["RATE_LIMITED", "한도"], ["UPSTREAM_ERROR", "자료가 없다는 뜻이 아닙니다"],
    ["REQUEST_TIMEOUT", "자료가 없다는 뜻이 아닙니다"], ["NETWORK_ERROR", "자료가 없다는 뜻이 아닙니다"],
  ])("%s에 맞는 hint를 붙인다", (code, text) => {
    const result = wrapError({ error: "실패", code, api: "X" });
    expect(result).toMatchObject({ status: code, code, error: "실패", api: "X" });
    expect(result.hint).toContain(text);
  });

  it("코드나 메시지가 없으면 UNKNOWN이고 hint가 없다", () => {
    expect(wrapError({})).toMatchObject({ status: "UNKNOWN", error: "알 수 없는 오류" });
    expect(wrapError({ error: "x" })).not.toHaveProperty("hint");
  });
});
