/**
 * 열린국회정보 조회 명령
 */

import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { intFlag, textFlag, UsageError } from "../args.js";
import { type CliContext, type Command, type CommandInput } from "../context.js";
import { formatTable } from "../table.js";

type Params = Record<string, string | number>;

const DEFAULT_SIZE = 20;

const size = (input: CommandInput, fallback: number = DEFAULT_SIZE): number => intFlag(input.flags, "size", fallback);
const age = (input: CommandInput): number => intFlag(input.flags, "age", CURRENT_AGE);

/** 값이 있는 것만 인자로 싣는다. */
function withOptional(base: Params, optional: Readonly<Record<string, string | undefined>>): Params {
  const present = Object.entries(optional).filter((entry): entry is [string, string] => entry[1] !== undefined);
  return { ...base, ...Object.fromEntries(present) };
}

interface ListSpec {
  readonly code: string;
  readonly title: string;
  readonly unit: string;
  readonly columns: readonly string[];
  readonly params: (input: CommandInput) => Params;
}

/** 목록 한 번 조회하고 표로 보여 주는 명령을 만든다. */
function listCommand(spec: ListSpec): Command {
  return async (ctx, input) => {
    const result = await ctx.api().fetchOpenAssembly(spec.code, spec.params(input));
    ctx.out(`\n${spec.title} (총 ${String(result.totalCount)}${spec.unit})\n`);
    ctx.out(formatTable(result.rows, spec.columns));
  };
}

const BILL_COLUMNS = ["BILL_NO", "BILL_NAME", "PROPOSER", "PROPOSER_KIND"] as const;

export const members = listCommand({
  code: API_CODES.MEMBER_INFO,
  title: "국회의원 검색 결과",
  unit: "명",
  columns: ["HG_NM", "POLY_NM", "ORIG_NM", "REELE_GBN_NM", "CMITS", "TEL_NO"],
  params: (input) =>
    withOptional({ pSize: size(input) }, {
      HG_NM: textFlag(input.flags, "name"),
      POLY_NM: textFlag(input.flags, "party"),
      ORIG_NM: textFlag(input.flags, "district"),
    }),
});

export const bills = listCommand({
  code: API_CODES.MEMBER_BILLS,
  title: "의안 검색 결과",
  unit: "건",
  columns: ["BILL_NO", "BILL_NAME", "COMMITTEE", "PROPOSE_DT", "PROC_RESULT"],
  params: (input) =>
    withOptional({ AGE: age(input), pSize: size(input) }, {
      BILL_NO: textFlag(input.flags, "bill-no"),
      BILL_NAME: textFlag(input.flags, "name"),
      PROPOSER: textFlag(input.flags, "proposer"),
    }),
});

export const votes = listCommand({
  code: API_CODES.VOTE_BY_BILL,
  title: "의안별 표결 현황",
  unit: "건",
  columns: ["BILL_NO", "BILL_NAME", "PROC_DT", "CURR_COMMITTEE"],
  params: (input) => ({ AGE: age(input), pSize: size(input) }),
});

export const pending = listCommand({
  code: API_CODES.BILL_PENDING,
  title: "계류 의안",
  unit: "건",
  columns: BILL_COLUMNS,
  params: (input) => ({ pSize: size(input) }),
});

export const processed = listCommand({
  code: API_CODES.BILL_PROCESSED,
  title: "처리 의안",
  unit: "건",
  columns: BILL_COLUMNS,
  params: (input) => ({ AGE: age(input), pSize: size(input) }),
});

export const recent = listCommand({
  code: API_CODES.RECENT_PLENARY_BILLS,
  title: "최근 본회의 처리 의안",
  unit: "건",
  columns: BILL_COLUMNS,
  params: (input) => ({ AGE: age(input), pSize: size(input) }),
});

export const plenary = listCommand({
  code: API_CODES.PLENARY_AGENDA,
  title: "본회의 부의안건",
  unit: "건",
  columns: ["BILL_NO", "BILL_NAME", "CURR_COMMITTEE"],
  params: (input) => ({ pSize: size(input) }),
});

export const meta = listCommand({
  code: API_CODES.META_API_LIST,
  title: "열린국회정보 전체 API 목록",
  unit: "개",
  columns: ["INF_ID", "INF_NM", "CATE_NM", "ORG_NM"],
  params: (input) => ({ pSize: size(input, 300) }),
});

