/**
 * 회의록 목록에 붙이는 부가 자료 (국정감사 결과보고서, 국정조사 결과보고서, 첨부 설명)
 *
 * 부가 자료 API는 회의 조건을 모른다. 조건 없이 앞의 몇 건을 붙이면 2023년 회의에 2025년 보고서가,
 * 한 공청회에 다른 회의의 설명이 붙는다. 그래서 이 쪽에 실린 회의와 이어지는 것만 붙인다:
 *   - 국정감사 결과보고서: 회의의 연도(RPT_YR)와 위원회(CMIT_NM)가 같은 것
 *   - 첨부 설명: 회의록ID(CONF_ID)가 같은 것
 *   - 국정조사 결과보고서: 원자료에 위원회·회의 정보가 없어 대수(ERACO)까지만 맞춘다
 * 서버가 조건을 무시하는 일이 있어(AUDITREPORTRESULT의 CMIT_NM) 받은 뒤에 한 번 더 거른다.
 * 이어지는 자료가 없으면 빈 배열이고, 무엇으로 이었는지는 related_scope에 적는다.
 */

import { type ApiClient } from "../../api/client.js";
import { fetchAllRows } from "../shared/fetch-all.js";
import { meetingDay, reason, type Meeting, type Row } from "./meeting-list.js";

const AUDIT_REPORTS = "AUDITREPORTRESULT";
const INVESTIGATION_REPORTS = "INVESTREPORTRESULT";
const EXPLANATIONS = "VCONFATTEXPLANLIST";

export interface RelatedRequest {
  readonly meetingType: string;
  /** 이 쪽에 실린 회의 */
  readonly items: readonly Meeting[];
  readonly ages: readonly number[];
  readonly includeExplanations: boolean;
}

interface Related {
  readonly rows: readonly Row[];
  readonly scope: Readonly<Record<string, unknown>>;
  readonly error?: string;
}

const text = (value: unknown): string => String(value ?? "").replace(/\s+/g, "");
const unique = (values: readonly string[]): readonly string[] => [...new Set(values.filter((v) => v.length > 0))];
const eraco = (age: number): string => `제${String(age)}대`;

/** 조회 여러 개를 모아 거른다. 하나라도 실패하면 받은 것만 싣고 실패를 밝힌다. */
async function gather(
  calls: readonly Promise<{ readonly rows: readonly Row[] }>[],
  link: Link,
  identity: (row: Row) => string = (row) => JSON.stringify(row),
): Promise<Related> {
  const settled = await Promise.allSettled(calls);
  const received = settled.flatMap((r) => (r.status === "fulfilled" ? r.value.rows : []));
  // 조회를 나눠 보내도(연도별·대수별) 서버가 그 조건을 무시하면 같은 행이 다시 온다. 같은 자료는 한 번만 싣는다.
  const rows = [...new Map(received.filter(link.keep).map((row) => [identity(row), row] as const)).values()];
  const failure = settled.find((r): r is PromiseRejectedResult => r.status === "rejected");
  return { rows, scope: link.scope(received), ...(failure ? { error: reason(failure.reason) } : {}) };
}

/**
 * 회의 목록과 부가 자료를 잇는 기준. 조회할 때와, 응답이 길어 목록이 줄어든 뒤에 다시 맞출 때 같은 것을 쓴다
 * (기준이 두 벌이면 줄어든 쪽에 다른 쪽 회의의 자료가 남는다).
 */
interface Link {
  readonly keep: (row: Row) => boolean;
  /** 무엇으로 이었는지. received는 거르기 전에 받은 행 전부다 */
  readonly scope: (received: readonly Row[]) => Readonly<Record<string, unknown>>;
}

const pairOf = (year: unknown, committee: unknown): string => `${text(year)}|${text(committee)}`;

