/**
 * 설치 마법사 비대화형 실행 — 임시 폴더에 실제로 설정 파일을 쓴다.
 */
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildServerEntry, runSetup } from "../../src/setup.js";

const VALIDATION_API = "nepjpxkkabqiqpbvk";

function stubKeyCheck(body: unknown): void {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body))));
}

describe("runSetup --yes", () => {
  let home: string;
  let cwd: string;
  let output: string;

  beforeEach(async () => {
    home = await mkdtemp(join(tmpdir(), "assembly-setup-home-"));
    cwd = await mkdtemp(join(tmpdir(), "assembly-setup-cwd-"));
    output = "";
    vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      output += String(chunk);
      return true;
    });
    process.exitCode = undefined;
    // 실행 환경의 키나 실제 네트워크에 기대지 않는다 (CI는 ASSEMBLY_API_KEY를 넣어 둔다)
    vi.stubEnv("ASSEMBLY_API_KEY", "");
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("테스트에서는 네트워크를 쓰지 않는다"); }));
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    process.exitCode = undefined;
    await rm(home, { recursive: true, force: true });
    await rm(cwd, { recursive: true, force: true });
  });

  const run = (args: readonly string[]): Promise<void> => runSetup(["--yes", ...args], { cwd, home });

  it("키 없이 지정한 클라이언트에 체험 모드로 등록한다", async () => {
    await run(["--client", "cursor"]);
    const config = JSON.parse(await readFile(join(home, ".cursor/mcp.json"), "utf-8"));
    const entry = config.mcpServers["assembly-api"];
    expect(entry.env.ASSEMBLY_API_KEY).toBeUndefined();
    expect(entry.env.MCP_PROFILE).toBe("lite");
    expect(output).toContain("체험 모드");
    expect(process.exitCode).toBeUndefined();
  });

  it("확인된 키와 프로필, 선택 키를 설정에 쓴다", async () => {
    stubKeyCheck({ [VALIDATION_API]: [{ head: [] }, { row: [] }] });
    await run(["--client", "cursor,vscode", "--key", "good-key", "--profile", "full", "--nabo-key", "nabo", "--lawmaking-oc", "oc"]);

    const cursor = JSON.parse(await readFile(join(home, ".cursor/mcp.json"), "utf-8"));
    expect(cursor.mcpServers["assembly-api"].env).toMatchObject({
      ASSEMBLY_API_KEY: "good-key", NABO_API_KEY: "nabo", LAWMKING_OC: "oc", MCP_PROFILE: "full",
    });
    // VS Code는 최상위 키가 servers다
    const vscode = JSON.parse(await readFile(join(cwd, ".vscode/mcp.json"), "utf-8"));
    expect(vscode.servers["assembly-api"].env.ASSEMBLY_API_KEY).toBe("good-key");
  });

  it("설정 파일은 소유자만 읽을 수 있게 쓴다", async () => {
    await run(["--client", "cursor"]);
    const mode = (await stat(join(home, ".cursor/mcp.json"))).mode & 0o777;
    if (process.platform !== "win32") expect(mode).toBe(0o600);
  });

  it("다른 서버 설정은 그대로 두고, 이미 있던 파일은 백업한다", async () => {
    await mkdir(join(home, ".cursor"), { recursive: true });
    await writeFile(join(home, ".cursor/mcp.json"), JSON.stringify({ mcpServers: { other: { command: "x" } }, theme: "dark" }));
    await run(["--client", "cursor"]);

    const config = JSON.parse(await readFile(join(home, ".cursor/mcp.json"), "utf-8"));
    expect(config.mcpServers.other).toEqual({ command: "x" });
    expect(config.theme).toBe("dark");
    expect(config.mcpServers["assembly-api"]).toBeDefined();
    expect(existsSync(join(home, ".cursor/mcp.json.bak"))).toBe(true);
  });

  it("다시 실행해도 저장해 둔 키를 지우지 않는다", async () => {
    stubKeyCheck({ [VALIDATION_API]: [{ head: [] }, { row: [] }] });
    await run(["--client", "cursor", "--key", "good-key"]);
    await run(["--client", "cursor", "--profile", "full"]);

    const env = JSON.parse(await readFile(join(home, ".cursor/mcp.json"), "utf-8")).mcpServers["assembly-api"].env;
    expect(env.ASSEMBLY_API_KEY).toBe("good-key");
    expect(env.MCP_PROFILE).toBe("full");
  });

  it("Codex는 TOML로 등록한다", async () => {
    await run(["--client", "codex"]);
    const toml = await readFile(join(home, ".codex/config.toml"), "utf-8");
    expect(toml).toContain("[mcp_servers.assembly-api]");
    // 복제한 저장소에서는 실행 파일의 절대 경로가, 패키지로 설치했으면 패키지 이름이 등록된다.
    // 복제 폴더 이름이 무엇이든 통과하도록 실제로 등록될 값과 직접 비교한다.
    const local = buildServerEntry({ key: "", profile: "lite", local: true });
    const packaged = buildServerEntry({ key: "", profile: "lite", local: false });
    const registered = [local, packaged].some(
      (entry) => toml.includes(`"${entry.command}"`) && toml.includes(entry.args.at(-1) ?? ""),
    );
    expect(registered).toBe(true);
  });

  it("유효하지 않은 키는 아무것도 쓰지 않고 실패한다", async () => {
    stubKeyCheck({ RESULT: { CODE: "ERROR-290", MESSAGE: "인증키가 유효하지 않습니다." } });
    await expect(run(["--client", "cursor", "--key", "bad"])).rejects.toThrow("인증키가 유효하지 않습니다");
    expect(existsSync(join(home, ".cursor/mcp.json"))).toBe(false);
  });

  it("키를 확인하지 못하면(네트워크) 알리고 계속한다", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("offline"); }));
    await run(["--client", "cursor", "--key", "maybe"]);
    expect(output).toContain("확인하지 못했습니다");
    expect(existsSync(join(home, ".cursor/mcp.json"))).toBe(true);
  });

  it("모르는 클라이언트 이름은 가능한 값을 알려 주며 실패한다", async () => {
    await expect(run(["--client", "emacs"])).rejects.toThrow(/알 수 없는 클라이언트: emacs.*cursor/);
  });

  it("감지된 클라이언트가 없고 지정도 없으면 사용법을 보여 준다", async () => {
    await run([]);
    expect(output).toContain("설정할 클라이언트가 없습니다");
  });

  it("--help는 사용법만 출력한다", async () => {
    await runSetup(["--help"], { cwd, home });
    expect(output).toContain("--client");
    expect(existsSync(join(home, ".cursor"))).toBe(false);
  });
});

describe("buildServerEntry", () => {
  it("npx 실행을 기본으로 하고 빈 키는 넣지 않는다", () => {
    const entry = buildServerEntry({ key: "", profile: "lite", local: false });
    expect(entry.command).toBe("npx");
    expect(entry.args).toEqual(["-y", "assembly-api-mcp"]);
    expect(entry.env).toEqual({ MCP_TRANSPORT: "stdio", MCP_PROFILE: "lite" });
  });

  it("local이면 빌드된 index.js를 node로 실행한다", () => {
    const entry = buildServerEntry({ key: "k", profile: "full", local: true });
    expect(entry.command).toBe("node");
    expect(entry.args[0]).toMatch(/index\.js$/);
    expect(entry.env.ASSEMBLY_API_KEY).toBe("k");
  });
});
