/**
 * AI 클라이언트별 설정 파일 위치와 등록 방법
 */

import { chmod, copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { homedir, platform } from "node:os";

export const SERVER_NAME = "assembly-api";

export type ConfigFormat = "mcpServers" | "servers" | "codex-toml";

export interface ClientTarget {
  readonly id: string;
  readonly name: string;
  readonly configPath: string;
  readonly format: ConfigFormat;
  /** 설정 파일이나 그 폴더가 이미 있으면 설치된 것으로 본다 */
  readonly detected: boolean;
  readonly restartHint: string;
}

export interface ServerEntry {
  readonly command: string;
  readonly args: readonly string[];
  readonly env: Readonly<Record<string, string>>;
}

function claudeDesktopPath(home: string): string {
  switch (platform()) {
    case "darwin":
      return resolve(home, "Library/Application Support/Claude/claude_desktop_config.json");
    case "win32":
      return resolve(process.env["APPDATA"] ?? resolve(home, "AppData/Roaming"), "Claude/claude_desktop_config.json");
    default:
      return resolve(home, ".config/Claude/claude_desktop_config.json");
  }
}

function isDetected(configPath: string, projectScoped: boolean): boolean {
  // 프로젝트 범위 설정은 파일이 있어야, 전역 설정은 폴더만 있어도 설치된 것으로 본다
  return projectScoped ? existsSync(configPath) : existsSync(configPath) || existsSync(dirname(configPath));
}

export function listClients(cwd: string = process.cwd(), home: string = homedir()): readonly ClientTarget[] {
  const defs: readonly (Omit<ClientTarget, "detected"> & { readonly projectScoped: boolean })[] = [
    { id: "claude-desktop", name: "Claude Desktop", configPath: claudeDesktopPath(home), format: "mcpServers", projectScoped: false, restartHint: "완전히 종료한 뒤 다시 실행" },
    { id: "claude-code", name: "Claude Code (현재 폴더)", configPath: resolve(cwd, ".mcp.json"), format: "mcpServers", projectScoped: true, restartHint: "세션을 다시 시작하거나 /mcp 로 확인" },
    { id: "cursor", name: "Cursor", configPath: resolve(home, ".cursor/mcp.json"), format: "mcpServers", projectScoped: false, restartHint: "Settings → MCP 에서 새로고침" },
    { id: "vscode", name: "VS Code (현재 폴더)", configPath: resolve(cwd, ".vscode/mcp.json"), format: "servers", projectScoped: true, restartHint: "창 새로고침 후 MCP 서버 시작" },
    { id: "windsurf", name: "Windsurf", configPath: resolve(home, ".codeium/windsurf/mcp_config.json"), format: "mcpServers", projectScoped: false, restartHint: "MCP 서버 새로고침" },
    { id: "gemini", name: "Gemini CLI", configPath: resolve(home, ".gemini/settings.json"), format: "mcpServers", projectScoped: false, restartHint: "gemini 를 다시 실행" },
    { id: "codex", name: "Codex CLI", configPath: resolve(home, ".codex/config.toml"), format: "codex-toml", projectScoped: false, restartHint: "codex 를 다시 실행" },
  ];
  return defs.map(({ projectScoped, ...def }) => ({ ...def, detected: isDetected(def.configPath, projectScoped) }));
}

/** 설정 파일에는 인증키가 들어가므로 소유자만 읽고 쓸 수 있게 한다. */
const PRIVATE_FILE_MODE = 0o600;

async function writePrivate(path: string, content: string): Promise<void> {
  await writeFile(path, content, { encoding: "utf-8", mode: PRIVATE_FILE_MODE });
  // mode는 새 파일에만 적용되므로 이미 있던 파일도 맞춘다
  await chmod(path, PRIVATE_FILE_MODE);
}

async function backup(path: string): Promise<string | undefined> {
  if (!existsSync(path)) return undefined;
  // 첫 백업(.bak)은 원본이므로 덮어쓰지 않고, 그다음부터는 시각을 붙인다
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  const backupPath = existsSync(`${path}.bak`) ? `${path}.bak.${stamp}` : `${path}.bak`;
  await copyFile(path, backupPath);
  await chmod(backupPath, PRIVATE_FILE_MODE);
  return backupPath;
}

async function writeJsonConfig(target: ClientTarget, entry: ServerEntry): Promise<void> {
  const raw = existsSync(target.configPath) ? await readFile(target.configPath, "utf-8") : "";
  let config: Record<string, unknown>;
  try {
    config = raw.trim() ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    // 손상된 설정을 덮어쓰면 사용자의 다른 서버 설정이 사라진다
    throw new Error("기존 설정 파일이 올바른 JSON이 아니어서 건드리지 않았습니다. 파일을 고친 뒤 다시 실행하세요.");
  }
  const key = target.format === "servers" ? "servers" : "mcpServers";
  const existingServers = (config[key] ?? {}) as Record<string, unknown>;
  const previous = existingServers[SERVER_NAME] as { env?: Record<string, string> } | undefined;
  // 이번에 입력하지 않은 키(이전에 저장한 인증키 등)는 그대로 둔다
  const merged = { ...entry, env: { ...(previous?.env ?? {}), ...entry.env } };
  const servers = { ...existingServers, [SERVER_NAME]: merged };
  await writePrivate(target.configPath, `${JSON.stringify({ ...config, [key]: servers }, null, 2)}\n`);
}

function tomlString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, "\\\"")}"`;
}

