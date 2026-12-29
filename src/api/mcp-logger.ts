/**
 * MCP Logging 브릿지
 *
 * 도구/모니터/Rate Limiter가 server 인스턴스에 직접 의존하지 않고 로그를 남긴다.
 * 항상 stderr에 출력하고, 도구 실행 중이면 그 요청의 MCP 클라이언트에게도 전달한다.
 */

import { currentLogSender } from "./request-context.js";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type McpLogLevel =
  | "debug"
  | "info"
  | "notice"
  | "warning"
  | "error"
  | "critical"
  | "alert"
  | "emergency";

export interface McpLogger {
  /** stderr에 남기고, 도구 실행 중이면 그 요청을 보낸 클라이언트에게도 전달 */
  readonly log: (level: McpLogLevel, logger: string, data: string) => void;
}

// ---------------------------------------------------------------------------
// Factory
// ---------------------------------------------------------------------------

export function createMcpLogger(): McpLogger {
  function log(level: McpLogLevel, logger: string, data: string): void {
    // 1) 항상 stderr 출력 (서버 진단용)
    process.stderr.write(`[assembly:${logger}] ${data}\n`);

    // 2) 도구 실행 중이면 그 세션의 클라이언트에게 전달한다.
    //    전역에 연결해 두면 여러 세션이 있을 때 마지막에 접속한 클라이언트만 받는다.
    const sender = currentLogSender();
    if (!sender) return;
    try {
      sender({ level, logger, data }).catch(() => {
        // 클라이언트가 로그를 받지 않거나 연결이 끊긴 경우 — 무시
      });
    } catch {
      // 로그 전달 실패가 조회를 막아서는 안 된다
    }
  }

  return { log };
}

/** 전역에서 import하여 사용 */
export const mcpLogger = createMcpLogger();
