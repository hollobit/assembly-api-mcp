/**
 * assembly_session — 일정(schedule) 모드
 *
 * ALLSCHEDULE은 SCH_DT 접두 일치(YYYY, YYYY-MM, YYYY-MM-DD)만 지원하고
 * 범위 조회는 지원하지 않는다. 범위는 월 단위로 나눠 받아 클라이언트에서 거른다.
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { fetchWhole } from "../shared/fetch-whole.js";

type Row = Readonly<Record<string, unknown>>;

/** 열린국회정보 1회 요청 최대 건수 */
const UPSTREAM_MAX_ROWS = 1000;
/** 한 번에 조회할 수 있는 최대 개월 수 */
const MAX_RANGE_MONTHS = 6;
/** 날짜를 지정하지 않았을 때 조회할 기간(일) */
const DEFAULT_RANGE_DAYS = 14;
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

export interface ScheduleParams {
  readonly date_from?: string;
  readonly date_to?: string;
  readonly keyword?: string;
  readonly committee?: string;
  readonly lang?: string;
  readonly page?: number;
  readonly page_size?: number;
}

export interface ScheduleResult {
  readonly period: { readonly from: string; readonly to: string };
  readonly total: number;
  readonly items: readonly Record<string, unknown>[];
  readonly notice?: string;
}

/** 한국 시간 기준 오늘 날짜 (YYYY-MM-DD) */
export function todayKst(now: Date = new Date()): string {
  return new Date(now.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  return new Date(d.getTime() + days * 86_400_000).toISOString().slice(0, 10);
}

/** YYYY / YYYY-MM / YYYY-MM-DD 를 [시작일, 종료일] 로 펼친다. */
export function expandDate(value: string): { from: string; to: string } {
  const v = value.trim();
  if (/^\d{4}$/.test(v)) return { from: `${v}-01-01`, to: `${v}-12-31` };
  if (/^\d{4}-\d{2}$/.test(v)) {
    const [y, m] = v.split("-").map(Number);
    if (m < 1 || m > 12) throw new Error(`날짜가 올바르지 않습니다: "${value}" (월은 01~12)`);
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return { from: `${v}-01`, to: `${v}-${String(last).padStart(2, "0")}` };
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) {
    // 2026-02-30 처럼 달력에 없는 날짜를 걸러 낸다
    const parsed = new Date(`${v}T00:00:00Z`);
    if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== v) {
      throw new Error(`날짜가 올바르지 않습니다: "${value}" (달력에 없는 날짜)`);
    }
    return { from: v, to: v };
  }
  throw new Error(`날짜 형식이 올바르지 않습니다: "${value}" (YYYY-MM-DD, YYYY-MM 또는 YYYY)`);
}

/** 조회 기간 결정: 미지정 시 오늘부터 2주 */
export function resolvePeriod(
  params: Pick<ScheduleParams, "date_from" | "date_to">,
  today: string = todayKst(),
): { from: string; to: string } {
  if (!params.date_from && !params.date_to) {
    return { from: today, to: addDays(today, DEFAULT_RANGE_DAYS) };
  }
  const from = params.date_from ? expandDate(params.date_from).from : expandDate(params.date_to!).from;
  const to = params.date_to ? expandDate(params.date_to).to : expandDate(params.date_from!).to;
  if (from > to) {
    throw new Error(`date_from(${from})이 date_to(${to})보다 늦습니다.`);
  }
  return { from, to };
}

