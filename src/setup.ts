/**
 * 설치 마법사
 *
 * `npx assembly-api-mcp setup` 으로 실행한다. 인증키를 확인하고,
 * 선택한 AI 클라이언트의 설정 파일에 MCP 서버를 등록한다.
 * 키 없이도 설치할 수 있다 (체험 모드: 호출당 5건).
 *
 * 이 파일은 터미널 출력이 목적인 CLI이므로 표준 출력에 직접 쓴다.
 */

import { createInterface, type Interface } from "node:readline/promises";
import { resolve, dirname, sep } from "node:path";
import { stdin, stdout } from "node:process";
import { fileURLToPath } from "node:url";
import { API_KEY_GUIDE, KEYLESS_ROW_LIMIT } from "./config.js";
import { VERSION } from "./version.js";
import { listClients, registerServer, type ClientTarget, type ServerEntry } from "./setup/clients.js";
import { parseSetupArgs, SETUP_USAGE, type SetupOptions } from "./setup/options.js";
import { checkAssemblyKey } from "./setup/validate.js";

const PACKAGE_NAME = "assembly-api-mcp";
const MAX_KEY_ATTEMPTS = 3;

function say(line = ""): void {
  stdout.write(`${line}\n`);
}

function distIndexPath(): string {
  // dist/setup.js → dist/index.js
  return resolve(dirname(fileURLToPath(import.meta.url)), "index.js");
}

/** npx 캐시나 node_modules 밖에서 실행 중이면 복제한 저장소로 본다. */
function runningFromClone(): boolean {
  const here = distIndexPath();
  return !here.includes(`${sep}node_modules${sep}`) && !here.includes(`${sep}_npx${sep}`);
}

export interface EntryInput {
  readonly key: string;
  readonly naboKey?: string;
  readonly lawmakingOc?: string;
  readonly profile: "lite" | "full";
  readonly local: boolean;
}

export function buildServerEntry(input: EntryInput): ServerEntry {
  // 값이 없는 키는 넣지 않는다 (키 없음 = 체험 모드)
  const env: Record<string, string> = {
    ...(input.key ? { ASSEMBLY_API_KEY: input.key } : {}),
    ...(input.naboKey ? { NABO_API_KEY: input.naboKey } : {}),
    ...(input.lawmakingOc ? { LAWMKING_OC: input.lawmakingOc } : {}),
    MCP_TRANSPORT: "stdio",
    MCP_PROFILE: input.profile,
  };
  return input.local
    ? { command: "node", args: [distIndexPath()], env }
    : { command: "npx", args: ["-y", PACKAGE_NAME], env };
}

async function askKey(rl: Interface): Promise<string> {
  say("① 열린국회정보 인증키");
  say(`   발급: ${API_KEY_GUIDE}`);
  say(`   Enter만 누르면 키 없이 설치합니다 (체험 모드: 호출당 ${String(KEYLESS_ROW_LIMIT)}건).`);
  for (let attempt = 1; attempt <= MAX_KEY_ATTEMPTS; attempt += 1) {
    const key = (await rl.question("   인증키: ")).trim();
    if (!key) {
      say("   → 체험 모드로 설치합니다. 나중에 ASSEMBLY_API_KEY만 추가하면 됩니다.");
      return "";
    }
    const check = await checkAssemblyKey(key);
    if (check.status === "valid") {
      say("   → 인증키 확인 완료");
      return key;
    }
    if (check.status === "unknown") {
      say(`   → 키를 확인하지 못했습니다 (${check.message}). 입력한 키로 계속합니다.`);
      return key;
    }
    say(`   → 유효하지 않은 키입니다: ${check.message}`);
  }
  say("   → 체험 모드로 설치합니다.");
  return "";
}

async function askOptional(rl: Interface, title: string, guide: string): Promise<string | undefined> {
  say("");
  say(title);
  say(`   ${guide}`);
  const value = (await rl.question("   입력 (Enter: 건너뛰기): ")).trim();
  return value || undefined;
}

async function askProfile(rl: Interface): Promise<"lite" | "full"> {
  say("");
  say("④ 도구 프로필");
  say("   1) lite — 6개 통합 도구 (권장)");
  say("   2) full — 11개 도구 (의안·청원·연구자료 심층 조회 포함)");
  const choice = (await rl.question("   선택 [1]: ")).trim();
  return choice === "2" || choice.toLowerCase() === "full" ? "full" : "lite";
}

async function askClients(rl: Interface, clients: readonly ClientTarget[]): Promise<readonly ClientTarget[]> {
  say("");
  say("⑤ 설정할 AI 클라이언트 (쉼표로 여러 개 선택)");
  clients.forEach((c, i) => say(`   ${String(i + 1)}) ${c.name}${c.detected ? "  ← 설치됨" : ""}`));
  const detected = clients.map((c, i) => (c.detected ? i + 1 : 0)).filter((n) => n > 0);
  const fallback = detected.length > 0 ? detected.join(",") : "1";
  const answer = (await rl.question(`   선택 [${fallback}]: `)).trim() || fallback;
  const picked = answer
    .split(",")
    .map((s) => Number.parseInt(s.trim(), 10) - 1)
    .filter((i) => Number.isInteger(i) && i >= 0 && i < clients.length);
  return [...new Set(picked)].map((i) => clients[i]!);
}

