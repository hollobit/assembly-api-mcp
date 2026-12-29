/**
 * assembly_member — 의원 1명 종합 분석
 *
 * 인적사항 행(MEMBER_INFO)을 받아 발의법안·표결·경력·SNS·발언영상·청원·의정보고서를
 * 병렬로 모은다. 하위 조회 하나가 실패해도 나머지는 반환한다.
 */

import { type ApiClient, type ApiResult } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { fetchWhole } from "../shared/fetch-whole.js";

type Row = Readonly<Record<string, unknown>>;

const API = {
  CAREER: "nexgtxtmaamffofof",
  COMMITTEE_CAREER: "nyzrglyvagmrypezq",
  SNS: "negnlnyvatsjwocar",
  REPORTS: "nmfcjtvmajsbhhckf",
  SPEECHES: "npeslxqbanwkimebr",
  PETITIONS: "NAMEMBERLEGIPTT",
  MEMBER_VOTE: "nojepdqqaweusdfbi",
} as const;

/** 섹션별 최대 항목 수 */
/** 경력은 통째로 보여 주므로 넉넉히 받고, 그래도 넘치면 일부임을 알린다 */
const CAREER_FETCH_SIZE = 300;
const LIMIT = { bills: 10, votes: 10, list: 5 } as const;

export interface MemberIdentity {
  readonly name: string;
  readonly monaCode: string;
}

function settledRows(result: PromiseSettledResult<ApiResult>): readonly Row[] {
  return result.status === "fulfilled" ? result.value.rows : [];
}

function settledTotal(result: PromiseSettledResult<ApiResult>): number {
  return result.status === "fulfilled" ? result.value.totalCount : 0;
}

function sectionError(result: PromiseSettledResult<unknown>): string | undefined {
  return result.status === "rejected" ? String(result.reason) : undefined;
}

/** 최근 본회의 표결 안건에서 이 의원이 어떻게 표결했는지 조회한다. */
async function fetchRecentVotes(
  api: ApiClient,
  member: MemberIdentity,
  age: number,
): Promise<RecentVotes> {
  // 의안별 표결현황: 표결이 이뤄진 안건만, 최근 순
  const plenary = await api.fetchOpenAssembly(API_CODES.VOTE_BY_BILL, {
    AGE: age,
    pSize: LIMIT.votes,
  });
  const voted = plenary.rows.filter((r) => r.BILL_ID);

  const choices = await Promise.allSettled(
    voted.map((r) =>
      api.fetchOpenAssembly(API.MEMBER_VOTE, {
        AGE: age,
        BILL_ID: String(r.BILL_ID),
        ...(member.monaCode ? { MONA_CD: member.monaCode } : { HG_NM: member.name }),
        pSize: 1,
      }),
    ),
  );

  const items = voted.map((r, i) => ({
    의안번호: r.BILL_NO ?? null,
    의안명: r.BILL_NAME ?? null,
    의결일: r.PROC_DT ?? null,
    결과: r.PROC_RESULT_CD ?? null,
    의원표결: choices[i].status === "rejected"
      ? "조회 실패"
      : settledRows(choices[i])[0]?.RESULT_VOTE_MOD ?? "기록 없음",
  }));
  // 안건별 표결 조회가 하나라도 실패하면 "조회 실패"라는 칸 값만으로 끝내지 않고 응답 상태에도 드러낸다
  const failed = choices.filter((c) => c.status === "rejected").length;
  return { items, ...(failed > 0 ? { error: `최근 표결 ${String(voted.length)}건 중 ${String(failed)}건의 의원 표결을 조회하지 못했습니다.` } : {}) };
}

interface RecentVotes {
  readonly items: readonly Record<string, unknown>[];
  readonly error?: string;
}

function formatBill(row: Row): Record<string, unknown> {
  return {
    의안ID: row.BILL_ID ?? null,
    의안번호: row.BILL_NO ?? null,
    의안명: row.BILL_NAME ?? null,
    소관위원회: row.COMMITTEE ?? null,
    제안일: row.PROPOSE_DT ?? null,
    처리상태: row.PROC_RESULT ?? "계류",
    대표발의자: row.RST_PROPOSER ?? null,
  };
}

