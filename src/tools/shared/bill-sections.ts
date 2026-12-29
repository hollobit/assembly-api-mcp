/**
 * 의안 1건에 딸린 부가 자료 조회 (회의·회의록·제안이유)
 *
 * assembly_bill의 추적 모드와 bill_detail이 같은 함수를 쓴다.
 * 두 도구가 변환식을 따로 가지면 한쪽만 필드명이 어긋나도 알아채기 어렵다.
 *
 * 열린국회정보의 일부 API는 받지 않는 필터를 조용히 무시하고 전체 목록을 준다.
 * 그래서 응답 행에 의안ID·의안번호가 있으면 요청한 의안과 같은지 확인한다.
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";

type Row = Readonly<Record<string, unknown>>;

export interface BillMeeting {
  readonly 회의명: unknown;
  readonly 회의일: unknown;
  readonly 결과: unknown;
}

/** 목록 한 묶음과, 상위 API가 알려 준 전체 건수 (받은 것이 일부인지 판단하는 데 쓴다) */
export interface BillSection<T> {
  readonly rows: readonly T[];
  readonly total: number;
}

/** 조회 범위: 전체 건수와 실제로 담은 건수 */
export interface Coverage {
  readonly total: number;
  readonly returned: number;
}

/** 일부만 담았을 때만 범위를 돌려준다. */
export function coverageOf(name: string, total: number, returned: number): Readonly<Record<string, Coverage>> {
  return total > returned ? { [name]: { total, returned } } : {};
}

function section<T>(rows: readonly T[], totalCount: number): BillSection<T> {
  return { rows, total: Math.max(totalCount, rows.length) };
}

function present(value: unknown): value is string | number {
  return value !== undefined && value !== null && value !== "";
}

/**
 * 요청한 의안의 행만 남긴다.
 * 행이 있는데 하나도 맞지 않으면 필터가 무시된 응답이므로 "없음"이 아니라 오류로 알린다.
 */
export function ownRows(
  rows: readonly Row[],
  field: "BILL_ID" | "BILL_NO",
  expected: string,
): readonly Row[] {
  const own = rows.filter((r) => !present(r[field]) || String(r[field]) === expected);
  if (rows.length > 0 && own.length === 0) {
    throw new Error("요청한 의안과 다른 의안의 자료가 돌아와 사용하지 않았습니다.");
  }
  return own;
}

/** "20241126        " → "2024-11-26" */
export function formatCompactDate(value: unknown): string | null {
  const text = String(value ?? "").trim();
  if (/^\d{8}$/.test(text)) {
    return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`;
  }
  return text || null;
}

/** 소관위원회 심사 회의 */
export async function fetchCommitteeMeetings(
  api: ApiClient,
  billId: string,
  pSize: number,
): Promise<BillSection<BillMeeting>> {
  const result = await api.fetchOpenAssembly(API_CODES.BILL_COMMITTEE_CONF, { BILL_ID: billId, pSize });
  return section(ownRows(result.rows, "BILL_ID", billId).map((r) => ({
    회의명: r.JRCMIT_CONF_NM ?? null,
    회의일: r.JRCMIT_CONF_DT ?? null,
    결과: r.JRCMIT_CONF_RSLT ?? null,
  })), result.totalCount);
}

/** 법제사법위원회 체계·자구 심사 회의 */
export async function fetchLawCommitteeMeetings(
  api: ApiClient,
  billId: string,
  pSize: number,
): Promise<BillSection<BillMeeting>> {
  const result = await api.fetchOpenAssembly(API_CODES.BILL_LAW_COMMITTEE_CONF, { BILL_ID: billId, pSize });
  return section(ownRows(result.rows, "BILL_ID", billId).map((r) => ({
    회의명: r.LWCMIT_CONF_NM ?? null,
    회의일: r.LWCMIT_CONF_DT ?? null,
    결과: r.LWCMIT_CONF_RSLT ?? null,
  })), result.totalCount);
}

/** 이 의안을 다룬 회의록 목록 */
export async function fetchMinutes(
  api: ApiClient,
  billId: string,
  pSize: number,
): Promise<BillSection<Record<string, unknown>>> {
  const result = await api.fetchOpenAssembly(API_CODES.BILL_MINUTES, { BILL_ID: billId, pSize });
  return section(ownRows(result.rows, "BILL_ID", billId).map((r) => ({
    회의종류: r.CONF_KND ?? null,
    회기: r.SESS ?? null,
    차수: r.DGR ?? null,
    회의일: formatCompactDate(r.CONF_DT),
    회의록ID: r.CONF_ID ?? null,
    회의록URL: r.DOWN_URL ?? null,
  })), result.totalCount);
}

/**
 * 제안이유 및 주요내용. 이 API는 의안번호만 받는다(의안ID로는 필수 인자 누락).
 * 조문 전문이 아니라 제안이유서의 요약이다. 등록된 내용이 없으면 undefined.
 */
export async function fetchBillSummary(
  api: ApiClient,
  billNo: string,
): Promise<string | undefined> {
  const result = await api.fetchOpenAssembly(API_CODES.BILL_SUMMARY, { BILL_NO: billNo, pSize: 1 });
  const row = ownRows(result.rows, "BILL_NO", billNo)[0];
  const text = typeof row?.SUMMARY === "string" ? row.SUMMARY.trim() : "";
  return text.length > 0 ? text : undefined;
}
