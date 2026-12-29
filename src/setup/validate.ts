/**
 * 인증키 확인 — 열린국회정보에 가벼운 요청 1건을 보내 키가 유효한지 본다.
 */

import { API_BASE_URLS } from "../config.js";
import { USER_AGENT } from "../version.js";

const VALIDATION_API = "nepjpxkkabqiqpbvk"; // 정당 및 교섭단체 의석수 현황 (작고 인자 불필요)
const VALIDATION_TIMEOUT_MS = 10_000;

export type KeyCheck =
  | { readonly status: "valid" }
  | { readonly status: "invalid"; readonly message: string }
  | { readonly status: "unknown"; readonly message: string };

export async function checkAssemblyKey(key: string, fetchImpl: typeof fetch = fetch): Promise<KeyCheck> {
  const url = `${API_BASE_URLS.openAssembly}/${VALIDATION_API}?Type=json&pSize=1&KEY=${encodeURIComponent(key)}`;
  try {
    const response = await fetchImpl(url, {
      headers: { "User-Agent": USER_AGENT },
      signal: AbortSignal.timeout(VALIDATION_TIMEOUT_MS),
    });
    const body = (await response.json()) as Record<string, unknown>;
    if (Array.isArray(body[VALIDATION_API])) return { status: "valid" };
    const result = body.RESULT as { CODE?: string; MESSAGE?: string } | undefined;
    if (result?.CODE === "ERROR-290" || result?.CODE === "INFO-100" || result?.CODE === "INFO-300") {
      return { status: "invalid", message: result.MESSAGE ?? "인증키가 유효하지 않습니다." };
    }
    return { status: "unknown", message: result?.MESSAGE ?? "예상하지 못한 응답입니다." };
  } catch (err: unknown) {
    // 네트워크 문제로 확인하지 못한 것은 "무효"가 아니다
    return { status: "unknown", message: err instanceof Error ? err.message : String(err) };
  }
}
