/**
 * CLI 인자 해석
 *
 *   명령 [위치 인자] [--이름 값 | --이름=값 | --스위치]
 */

/** 사용법이 틀렸을 때 던진다. 스택 없이 메시지만 보여 주고 종료 코드 2로 끝낸다. */
export class UsageError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UsageError";
  }
}

export type Flags = Readonly<Record<string, string>>;

export interface ParsedArgs {
  readonly command: string;
  readonly positional: readonly string[];
  readonly flags: Flags;
}

/** 값 없이 쓴 스위치(--yes)에 넣는 값 */
export const SWITCH_ON = "true";

export function parseArgs(argv: readonly string[]): ParsedArgs {
  const [command = "help", ...rest] = argv;
  const flags = new Map<string, string>();
  const positional: string[] = [];

  for (let i = 0; i < rest.length; i++) {
    const arg = rest[i];
    if (!arg.startsWith("--")) {
      positional.push(arg);
      continue;
    }
    const body = arg.slice(2);
    if (body === "") throw new UsageError("옵션 이름이 비어 있습니다: --");
    const eq = body.indexOf("=");
    if (eq >= 0) {
      flags.set(body.slice(0, eq), body.slice(eq + 1));
      continue;
    }
    const next = rest[i + 1];
    if (next !== undefined && !next.startsWith("--")) {
      flags.set(body, next);
      i += 1;
    } else {
      flags.set(body, SWITCH_ON);
    }
  }
  return { command, positional, flags: Object.fromEntries(flags) };
}

/** 정수 옵션. 없으면 기본값, 숫자가 아니거나 범위를 벗어나면 사용법 오류. */
export function intFlag(flags: Flags, name: string, fallback: number, min: number = 1): number {
  const raw = Object.hasOwn(flags, name) ? flags[name] : undefined;
  if (raw === undefined) return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < min) {
    throw new UsageError(`--${name} 값은 ${String(min)} 이상의 정수여야 합니다: ${raw}`);
  }
  return value;
}

/** 문자열 옵션. 값 없이 스위치로만 쓴 경우는 없는 것으로 본다. */
export function textFlag(flags: Flags, name: string): string | undefined {
  const raw = Object.hasOwn(flags, name) ? flags[name] : undefined;
  return raw === undefined || raw === SWITCH_ON ? undefined : raw;
}
