/**
 * 도구 스키마 공유
 *
 * HTTP 서버는 세션마다 McpServer를 만든다. 스키마까지 세션마다 만들면 Full 프로필 한 세션이
 * 3MB를 넘겨 256MB 서버가 세션 수십 개에서 메모리 부족으로 죽었다(2026-12-29 공개 서버).
 */
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerAllTools } from "../../src/tools/register-all.js";
import { registerAssemblyTool } from "../../src/tools/shared/register.js";
import { testConfig } from "./helpers/upstream.js";

type Shape = Record<string, unknown>;

/** registerTool에 넘어온 스키마를 도구 이름별로 모은다. */
function collect(register: (server: McpServer) => void): Map<string, Shape> {
  const schemas = new Map<string, Shape>();
  const server = {
    registerTool(name: string, meta: { inputSchema?: Shape }): void {
      schemas.set(name, meta.inputSchema ?? {});
    },
  };
  register(server as unknown as McpServer);
  return schemas;
}

describe("도구 스키마 공유", () => {
  it("세션을 새로 만들어도 같은 스키마 객체를 쓴다", () => {
    const config = testConfig({ profile: "full" });
    const first = collect((s) => { registerAllTools(s, config); });
    const second = collect((s) => { registerAllTools(s, config); });

    expect(first.size).toBe(11);
    for (const [name, schema] of first) expect(second.get(name)).toBe(schema);
  });

  it("Lite와 Full이 함께 쓰는 도구도 같은 스키마를 쓴다", () => {
    const lite = collect((s) => { registerAllTools(s, testConfig()); });
    const full = collect((s) => { registerAllTools(s, testConfig({ profile: "full" })); });
    expect(lite.size).toBe(6);
    for (const [name, schema] of lite) expect(full.get(name)).toBe(schema);
  });

  it("이름이 같아도 설명이 다르면(설정값이 다르면) 따로 둔다", () => {
    const handler = async () => ({ content: [{ type: "text" as const, text: "{}" }] });
    const make = (description: string): Map<string, Shape> => collect((s) => {
      registerAssemblyTool(s, testConfig(), { name: "schema_probe", title: "t", description: "d" },
        { size: z.number().optional().describe(description) }, handler);
    });
    const a = make("최대 100");
    expect(make("최대 100").get("schema_probe")).toBe(a.get("schema_probe"));
    expect(make("최대 50").get("schema_probe")).not.toBe(a.get("schema_probe"));
  });
});
