#!/usr/bin/env node
/**
 * 국회 API CLI — MCP 서버 없이 터미널에서 직접 국회 데이터를 조회합니다.
 *
 *   npm run cli -- members --name 박주민
 *   npm run cli -- call assembly_bill --keyword 인공지능
 *   npm run cli -- help
 *
 * 명령 구현은 src/cli/ 아래에 있습니다.
 */

import "dotenv/config";
import { runCli } from "./cli/run.js";

process.exitCode = await runCli(process.argv.slice(2));
