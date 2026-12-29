import { describe, it, expect } from "vitest";
import { fetchAllRows } from "../../src/tools/shared/fetch-all.js";
import { createFakeApi, type FakeApi, type Row } from "./helpers/fake-api.js";

const CODE = "ANY";

/** 전체 total건을 가진 서버. pageLimit은 서버가 한 번에 주는 최대 건수다. */
function server(total: number, pageLimit = 1000): FakeApi {
  const all: readonly Row[] = Array.from({ length: total }, (_, i) => ({ N: i }));
  return createFakeApi({
    [CODE]: (p) => {
      const size = Math.min(Number(p.pSize), pageLimit);
      const start = (Number(p.pIndex) - 1) * size;
      return { totalCount: total, rows: all.slice(start, start + size) };
    },
  });
}

function pagesOf(fake: FakeApi): readonly unknown[] {
  return fake.calls.map((c) => c.params.pIndex);
}

describe("fetchAllRows", () => {
  it("한 페이지에 다 들어오면 한 번만 호출하고 조건을 그대로 보낸다", async () => {
    const fake = server(3);
    const result = await fetchAllRows(fake.api, CODE, { ERACO: "제22대" });
    expect(fake.calls).toEqual([{ code: CODE, params: { ERACO: "제22대", pIndex: 1, pSize: 1000 } }]);
    expect(result).toEqual({ rows: [{ N: 0 }, { N: 1 }, { N: 2 }], totalCount: 3, complete: true });
  });

  it.each([[0, 1], [1000, 1], [1001, 2]])("%i건이면 %i번 호출한다", async (total, calls) => {
    const fake = server(total);
    const result = await fetchAllRows(fake.api, CODE, {});
    expect(fake.calls).toHaveLength(calls);
    expect(result).toMatchObject({ totalCount: total, complete: true });
    expect(result.rows).toHaveLength(total);
  });

  it("여러 페이지를 순서대로 빠짐없이 합친다", async () => {
    const fake = server(2500);
    const result = await fetchAllRows(fake.api, CODE, {});
    expect(pagesOf(fake)).toEqual([1, 2, 3]);
    expect(result.rows.map((r) => r.N)).toEqual(Array.from({ length: 2500 }, (_, i) => i));
    expect(result.complete).toBe(true);
  });

  it("maxRows를 넘으면 거기까지만 받고 complete=false다", async () => {
    const fake = server(5000);
    const result = await fetchAllRows(fake.api, CODE, {}, 2000);
    expect(pagesOf(fake)).toEqual([1, 2]);
    expect(result.rows).toHaveLength(2000);
    expect(result).toMatchObject({ totalCount: 5000, complete: false });
  });

  it("maxRows의 기본값은 5,000건이다", async () => {
    const fake = server(7000);
    const result = await fetchAllRows(fake.api, CODE, {});
    expect(fake.calls).toHaveLength(5);
    expect(result.complete).toBe(false);
  });

  it("첫 페이지가 짧게 오면(체험 모드) 더 호출하지 않고 complete=false다", async () => {
    const fake = server(3000, 5);
    const result = await fetchAllRows(fake.api, CODE, {});
    expect(fake.calls).toHaveLength(1);
    expect(result.rows).toHaveLength(5);
    expect(result).toMatchObject({ totalCount: 3000, complete: false });
  });

  it("뒤쪽 페이지가 실패하면 조용히 줄이지 않고 던진다", async () => {
    const rows = Array.from({ length: 1000 }, () => ({}));
    const fake = createFakeApi({
      [CODE]: (p) => {
        if (p.pIndex === 2) throw new Error("2쪽 실패");
        return { totalCount: 1500, rows };
      },
    });
    await expect(fetchAllRows(fake.api, CODE, {})).rejects.toThrow("2쪽 실패");
  });
});
