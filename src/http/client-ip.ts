/**
 * 접속자 주소 판별
 *
 * 프록시 뒤(Fly.io 등)에서는 소켓 주소가 프록시 것이므로 프록시가 넣어 준 헤더를 읽는다.
 * 헤더는 누구나 써 넣을 수 있으니, 프록시 뒤에 있다고 설정(TRUST_PROXY)했을 때만 믿는다.
 */

import { type IncomingMessage } from "node:http";

const UNKNOWN_ADDRESS = "unknown";
/** 주소로 쓰기에 지나치게 긴 값은 버린다 (IPv6 최대 45자) */
const MAX_ADDRESS_LENGTH = 64;

function firstValue(header: string | string[] | undefined): string | undefined {
  const raw = Array.isArray(header) ? header[0] : header;
  const first = raw?.split(",")[0]?.trim();
  return first && first.length <= MAX_ADDRESS_LENGTH ? first : undefined;
}

export function clientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const forwarded = firstValue(req.headers["fly-client-ip"]) ?? firstValue(req.headers["x-forwarded-for"]);
    if (forwarded) return forwarded;
  }
  return req.socket?.remoteAddress ?? UNKNOWN_ADDRESS;
}