export const billDetail: Command = async (ctx, input) => {
  const billId = input.positional[0];
  if (!billId) throw new UsageError("사용법: bill-detail <BILL_ID>");

  const result = await ctx.api().fetchOpenAssembly(API_CODES.BILL_DETAIL, { BILL_ID: billId });
  const row = result.rows[0];
  if (!row) {
    ctx.out(`의안 ID "${billId}"를 찾을 수 없습니다.`);
    return 1;
  }
  ctx.out("\n의안 상세정보\n");
  Object.entries(row).forEach(([key, value]) => { ctx.out(`  ${key}: ${String(value ?? "")}`); });
  return 0;
};

export const activity: Command = async (ctx, input) => {
  const name = textFlag(input.flags, "name") ?? input.positional[0];
  if (!name) throw new UsageError("사용법: activity --name <의원이름>");

  const found = await ctx.api().fetchOpenAssembly(API_CODES.MEMBER_INFO, { HG_NM: name, pSize: 1 });
  const member = found.rows[0];
  if (!member) {
    ctx.out(`"${name}" 의원을 찾을 수 없습니다.`);
    return 1;
  }
  ctx.out(`\n■ ${String(member.HG_NM)} (${String(member.POLY_NM)}, ${String(member.ORIG_NM)})`);
  ctx.out(`  당선: ${String(member.REELE_GBN_NM)} | 위원회: ${String(member.CMITS)}\n`);

  const proposed = await ctx.api().fetchOpenAssembly(API_CODES.MEMBER_BILLS, {
    AGE: age(input),
    PROPOSER: name,
    pSize: size(input, 10),
  });
  ctx.out(`■ 발의 법안 (총 ${String(proposed.totalCount)}건)\n`);
  ctx.out(formatTable(proposed.rows, ["BILL_NO", "BILL_NAME", "COMMITTEE", "PROC_RESULT"]));
  return 0;
};

const SELF_TEST_TARGETS: readonly (readonly [code: string, name: string, params: Params])[] = [
  [API_CODES.MEMBER_INFO, "의원 인적사항", {}],
  [API_CODES.MEMBER_BILLS, "의원 발의법률안", { AGE: CURRENT_AGE }],
  [API_CODES.BILL_SEARCH, "의안 통합검색", { AGE: CURRENT_AGE }],
  [API_CODES.BILL_RECEIVED, "의안 접수목록", {}],
  [API_CODES.BILL_REVIEW, "의안 심사정보", {}],
  [API_CODES.BILL_PENDING, "계류의안", {}],
  [API_CODES.BILL_PROCESSED, "처리의안", { AGE: CURRENT_AGE }],
  [API_CODES.PLENARY_AGENDA, "본회의부의안건", {}],
  [API_CODES.VOTE_BY_BILL, "의안별 표결", { AGE: CURRENT_AGE }],
  [API_CODES.VOTE_PLENARY, "본회의 표결", { AGE: CURRENT_AGE }],
  [API_CODES.META_API_LIST, "메타 API", {}],
];

async function probe(ctx: CliContext, code: string, name: string, params: Params): Promise<boolean> {
  try {
    const result = await ctx.api().fetchOpenAssembly(code, { pSize: 1, ...params });
    const ok = result.totalCount > 0;
    ctx.out(`${ok ? "✓" : "·"} ${name.padEnd(18)} ${String(result.totalCount).padStart(8)}건`);
    return ok;
  } catch (err: unknown) {
    ctx.out(`✗ ${name.padEnd(18)} ERR: ${(err instanceof Error ? err.message : String(err)).slice(0, 50)}`);
    return false;
  }
}

/** 주요 API가 응답하는지 차례로 확인한다. 하나라도 실패하면 종료 코드 1. */
export const selfTest: Command = async (ctx) => {
  ctx.out("\n=== 전체 API 작동 테스트 ===\n");
  let ok = 0;
  for (const [code, name, params] of SELF_TEST_TARGETS) {
    if (await probe(ctx, code, name, params)) ok += 1;
  }
  ctx.out(`\n결과: ${String(ok)}/${String(SELF_TEST_TARGETS.length)} API 정상 작동`);
  return ok === SELF_TEST_TARGETS.length ? 0 : 1;
};
