/**
 * MCP 도구를 터미널에서 그대로 실행하는 명령
 *
 * MCP 서버·REST API와 같은 실행기를 쓰므로 입력 정규화와 응답 형식(status, hint, next)이 같다.
 */

import { type Flags, UsageError } from "../args.js";
import { type Command } from "../context.js";

/** 도구 인자 이름은 밑줄을 쓴다. 터미널에서는 --bill-id처럼 붙임표로 써도 받는다. */
function toToolArgs(flags: Flags): Readonly<Record<string, string>> {
  return Object.fromEntries(Object.entries(flags).map(([key, value]) => [key.replaceAll("-", "_"), value]));
}

function firstLine(text: string): string {
  return text.split("\n")[0].trim();
}

export const tools: Command = async (ctx) => {
  ctx.out("\n사용할 수 있는 도구 (call <도구> --인자 값)\n");
  ctx.tools().list().forEach((tool) => {
    ctx.out(`  ${tool.name.padEnd(18)} ${tool.title} — ${firstLine(tool.description)}`);
  });
};

export const call: Command = async (ctx, input) => {
  const name = input.positional[0];
  const runner = ctx.tools();
  if (!name) throw new UsageError("사용법: call <도구> [--인자 값 ...]   (도구 목록: tools)");
  if (!runner.has(name)) {
    throw new UsageError(`알 수 없는 도구입니다: ${name} (가능: ${runner.list().map((tool) => tool.name).join(", ")})`);
  }

  const raw = toToolArgs(input.flags);
  const schema = runner.schema(name) ?? {};
  const unknown = Object.keys(raw).filter((key) => !Object.hasOwn(schema, key));
  if (unknown.length > 0) {
    throw new UsageError(
      `${name}에 없는 인자입니다: ${unknown.join(", ")} (가능: ${Object.keys(schema).join(", ")})`,
    );
  }

  const result = await runner.run(name, runner.coerce(name, raw));
  ctx.out(JSON.stringify(result.payload, null, 2));
  return result.isError ? 1 : 0;
};
