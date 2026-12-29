import { describe, it, expect } from "vitest";
import { mergeCodexToml, type ServerEntry } from "../../src/setup/clients.js";
import { parseSetupArgs } from "../../src/setup/options.js";

describe("parseSetupArgs", () => {
  it("옵션이 없으면 모든 스위치가 꺼져 있다", () => {
    expect(parseSetupArgs([])).toEqual({ yes: false, help: false, local: false });
  });

  it("`--flag value`와 `--flag=value`를 모두 받는다", () => {
    const expected = {
      yes: true, help: false, local: true, key: "K", naboKey: "N", lawmakingOc: "OC", profile: "full",
      clients: ["claude-desktop", "cursor"],
    };
    expect(parseSetupArgs([
      "--yes", "--local", "--key", "K", "--nabo-key", "N", "--lawmaking-oc", "OC", "--profile", "full",
      "--client", "Claude-Desktop, cursor,",
    ])).toEqual(expected);
    expect(parseSetupArgs([
      "-y", "--local", "--key=K", "--nabo-key=N", "--lawmaking-oc=OC", "--profile=full", "--clients=claude-desktop,cursor",
    ])).toEqual(expected);
  });

  it("값에 든 =는 유지한다", () => {
    expect(parseSetupArgs(["--key=abc=="]).key).toBe("abc==");
  });

  it("-h는 도움말이다", () => {
    expect(parseSetupArgs(["-h"]).help).toBe(true);
    expect(parseSetupArgs(["--help"]).help).toBe(true);
  });

  it.each([[["--key"]], [["--key", "--yes"]], [["--key", "-y"]]])("값이 빠지면 던진다: %j", (argv) => {
    expect(() => parseSetupArgs(argv)).toThrow("--key 옵션에 값이 필요합니다");
  });

  it.each(["--clinet", "cursor", "--yess=1"])("모르는 옵션 %s은 던진다", (arg) => {
    expect(() => parseSetupArgs([arg])).toThrow("알 수 없는 옵션입니다");
  });

  it("알 수 없는 프로필은 던진다", () => {
    expect(() => parseSetupArgs(["--profile", "pro"])).toThrow("lite 또는 full");
  });
});

describe("mergeCodexToml", () => {
  const entry: ServerEntry = { command: "npx", args: ["-y", "assembly-api-mcp"], env: { ASSEMBLY_API_KEY: "NEW" } };
  const block = [
    "[mcp_servers.assembly-api]",
    'command = "npx"',
    'args = ["-y", "assembly-api-mcp"]',
    "",
    "[mcp_servers.assembly-api.env]",
    'ASSEMBLY_API_KEY = "NEW"',
    "",
  ].join("\n");

  it("빈 파일에는 블록만 쓴다", () => {
    expect(mergeCodexToml("", entry)).toBe(block);
  });

  it("env가 비면 env 표를 쓰지 않는다", () => {
    expect(mergeCodexToml("", { ...entry, env: {} })).not.toContain(".env]");
  });

  it("기존 블록과 env를 바꾸고 다른 설정과 서버는 남긴다", () => {
    const existing = [
      'model = "gpt"',
      "",
      "[mcp_servers.assembly-api]",
      'command = "old"',
      "",
      "[mcp_servers.assembly-api.env]",
      'ASSEMBLY_API_KEY = "OLD"',
      "",
      "[mcp_servers.other]",
      'command = "other"',
      "",
      "[mcp_servers.other.env]",
      'TOKEN = "T"',
      "",
    ].join("\n");
    const others = [
      'model = "gpt"', "", "[mcp_servers.other]", 'command = "other"', "", "[mcp_servers.other.env]", 'TOKEN = "T"', "", "",
    ].join("\n");
    expect(mergeCodexToml(existing, entry)).toBe(others + block);
  });

  it("따옴표로 쓴 기존 표 이름도 같은 서버로 보고 바꾼다", () => {
    const quoted = '[mcp_servers."assembly-api"]\ncommand = "old"\n';
    expect(mergeCodexToml(quoted, entry)).toBe(block);
  });

  it("표 이름 뒤에 주석이 있어도 같은 서버로 본다", () => {
    const commented = '[mcp_servers.assembly-api] # 국회\ncommand = "old"\n';
    const merged = mergeCodexToml(commented, entry);
    expect(merged.match(/\[mcp_servers\.assembly-api\]/g)).toHaveLength(1);
  });

  it("이번에 주지 않은 기존 env 값(저장해 둔 인증키)은 남긴다", () => {
    const existing = '[mcp_servers.assembly-api]\ncommand = "old"\n\n[mcp_servers.assembly-api.env]\nNABO_API_KEY = "KEEP"\n';
    const merged = mergeCodexToml(existing, { ...entry, env: { MCP_PROFILE: "full" } });
    expect(merged).toContain('NABO_API_KEY = "KEEP"');
    expect(merged).toContain('MCP_PROFILE = "full"');
  });

  it("이름이 비슷한 서버는 건드리지 않는다", () => {
    const similar = '[mcp_servers.assembly-api-dev]\ncommand = "dev"\n';
    expect(mergeCodexToml(similar, entry)).toBe(`${similar}\n${block}`);
  });

  it("두 번 실행해도 결과가 같다", () => {
    const once = mergeCodexToml('model = "gpt"\n', entry);
    expect(mergeCodexToml(once, entry)).toBe(once);
  });

  it("역슬래시와 따옴표를 이스케이프한다", () => {
    const toml = mergeCodexToml("", { command: 'C:\\node "x"', args: [], env: {} });
    expect(toml).toContain('command = "C:\\\\node \\"x\\""');
    expect(toml).toContain("args = []");
  });
});
