/** 도구를 끝까지 실행하는 테스트용 설정과 열린국회정보 fetch 대역 */
import { vi } from "vitest";
import { type AppConfig } from "../../../src/config.js";
import { type FakeResult, type Row } from "./fake-api.js";

export function testConfig(
  overrides: Partial<Omit<AppConfig, "apiKeys">> & { readonly apiKeys?: Partial<AppConfig["apiKeys"]> } = {},
): AppConfig {
  const { apiKeys, ...rest } = overrides;
  return {
    server: { transport: "http", port: 0, logLevel: "info" },
    cache: { enabled: false, ttlStatic: 86400, ttlDynamic: 3600 },
    apiResponse: { defaultType: "json", defaultPageSize: 20, maxPageSize: 100 },
    profile: "lite",
    ...rest,
    apiKeys: {
      assemblyApiKey: "test-key", dataGoKrServiceKey: undefined, nanetApiKey: undefined,
      naboApiKey: undefined, lawmakingOc: undefined, ...apiKeys,
    },
  };
}

export type UpstreamStub = readonly Row[] | FakeResult | Error;

export function codeOf(url: URL): string {
  return url.pathname.split("/").at(-1) ?? "";
}

/** fetch를 가로채 코드별 행을 돌려준다. 스텁에 없는 코드는 "데이터 없음"이다. 호출된 URL을 기록한다. */
export function stubUpstream(stubs: Readonly<Record<string, UpstreamStub>> = {}): readonly URL[] {
  const urls: URL[] = [];
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input));
    urls.push(url);
    const code = codeOf(url);
    const stub = stubs[code];
    if (stub instanceof Error) throw stub;
    if (!stub) {
      return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "해당하는 데이터가 없습니다." } }));
    }
    const { totalCount, rows } = "rows" in stub ? stub : { totalCount: stub.length, rows: stub };
    return new Response(JSON.stringify({
      [code]: [
        { head: [{ list_total_count: totalCount }, { RESULT: { CODE: "INFO-000", MESSAGE: "ok" } }] },
        { row: rows },
      ],
    }));
  });
  return urls;
}
