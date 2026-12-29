/** 의안 1건 조회의 캐시 — 짧게 저장하고, 만료된 값은 돌려주지 않는다 */
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApiClient } from "../../src/api/client.js";
import { stubUpstream, testConfig } from "./helpers/upstream.js";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function client(ttlBill?: number) {
  return createApiClient(testConfig({
    server: { transport: "stdio", port: 0, logLevel: "info" },
    cache: { enabled: true, ttlStatic: 86400, ttlDynamic: 3600, ...(ttlBill === undefined ? {} : { ttlBill }) },
  }));
}

describe("의안 1건 조회 캐시", () => {
  it("BILL_ID 요청도 캐시해 같은 의안을 다시 부르지 않는다", async () => {
    const urls = stubUpstream({ BILLINFODETAIL: [{ BILL_ID: "PRC_1" }] });
    const api = client();
    const first = await api.fetchOpenAssembly("BILLINFODETAIL", { BILL_ID: "PRC_1" });
    const second = await api.fetchOpenAssembly("BILLINFODETAIL", { BILL_ID: "PRC_1" });
    expect(urls).toHaveLength(1);
    // 캐시에서 꺼낸 결과는 처음 받은 시각을 그대로 알려 준다
    expect(second.fetchedAt).toBe(first.fetchedAt);
  });

  it("다른 의안은 따로 조회한다", async () => {
    const urls = stubUpstream({ BILLINFODETAIL: [{ BILL_ID: "PRC_1" }] });
    const api = client();
    await api.fetchOpenAssembly("BILLINFODETAIL", { BILL_ID: "PRC_1" });
    await api.fetchOpenAssembly("BILLINFODETAIL", { BILL_ID: "PRC_2" });
    expect(urls).toHaveLength(2);
  });

  it("기본 수명은 5분이고, 지난 값은 돌려주지 않고 새로 받는다", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-29T00:00:00Z") });
    const urls = stubUpstream({ ALLBILL: [{ BILL_NO: "2200001" }] });
    const api = client();
    const first = await api.fetchOpenAssembly("ALLBILL", { BILL_NO: "2200001" });

    vi.setSystemTime(new Date("2026-12-29T00:04:00Z"));
    await api.fetchOpenAssembly("ALLBILL", { BILL_NO: "2200001" });
    expect(urls).toHaveLength(1);

    vi.setSystemTime(new Date("2026-12-29T00:06:00Z"));
    const later = await api.fetchOpenAssembly("ALLBILL", { BILL_NO: "2200001" });
    expect(urls).toHaveLength(2);
    expect(later.fetchedAt).not.toBe(first.fetchedAt);
  });

  it("CACHE_TTL_BILL로 수명을 바꿀 수 있다", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-29T00:00:00Z") });
    const urls = stubUpstream({ ALLBILL: [{ BILL_NO: "2200001" }] });
    const api = client(30);
    await api.fetchOpenAssembly("ALLBILL", { BILL_NO: "2200001" });
    vi.setSystemTime(new Date("2026-12-29T00:01:00Z"));
    await api.fetchOpenAssembly("ALLBILL", { BILL_NO: "2200001" });
    expect(urls).toHaveLength(2);
  });

  it("하루 저장하는 API라도 의안 1건 조회는 짧게만 둔다 (표결 전의 빈 결과가 굳지 않게)", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-29T00:00:00Z") });
    const urls = stubUpstream();
    const api = client();
    await api.fetchOpenAssembly("nwbpacrgavhjryiph", { AGE: 22, BILL_ID: "PRC_1" });
    vi.setSystemTime(new Date("2026-12-29T00:10:00Z"));
    await api.fetchOpenAssembly("nwbpacrgavhjryiph", { AGE: 22, BILL_ID: "PRC_1" });
    expect(urls).toHaveLength(2);
  });

  it("목록 검색은 기존대로 1시간 저장한다", async () => {
    vi.useFakeTimers({ now: new Date("2026-12-29T00:00:00Z") });
    const urls = stubUpstream({ ALLBILLV2: [{ BILL_NO: "1" }] });
    const api = client();
    await api.fetchOpenAssembly("ALLBILLV2", { ERACO: "제22대", BILL_NM: "인공지능" });
    vi.setSystemTime(new Date("2026-12-29T00:30:00Z"));
    await api.fetchOpenAssembly("ALLBILLV2", { ERACO: "제22대", BILL_NM: "인공지능" });
    expect(urls).toHaveLength(1);
  });
});
