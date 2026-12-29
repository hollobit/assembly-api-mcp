/**
 * 의안 1건 조회 공용 로직
 *
 * 열린국회정보의 의안 API는 식별자마다 받는 인자가 다르다.
 * - BILLINFODETAIL: BILL_ID만 받는다
 * - ALLBILL:        BILL_NO만 받는다
 * 두 API의 응답 필드(PPSR, PPSL_DT, JRCMIT_NM …)는 같으므로,
 * 입력이 의안번호인지 의안ID인지 판별해 맞는 API 하나만 호출한다.
 *
 * 제안이유·주요내용은 별도 API(BPMBILLSUMMARY, 의안번호 필요)로 조회한다 — bill-sections.ts.
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { invalidParameter } from "../../api/errors.js";

type Row = Readonly<Record<string, unknown>>;

const BILL_NO_PATTERN = /^\d{6,8}$/;
const LIKMS_DETAIL_URL = "https://likms.assembly.go.kr/bill/billDetail.do?billId=";

/** 제안이유를 함께 받지 않았을 때 붙이는 안내 */
export const BODY_GUIDE =
  "제안이유·주요내용은 assembly_bill(bill_id=…, include_summary=true)로 조회합니다. 조문 전문은 상세링크의 의안원문에서 확인하세요.";

export interface ResolvedBill {
  /** BILLINFODETAIL 또는 ALLBILL 원본 행 */
  readonly row: Row;
  readonly billId: string;
  readonly billNo: string;
  readonly age: number;
  /** age를 행의 대수 표기나 의안번호에서 읽었는지. false면 현재 대수로 가정한 값이다. */
  readonly ageKnown: boolean;
  /** 열린국회정보에서 이 기록을 받아 온 시각 */
  readonly fetchedAt?: string;
}

/**
 * 호출자가 준 대수가 의안의 실제 대수와 다르면 거절한다.
 * 표결 API는 대수가 틀리면 빈 결과를 줘서, 그대로 두면 "표결 없음"처럼 보인다.
 */
export function assertBillAge(
  bill: Pick<ResolvedBill, "age" | "ageKnown" | "billNo">,
  given: number | undefined,
): void {
  // 대수를 가정한 경우에는 호출자가 준 값을 틀렸다고 할 근거가 없다
  if (!bill.ageKnown || given === undefined || given === bill.age) return;
  throw invalidParameter(
    `age 값이 올바르지 않습니다: 의안 ${bill.billNo || "(번호 미상)"}은 제${String(bill.age)}대 의안인데 age=${String(given)}을 주었습니다. age를 빼면 의안의 대수로 조회합니다.`,
  );
}

/** 입력이 의안번호(숫자 6~8자리)인지 판별한다. */
export function isBillNo(value: string): boolean {
  return BILL_NO_PATTERN.test(value.trim());
}

/** 의안번호 앞 두 자리에서 대수를 추정한다 (예: 2203072 → 22). */
export function ageFromBillNo(billNo: string, fallback: number = CURRENT_AGE): number {
  // 17대까지는 6자리(178162), 18대부터 7자리(1800001). 앞 두 자리가 대수다.
  if (!/^\d{6,7}$/.test(billNo)) return fallback;
  const age = Number(billNo.slice(0, 2));
  return Number.isInteger(age) && age >= 1 && age <= 99 ? age : fallback;
}

/**
 * 의안ID 또는 의안번호로 의안 1건을 찾는다.
 * 없으면 undefined (API 오류는 그대로 던진다).
 */
export async function resolveBill(
  api: ApiClient,
  idOrNo: string,
): Promise<ResolvedBill | undefined> {
  const key = idOrNo.trim();
  const result = isBillNo(key)
    ? await api.fetchOpenAssembly(API_CODES.BILL_BY_NO, { BILL_NO: key, pSize: 1 })
    : await api.fetchOpenAssembly(API_CODES.BILL_DETAIL, { BILL_ID: key, pSize: 1 });

  const row = result.rows[0];
  if (!row) return undefined;

  const billId = String(row.BILL_ID ?? (isBillNo(key) ? "" : key));
  const billNo = String(row.BILL_NO ?? (isBillNo(key) ? key : ""));
  // 필터를 무시하는 응답이 섞여도 다른 의안을 이 의안인 것처럼 돌려주지 않는다
  if ((isBillNo(key) ? billNo : billId) !== key) {
    throw new Error("요청한 의안과 다른 의안의 자료가 돌아와 사용하지 않았습니다.");
  }
  const known = knownAge(row, billNo);
  return { row, billId, billNo, age: known ?? CURRENT_AGE, ageKnown: known !== undefined, fetchedAt: result.fetchedAt };
}

