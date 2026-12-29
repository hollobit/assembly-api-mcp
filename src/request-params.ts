/**
 * HTTP 요청에서 세션 설정(인증키, 프로필)을 읽는다. MCP 엔드포인트와 REST API가 함께 쓴다.
 */

import { type IncomingMessage } from "node:http";

/**
 * 키 자리에 그대로 남은 자리표시자. 클라이언트가 설정값을 채우지 못했거나(${user_config.api_key}),
 * 사용자가 안내문의 예시를 그대로 붙인 경우다. 키가 없는 것으로 다뤄 체험 모드로 동작하게 한다.
 */
const PLACEHOLDER_KEY = /^(\$\{.*\}|<.*>|your[_-]?api[_-]?key|발급받은[_ ]?인증키|sample|null|undefined)$/i;

export function isPlaceholderKey(value: string): boolean {
  return PLACEHOLDER_KEY.test(value.trim());
}

/** 요청 헤더에서 인증키를 읽는다: apikey, x-api-key, Authorization: Bearer 순. */
export function readHeaderKey(req: IncomingMessage): string | undefined {
  const pick = (value: string | string[] | undefined): string | undefined => {
    const first = Array.isArray(value) ? value[0] : value;
    const trimmed = first?.trim();
    return trimmed && !isPlaceholderKey(trimmed) ? trimmed : undefined;
  };
  const bearer = /^Bearer\s+(.+)$/i.exec(pick(req.headers.authorization) ?? "")?.[1]?.trim();
  return pick(req.headers.apikey) ?? pick(req.headers["x-api-key"]) ?? pick(bearer);
}

/**
 * 세션 설정을 요청에서 읽는다.
 * 인증키는 헤더가 우선이다 (URL의 key는 접속 기록에 남을 수 있어 헤더를 권장).
 */
export function parseSessionParams(req: IncomingMessage): { key?: string; profile?: string; lawmakingOc?: string } {
  const url = req.url ?? "";
  const idx = url.indexOf("?");
  const searchParams = new URLSearchParams(idx === -1 ? "" : url.slice(idx + 1));
  const queryKey = searchParams.get("key")?.trim();
  return {
    key: readHeaderKey(req) ?? (queryKey && !isPlaceholderKey(queryKey) ? queryKey : undefined),
    profile: searchParams.get("profile") ?? undefined,
    // 국민참여입법센터 OC (선택). 설정 도우미 페이지가 URL에 넣어 준다.
    lawmakingOc: searchParams.get("lawmakingOc")?.trim() || undefined,
  };
}
