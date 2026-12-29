/**
 * HTTP 요청에서 세션 설정(인증키, 프로필)을 읽는다. MCP 엔드포인트와 REST API가 함께 쓴다.
 */

import { type IncomingMessage } from "node:http";

/** 요청 헤더에서 인증키를 읽는다: apikey, x-api-key, Authorization: Bearer 순. */
export function readHeaderKey(req: IncomingMessage): string | undefined {
  const pick = (value: string | string[] | undefined): string | undefined => {
    const first = Array.isArray(value) ? value[0] : value;
    const trimmed = first?.trim();
    return trimmed ? trimmed : undefined;
  };
  const bearer = /^Bearer\s+(.+)$/i.exec(pick(req.headers.authorization) ?? "")?.[1]?.trim();
  return pick(req.headers.apikey) ?? pick(req.headers["x-api-key"]) ?? (bearer ? bearer : undefined);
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
    key: readHeaderKey(req) ?? (queryKey ? queryKey : undefined),
    profile: searchParams.get("profile") ?? undefined,
    // 국민참여입법센터 OC (선택). 설정 도우미 페이지가 URL에 넣어 준다.
    lawmakingOc: searchParams.get("lawmakingOc")?.trim() || undefined,
  };
}