function auditLink(items: readonly Meeting[]): Link {
  const wanted = new Map(items.map((m) => [pairOf(meetingDay(m).slice(0, 4), m["위원회"]), m] as const));
  const years = unique(items.map((m) => meetingDay(m).slice(0, 4)));
  return {
    keep: (row) => wanted.has(pairOf(row.RPT_YR, row.CMIT_NM)),
    scope: (received) => {
      const found = new Set(received.map((row) => pairOf(row.RPT_YR, row.CMIT_NM)));
      const unmatched = [...wanted].filter(([pair]) => !found.has(pair))
        .map(([, m]) => ({ 연도: meetingDay(m).slice(0, 4), 위원회: String(m["위원회"] ?? "") }));
      const unmatchedYears = new Set(unmatched.map((u) => u.연도));
      return {
        기준: "이 쪽 회의의 연도(RPT_YR)와 위원회(CMIT_NM)가 같은 결과보고서",
        rpt_yr: years,
        committees: unique(items.map((m) => String(m["위원회"] ?? ""))),
        // 이름이 완전히 같은 것만 잇는다. 위원회 이름이 바뀌었으면 보고서가 있어도 이어지지 않는다
        ...(unmatched.length > 0
          ? {
              unmatched,
              same_year_committees: Object.fromEntries([...unmatchedYears].map((year) =>
                [year, unique(received.filter((row) => text(row.RPT_YR) === year).map((row) => String(row.CMIT_NM ?? "")))])),
              unmatched_notice: "unmatched의 회의는 같은 연도·같은 이름의 결과보고서를 찾지 못했습니다. 보고서가 없다는 뜻이 아닙니다. 위원회 이름이 바뀌었을 수 있으니 same_year_committees(그 연도에 보고서를 낸 위원회)에서 해당 위원회를 확인하세요.",
            }
          : {}),
      };
    },
  };
}

function explanationLink(ids: ReadonlySet<string>, basis: string): Link {
  return {
    keep: (row) => ids.has(String(row.CONF_ID ?? "")),
    scope: () => ({ 기준: basis, conf_ids: ids.size }),
  };
}

const idsOf = (items: readonly Meeting[]): ReadonlySet<string> => new Set(unique(items.map((m) => String(m["회의록ID"] ?? ""))));
const EXPLANATION_BASIS = "이 쪽 회의의 회의록ID(CONF_ID)와 같은 첨부 설명";
/** 같은 문서: 회의와 내려받는 주소가 같다 (주소가 없으면 행 전체로 가른다) */
const explanationKey = (row: Row): string => (row.DOWN_URL ? `${String(row.CONF_ID)}|${String(row.DOWN_URL)}` : JSON.stringify(row));

function auditReports(api: ApiClient, items: readonly Meeting[]): Promise<Related> {
  const years = unique(items.map((m) => meetingDay(m).slice(0, 4)));
  return gather(years.map((year) => fetchAllRows(api, AUDIT_REPORTS, { RPT_YR: year })), auditLink(items));
}

function investigationReports(api: ApiClient, ages: readonly number[]): Promise<Related> {
  const eras = new Set(ages.map(eraco));
  return gather([fetchAllRows(api, INVESTIGATION_REPORTS, {})], {
    keep: (row) => eras.has(String(row.ERACO ?? "")),
    scope: () => ({ 기준: "조회한 대수(ERACO)의 결과보고서. 원자료에 위원회·회의 정보가 없어 특정 회의와는 잇지 못합니다(BILL_NM으로 확인)", eraco: [...eras] }),
  });
}

function explanations(api: ApiClient, items: readonly Meeting[], ages: readonly number[]): Promise<Related> {
  return gather(ages.map((age) => fetchAllRows(api, EXPLANATIONS, { ERACO: eraco(age) })), explanationLink(idsOf(items), EXPLANATION_BASIS), explanationKey);
}

type Payload = Record<string, unknown>;
const rowsOf = (value: unknown): readonly Row[] | undefined => (Array.isArray(value) ? (value as readonly Row[]) : undefined);

/**
 * 응답이 길어 회의 목록(items)이 줄었으면, 부가 자료와 그 범위도 남은 회의에 다시 맞춘다.
 * 부가 자료는 줄이기 전의 쪽을 기준으로 붙였으므로, 그대로 두면 다음 쪽에 실릴 회의의 자료가 이 쪽에 남는다.
 */
export function trimRelatedToItems(payload: Payload): Payload {
  const omitted = (payload.truncated as { omitted?: Record<string, number> } | undefined)?.omitted;
  const scope = payload.related_scope as Record<string, Readonly<Record<string, unknown>>> | undefined;
  if (!omitted || omitted.items === undefined || !scope || !Array.isArray(payload.items)) return payload;
  const items = payload.items as readonly Meeting[];
  const links: Readonly<Record<string, Link>> = { audit_reports: auditLink(items), explanations: explanationLink(idsOf(items), EXPLANATION_BASIS) };
  const trimmed = Object.entries(links).flatMap(([name, link]) => {
    const rows = rowsOf(payload[name]);
    // 범위 설명은 남은 행으로 다시 만들되, 받은 전체를 봐야 알 수 있는 값(이어지지 않은 회의)은 처음 것을 남은 회의로 거른다
    return rows && scope[name] ? [[name, rows.filter(link.keep), retainScope(scope[name], link.scope(rows), items)] as const] : [];
  });
  if (trimmed.length === 0) return payload;
  return {
    ...payload,
    ...Object.fromEntries(trimmed.map(([name, rows]) => [name, rows])),
    related_scope: { ...scope, ...Object.fromEntries(trimmed.map(([name, , fresh]) => [name, fresh])) },
  };
}

