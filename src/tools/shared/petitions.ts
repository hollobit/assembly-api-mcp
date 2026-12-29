/**
 * 청원 조회 공통 로직 (assembly_org type=petition, petition_detail 공용)
 *
 * - 계류: 청원 계류현황 (BILL_NAME 검색 지원)
 * - 처리: 청원 처리현황 (AGE 필수, BILL_NAME 검색 지원)
 * - 전체: 청원 접수목록 (ERACO 필수, 서버 검색 없음 → 전체를 받아 거른다)
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { ageFromBillNo } from "./bill-lookup.js";
import { fetchAllRows, INCOMPLETE_NOTICE } from "./fetch-all.js";
import { fetchWhole } from "./fetch-whole.js";
import { noteIgnored } from "../../api/request-context.js";

type Row = Readonly<Record<string, unknown>>;

const PETITION_PROCESSED_API = "ncryefyuaflxnqbqo";
const PETITION_SPONSORS_API = "PTTINFOPPSR";

export type PetitionStatus = "pending" | "processed" | "all";

export interface PetitionListParams {
  readonly status?: PetitionStatus;
  readonly keyword?: string;
  readonly age?: number;
  readonly page?: number;
  readonly page_size?: number;
}

export interface PetitionListResult {
  readonly status: PetitionStatus;
  readonly total: number;
  readonly items: readonly Record<string, unknown>[];
  readonly notice?: string;
}

function formatStatusRow(row: Row): Record<string, unknown> {
  return {
    청원ID: row.BILL_ID ?? null,
    청원번호: row.BILL_NO ?? null,
    청원명: row.BILL_NAME ?? null,
    청원인: row.PROPOSER ?? null,
    소개의원: row.APPROVER ?? null,
    소관위원회: row.CURR_COMMITTEE ?? null,
    접수일: row.PROPOSE_DT ?? null,
    ...(row.PROC_RESULT_CD ? { 처리결과: row.PROC_RESULT_CD } : {}),
    링크: row.LINK_URL ?? null,
  };
}

function formatReceiptRow(row: Row): Record<string, unknown> {
  return {
    청원ID: row.PTT_ID ?? null,
    청원번호: row.PTT_NO ?? null,
    청원명: row.PTT_NM ?? null,
    청원인: row.PTTR_NM ?? null,
    소개의원: row.INTD_ASBLM_NM ?? (row.PTT_KIND === "국민동의" ? "국민동의청원" : null),
    청원종류: row.PTT_KIND ?? null,
    동의수: row.CITZN_AGM_CNT ?? null,
    접수일: row.RCP_DT ?? null,
    링크: row.LINK_URL ?? null,
  };
}

async function listAll(
  api: ApiClient,
  params: PetitionListParams,
  pageSize: number,
): Promise<PetitionListResult> {
  const eraco = `제${params.age ?? CURRENT_AGE}대`;
  const page = params.page ?? 1;
  const keyword = params.keyword?.toLowerCase();
  if (!keyword) {
    const result = await api.fetchOpenAssembly(API_CODES.PETITION_LIST, { ERACO: eraco, pIndex: page, pSize: pageSize });
    return { status: "all", total: result.totalCount, items: result.rows.map(formatReceiptRow) };
  }

  // 접수목록은 서버 검색이 없어 전체를 받아 청원명으로 거른다
  const all = await fetchAllRows(api, API_CODES.PETITION_LIST, { ERACO: eraco });
  const rows = all.rows.filter((r) => String(r.PTT_NM ?? "").toLowerCase().includes(keyword));
  return {
    status: "all",
    total: rows.length,
    items: rows.slice((page - 1) * pageSize, page * pageSize).map(formatReceiptRow),
    ...(all.complete ? {} : { notice: INCOMPLETE_NOTICE }),
  };
}

export async function listPetitions(
  api: ApiClient,
  params: PetitionListParams,
  limits: { readonly defaultPageSize: number; readonly maxPageSize: number },
): Promise<PetitionListResult> {
  const status: PetitionStatus = params.status ?? "pending";
  const pageSize = Math.min(params.page_size ?? limits.defaultPageSize, limits.maxPageSize);
  if (status === "all") return listAll(api, params, pageSize);

  const paging = {
    ...(params.keyword ? { BILL_NAME: params.keyword } : {}),
    pIndex: params.page ?? 1,
    pSize: pageSize,
  };
  // 계류 청원 목록은 현재 국회만 담고 대수 조건을 받지 않는다
  if (status === "pending" && params.age !== undefined && params.age !== CURRENT_AGE) noteIgnored("age");
  const result = status === "processed"
    ? await api.fetchOpenAssembly(PETITION_PROCESSED_API, { AGE: params.age ?? CURRENT_AGE, ...paging })
    : await api.fetchOpenAssembly(API_CODES.PETITION_PENDING, paging);

  return { status, total: result.totalCount, items: result.rows.map(formatStatusRow) };
}

/** 청원번호(숫자)를 청원ID(PRC_…)로 바꾼다. 찾지 못하면 undefined. */
async function resolvePetitionId(api: ApiClient, idOrNo: string, age: number | undefined): Promise<string | undefined> {
  if (!/^\d+$/.test(idOrNo)) return idOrNo;
  // 청원번호 앞 두 자리가 대수다 (예: 2200287 → 22)
  const [pending, processed] = await Promise.all([
    api.fetchOpenAssembly(API_CODES.PETITION_PENDING, { BILL_NO: idOrNo, pSize: 1 }),
    api.fetchOpenAssembly(PETITION_PROCESSED_API, { AGE: age ?? ageFromBillNo(idOrNo), BILL_NO: idOrNo, pSize: 1 }),
  ]);
  const row = pending.rows[0] ?? processed.rows[0];
  return row?.BILL_ID ? String(row.BILL_ID) : undefined;
}

