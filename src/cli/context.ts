/**
 * CLI 명령이 쓰는 의존성. 테스트에서는 대역으로 바꿔 넣는다.
 */

import { type ApiClient } from "../api/client.js";
import { type LawmakingClient } from "../api/lawmaking.js";
import { type NaboClient } from "../api/nabo.js";
import { type ToolRunner } from "../services/tool-runner.js";
import { type Flags } from "./args.js";

export interface CliContext {
  readonly api: () => ApiClient;
  readonly lawmaking: () => LawmakingClient;
  readonly nabo: () => NaboClient;
  /** MCP 도구를 그대로 실행하는 실행기 (Full 프로필) */
  readonly tools: () => ToolRunner;
  readonly out: (line: string) => void;
}

export interface CommandInput {
  readonly positional: readonly string[];
  readonly flags: Flags;
}

/** 명령은 종료 코드를 돌려준다 (생략하면 0). */
export type Command = (ctx: CliContext, input: CommandInput) => Promise<number | void>;
