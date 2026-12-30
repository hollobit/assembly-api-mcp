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
  keep: (row: Row) => boolean,
  scope: Readonly<Record<string, unknown>>,
): Promise<Related> {
  const settled = await Promise.allSettled(calls);
  // 조회를 나눠 보내도(연도별·대수별) 서버가 그 조건을 무시하면 같은 행이 다시 온다. 같은 행은 한 번만 싣는다.
  const byContent = new Map(settled.flatMap((r) => (r.status === "fulfilled" ? r.value.rows : [])).filter(keep)
    .map((row) => [JSON.stringify(row), row] as const));
  const rows = [...byContent.values()];
  const failure = settled.find((r): r is PromiseRejectedResult => r.status === "rejected");
  return { rows, scope, ...(failure ? { error: reason(failure.reason) } : {}) };
}

function auditReports(api: ApiClient, items: readonly Meeting[]): Promise<Related> {
  const pairs = new Set(items.map((m) => `${meetingDay(m).slice(0, 4)}|${text(m["위원회"])}`));
  const years = unique(items.map((m) => meetingDay(m).slice(0, 4)));
  return gather(
    years.map((year) => fetchAllRows(api, AUDIT_REPORTS, { RPT_YR: year })),
    (row) => pairs.has(`${text(row.RPT_YR)}|${text(row.CMIT_NM)}`),
    { 기준: "이 쪽 회의의 연도(RPT_YR)와 위원회(CMIT_NM)가 같은 결과보고서", rpt_yr: years, committees: unique(items.map((m) => String(m["위원회"] ?? ""))) },
  );
}

function investigationReports(api: ApiClient, ages: readonly number[]): Promise<Related> {
  const eras = new Set(ages.map(eraco));
  return gather(
    [fetchAllRows(api, INVESTIGATION_REPORTS, {})],
    (row) => eras.has(String(row.ERACO ?? "")),
    { 기준: "조회한 대수(ERACO)의 결과보고서. 원자료에 위원회·회의 정보가 없어 특정 회의와는 잇지 못합니다(BILL_NM으로 확인)", eraco: [...eras] },
  );
}

function explanations(api: ApiClient, items: readonly Meeting[], ages: readonly number[]): Promise<Related> {
  const ids = new Set(unique(items.map((m) => String(m["회의록ID"] ?? ""))));
  return gather(
    ages.map((age) => fetchAllRows(api, EXPLANATIONS, { ERACO: eraco(age) })),
    (row) => ids.has(String(row.CONF_ID ?? "")),
    { 기준: "이 쪽 회의의 회의록ID(CONF_ID)와 같은 첨부 설명", conf_ids: ids.size },
  );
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
  const found = await gather(
    [fetchAllRows(api, EXPLANATIONS, { CONF_ID: confId })],
    (row) => String(row.CONF_ID ?? "") === confId,
    { 기준: "이 회의의 회의록ID(CONF_ID)와 같은 첨부 설명", conf_ids: 1 },
  );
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
