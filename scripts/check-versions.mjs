#!/usr/bin/env node
// 버전 문자열이 한 값으로 맞는지 확인한다. 릴리스 태그(vX.Y.Z)를 인자로 주면 그것과도 비교한다.
//   node scripts/check-versions.mjs [v1.2.3]
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const json = (path) => JSON.parse(read(path));

const expected = json("package.json").version;
const found = {
  "package-lock.json": json("package-lock.json").version,
  "src/version.ts": /VERSION = "([^"]+)"/.exec(read("src/version.ts"))?.[1],
  "server.json": json("server.json").version,
  "server.json (npm package)": json("server.json").packages?.[0]?.version,
  ".claude-plugin/marketplace.json": json(".claude-plugin/marketplace.json").plugins[0].version,
  "plugins/assembly-api/.claude-plugin/plugin.json": json("plugins/assembly-api/.claude-plugin/plugin.json").version,
  ".codex-plugin/plugin.json": json(".codex-plugin/plugin.json").version,
  "docs/CHANGELOG.md": new RegExp(`^## \\[${expected.replaceAll(".", "\\.")}\\]`, "m").test(read("docs/CHANGELOG.md"))
    ? expected
    : "(항목 없음)",
};

const tag = process.argv[2];
if (tag) found["release tag"] = tag.replace(/^v/, "");

const mismatches = Object.entries(found).filter(([, version]) => version !== expected);
if (mismatches.length > 0) {
  process.stderr.write(`버전 불일치 (package.json = ${expected})\n`);
  for (const [where, version] of mismatches) process.stderr.write(`  ${where}: ${String(version)}\n`);
  process.exit(1);
}
process.stdout.write(`버전 일치: ${expected} (${Object.keys(found).length}곳)\n`);
