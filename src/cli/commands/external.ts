/**
 * 국민참여입법센터 · 국회예산정책처 · 교차 검색 명령
 */

import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { type LawmakingClient } from "../../api/lawmaking.js";
import { type NaboApiResult, type NaboClient } from "../../api/nabo.js";
import { intFlag, textFlag, UsageError, type Flags } from "../args.js";
import { type CliContext, type Command } from "../context.js";
import { formatTable } from "../table.js";

type Row = Record<string, unknown>;

/** 입법센터 응답(result.list.<이름>[])에서 목록을 꺼낸다. 구조가 다르면 빈 목록. */
export function lawmakingRows(response: unknown): readonly Row[] {
  const list = (response as { result?: { list?: Record<string, unknown> } } | undefined)?.result?.list;
  if (!list || typeof list !== "object") return [];
  const first = Object.values(list)[0];
  return Array.isArray(first) ? (first as Row[]) : [];
}

const errorText = (err: unknown): string => (err instanceof Error ? err.message : String(err));

// ---------------------------------------------------------------------------
// lawmaking
// ---------------------------------------------------------------------------

type LawmakingFetch = (client: LawmakingClient, flags: Flags) => Promise<unknown>;

/** --key는 종류마다 뜻이 다른 검색어. 입법예고 차수는 --diff로 따로 받는다. */
const LAWMAKING_TYPES: Readonly<Record<string, LawmakingFetch>> = {
  status: (client, flags) =>
    client.getLegislations({ lsNmKo: textFlag(flags, "keyword") ?? textFlag(flags, "key") }),
  plan: (client, flags) =>
    client.getLegislationPlan({ srchTxt: textFlag(flags, "keyword") ?? textFlag(flags, "key") }),
  notice: (client, flags) =>
    client.getLegislationNotices({
      diff: textFlag(flags, "diff") ?? "0",
      lsNm: textFlag(flags, "keyword") ?? textFlag(flags, "key"),
      lsClsCd: textFlag(flags, "ls"),
      stYdFmt: textFlag(flags, "st"),
      edYdFmt: textFlag(flags, "ed"),
    }),
  admin: (client, flags) =>
    client.getAdminNotices({
      lsClsCd: textFlag(flags, "ls"),
      closing: textFlag(flags, "closing"),
      stYdFmt: textFlag(flags, "st"),
      edYdFmt: textFlag(flags, "ed"),
      admRulNm: textFlag(flags, "keyword") ?? textFlag(flags, "key"),
    }),
  interpretation: (client, flags) =>
    client.getInterpretations({
      schKeyword: textFlag(flags, "keyword") ?? textFlag(flags, "key"),
      prdFrDay: textFlag(flags, "fr"),
      prdToDay: textFlag(flags, "to"),
      lsCptOrg: textFlag(flags, "org"),
    }),
  opinion: (client, flags) =>
    client.getOpinionCases({
      scFmDt: textFlag(flags, "fr"),
      scToDt: textFlag(flags, "to"),
      scTextType: textFlag(flags, "searchType"),
      scText: textFlag(flags, "keyword") ?? textFlag(flags, "key"),
    }),
};

function pick<T>(table: Readonly<Record<string, T>>, type: string): T {
  if (!Object.hasOwn(table, type)) {
    throw new UsageError(`알 수 없는 타입: ${type} (가능: ${Object.keys(table).join(", ")})`);
  }
  return table[type];
}

export const lawmaking: Command = async (ctx, input) => {
  const type = textFlag(input.flags, "type") ?? "notice";
  const fetch = pick(LAWMAKING_TYPES, type);
  const pageSize = intFlag(input.flags, "size", 20);

  const rows = lawmakingRows(await fetch(ctx.lawmaking(), input.flags));
  ctx.out(`\n국민참여입법센터 API: ${type} (총 ${String(rows.length)}건)\n`);
  ctx.out(formatTable(rows.slice(0, pageSize), Object.keys(rows[0] ?? {})));
};

// ---------------------------------------------------------------------------
// nabo
// ---------------------------------------------------------------------------

type NaboSearch = (client: NaboClient, params: { page: number; size: number; scSw?: string }) => Promise<NaboApiResult>;

const NABO_TYPES: Readonly<Record<string, NaboSearch>> = {
  report: (client, params) => client.searchReports(params),
  periodical: (client, params) => client.searchPeriodicals(params),
  recruitments: (client, params) => client.searchRecruitments(params),
};

