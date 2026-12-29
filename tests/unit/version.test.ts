import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { USER_AGENT, VERSION } from "../../src/version.js";

describe("VERSION", () => {
  it("package.json의 version과 같다", () => {
    const pkg = JSON.parse(
      readFileSync(new URL("../../package.json", import.meta.url), "utf8"),
    ) as { version: string };
    expect(VERSION).toBe(pkg.version);
  });

  it("USER_AGENT에 버전이 들어간다", () => {
    expect(USER_AGENT).toBe(`assembly-api-mcp/${VERSION}`);
  });
});