function selectByIds(clients: readonly ClientTarget[], ids: readonly string[]): readonly ClientTarget[] {
  const unknown = ids.filter((id) => !clients.some((c) => c.id === id));
  if (unknown.length > 0) {
    throw new Error(`알 수 없는 클라이언트: ${unknown.join(", ")} (가능: ${clients.map((c) => c.id).join(", ")})`);
  }
  return clients.filter((c) => ids.includes(c.id));
}

async function resolveKeyNonInteractive(key: string | undefined): Promise<string> {
  if (!key) return "";
  const check = await checkAssemblyKey(key);
  if (check.status === "invalid") {
    throw new Error(`인증키가 유효하지 않습니다: ${check.message}`);
  }
  if (check.status === "unknown") say(`인증키를 확인하지 못했습니다 (${check.message}). 그대로 진행합니다.`);
  return key;
}

interface Answers extends EntryInput {
  readonly targets: readonly ClientTarget[];
}

async function collectAnswers(options: SetupOptions, clients: readonly ClientTarget[]): Promise<Answers> {
  const local = options.local || runningFromClone();
  if (options.yes) {
    const detected = clients.filter((c) => c.detected);
    return {
      key: await resolveKeyNonInteractive(options.key ?? process.env["ASSEMBLY_API_KEY"]),
      naboKey: options.naboKey,
      lawmakingOc: options.lawmakingOc,
      profile: options.profile ?? "lite",
      local,
      targets: options.clients ? selectByIds(clients, options.clients) : detected,
    };
  }

  const rl = createInterface({ input: stdin, output: stdout });
  try {
    const key = options.key ? await resolveKeyNonInteractive(options.key) : await askKey(rl);
    const naboKey = options.naboKey ?? await askOptional(
      rl, "② 국회예산정책처(NABO) 인증키 (선택)",
      "get_nabo 도구에 필요합니다. 발급: https://www.nabo.go.kr → Open API 신청",
    );
    const lawmakingOc = options.lawmakingOc ?? await askOptional(
      rl, "③ 국민참여입법센터 OC (선택)",
      "정부 입법예고·법령해석례 조회에 필요합니다. 발급: https://opinion.lawmaking.go.kr",
    );
    const profile = options.profile ?? await askProfile(rl);
    const targets = options.clients ? selectByIds(clients, options.clients) : await askClients(rl, clients);
    return { key, naboKey, lawmakingOc, profile, local, targets };
  } finally {
    rl.close();
  }
}

/** 설정 파일을 찾을 기준 폴더. 테스트에서 임시 폴더로 바꾼다. */
export interface SetupPaths {
  readonly cwd?: string;
  readonly home?: string;
}

export async function runSetup(
  argv: readonly string[] = process.argv.slice(3),
  paths: SetupPaths = {},
): Promise<void> {
  const options = parseSetupArgs(argv);
  if (options.help) {
    say(SETUP_USAGE);
    return;
  }

  say("");
  say(`국회 API MCP 서버 설치 (${PACKAGE_NAME} v${VERSION})`);
  say("");

  const answers = await collectAnswers(options, listClients(paths.cwd, paths.home));
  if (answers.targets.length === 0) {
    say("설정할 클라이언트가 없습니다. --client 옵션으로 지정하세요.");
    say(SETUP_USAGE);
    return;
  }

  const entry = buildServerEntry(answers);
  say("");
  say("설정 적용");
  let failed = 0;
  for (const target of answers.targets) {
    try {
      const result = await registerServer(target, entry);
      say(`   ✅ ${target.name}: ${target.configPath}`);
      if (result.backupPath) say(`      (기존 설정 백업: ${result.backupPath})`);
      say(`      → ${target.restartHint}`);
    } catch (err: unknown) {
      failed += 1;
      say(`   ❌ ${target.name}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  say("");
  say(failed === 0 ? "설치가 끝났습니다." : `설치 중 ${String(failed)}건이 실패했습니다.`);
  say(`실행 방식: ${entry.command} ${entry.args.join(" ")}`);
  if (!answers.key) {
    say(`체험 모드입니다 (호출당 ${String(KEYLESS_ROW_LIMIT)}건). 전체 기능: 설정 파일의 env에 ASSEMBLY_API_KEY 추가`);
  }
  say("");
  say("AI에게 이렇게 물어보세요:");
  say('   "이번 주 국회 일정 알려줘"');
  say('   "인공지능 관련 법안 어디까지 진행됐어?"');
  say('   "우리 지역구 의원이 최근 발의한 법안은?"');
  say("");
  if (failed > 0) process.exitCode = 1;
}