function formatSns(row: Row | undefined): Record<string, unknown> | undefined {
  if (!row) return undefined;
  const entries = [
    ["X", row.T_URL], ["페이스북", row.F_URL], ["유튜브", row.Y_URL], ["블로그", row.B_URL],
  ].filter(([, url]) => typeof url === "string" && url.trim().length > 0)
    .map(([label, url]) => [label, String(url).trim()]);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export async function analyzeMember(
  api: ApiClient,
  member: MemberIdentity,
  age: number,
  today: string,
): Promise<Record<string, unknown>> {
  const idParam: Record<string, string> = member.monaCode
    ? { MONA_CD: member.monaCode }
    : { HG_NM: member.name };

  const [bills, votes, career, committeeCareer, sns, reports, speeches, petitions] =
    await Promise.allSettled([
      api.fetchOpenAssembly(API_CODES.MEMBER_BILLS, { AGE: age, PROPOSER: member.name, pSize: LIMIT.bills }),
      fetchRecentVotes(api, member, age),
      fetchWhole(api, API.CAREER, { ...idParam, pSize: CAREER_FETCH_SIZE }),
      fetchWhole(api, API.COMMITTEE_CAREER, { ...idParam, pSize: CAREER_FETCH_SIZE }),
      api.fetchOpenAssembly(API.SNS, idParam),
      api.fetchOpenAssembly(API.REPORTS, { PUBLISHER: member.name, pSize: LIMIT.list }),
      api.fetchOpenAssembly(API.SPEECHES, {
        CT1: age, TAKING_DATE: today.slice(0, 4), ESSENTIAL_PERSON: member.name, pSize: LIMIT.list,
      }),
      member.monaCode
        ? api.fetchOpenAssembly(API.PETITIONS, { NAAS_CD: member.monaCode, pSize: LIMIT.list })
        : Promise.reject(new Error("의원코드 없음")),
    ]);

  const errors = Object.fromEntries(
    Object.entries({ bills, votes, career, committeeCareer, sns, reports, speeches, petitions })
      .map(([key, result]) => [key, sectionError(result) ?? (key === "votes" && votes.status === "fulfilled" ? votes.value.error : undefined)])
      .filter(([, message]) => message !== undefined),
  );

  return {
    bills: { total: settledTotal(bills), items: settledRows(bills).map(formatBill) },
    recent_votes: votes.status === "fulfilled" ? votes.value.items : [],
    career: settledRows(career).map((r) => ({ 기간: r.FRTO_DATE ?? null, 내용: r.PROFILE_SJ ?? null })),
    committee_career: settledRows(committeeCareer).map((r) => ({
      기간: r.FRTO_DATE ?? null, 내용: r.PROFILE_SJ ?? null,
    })),
    sns: formatSns(settledRows(sns)[0]) ?? null,
    reports: {
      total: settledTotal(reports),
      items: settledRows(reports).map((r) => ({
        제목: r.TITLE ?? null, 발행: r.PUBLISHER ?? null, 일시: r.PUBLISH_DT ?? null, 링크: r.DETAIL_VIEW_URL ?? null,
      })),
    },
    speeches: {
      total: settledTotal(speeches),
      items: settledRows(speeches).map((r) => ({
        회의: r.TITLE ?? null, 일자: r.TAKING_DATE ?? null,
        발언: String(r.ESSENTIAL_PERSON ?? "").trim() || null, 영상: r.LINK_URL ?? null,
      })),
    },
    petitions: {
      total: settledTotal(petitions),
      items: settledRows(petitions).map((r) => ({
        청원번호: r.PTT_NO ?? null, 청원명: r.PTT_TTL ?? null, 접수일: r.RCP_DT ?? null,
        소관위원회: r.JRCMIT_NM ?? null, 의결결과: r.RSLN_RSLT ?? null, 링크: r.LINK_URL ?? null,
      })),
    },
    ...(Object.keys(errors).length > 0 ? { section_errors: errors } : {}),
  };
}
