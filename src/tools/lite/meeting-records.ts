/**
 * 회의록 목록 (국정감사·인사청문회·공청회·소위원회 전용 목록 등, 대수로 조회하는 목록)
 */

import { type ApiClient } from "../../api/client.js";
import { fetchAllRows, INCOMPLETE_NOTICE } from "../shared/fetch-all.js";
import { contains, finishMeetingList, inRange, meetingDay, type Meeting, type Row } from "./meeting-list.js";
import { recordAges, recordRange, type DateRange } from "./meeting-period.js";
import { fetchRelated } from "./meeting-related.js";

export interface RecordParams {
  readonly meeting_type?: string;
  readonly keyword?: string;
  readonly committee?: string;
  readonly date_from?: string;
  readonly date_to?: string;
  readonly age?: number;
  readonly page?: number;
  readonly include_explanations?: boolean;
}

function formatRecordRow(row: Row): Meeting {
  return {
    회의록ID: row.CONF_ID ?? null,
    회의종류: row.CONF_KND ?? null,
    위원회: row.CMIT_NM ?? null,
    ...(row.SB_CMIT_NM ? { 소위원회: row.SB_CMIT_NM } : {}),
    회기: row.SESS ?? null,
    차수: row.DGR ?? null,
    회의일: row.CONF_DT ?? null,
    회의록URL: row.DOWN_URL ?? null,
  };
}

export interface RecordCollection {
  readonly ages: readonly number[];
  /** 조건에 맞는 회의 (같은 회의는 한 건) */
  readonly meetings: readonly Meeting[];
  /** 조건에 맞은 원자료 행 수. 같은 회의가 두 번 실려 있으면 meetings보다 많다 */
  readonly rawRows: number;
  /** 상위 API가 알려 준 전체 건수 (조건을 적용하기 전) */
  readonly upstreamTotal: number;
  readonly complete: boolean;
}

const eraco = (age: number): string => `제${String(age)}대`;

/**
 * 조건에 맞는 회의록을 모두 모은다.
 * 원자료가 같은 회의를 두 번 싣는 일이 있어(VCONFSUBCCONFLIST 제22대 33행 중 32건),
 * 서버의 쪽 번호를 그대로 쓰지 않고 전부 받은 뒤 회의 단위로 묶어 쪽을 나눈다.
 */
export async function collectRecords(
  api: ApiClient,
  apiCode: string,
  params: RecordParams,
  range: DateRange | undefined,
): Promise<RecordCollection> {
  const ages = recordAges(params.age, range);
  const results = await Promise.all(ages.map((age) => fetchAllRows(api, apiCode, { ERACO: eraco(age) })));
  const { committee, keyword } = params;
  const matched = results.flatMap((r) => r.rows)
    .filter((r) => !committee || contains(r.CMIT_NM, committee) || contains(r.SB_CMIT_NM, committee))
    .filter((r) => !keyword || contains(r.CMIT_NM, keyword) || contains(r.SB_CMIT_NM, keyword))
    .map(formatRecordRow);
  const { all } = finishMeetingList(matched, range, 1, Number.MAX_SAFE_INTEGER);
  return {
    ages,
    meetings: all,
    rawRows: matched.filter((m) => inRange(meetingDay(m), range)).length,
    upstreamTotal: results.reduce((sum, r) => sum + r.totalCount, 0),
    complete: results.every((r) => r.complete),
  };
}

export async function handleRecordList(
  api: ApiClient,
  apiCode: string,
  params: RecordParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  const range = recordRange(params);
  const collected = await collectRecords(api, apiCode, params, range);
  const { ages, complete } = collected;
  const filtering = Boolean(params.committee || params.keyword || range);
  const { total, items } = finishMeetingList(collected.meetings, range, params.page ?? 1, pageSize);
  return {
    // 어느 대수를 봤는지 늘 밝힌다 (대수를 주지 않으면 날짜에서 정한다)
    ...(ages.length === 1 ? { age: ages[0] } : { ages }),
    // 일부만 받았으면(체험 모드 등) 받은 행 수가 아니라 상위 API가 알려 준 전체 건수를 적는다
    total: !complete && !filtering ? Math.max(collected.upstreamTotal, total) : total,
    items,
    ...(complete ? {} : { notice: INCOMPLETE_NOTICE }),
    // 부가 자료는 이 쪽에 실린 회의와 연결된 것만 붙인다 (meeting-related)
    ...(await fetchRelated(api, { meetingType: params.meeting_type ?? "", items, ages, includeExplanations: params.include_explanations ?? false })),
  };
}
