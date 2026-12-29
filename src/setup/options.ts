/**
 * 설치 마법사 명령행 옵션
 *
 *   npx assembly-api-mcp setup [--yes] [--key KEY] [--nabo-key KEY] [--lawmaking-oc OC]
 *                              [--profile lite|full] [--client a,b] [--local]
 */

export interface SetupOptions {
  /** 질문 없이 기본값(또는 주어진 옵션)으로 진행 */
  readonly yes: boolean;
  readonly key?: string;
  readonly naboKey?: string;
  readonly lawmakingOc?: string;
  readonly profile?: "lite" | "full";
  /** 클라이언트 id 목록 (예: claude-desktop,cursor) */
  readonly clients?: readonly string[];
  /** npx 대신 현재 설치 위치의 dist/index.js를 직접 실행하도록 등록 */
  readonly local: boolean;
  readonly help: boolean;
}

const VALUE_FLAGS: Readonly<Record<string, "key" | "naboKey" | "lawmakingOc" | "profile" | "clients">> = {
  "--key": "key",
  "--nabo-key": "naboKey",
  "--lawmaking-oc": "lawmakingOc",
  "--profile": "profile",
  "--client": "clients",
  "--clients": "clients",
};

const BOOLEAN_FLAGS: ReadonlySet<string> = new Set(["--yes", "-y", "--help", "-h", "--local"]);

export const SETUP_USAGE = `사용법: npx assembly-api-mcp setup [옵션]

  --yes, -y            질문 없이 진행 (키가 없으면 체험 모드로 설치)
  --key KEY            열린국회정보 인증키
  --nabo-key KEY       국회예산정책처(NABO) 인증키 (선택)
  --lawmaking-oc OC    국민참여입법센터 OC (선택)
  --profile lite|full  도구 프로필 (기본: lite)
  --client 목록        설정할 클라이언트 (쉼표 구분):
                       claude-desktop, claude-code, cursor, vscode, windsurf, gemini, codex
  --local              npx 대신 현재 설치 경로를 직접 실행하도록 등록
  --help, -h           도움말
`;

/** `--flag value`와 `--flag=value` 형식을 모두 받는다. */
export function parseSetupArgs(argv: readonly string[]): SetupOptions {
  const values: Record<string, string> = {};
  const flags = new Set<string>();

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? "";
    const [name, inline] = arg.includes("=") ? [arg.slice(0, arg.indexOf("=")), arg.slice(arg.indexOf("=") + 1)] : [arg, undefined];
    const target = VALUE_FLAGS[name];
    if (target) {
      const value = inline ?? argv[i + 1];
      if (value === undefined || (inline === undefined && value.startsWith("-"))) {
        throw new Error(`${name} 옵션에 값이 필요합니다.`);
      }
      values[target] = value.trim();
      if (inline === undefined) i += 1;
    } else if (BOOLEAN_FLAGS.has(name)) {
      flags.add(name);
    } else {
      throw new Error(`알 수 없는 옵션입니다: ${arg} (--help 로 사용법을 확인하세요)`);
    }
  }

  const profile = values.profile;
  if (profile !== undefined && profile !== "lite" && profile !== "full") {
    throw new Error(`--profile 값은 lite 또는 full 이어야 합니다: "${profile}"`);
  }

  return {
    yes: flags.has("--yes") || flags.has("-y"),
    help: flags.has("--help") || flags.has("-h"),
    local: flags.has("--local"),
    ...(values.key ? { key: values.key } : {}),
    ...(values.naboKey ? { naboKey: values.naboKey } : {}),
    ...(values.lawmakingOc ? { lawmakingOc: values.lawmakingOc } : {}),
    ...(profile ? { profile } : {}),
    ...(values.clients
      ? { clients: values.clients.split(",").map((c) => c.trim().toLowerCase()).filter((c) => c.length > 0) }
      : {}),
  };
}
