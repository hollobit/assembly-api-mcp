/**
 * 접속자 주소 판별
 *
 * 프록시 뒤에서는 소켓 주소가 프록시 것이므로 프록시가 넣어 준 헤더를 읽는다.
 * 헤더는 누구나 써 넣을 수 있으니, 운영자가 고른 헤더 하나만 믿는다.
 * 프록시가 덮어쓰지 않는 헤더까지 믿으면 접속자가 주소를 꾸밀 수 있다.
 *
 * - fly: Fly-Client-IP. Fly 프록시가 덮어쓰는 값이다.
 * - xff: X-Forwarded-For의 맨 오른쪽 값. 바로 앞 프록시가 덧붙인 값이며,
 *   앞쪽 값은 접속자가 꾸며 보낼 수 있다.
 * IP 주소 형식이 아니면 버리고 소켓 주소를 쓴다.
 */

import { type IncomingMessage } from "node:http";
import { isIP } from "node:net";
import { type ProxyTrust } from "../config.js";

const UNKNOWN_ADDRESS = "unknown";

function headerText(header: string | string[] | undefined): string | undefined {
  return Array.isArray(header) ? header.join(",") : header;
}

function validIp(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed && isIP(trimmed) !== 0 ? trimmed : undefined;
}

function fromProxy(req: IncomingMessage, trust: ProxyTrust): string | undefined {
  if (trust === "fly") return validIp(headerText(req.headers["fly-client-ip"]));
  if (trust === "xff") return validIp(headerText(req.headers["x-forwarded-for"])?.split(",").at(-1));
  return undefined;
}

export function clientIp(req: IncomingMessage, trust: ProxyTrust): string {
  return fromProxy(req, trust) ?? req.socket?.remoteAddress ?? UNKNOWN_ADDRESS;
}
