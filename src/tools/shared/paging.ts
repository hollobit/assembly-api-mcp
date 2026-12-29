/**
 * 페이지 인자 스키마 — 모든 도구가 같은 검증을 쓴다.
 *
 * page=0이나 음수·소수는 상위 API가 1쪽으로 바꿔 답해 잘못된 호출이 정상처럼 보인다.
 * 그래서 입력 단계에서 양의 정수만 받는다. 최대 크기는 도구가 잘라 맞춘다.
 */

import { z } from "zod";

export function pageParam(description: string = "페이지 번호 (기본: 1)") {
  return z.number().int().min(1).optional().describe(description);
}

export function pageSizeParam(description: string) {
  return z.number().int().min(1).optional().describe(description);
}
