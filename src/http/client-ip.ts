/**
 * 접속자 주소 판별
 *
 * 프록시 뒤(Fly.io 등)에서는 소켓 주소가 프록시 것이므로 프록시가 넣어 준 헤더를 읽는다.
 * 헤더는 누구나 써 넣을 수 있으니, 프록시 뒤에 있다고 설정(TRUST_PROXY)했을 때만 믿는다.
 *
 * - Fly-Client-IP: Fly 프록시가 덮어쓰는 값이라 그대로 쓴다.
 * - X-Forwarded-For: 접속자가 앞쪽 값을 꾸며 보낼 수 있다. 우리 바로 앞의 프록시가
 *   덧붙인 맨 오른쪽 값만 믿는다.
 * 어느 쪽이든 IP 주소 형식이 아니면 버리고 소켓 주소를 쓴다.
 */

import { type IncomingMessage } from "node:http";
import { isIP } from "node:net";

const UNKNOWN_ADDRESS = "unknown";

function headerText(header: string | string[] | undefined): string | undefined {
  return Array.isArray(header) ? header.join(",") : header;
}

function validIp(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && isIP(trimmed) !== 0 ? trimmed : undefined;
}

export function clientIp(req: IncomingMessage, trustProxy: boolean): string {
  if (trustProxy) {
    const fly = validIp(headerText(req.headers["fly-client-ip"]));
    const forwarded = validIp(headerText(req.headers["x-forwarded-for"])?.split(",").at(-1));
    const fromProxy = fly ?? forwarded;
    if (fromProxy) return fromProxy;
  }
  return req.socket?.remoteAddress ?? UNKNOWN_ADDRESS;
}