/** Codex 설정(TOML)에서 기존 assembly-api 블록을 지우고 새 블록을 붙인다. */
export function mergeCodexToml(existing: string, entry: ServerEntry): string {
  const header = `[mcp_servers.${SERVER_NAME}]`;
  const envHeader = `[mcp_servers.${SERVER_NAME}.env]`;
  const lines = existing.split("\n");
  const kept: string[] = [];
  const previousEnv: Record<string, string> = {};
  let skipping = false;
  let inEnv = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith("[")) {
      // 따옴표로 쓴 표 이름([mcp_servers."assembly-api"])과 뒤에 붙은 주석도 같은 서버로 본다
      const table = trimmed.replace(/#.*$/, "").replace(/["']/g, "").replace(/\s+/g, "");
      inEnv = table === envHeader;
      skipping = table === header || inEnv;
    } else if (inEnv) {
      const pair = /^([A-Za-z0-9_]+)\s*=\s*"((?:[^"\\]|\\.)*)"/.exec(trimmed);
      if (pair) previousEnv[pair[1]] = pair[2].replace(/\\(["\\])/g, "$1");
    }
    if (!skipping) kept.push(line);
  }
  // 이번에 입력하지 않은 키(이전에 저장한 인증키 등)는 그대로 둔다
  const env = { ...previousEnv, ...entry.env };
  const envLines = Object.entries(env).map(([k, v]) => `${k} = ${tomlString(v)}`);
  const block = [
    header,
    `command = ${tomlString(entry.command)}`,
    `args = [${entry.args.map(tomlString).join(", ")}]`,
    ...(envLines.length > 0 ? ["", envHeader, ...envLines] : []),
  ];
  const base = kept.join("\n").trimEnd();
  return `${base.length > 0 ? `${base}\n\n` : ""}${block.join("\n")}\n`;
}

export interface RegisterResult {
  readonly backupPath?: string;
}

/** 클라이언트 설정에 서버를 등록한다. 기존 파일은 .bak 으로 백업한다. */
export async function registerServer(target: ClientTarget, entry: ServerEntry): Promise<RegisterResult> {
  await mkdir(dirname(target.configPath), { recursive: true });
  const backupPath = await backup(target.configPath);
  if (target.format === "codex-toml") {
    const existing = existsSync(target.configPath) ? await readFile(target.configPath, "utf-8") : "";
    await writePrivate(target.configPath, mergeCodexToml(existing, entry));
  } else {
    await writeJsonConfig(target, entry);
  }
  return backupPath ? { backupPath } : {};
}
