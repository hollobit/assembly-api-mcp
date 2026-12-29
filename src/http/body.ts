/**
 * 요청 본문 읽기 — 크기와 시간에 상한을 두고 JSON으로 해석한다.
 */

import { type IncomingMessage } from "node:http";

export const MAX_BODY_BYTES = 1024 * 1024;
export const BODY_TIMEOUT_MS = 10_000;

/** 본문을 받을 수 없을 때 던진다. status는 돌려줄 HTTP 상태 코드. */
export class BodyError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = "BodyError";
  }
}

export function readJsonBody(
  req: IncomingMessage,
  maxBytes: number = MAX_BODY_BYTES,
  timeoutMs: number = BODY_TIMEOUT_MS,
): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let size = 0;
    let settled = false;

    const finish = (action: () => void): void => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      // 더 받지 않는다: 모아 둔 조각을 버리고 읽기를 멈춘다
      req.off("data", onData);
      req.pause();
      action();
    };
    const fail = (status: number, message: string): void => {
      finish(() => {
        chunks.length = 0;
        reject(new BodyError(status, message));
      });
    };
    // 본문을 천천히 흘려 보내며 연결을 붙잡는 요청을 끊는다
    const timer = setTimeout(() => {
      fail(408, "요청 본문을 제때 받지 못했습니다.");
    }, timeoutMs);

    function onData(chunk: Buffer): void {
      size += chunk.length;
      if (size > maxBytes) {
        fail(413, "요청 본문이 너무 큽니다.");
        return;
      }
      chunks.push(chunk);
    }
    req.on("data", onData);
    req.on("error", () => {
      fail(400, "요청 본문을 읽지 못했습니다.");
    });
    req.on("end", () => {
      finish(() => {
        try {
          resolve(JSON.parse(Buffer.concat(chunks).toString("utf8")));
        } catch {
          reject(new BodyError(400, "요청 본문이 올바른 JSON이 아닙니다."));
        }
      });
    });
  });
}