/** 줄어든 목록에 맞춘 범위 설명. 이어지지 않은 회의 목록은 남은 회의의 것만 남긴다. */
function retainScope(
  before: Readonly<Record<string, unknown>>,
  fresh: Readonly<Record<string, unknown>>,
  items: readonly Meeting[],
): Readonly<Record<string, unknown>> {
  const { unmatched: _fresh, same_year_committees: _years, unmatched_notice: _notice, ...base } = fresh;
  const present = new Set(items.map((m) => pairOf(meetingDay(m).slice(0, 4), m["위원회"])));
  const unmatched = (Array.isArray(before.unmatched) ? (before.unmatched as readonly { 연도: string; 위원회: string }[]) : [])
    .filter((u) => present.has(pairOf(u.연도, u.위원회)));
  if (unmatched.length === 0) return base;
  const years = new Set(unmatched.map((u) => u.연도));
  const committees = (before.same_year_committees ?? {}) as Readonly<Record<string, unknown>>;
  return {
    ...base,
    unmatched,
    same_year_committees: Object.fromEntries(Object.entries(committees).filter(([year]) => years.has(year))),
    unmatched_notice: before.unmatched_notice,
  };
}

function asResponse(loaded: readonly (readonly [string, Related])[]): Record<string, unknown> {
  const failed = loaded.filter(([, r]) => r.error !== undefined).map(([name, r]) => [name, r.error]);
  return {
    ...Object.fromEntries(loaded.map(([name, r]) => [name, r.rows])),
    related_scope: Object.fromEntries(loaded.map(([name, r]) => [name, r.scope])),
    ...(failed.length > 0 ? { section_errors: Object.fromEntries(failed) } : {}),
  };
}

/** 회의 1건의 첨부 설명 (상세 조회용). 서버에 회의록ID를 주고, 받은 뒤에도 같은 ID만 남긴다. */
export async function fetchExplanationsOf(api: ApiClient, confId: string): Promise<Record<string, unknown>> {
  const link = explanationLink(new Set([confId]), "이 회의의 회의록ID(CONF_ID)와 같은 첨부 설명");
  const found = await gather([fetchAllRows(api, EXPLANATIONS, { CONF_ID: confId })], link, explanationKey);
  return asResponse([["explanations", found]]);
}

type List = Readonly<Record<string, unknown>>;

function agesOf(list: List): readonly number[] {
  if (Array.isArray(list.ages)) return (list.ages as readonly unknown[]).filter((a): a is number => typeof a === "number");
  return typeof list.age === "number" ? [list.age] : [];
}

/**
 * 회의 목록에 부가 자료를 붙인다. 회의 종류와 관계없이 목록이 나가는 한 곳에서 부른다
 * (종류마다 따로 붙이면 한 종류만 옵션을 읽고 나머지는 말없이 무시한다).
 */
export async function attachRelated(
  api: ApiClient,
  list: List,
  request: Pick<RelatedRequest, "meetingType" | "includeExplanations">,
): Promise<Record<string, unknown>> {
  const items = Array.isArray(list.items) ? (list.items as readonly Meeting[]) : [];
  const { section_errors: relatedErrors, ...related } = await fetchRelated(api, { ...request, items, ages: agesOf(list) });
  const errors = { ...((list.section_errors as Record<string, unknown> | undefined) ?? {}), ...((relatedErrors as Record<string, unknown> | undefined) ?? {}) };
  return { ...list, ...related, ...(Object.keys(errors).length > 0 ? { section_errors: errors } : {}) };
}

/** 이 쪽의 회의와 이어지는 부가 자료. 회의가 없으면 아무것도 붙이지 않는다. */
export async function fetchRelated(api: ApiClient, request: RelatedRequest): Promise<Record<string, unknown>> {
  const { meetingType, items, ages, includeExplanations } = request;
  if (items.length === 0) return {};
  const wanted: readonly (readonly [string, Promise<Related>])[] = [
    ...(meetingType === "국정감사" ? [["audit_reports", auditReports(api, items)] as const] : []),
    ...(meetingType === "국정조사" ? [["investigation_reports", investigationReports(api, ages)] as const] : []),
    ...(includeExplanations ? [["explanations", explanations(api, items, ages)] as const] : []),
  ];
  if (wanted.length === 0) return {};
  const loaded = await Promise.all(wanted.map(async ([name, pending]) => [name, await pending] as const));
  return asResponse(loaded);
}