export const nabo: Command = async (ctx, input) => {
  const type = textFlag(input.flags, "type") ?? "report";
  const search = pick(NABO_TYPES, type);
  const result = await search(ctx.nabo(), {
    page: intFlag(input.flags, "page", 1),
    size: intFlag(input.flags, "size", 20),
    scSw: textFlag(input.flags, "keyword") ?? textFlag(input.flags, "key"),
  });

  const pages = Math.max(1, Math.ceil(result.total / Math.max(result.size, 1)));
  ctx.out(`\nNABO API: ${type} (총 ${String(result.total)}건, ${String(result.page)}/${String(pages)}페이지)\n`);
  ctx.out(formatTable(result.items as unknown as Row[], ["subj", "cdNm", "pubDt", "count"]));
};

// ---------------------------------------------------------------------------
// cross
// ---------------------------------------------------------------------------

interface SourceResult {
  readonly heading: string;
  readonly rows: readonly Row[];
  readonly columns: readonly string[];
}

interface SearchQuery {
  readonly keyword: string;
  readonly size: number;
  readonly age: number;
}

type SourceSearch = (ctx: CliContext, query: SearchQuery) => Promise<SourceResult>;

const SOURCES: Readonly<Record<string, { readonly label: string; readonly search: SourceSearch }>> = {
  assembly: {
    label: "국회(assembly)",
    search: async (ctx, { keyword, size, age }) => {
      const result = await ctx.api().fetchOpenAssembly(API_CODES.MEMBER_BILLS, { AGE: age, BILL_NAME: keyword, pSize: size });
      return {
        heading: `의안 검색 (총 ${String(result.totalCount)}건)`,
        rows: result.rows,
        columns: ["BILL_NO", "BILL_NAME", "COMMITTEE", "PROC_RESULT"],
      };
    },
  },
  lawmaking: {
    label: "국민참여입법센터(lawmaking)",
    search: async (ctx, { keyword }) => {
      const rows = lawmakingRows(await ctx.lawmaking().getLegislationNotices({ lsNm: keyword }));
      const columns = Object.keys(rows[0] ?? {}).filter((key) => !key.startsWith("@_")).slice(0, 5);
      return { heading: `입법예고 (총 ${String(rows.length)}건)`, rows, columns };
    },
  },
  nabo: {
    label: "NABO(nabo.go.kr)",
    search: async (ctx, { keyword, size }) => {
      const result = await ctx.nabo().searchReports({ page: 1, size, scSw: keyword });
      return {
        heading: `NABO 보고서 (총 ${String(result.total)}건)`,
        rows: result.items as unknown as Row[],
        columns: ["subj", "cdNm", "pubDt"],
      };
    },
  },
};

function selectSources(flag: string | undefined): readonly string[] {
  if (flag === undefined || flag === "all") return Object.keys(SOURCES);
  const names = flag.split(",").map((name) => name.trim()).filter((name) => name !== "");
  names.forEach((name) => { pick(SOURCES, name); });
  if (names.length === 0) throw new UsageError("--sources에 소스를 하나 이상 주세요.");
  return names;
}

/** 여러 소스를 동시에 찾는다. 한 곳이 실패해도 나머지는 보여 준다. 모두 실패하면 종료 코드 1. */
export const cross: Command = async (ctx, input) => {
  const keyword = textFlag(input.flags, "keyword") ?? input.positional[0];
  if (!keyword) {
    throw new UsageError("사용법: cross --keyword <검색어> [--sources assembly,lawmaking,nabo] [--size 5]");
  }
  const query: SearchQuery = {
    keyword,
    size: intFlag(input.flags, "size", 5),
    age: intFlag(input.flags, "age", CURRENT_AGE),
  };
  const names = selectSources(textFlag(input.flags, "sources"));

  ctx.out(`\n=== "${keyword}" 교차 검색 (${names.join(", ")}) ===\n`);
  const settled = await Promise.allSettled(names.map((name) => SOURCES[name].search(ctx, query)));

  let found = 0;
  let failed = 0;
  settled.forEach((outcome, i) => {
    const { label } = SOURCES[names[i]];
    if (outcome.status === "rejected") {
      failed += 1;
      ctx.out(`[${label}] 오류: ${errorText(outcome.reason)}\n`);
      return;
    }
    const { heading, rows, columns } = outcome.value;
    found += rows.length;
    ctx.out(`[${label}] ${heading}`);
    if (rows.length > 0) ctx.out(formatTable(rows.slice(0, query.size), columns));
    ctx.out("");
  });

  if (found === 0 && failed === 0) ctx.out("검색 결과가 없습니다.");
  return failed === names.length ? 1 : 0;
};
