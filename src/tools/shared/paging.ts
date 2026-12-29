/**
 * 페이지 인자 스키마 — 모든 도구가 같은 검증을 쓴다.
 *
 * page=0이나 음수·소수는 상위 API가 1쪽으로 바꿔 답해 잘못된 호출이 정상처럼 보인다.
 * 그래서 입력 단계에서 양의 정수만 받는다. 최대 크기는 도구가 잘라 맞춘다.
 */

import { z } from "zod";
import { AssemblyApiError } from "../../api/errors.js";

export function pageParam(description: string = "페이지 번호 (기본: 1)") {
  return z.number().int().min(1).optional().describe(description);
}

export function pageSizeParam(description: string) {
  return z.number().int().min(1).optional().describe(description);
}

type Args = Readonly<Record<string, unknown>>;

/**
 * 메시지에 입력값을 그대로 싣기 때문에 문구로 오류 종류를 추정하게 두면 안 된다
 * ("429", "abort" 같은 값이 요청 한도·시간 초과로 읽힌다). 종류를 직접 붙인다.
 */
function invalidPaging(message: string): AssemblyApiError {
  return new AssemblyApiError("INVALID_PARAM", "INVALID_PARAMETER", "", message);
}

const RAW_PAGING: Readonly<Record<string, "page" | "page_size">> = { PINDEX: "page", PSIZE: "page_size" };

function positiveInteger(name: string, value: unknown): number {
  const parsed = typeof value === "number"
    ? value
    : typeof value === "string" && /^\d+$/.test(value.trim()) ? Number(value.trim()) : Number.NaN;
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw invalidPaging(`${name} 값이 올바르지 않습니다: 1 이상의 정수여야 합니다 (입력: ${String(value)}).`);
  }
  return parsed;
}

/**
 * params 안에 넣은 원시 쪽 인자(pIndex, pSize)를 page, page_size로 옮긴다.
 *
 * 두 표현이 따로 남아 있으면 실제 요청한 쪽과 "다음 쪽" 안내가 서로 다른 값을 본다.
 * 그래서 호출 전에 한 쌍으로 합치고, 0·음수·소수나 서로 다른 값은 거절한다.
 */
export function liftRawPaging(args: Args): Args {
  const params = args.params;
  if (!params || typeof params !== "object" || Array.isArray(params)) return args;

  const entries = Object.entries(params as Record<string, unknown>);
  const raw = entries.filter(([name]) => name.toUpperCase() in RAW_PAGING);
  if (raw.length === 0) return args;

  const lifted: Record<string, number> = {};
  for (const [name, value] of raw) {
    const target = RAW_PAGING[name.toUpperCase()];
    const parsed = positiveInteger(`params.${name}`, value);
    const existing = lifted[target] ?? args[target];
    if (existing !== undefined && existing !== parsed) {
      throw invalidPaging(
        `${target}와 params.${name}의 값이 서로 달라 올바르지 않습니다 (${String(existing)} ≠ ${String(parsed)}). ${target} 하나만 쓰세요.`,
      );
    }
    lifted[target] = parsed;
  }
  return {
    ...args,
    ...lifted,
    params: Object.fromEntries(entries.filter(([name]) => !(name.toUpperCase() in RAW_PAGING))),
  };
}
