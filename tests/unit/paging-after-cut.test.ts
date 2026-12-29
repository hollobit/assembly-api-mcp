/**
 * 응답을 줄인 뒤의 이어받기 안내
 *
 * 통과 기준: 응답에 실린 next 안내만 따라가면 빠지는 행도 겹치는 행도 없다.
 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { resumeAfterCut, wrapSuccess } from "../../src/tools/shared/envelope.js";
import { hintsFor } from "../../src/tools/shared/hints.js";
import { createToolRunner } from "../../src/services/tool-runner.js";
import { codeOf, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("resumeAfterCut", () => {
  it("1쪽을 줄였으면 남은 건수를 쪽 크기로 삼아 2쪽부터 잇는다", () => {
    expect(resumeAfterCut(1, 50, 25)).toEqual({ pageSize: 25, page: 2, refetch: false });
    expect(resumeAfterCut(1, 50, 21)).toEqual({ pageSize: 21, page: 2, refetch: false });
  });
  it("2쪽 이후도 시작 위치가 나누어떨어지면 그대로 잇는다", () => {
    // 51~75번을 받았으니 76번부터: 25건씩 4쪽
    expect(resumeAfterCut(2, 50, 25)).toEqual({ pageSize: 25, page: 4, refetch: false });
  });
  it("나누어떨어지지 않으면 같은 범위를 더 작은 크기로 처음부터 다시 받게 한다", () => {
    // 3쪽(41번~)에서 7건만 남음: 40을 나누는 가장 큰 수 5 → 5건씩 9쪽이 41번부터다
    expect(resumeAfterCut(3, 20, 7)).toEqual({ pageSize: 5, page: 9, refetch: true });
  });
});

/** 번호 1..total 의 행을 page/page_size 대로 잘라 주는 가짜 목록 도구 */
function fakeList(total: number, rowChars: number) {
  return (page: number, pageSize: number) => {
    const start = (page - 1) * pageSize;
    const items = Array.from({ length: Math.max(0, Math.min(pageSize, total - start)) }, (_, i) => ({
      no: start + i + 1,
      pad: "x".repeat(rowChars),
    }));
    const args = { api_code: "T", page, page_size: pageSize };
    const payload = { total, items };
    return wrapSuccess(payload, {
      keyless: false,
      maxChars: 3000,
      hints: hintsFor("query_assembly", args, payload, "lite"),
      paging: { page, pageSize },
    });
  };
}

function followNext(list: ReturnType<typeof fakeList>, firstPageSize: number): { seen: number[]; statuses: unknown[] } {
  const seen: number[] = [];
  const statuses: unknown[] = [];
  let page = 1;
  let pageSize = firstPageSize;
  for (let guard = 0; guard < 200; guard += 1) {
    const result = list(page, pageSize);
    statuses.push(result.status);
    const line = (result.next as string[] | undefined)?.find((l) => l.startsWith("다음 페이지") || l.startsWith("같은 범위"));
    // "같은 범위 다시 받기"는 이 응답을 버리고 다시 받으라는 뜻이다
    if (!line?.startsWith("같은 범위")) seen.push(...(result.items as { no: number }[]).map((r) => r.no));
    if (!line) break;
    const size = /page_size=(\d+)/.exec(line);
    page = Number(/page=(\d+)/.exec(line)?.[1]);
    if (size) pageSize = Number(size[1]);
  }
  return { seen, statuses };
}

