/**
 * assembly_member — 역대 국회(scope=history) 및 영문(lang=en) 조회
 *
 * 역대 의원 검색은 "국회의원 정보 통합 API"(ALLNAMEMBER, 제헌~현재 전체)를 쓴다.
 * 이름·정당 조건이 없으면 역대 국회 통계(선거·의장단·정당별 결과 등)를 돌려준다.
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { fetchAllRows, INCOMPLETE_NOTICE } from "../shared/fetch-all.js";
import { fetchWhole } from "../shared/fetch-whole.js";

type Row = Readonly<Record<string, unknown>>;

const HISTORY_STATS = {
  election_info: { code: "nokivirranikoinnk", eraField: "ERACO", label: "선거일·의원정수·임기" },
  speakers: { code: "nubbgpxmawmzkclkc", eraField: "UNIT_NM", label: "의장단" },
  party_election_result: { code: "nedjqrnlavrvcycue", eraField: "ORD_NO", label: "정당별 선거결과" },
  reelection_status: { code: "ngdeoqgoablceakpp", eraField: "ERACO", label: "재선 현황" },
  women_members: { code: "nmkjkjpwaxfhwdnjl", eraField: "ERACO", label: "여성 의원 현황" },
} as const;

/** 통계 API 전체 행을 한 번에 받기 위한 크기 */
const STATS_PAGE_SIZE = 300;

export interface HistoryParams {
  readonly name?: string;
  readonly party?: string;
  readonly committee?: string;
  readonly age?: number;
  readonly page?: number;
  readonly page_size?: number;
}

function formatSummary(row: Row): Record<string, unknown> {
  return {
    이름: row.NAAS_NM ?? null,
    정당: row.PLPT_NM ?? null,
    선거구: row.ELECD_NM ?? null,
    당선대수: row.GTELT_ERACO ?? null,
    재선구분: row.RLCT_DIV_NM ?? null,
    의원코드: row.NAAS_CD ?? null,
  };
}

function formatDetail(row: Row): Record<string, unknown> {
  return {
    ...formatSummary(row),
    한자: row.NAAS_CH_NM ?? null,
    영문: row.NAAS_EN_NM ?? null,
    생년월일: row.BIRDY_DT ?? null,
    성별: row.NTR_DIV ?? null,
    선거구구분: row.ELECD_DIV_NM ?? null,
    소속위원회: row.BLNG_CMIT_NM ?? null,
    약력: row.BRF_HST ?? null,
    사진: row.NAAS_PIC ?? null,
  };
}

async function searchHistoricalMembers(
  api: ApiClient,
  params: HistoryParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const filters = {
    ...(params.name ? { NAAS_NM: params.name } : {}),
    ...(params.party ? { PLPT_NM: params.party } : {}),
    ...(params.committee ? { BLNG_CMIT_NM: params.committee } : {}),
  };
  const page = params.page ?? 1;

  // 대수 조건은 서버가 걸러 주지 않는다. 조건에 맞는 전체를 받아 당선대수로 거른다.
  if (params.age) {
    const eraLabel = `제${params.age}대`;
    const all = await fetchAllRows(api, API_CODES.MEMBER_ALL, filters);
    const matched = all.rows.filter((r) => String(r.GTELT_ERACO ?? "").split(/[,\s]+/).includes(eraLabel));
    const rows = matched.slice((page - 1) * pageSize, page * pageSize);
    return {
      scope: "history",
      age: params.age,
      total: matched.length,
      returned: rows.length,
      items: rows.map(matched.length === 1 ? formatDetail : formatSummary),
      ...(all.complete ? {} : { notice: INCOMPLETE_NOTICE }),
    };
  }

  const result = await api.fetchOpenAssembly(API_CODES.MEMBER_ALL, { ...filters, pIndex: page, pSize: pageSize });
  return {
    scope: "history",
    total: result.totalCount,
    returned: result.rows.length,
    items: result.rows.map(result.totalCount === 1 ? formatDetail : formatSummary),
  };
}

async function fetchHistoryStats(
  api: ApiClient,
  age: number | undefined,
): Promise<Record<string, unknown>> {
  const eraLabel = age ? `제${age}대` : undefined;
  // 대수 미지정 시에는 가장 가벼운 선거 정보만 반환한다
  const keys = (eraLabel ? Object.keys(HISTORY_STATS) : ["election_info"]) as readonly (keyof typeof HISTORY_STATS)[];

  const settled = await Promise.allSettled(
    keys.map((key) => fetchWhole(api, HISTORY_STATS[key].code, { pSize: STATS_PAGE_SIZE })),
  );

  const sections = Object.fromEntries(
    keys.map((key, i) => {
      const result = settled[i];
      if (result.status === "rejected") return [key, { error: String(result.reason) }];
      const { eraField, label } = HISTORY_STATS[key];
      const rows = eraLabel
        ? result.value.rows.filter((r) => String(r[eraField] ?? "") === eraLabel)
        : result.value.rows;
      return [key, { 설명: label, total: rows.length, items: rows }];
    }),
  );

  return { scope: "history", ...(age ? { age } : {}), ...sections };
}

export async function handleHistory(
  api: ApiClient,
  params: HistoryParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  if (params.name || params.party || params.committee) {
    return searchHistoricalMembers(api, params, pageSize);
  }
  return fetchHistoryStats(api, params.age);
}

// -- 영문 -------------------------------------------------------------------

function formatEnglish(row: Row): Record<string, unknown> {
  return {
    name: row.NAAS_EN_NM ?? null,
    party: row.PLPT_NM ?? null,
    district: row.ELECD_NM ?? null,
    committees: row.BLNG_CMIT_NM ?? row.CMIT_NM ?? null,
    terms: row.GTELT_TMS ?? null,
    reelection: row.RLCT_DIV_NM ?? null,
    gender: row.NTR_DIV ?? null,
    birth_date: row.BIRDY_DT ?? null,
    phone: row.NAAS_TEL_NO ?? null,
    email: row.NAAS_EMAIL_ADDR ?? null,
    homepage: row.NAAS_HP_URL ?? null,
  };
}

export async function handleEnglish(
  api: ApiClient,
  params: { readonly name?: string; readonly page?: number },
  pageSize: number,
): Promise<Record<string, unknown>> {
  const result = await api.fetchOpenAssembly("ENNAMEMBER", {
    ...(params.name ? { NAAS_EN_NM: params.name.toUpperCase() } : {}),
    pIndex: params.page ?? 1,
    pSize: pageSize,
  });
  return {
    lang: "en",
    total: result.totalCount,
    returned: result.rows.length,
    items: result.rows.map(formatEnglish),
    notice: "The English member API supports search by English name only (e.g. name=\"PARK JUMIN\").",
  };
}
