/**
 * CLI 실행기 — 인자를 해석해 명령을 실행하고 종료 코드를 돌려준다.
 */

import { createApiClient } from "../api/client.js";
import { createLawmakingClient } from "../api/lawmaking.js";
import { createNaboClient } from "../api/nabo.js";
import { type AppConfig, loadConfig } from "../config.js";
import { createToolRunner } from "../services/tool-runner.js";
import { parseArgs, UsageError } from "./args.js";
import * as assembly from "./commands/assembly.js";
import * as external from "./commands/external.js";
import * as toolCommands from "./commands/tools.js";
import { type CliContext, type Command } from "./context.js";
import { HELP } from "./help.js";

export const EXIT_OK = 0;
export const EXIT_FAILED = 1;
export const EXIT_USAGE = 2;

const COMMANDS: Readonly<Record<string, Command>> = {
  members: assembly.members,
  bills: assembly.bills,
  activity: assembly.activity,
  "bill-detail": assembly.billDetail,
  votes: assembly.votes,
  pending: assembly.pending,
  processed: assembly.processed,
  recent: assembly.recent,
  plenary: assembly.plenary,
  meta: assembly.meta,
  test: assembly.selfTest,
  lawmaking: external.lawmaking,
  nabo: external.nabo,
  cross: external.cross,
  tools: toolCommands.tools,
  call: toolCommands.call,
};

const HELP_COMMANDS: ReadonlySet<string> = new Set(["help", "--help", "-h"]);

/** 한 번만 만들고 다시 쓴다. --help처럼 필요 없는 경우에는 만들지 않는다. */
function lazy<T>(create: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= create());
}

export function createCliContext(out: (line: string) => void, load: () => AppConfig = loadConfig): CliContext {
  const config = lazy(load);
  return {
    api: lazy(() => createApiClient(config())),
    lawmaking: lazy(() => createLawmakingClient(config())),
    nabo: lazy(() => createNaboClient(config())),
    // 터미널에서는 고를 이유가 없으므로 도구를 모두(Full) 쓸 수 있게 한다
    tools: lazy(() => createToolRunner({ ...config(), profile: "full" })),
    out,
  };
}

export interface CliIo {
  readonly out: (line: string) => void;
  readonly err: (line: string) => void;
}

const STD_IO: CliIo = {
  out: (line) => { process.stdout.write(`${line}\n`); },
  err: (line) => { process.stderr.write(`${line}\n`); },
};

export async function runCli(
  argv: readonly string[],
  io: CliIo = STD_IO,
  ctx: CliContext = createCliContext(io.out),
): Promise<number> {
  try {
    const { command, positional, flags } = parseArgs(argv);
    if (HELP_COMMANDS.has(command)) {
      io.out(HELP);
      return EXIT_OK;
    }
    if (!Object.hasOwn(COMMANDS, command)) {
      throw new UsageError(`알 수 없는 명령어: ${command} (도움말: help)`);
    }
    return (await COMMANDS[command](ctx, { positional, flags })) ?? EXIT_OK;
  } catch (err: unknown) {
    if (err instanceof UsageError) {
      io.err(err.message);
      return EXIT_USAGE;
    }
    io.err(`\n오류: ${err instanceof Error ? err.message : String(err)}`);
    return EXIT_FAILED;
  }
}
