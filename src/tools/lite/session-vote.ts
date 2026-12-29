/**
 * assembly_session — 표결(vote) 모드
 *
 * - bill_id 지정: 의안 1건의 표결 집계 + 정당별 집계 + 반대·기권·불참 의원 명단
 * - 미지정: 본회의 표결 목록 (vote_type으로 법률안/예산안/기타 구분)
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { isBillNo, resolveBill, assertBillAge } from "../shared/bill-lookup.js";
import { fetchWhole } from "../shared/fetch-whole.js";

type Row = Readonly<Record<string, unknown>>;

/** 의원별 본회의 표결정보 */
const MEMBER_VOTE_API = "nojepdqqaweusdfbi";
/** 재적 의원 전원을 한 번에 받기 위한 크기 */
const MEMBER_VOTE_PAGE_SIZE = 400;

const VOTE_TYPE_MAP: Readonly<Record<string, string>> = {
  "법률안": API_CODES.PLENARY_LAW,
  "예산안": API_CODES.PLENARY_BUDGET,
  "결산": API_CODES.PLENARY_SETTLEMENT,
  "기타": API_CODES.PLENARY_ETC,
};

export interface VoteParams {
  readonly bill_id?: string;
  readonly vote_type?: string;
  readonly keyword?: string;
  readonly date_from?: string;
  readonly committee?: string;
  readonly age?: number;
  readonly page?: number;
  readonly page_size?: number;
}

function formatVoteListRow(row: Row): Record<string, unknown> {
  return {
    의안ID: row.BILL_ID ?? null,
    의안번호: row.BILL_NO ?? null,
    의안명: row.BILL_NM ?? row.BILL_NAME ?? null,
    소관위원회: row.COMMITTEE_NM ?? row.CURR_COMMITTEE ?? null,
    의결일: row.RGS_PROC_DT ?? row.PROC_DT ?? null,
    결과: row.PROC_RESULT_CD ?? null,
    투표: row.VOTE_TCNT ?? null,
    찬성: row.YES_TCNT ?? null,
    반대: row.NO_TCNT ?? null,
    기권: row.BLANK_TCNT ?? null,
  };
}

function countBy(rows: readonly Row[], key: string): Record<string, number> {
  return rows.reduce<Record<string, number>>((acc, r) => {
    const k = String(r[key] ?? "미상");
    return { ...acc, [k]: (acc[k] ?? 0) + 1 };
  }, {});
}

/** 정당 × 표결결과 집계 */
function tallyByParty(rows: readonly Row[]): Record<string, Record<string, number>> {
  const parties = [...new Set(rows.map((r) => String(r.POLY_NM ?? "미상")))];
  return Object.fromEntries(
    parties.map((party) => [
      party,
      countBy(rows.filter((r) => String(r.POLY_NM ?? "미상") === party), "RESULT_VOTE_MOD"),
    ]),
  );
}

function namesWhere(rows: readonly Row[], vote: string): readonly string[] {
  return rows
    .filter((r) => String(r.RESULT_VOTE_MOD ?? "") === vote)
    .map((r) => `${String(r.HG_NM ?? "")}(${String(r.POLY_NM ?? "")})`);
}