/** 행의 대수 표기(ERACO "제22대", AGE "22")를 먼저 보고, 없으면 의안번호 앞자리에서 읽는다. */
function knownAge(row: Row, billNo: string): number | undefined {
  const written = /\d+/.exec(String(row.ERACO ?? row.AGE ?? ""))?.[0];
  if (written) return Number(written);
  return /^\d{6,7}$/.test(billNo) ? ageFromBillNo(billNo) : undefined;
}

function orNull(value: unknown): unknown {
  return value === undefined || value === "" ? null : value;
}

/** 심사경과에서 현재 처리상태를 한 단어로 요약한다. */
export function summarizeStatus(row: Row): string {
  if (row.PROM_DT) return "공포";
  if (row.GVRN_TRSF_DT) return "정부이송";
  if (row.RGS_CONF_RSLT) return `본회의 ${String(row.RGS_CONF_RSLT)}`;
  if (row.LAW_PROC_RSLT) return `법사위 ${String(row.LAW_PROC_RSLT)}`;
  if (row.JRCMIT_PROC_RSLT) return `소관위 ${String(row.JRCMIT_PROC_RSLT)}`;
  if (row.JRCMIT_PRSNT_DT) return "소관위 심사 중";
  if (row.JRCMIT_CMMT_DT) return "소관위 회부";
  return "접수";
}

/** 소관위 → 법사위 → 본회의 → 공포 타임라인 */
export function formatLifecycle(row: Row): Record<string, unknown> {
  return {
    소관위원회: orNull(row.JRCMIT_NM),
    소관위_회부일: orNull(row.JRCMIT_CMMT_DT),
    소관위_상정일: orNull(row.JRCMIT_PRSNT_DT),
    소관위_처리일: orNull(row.JRCMIT_PROC_DT),
    소관위_처리결과: orNull(row.JRCMIT_PROC_RSLT),
    법사위_회부일: orNull(row.LAW_CMMT_DT),
    법사위_상정일: orNull(row.LAW_PRSNT_DT),
    법사위_처리일: orNull(row.LAW_PROC_DT),
    법사위_처리결과: orNull(row.LAW_PROC_RSLT),
    본회의_상정일: orNull(row.RGS_PRSNT_DT),
    본회의_의결일: orNull(row.RGS_RSLN_DT),
    본회의_회의명: orNull(row.RGS_CONF_NM),
    본회의_결과: orNull(row.RGS_CONF_RSLT),
    정부이송일: orNull(row.GVRN_TRSF_DT),
    공포법률명: orNull(row.PROM_LAW_NM),
    공포일: orNull(row.PROM_DT),
    공포번호: orNull(row.PROM_NO),
  };
}

/** 의안 기본정보 (식별자·제안·소관위·현재 상태·링크) */
export function formatBillCore(bill: ResolvedBill): Record<string, unknown> {
  const { row, billId, billNo, age, fetchedAt } = bill;
  return {
    의안ID: billId || null,
    의안번호: billNo || null,
    의안명: orNull(row.BILL_NM ?? row.BILL_NAME),
    의안종류: orNull(row.BILL_KND),
    제안자: orNull(row.PPSR ?? row.PPSR_NM),
    제안자구분: orNull(row.PPSR_KIND ?? row.PPSR_KND),
    제안일: orNull(row.PPSL_DT),
    대수: age,
    소관위원회: orNull(row.JRCMIT_NM),
    처리상태: summarizeStatus(row),
    상세링크: billId ? `${LIKMS_DETAIL_URL}${billId}` : orNull(row.LINK_URL),
    // 심사 중인 의안은 계속 바뀐다. 언제 기준의 기록인지 함께 알린다.
    ...(fetchedAt ? { 조회시각: fetchedAt } : {}),
    본문안내: BODY_GUIDE,
  };
}

export interface ProposerSummary {
  readonly total: number;
  readonly items: readonly Record<string, unknown>[];
}

/** 제안자(대표·공동발의) 명단 */
export async function fetchProposers(
  api: ApiClient,
  billId: string,
  limit: number,
): Promise<ProposerSummary> {
  const result = await api.fetchOpenAssembly(API_CODES.BILL_PROPOSERS, {
    BILL_ID: billId,
    pSize: Math.max(1, Math.min(limit, 300)),
  });
  return {
    total: result.totalCount,
    items: result.rows.map((r) => ({
      이름: orNull(r.PPSR_NM),
      정당: orNull(r.PPSR_POLY_NM),
      대표구분: orNull(r.REP_DIV),
      역할: orNull(r.PPSR_ROLE),
      의원코드: orNull(r.NASS_CD),
    })),
  };
}
