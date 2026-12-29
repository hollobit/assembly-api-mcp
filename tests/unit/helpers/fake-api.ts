/**
 * 네트워크 없는 ApiClient 대역.
 * 호출된 API 코드와 인자를 기록하고, 코드별로 지정한 행을 돌려준다.
 */
import { type ApiClient } from "../../../src/api/client.js";

export type Row = Record<string, unknown>;
export type Params = Readonly<Record<string, string | number>>;

export interface FakeResult {
  readonly totalCount: number;
  readonly rows: readonly Row[];
}

type Responder = (params: Params) => readonly Row[] | FakeResult;
/** 행 배열, 총건수를 따로 지정한 결과, 인자에 따른 응답, 또는 던질 오류 */
export type Stub = readonly Row[] | FakeResult | Responder | Error;

export interface RecordedCall {
  readonly code: string;
  readonly params: Params;
}

export interface FakeApi {
  readonly api: ApiClient;
  readonly calls: readonly RecordedCall[];
  readonly codes: () => readonly string[];
  readonly paramsOf: (code: string) => readonly Params[];
}

export const LIMITS = { defaultPageSize: 20, maxPageSize: 100 } as const;

function toResult(value: readonly Row[] | FakeResult): FakeResult {
  return "rows" in value ? value : { totalCount: value.length, rows: value };
}

/** 스텁에 없는 코드는 0건으로 응답한다 (호출 기록은 남는다). */
export function createFakeApi(stubs: Readonly<Record<string, Stub>> = {}): FakeApi {
  const calls: RecordedCall[] = [];
  const fetchOpenAssembly = async (code: string, params: Params = {}): Promise<FakeResult> => {
    calls.push({ code, params });
    const stub = stubs[code] ?? [];
    if (stub instanceof Error) throw stub;
    return toResult(typeof stub === "function" ? stub(params) : stub);
  };
  return {
    api: { fetchOpenAssembly } as unknown as ApiClient,
    calls,
    codes: () => calls.map((c) => c.code),
    paramsOf: (code) => calls.filter((c) => c.code === code).map((c) => c.params),
  };
}
