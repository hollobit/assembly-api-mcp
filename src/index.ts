#!/usr/bin/env node
/**
 * 국회 API MCP 서버 진입점
 *
 * StdioServerTransport를 통해 MCP 클라이언트(Claude Desktop, VS Code 등)와 통신합니다.
 * 환경 변수 로드 → 설정 검증 → MCP 서버 시작 순으로 초기화됩니다.
 */

import "dotenv/config";
import { createServer } from "./server.js";
import { VERSION } from "./version.js";
import { API_KEY_GUIDE, KEYLESS_ROW_LIMIT, hasAssemblyKey, loadConfig, loadRemoteConfig } from "./config.js";

async function main(): Promise<void> {
  // 서브커맨드 감지
  const command = process.argv[2];

  // setup 명령: npx assembly-api-mcp setup
  if (command === "setup") {
    const { runSetup } = await import("./setup.js");
    try {
      await runSetup();
    } catch (err: unknown) {
      // 사용자 입력 오류는 스택 없이 한 줄로 알린다
      process.stderr.write(`설치 실패: ${err instanceof Error ? err.message : String(err)}\n`);
      process.exitCode = 1;
    }
    return;
  }

  // cli 명령: npx assembly-api-mcp cli members --name 박주민
  if (command === "cli") {
    const { runCli } = await import("./cli/run.js");
    process.exitCode = await runCli(process.argv.slice(3));
    return;
  }

  // 버전 확인
  if (command === "--version" || command === "-v") {
    process.stdout.write(`${VERSION}\n`);
    return;
  }

  // remote 명령: 원격 서버 모드 (API 키 없이 시작, 사용자가 URL로 전달)
  const isRemote = command === "remote";

  let config;
  try {
    config = isRemote ? loadRemoteConfig() : loadConfig();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`[assembly-api-mcp] 설정 오류: ${message}\n`);
    process.exit(1);
  }

  try {
    await createServer(config);
    if (isRemote) {
      const { port } = config.server;
      process.stderr.write(
        `[assembly-api-mcp] 원격 MCP 서버가 시작되었습니다.\n` +
        `  엔드포인트: http://localhost:${port}/mcp?key=YOUR_API_KEY&profile=lite\n`,
      );
    } else {
      process.stderr.write("[assembly-api-mcp] MCP 서버가 시작되었습니다.\n");
      if (!hasAssemblyKey(config)) {
        process.stderr.write(
          `[assembly-api-mcp] ASSEMBLY_API_KEY가 없어 체험 모드로 동작합니다 (호출당 ${String(KEYLESS_ROW_LIMIT)}건).\n` +
            `[assembly-api-mcp] 인증키 발급: ${API_KEY_GUIDE}\n`,
        );
      }
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`[assembly-api-mcp] 서버 시작 실패: ${message}\n`);
    process.exit(1);
  }
}

main();