describe("next 안내만 따라가는 수집", () => {
  it.each([[42, 50], [100, 50], [100, 20], [95, 30], [7, 50]])(
    "전체 %i건을 %i건씩 요청해도 누락·중복이 없다",
    (total, firstPageSize) => {
      const { seen } = followNext(fakeList(total, 100), firstPageSize);
      expect(seen).toEqual(Array.from({ length: total }, (_, i) => i + 1));
    },
  );

  it("줄인 응답은 OK가 아니라 TRUNCATED이고, page만 올리는 안내를 남기지 않는다", () => {
    const result = fakeList(100, 100)(1, 50);
    expect(result.status).toBe("TRUNCATED");
    const kept = (result.items as unknown[]).length;
    expect(result.returned).toBe(kept);
    expect(result.next).toEqual([`다음 페이지: page_size=${String(kept)}, page=2`]);
    expect(String((result.truncated as { message: string }).message)).toContain("건너뜁니다");
  });

  it("줄이지 않은 응답은 그대로 OK이고 기존 안내를 쓴다", () => {
    const result = fakeList(100, 10)(1, 20);
    expect(result.status).toBe("OK");
    expect(result.next).toEqual(["다음 페이지: page=2"]);
    expect(result.truncated).toBeUndefined();
  });

  it("체험 모드에서는 넘길 쪽이 없으므로 이어받기 안내를 내지 않는다", () => {
    const items = Array.from({ length: 40 }, (_, i) => ({ no: i, pad: "x".repeat(100) }));
    const result = wrapSuccess({ total: 40, items }, { keyless: true, maxChars: 3000, paging: { page: 1, pageSize: 40 } });
    expect(result.next).toBeUndefined();
    expect(result.status).toBe("TRUNCATED");
    expect(String((result.truncated as { message: string }).message)).toContain("page_size를 줄여");
  });

  it("일부 조회가 실패한 응답은 줄여도 INCOMPLETE를 유지한다", () => {
    const items = Array.from({ length: 40 }, (_, i) => ({ no: i, pad: "x".repeat(100) }));
    const result = wrapSuccess({ total: 40, items, section_errors: { a: "실패" } }, { keyless: false, maxChars: 3000 });
    expect(result.status).toBe("INCOMPLETE");
    expect(result.truncated).toBeDefined();
  });
});

describe("쪽 번호로 이어받을 수 없는 응답", () => {
  const items = Array.from({ length: 40 }, (_, i) => ({ no: i, pad: "x".repeat(100) }));

  it("도구가 noPaging을 알리면 위치를 안내하지 않는다", () => {
    const result = wrapSuccess({ total: 400, items }, {
      keyless: false, maxChars: 3000, paging: { page: 1, pageSize: 100 },
      hints: { next: ["다음 페이지: page=2", "다른 안내"], noPaging: true },
    });
    expect(result.status).toBe("TRUNCATED");
    expect(result.next).toEqual(["다른 안내"]);
  });

  it("page 인자가 없는 도구(paging 없음)도 안내하지 않는다", () => {
    const result = wrapSuccess({ total: 40, items }, { keyless: false, maxChars: 3000 });
    expect(result.next).toBeUndefined();
    expect(String((result.truncated as { message: string }).message)).toContain("page_size를 줄여");
  });

  it("query_assembly에 원시 쪽 인자(pIndex)를 직접 넣으면 위치를 계산하지 않는다", () => {
    const args = { api_code: "T", params: { pIndex: 3, pSize: 100 } };
    expect(hintsFor("query_assembly", args, { total: 400, items }, "lite").noPaging).toBe(true);
    expect(hintsFor("query_assembly", { api_code: "T", page: 3 }, { total: 400, items }, "lite").noPaging).toBeUndefined();
  });
});

describe("query_assembly — 긴 원시 응답", () => {
  it("50건 요청이 줄면 남은 건수에 맞는 쪽 번호를 안내한다", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = new URL(String(input));
      const code = codeOf(url);
      const size = Number(url.searchParams.get("pSize"));
      const start = (Number(url.searchParams.get("pIndex")) - 1) * size;
      const rows = Array.from({ length: Math.min(size, 100 - start) }, (_, i) => ({ BILL_NO: String(start + i + 1), TEXT: "가".repeat(1500) }));
      return new Response(JSON.stringify({
        [code]: [{ head: [{ list_total_count: 100 }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] }, { row: rows }],
      }));
    });
    const runner = createToolRunner(testConfig());
    const args = { api_code: "ALLBILLV2", params: { ERACO: "제22대", BILL_NM: "인공지능" } };

    const first = await runner.run("query_assembly", { ...args, page_size: 50, page: 1 });
    expect(first.payload.status).toBe("TRUNCATED");
    const kept = (first.payload.items as unknown[]).length;
    expect(kept).toBeLessThan(50);
    expect(first.payload.next).toEqual([`다음 페이지: page_size=${String(kept)}, page=2`]);

    const second = await runner.run("query_assembly", { ...args, page_size: kept, page: 2 });
    expect((second.payload.items as { BILL_NO: string }[])[0].BILL_NO).toBe(String(kept + 1));
  });
});