export async function getPetitionDetail(
  api: ApiClient,
  petitionIdOrNo: string,
  age?: number,
): Promise<Record<string, unknown>> {
  const query = { petition_id: petitionIdOrNo };
  const petitionId = await resolvePetitionId(api, petitionIdOrNo.trim(), age);
  if (!petitionId) return { total: 0, items: [], query };

  const [detail, sponsors] = await Promise.all([
    api.fetchOpenAssembly(API_CODES.PETITION_DETAIL, { PTT_ID: petitionId }),
    fetchWhole(api, PETITION_SPONSORS_API, { PTT_ID: petitionId, pSize: 100 })
      .then((r) => ({ rows: r.rows, error: undefined as string | undefined }))
      .catch((err: unknown) => ({ rows: [] as readonly Row[], error: err instanceof Error ? err.message : String(err) })),
  ]);
  const sponsorError = sponsors.error;
  const row = detail.rows[0];
  if (!row) return { total: 0, items: [], query };

  return {
    total: 1,
    items: [{
      청원ID: row.PTT_ID ?? petitionId,
      청원번호: row.PTT_NO ?? null,
      청원명: row.PTT_NM ?? null,
      청원종류: row.PTT_KIND ?? null,
      청원인: row.PTTR_NM ?? null,
      소개의원: sponsors.rows.map((s) => s.INTD_ASBLM_NM).filter(Boolean).join(", ") || row.INTD_ASBLM_NM || null,
      동의수: row.CITZN_AGM_CNT ?? null,
      접수일: row.RCP_DT ?? null,
      심사경과: {
        소관위원회: row.JRCMIT_NM ?? null,
        소관위_회부일: row.JRCMIT_CMMT_DT ?? null,
        소관위_상정일: row.JRCMIT_PRSNT_DT ?? null,
        소관위_처리일: row.JRCMIT_PROC_DT ?? null,
        소관위_처리결과: row.JRCMIT_PROC_RSLT ?? null,
        본회의_의결일: row.RGS_RSLN_DT ?? null,
        본회의_결과: row.RGS_CONF_RSLT ?? null,
        정부이송일: row.GVRN_TRSF_DT ?? null,
        처리통지일: row.PROC_NTC_DT ?? null,
      },
      링크: `https://likms.assembly.go.kr/bill/billDetail.do?billId=${String(row.PTT_ID ?? petitionId)}`,
    }],
    ...(sponsorError ? { section_errors: { 소개의원: sponsorError } } : {}),
  };
}