/** 두 날짜(YYYY-MM…)에 걸친 개월 수. 계산만 하고 목록은 만들지 않는다. */
export function monthSpan(from: string, to: string): number {
  const months = (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12
    + (Number(to.slice(5, 7)) - Number(from.slice(5, 7))) + 1;
  return Number.isFinite(months) ? Math.max(months, 0) : 0;
}

/** 기간에 걸친 월 접두(YYYY-MM) 목록. 개월 수를 먼저 계산해 limit까지만 만든다. */
export function monthPrefixes(from: string, to: string, limit: number = MAX_RANGE_MONTHS): readonly string[] {
  const startYear = Number(from.slice(0, 4));
  const startMonth = Number(from.slice(5, 7));
  return Array.from({ length: Math.min(monthSpan(from, to), limit) }, (_, i) => {
    const index = startMonth - 1 + i;
    return `${String(startYear + Math.floor(index / 12))}-${String((index % 12) + 1).padStart(2, "0")}`;
  });
}

function formatScheduleRow(row: Row): Record<string, unknown> {
  return {
    일정종류: row.SCH_KIND ?? null,
    일자: row.SCH_DT ?? null,
    시간: row.SCH_TM ?? null,
    위원회: row.CMIT_NM ?? null,
    내용: row.SCH_CN ?? null,
    장소: row.EV_PLC ?? null,
    주최: row.EV_INST_NM ?? null,
  };
}

function formatEnglishRow(row: Row): Record<string, unknown> {
  return {
    type: row.CONF_SCH_DIV ?? null,
    date: row.SCH_DT ?? null,
    time: row.SCH_TM ?? null,
    committee: row.CMIT_NM ?? null,
    session: row.SESS ?? null,
    sitting: row.DGR ?? null,
  };
}

function matches(row: Row, text: string, fields: readonly string[]): boolean {
  const needle = text.toLowerCase();
  return fields.some((f) => String(row[f] ?? "").toLowerCase().includes(needle));
}

function byDateTime(a: Row, b: Row): number {
  const ka = `${String(a.SCH_DT ?? "")} ${String(a.SCH_TM ?? "")}`;
  const kb = `${String(b.SCH_DT ?? "")} ${String(b.SCH_TM ?? "")}`;
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

/** 영문 일정: 날짜 표기가 "DEC 29, 2026" 형식이라 최신순 목록만 제공한다. */
async function handleEnglishSchedule(
  api: ApiClient,
  params: ScheduleParams,
  pageSize: number,
): Promise<ScheduleResult> {
  const result = await api.fetchOpenAssembly("ENSCHEDULENOTICE", {
    pIndex: params.page ?? 1,
    pSize: pageSize,
  });
  return {
    period: { from: "", to: "" },
    total: result.totalCount,
    items: result.rows.map(formatEnglishRow),
    notice: "The English schedule API does not support date filtering; latest entries are returned.",
  };
}

export async function handleSchedule(
  api: ApiClient,
  params: ScheduleParams,
  limits: { readonly defaultPageSize: number; readonly maxPageSize: number },
): Promise<ScheduleResult> {
  const pageSize = Math.min(params.page_size ?? limits.defaultPageSize, limits.maxPageSize);
  if (params.lang === "en") return handleEnglishSchedule(api, params, pageSize);

  const period = resolvePeriod(params);
  // 목록을 만들기 전에 개월 수부터 확인한다 (아주 긴 기간으로 메모리를 쓰게 하지 못하도록)
  const months = monthSpan(period.from, period.to);
  if (months > MAX_RANGE_MONTHS) {
    throw new Error(
      `조회 기간이 너무 깁니다 (${String(months)}개월). 최대 ${MAX_RANGE_MONTHS}개월까지 조회할 수 있습니다.`,
    );
  }
  const prefixes = monthPrefixes(period.from, period.to);

  // 하루만 조회하면 일 단위 접두로, 그 외에는 월 단위로 받는다
  const queries = period.from === period.to ? [period.from] : prefixes;
  const pages = await Promise.all(
    queries.map((prefix) =>
      fetchWhole(api, API_CODES.SCHEDULE_ALL, { SCH_DT: prefix, pSize: UPSTREAM_MAX_ROWS }),
    ),
  );
  const truncated = pages.some((p) => p.totalCount > p.rows.length);

  const filtered = pages
    .flatMap((p) => p.rows)
    .filter((r) => {
      const dt = String(r.SCH_DT ?? "");
      return dt >= period.from && dt <= period.to;
    })
    .filter((r) => !params.committee || matches(r, params.committee, ["CMIT_NM", "SCH_CN"]))
    .filter((r) => !params.keyword || matches(r, params.keyword, ["SCH_CN", "SCH_KIND", "CMIT_NM", "EV_INST_NM"]))
    .sort(byDateTime);

  const start = ((params.page ?? 1) - 1) * pageSize;
  return {
    period,
    total: filtered.length,
    items: filtered.slice(start, start + pageSize).map(formatScheduleRow),
    ...(truncated
      ? { notice: "해당 기간의 일정을 모두 받지 못해 일부가 빠졌을 수 있습니다. 기간을 좁혀 다시 조회하세요." }
      : {}),
  };
}
