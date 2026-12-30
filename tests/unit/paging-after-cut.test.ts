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
    expect(resumeAfterCut(1, 50, 25)).toEqual({ keep: 25, pageSize: 25, page: 2 });
    expect(resumeAfterCut(1, 50, 21)).toEqual({ keep: 21, pageSize: 21, page: 2 });
  });
  it("2쪽 이후도 시작 위치가 나누어떨어지면 그대로 잇는다", () => {
    // 51~75번을 받았으니 76번부터: 25건씩 4쪽
    expect(resumeAfterCut(2, 50, 25)).toEqual({ keep: 25, pageSize: 25, page: 4 });
  });
  it("나누어떨어지지 않으면 같은 범위를 다시 받게 하지 않고, 다음 위치가 나누어떨어지도록 남길 건수를 맞춘다", () => {
    // 3쪽(41번~)에서 7건이 들어간다: 41~45번 5건만 남기면 46번부터가 5건씩 10쪽이다
    expect(resumeAfterCut(3, 20, 7)).toEqual({ keep: 5, pageSize: 5, page: 10 });
    // 1.1.13 검토: 69건씩 7쪽(415번~)에서 34건이 들어간다. 448번까지 남기고 449번부터 32건씩 15쪽
    expect(resumeAfterCut(7, 69, 34)).toEqual({ keep: 34, pageSize: 32, page: 15 });
    // 97건씩 2쪽(98번~)에서 24건이 들어간다. 121번까지였지만 120번까지만 남기고 121번부터 20건씩 7쪽
    expect(resumeAfterCut(2, 97, 24)).toEqual({ keep: 23, pageSize: 20, page: 7 });
  });
  it("어떤 위치·크기에서도 다음 쪽은 남긴 행의 바로 다음에서 시작하고, 들어가는 건수의 절반보다 많이 남긴다", () => {
    for (let pageSize = 1; pageSize <= 100; pageSize += 1) {
      for (let page = 1; page <= 12; page += 1) {
        for (let fit = 1; fit <= pageSize; fit += 1) {
          const r = resumeAfterCut(page, pageSize, fit);
          const label = `page=${String(page)}, size=${String(pageSize)}, fit=${String(fit)}`;
          expect((r.page - 1) * r.pageSize, label).toBe((page - 1) * pageSize + r.keep);
          expect(r.keep <= fit && r.keep * 2 > fit && r.pageSize <= r.keep, label).toBe(true);
        }
      }
    }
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
    // 받은 응답은 버리지 않는다. 그대로 이어 붙인다
    expect(line?.startsWith("같은 범위") ?? false, "받은 응답을 버리라는 안내가 남았다").toBe(false);
    seen.push(...(result.items as { no: number }[]).map((r) => r.no));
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

  it.each([[607, 69], [281, 97], [500, 100], [333, 77], [97, 31]])(
    "전체 %i건을 %i건씩: 행 크기가 들쭉날쭉해 중간 쪽이 줄어도 이어 붙이기만으로 한 번씩 받는다",
    (total, firstPageSize) => {
      // 일곱 번째마다 긴 행이 섞여, 쪽마다 들어가는 건수가 다르다
      const list = (page: number, pageSize: number) => {
        const start = (page - 1) * pageSize;
        const items = Array.from({ length: Math.max(0, Math.min(pageSize, total - start)) }, (_, i) => ({
          no: start + i + 1, pad: "x".repeat((start + i) % 7 === 0 ? 400 : 20),
        }));
        const payload = { total, items };
        return wrapSuccess(payload, {
          keyless: false, maxChars: 3000, paging: { page, pageSize },
          hints: hintsFor("query_assembly", { api_code: "T", page, page_size: pageSize }, payload, "lite"),
        });
      };
      const { seen, statuses } = followNext(list, firstPageSize);
      expect(seen).toEqual(Array.from({ length: total }, (_, i) => i + 1));
      expect(statuses).toContain("TRUNCATED");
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
    expect(result.next).toEqual(["다음 페이지: page=2, page_size=20"]);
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

  it("query_assembly는 쪽 위치 계산을 끄지 않는다 (원시 쪽 인자는 등록 단계에서 page로 합쳐진다)", () => {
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