async function handleBillVote(
  api: ApiClient,
  billIdOrNo: string,
  ageParam: number | undefined,
): Promise<Record<string, unknown>> {
  // 의안번호가 들어오면 의안ID로 바꾼다
  // 의안번호든 의안ID든 먼저 의안을 찾아 실제 대수를 알아낸다 (이전 대수 의안도 조회되도록)
  // 대수를 직접 준 의안ID 조회는 의안 조회가 실패해도 표결 조회를 계속한다
  const canSkipLookup = !isBillNo(billIdOrNo) && ageParam !== undefined;
  const resolved = await resolveBill(api, billIdOrNo).catch((err: unknown) => {
    if (canSkipLookup) return undefined;
    throw err;
  });
  if (!resolved && isBillNo(billIdOrNo)) {
    return { total: 0, items: [], query: { bill_id: billIdOrNo } };
  }
  // 실제 대수와 다른 age로 조회하면 표결이 있어도 빈 결과가 온다
  if (resolved) assertBillAge(resolved, ageParam);
  const billId = resolved?.billId ?? billIdOrNo.trim();
  const age = resolved?.ageKnown ? resolved.age : ageParam ?? resolved?.age ?? CURRENT_AGE;

  const [summary, members] = await Promise.all([
    api.fetchOpenAssembly(API_CODES.VOTE_BY_BILL, { AGE: age, BILL_ID: billId, pSize: 1 }),
    fetchWhole(api, MEMBER_VOTE_API, { AGE: age, BILL_ID: billId, pSize: MEMBER_VOTE_PAGE_SIZE })
      .catch((err: unknown) => ({ failure: err instanceof Error ? err.message : String(err) })),
  ]);
  const memberFailure = "failure" in members ? members.failure : undefined;
  const memberResult = "failure" in members ? undefined : members;

  const row = summary.rows[0];
  if (!row) {
    return { total: 0, items: [], query: { bill_id: billIdOrNo, age } };
  }

  const memberRows = memberResult?.rows ?? [];
  return {
    total: 1,
    items: [{
      의안ID: row.BILL_ID ?? billId,
      의안번호: row.BILL_NO ?? null,
      의안명: row.BILL_NAME ?? null,
      소관위원회: row.CURR_COMMITTEE ?? null,
      의결일: row.PROC_DT ?? null,
      결과: row.PROC_RESULT_CD ?? null,
      재적: row.MEMBER_TCNT ?? null,
      투표: row.VOTE_TCNT ?? null,
      찬성: row.YES_TCNT ?? null,
      반대: row.NO_TCNT ?? null,
      기권: row.BLANK_TCNT ?? null,
    }],
    ...(memberRows.length > 0
      ? {
          member_votes: {
            집계: countBy(memberRows, "RESULT_VOTE_MOD"),
            정당별: tallyByParty(memberRows),
            반대: namesWhere(memberRows, "반대"),
            기권: namesWhere(memberRows, "기권"),
            불참: namesWhere(memberRows, "불참"),
          },
        }
      : {}),
    ...(memberFailure ? { section_errors: { member_votes: memberFailure } } : {}),
  };
}

/** 의안명 검색 인자가 BILL_NM인 API (나머지는 BILL_NAME) */
const BILL_NM_APIS: ReadonlySet<string> = new Set([API_CODES.PLENARY_LAW, API_CODES.PLENARY_ETC]);

export async function handleVote(
  api: ApiClient,
  params: VoteParams,
  limits: { readonly defaultPageSize: number; readonly maxPageSize: number },
): Promise<Record<string, unknown>> {
  if (params.bill_id) return handleBillVote(api, params.bill_id, params.age);

  // 종류를 지정하지 않으면 표결이 이뤄진 모든 안건(의안별 표결현황)을 본다
  const apiCode = (params.vote_type && VOTE_TYPE_MAP[params.vote_type]) || API_CODES.VOTE_BY_BILL;
  const keyword = params.keyword?.trim();
  const result = await api.fetchOpenAssembly(apiCode, {
    AGE: params.age ?? CURRENT_AGE,
    // 의안명 인자 이름이 API마다 다르다 (BILL_NM: 법률안·기타, BILL_NAME: 그 밖)
    ...(keyword ? { [BILL_NM_APIS.has(apiCode) ? "BILL_NM" : "BILL_NAME"]: keyword } : {}),
    pIndex: params.page ?? 1,
    pSize: Math.min(params.page_size ?? limits.defaultPageSize, limits.maxPageSize),
  });
  return {
    total: result.totalCount,
    items: result.rows.map(formatVoteListRow),
    ...(params.date_from || params.committee
      ? { notice: "표결 목록은 날짜·위원회 조건을 지원하지 않아 적용하지 않았습니다. keyword(의안명)나 bill_id로 찾으세요." }
      : {}),
  };
}
