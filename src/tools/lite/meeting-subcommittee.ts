/**
 * 소위원회 회의 (전용 목록 + 위원회 회의 목록)
 *
 * 소위원회 전용 목록(VCONFSUBCCONFLIST)은 일부 회의만 싣는다. 한 건이라도 실려 있으면
 * 나머지가 빠진 줄 알 수 없으므로, 전용 목록의 건수와 관계없이 위원회 회의 목록과 늘 합친다.
 *
 * 두 목록은 같은 기간·같은 위원회 조건·같은 검색어 기준으로 모은다. 기간은 여기서 한 번 정해
 * 두 쪽에 그대로 넘긴다 (각자 정하면 한쪽만 잘린 기간을 써서, 이어 받는 기간과 회의가 겹친다).
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES } from "../../api/codes.js";
import { INCOMPLETE_NOTICE } from "../shared/fetch-all.js";
import { agendaMeta, collectAgendaMeetings, isStaleSnapshot, type AgendaParams } from "./meeting-agenda.js";
import { finishMeetingList, meetingDay, meetingKey, reason, uniqueMeetings, type Meeting } from "./meeting-list.js";
import { effectiveRange, meetingPeriod } from "./meeting-period.js";
import { collectRecords, type RecordParams } from "./meeting-records.js";

export const SUBCOMMITTEE_LIST = "VCONFSUBCCONFLIST";
const FROM_DEDICATED = "소위원회 전용 목록";
const FROM_GENERAL = "위원회 회의 목록";

type SubcommitteeParams = AgendaParams & RecordParams;

/** 회의명·위원회명에 소위원회가 드러나는 회의인지 */
function isSubcommitteeMeeting(meeting: Meeting): boolean {
  return /소위/.test(`${String(meeting["회의명"] ?? "")} ${String(meeting["위원회"] ?? "")}`);
}

/**
 * 두 출처의 회의를 회의록ID로 합친다. 같은 회의는 한 건으로 묶고 출처를 둘 다 적는다.
 * 각 출처 안의 중복부터 묶은 뒤에 합친다 (한 출처가 같은 회의를 두 번 실어도 결과는 한 건이다).
 */
export function mergeSubcommittees(dedicated: readonly Meeting[], general: readonly Meeting[]): readonly Meeting[] {
  const listed = uniqueMeetings(dedicated);
  const found = uniqueMeetings(general);
  const generalByKey = new Map(found.map((m) => [meetingKey(m), m]));
  const dedicatedKeys = new Set(listed.map(meetingKey));
  const merged = [
    ...listed.map((m) => {
      const twin = generalByKey.get(meetingKey(m));
      return twin ? { ...twin, ...m, 출처: `${FROM_DEDICATED}, ${FROM_GENERAL}` } : { ...m, 출처: FROM_DEDICATED };
    }),
    ...found.filter((m) => !dedicatedKeys.has(meetingKey(m))).map((m) => ({ ...m, 출처: FROM_GENERAL })),
  ];
  return [...merged].sort((x, y) => meetingDay(x).localeCompare(meetingDay(y)) || meetingKey(x).localeCompare(meetingKey(y)));
}

const UNDATED_NOTICE =
  `${FROM_DEDICATED}(${SUBCOMMITTEE_LIST})만 조회했습니다. 이 목록은 소위원회 회의 일부만 싣습니다. date_from을 주면 ${FROM_GENERAL}과 합쳐 빠진 회의까지 찾습니다.`;

/** 날짜 없이 부르면 전용 목록만 본다 (위원회 회의 목록은 기간 없이 조회할 수 없다). 범위가 좁다는 점을 밝힌다. */
async function handleUndated(api: ApiClient, params: SubcommitteeParams, pageSize: number): Promise<Record<string, unknown>> {
  const collected = await collectRecords(api, SUBCOMMITTEE_LIST, params, undefined);
  const { total, items } = finishMeetingList(collected.meetings, undefined, params.page ?? 1, pageSize);
  return {
    ...(collected.ages.length === 1 ? { age: collected.ages[0] } : { ages: collected.ages }),
    total,
    items,
    source: `${FROM_DEDICATED}(${SUBCOMMITTEE_LIST})`,
    sources: { dedicated_rows: collected.rawRows, dedicated: total },
    notice: [collected.complete ? undefined : INCOMPLETE_NOTICE, UNDATED_NOTICE].filter(Boolean).join(" "),
  };
}

export async function handleSubcommittees(
  api: ApiClient,
  params: SubcommitteeParams,
  pageSize: number,
): Promise<Record<string, unknown>> {
  // date_to만 준 요청은 meetingPeriod가 거절한다 (본회의·위원회와 같은 기준)
  if (!params.date_from?.trim() && !params.date_to?.trim()) return handleUndated(api, params, pageSize);
  // 위원회 회의 목록이 한 번에 받을 수 있는 기간을 정한다. 전용 목록은 그 기간을 그대로 따른다
  // (각자 정하면 한쪽만 잘린 기간을 써서, 이어 받는 기간과 회의가 겹친다).
  const [general] = await Promise.allSettled([collectAgendaMeetings(api, params, meetingPeriod(params), "위원회")]);
  // 이어 받던 목록이 없어졌으면 일부 실패로 넘기지 않고 처음부터 받게 한다
  if (general.status === "rejected" && isStaleSnapshot(general.reason)) throw general.reason;
  const range = effectiveRange(general.status === "fulfilled" ? general.value.period : meetingPeriod(params));
  // (인자를 펼쳐 넘기지 않는다: 펼치면 읽지 않은 인자까지 쓴 것으로 잡혀 ignored_filters에서 빠진다)
  const [dedicated] = await Promise.allSettled([collectRecords(api, SUBCOMMITTEE_LIST, params, range)]);
  if (dedicated.status === "rejected" && general.status === "rejected") throw dedicated.reason;

  const listed = dedicated.status === "fulfilled" ? dedicated.value.meetings : [];
  const found = general.status === "fulfilled" ? uniqueMeetings(general.value.meetings.filter(isSubcommitteeMeeting)) : [];
  const { total, items, all } = finishMeetingList(mergeSubcommittees(listed, found), range, params.page ?? 1, pageSize);
  const meta = general.status === "fulfilled"
    ? agendaMeta(general.value, params)
    : { period: `${range.from}~${range.to}`, ...(dedicated.status === "fulfilled" ? { ages: dedicated.value.ages } : {}) };
  const failed = {
    ...(dedicated.status === "rejected" ? { subcommittee_list: reason(dedicated.reason) } : {}),
    ...(general.status === "rejected" ? { committee_meetings: reason(general.reason) } : {}),
  };
  const sectionFailures = { ...((meta.section_errors as Record<string, string> | undefined) ?? {}), ...failed };
  const scope = total === 0
    ? `${FROM_DEDICATED}(${SUBCOMMITTEE_LIST})과 ${FROM_GENERAL}(${API_CODES.MEETING_COMMITTEE}) 어디에서도 해당 조건의 소위원회 회의를 찾지 못했습니다.`
    : `${FROM_DEDICATED}은 회의 일부만 실어, ${FROM_GENERAL}에서 회의명에 소위원회가 드러난 회의와 합쳤습니다(항목의 출처 참고). 전용 목록에 없는 회의의 소위원회명은 assembly_session(type="meeting", conf_id=회의록ID)의 detail.소위원회로 확인하세요.`;
  const incomplete = dedicated.status === "fulfilled" && !dedicated.value.complete ? INCOMPLETE_NOTICE : undefined;
  return {
    ...meta,
    total,
    items,
    source: `${FROM_DEDICATED}(${SUBCOMMITTEE_LIST})과 ${FROM_GENERAL}(${API_CODES.MEETING_COMMITTEE})을 합쳐 회의록ID로 중복을 뺀 결과`,
    // dedicated_rows는 원자료 행 수, 나머지는 서로 다른 회의 수다
    sources: {
      dedicated_rows: dedicated.status === "fulfilled" ? dedicated.value.rawRows : 0,
      dedicated: listed.length,
      general: found.length,
      overlap: all.filter((m) => String(m["출처"]).includes(",")).length,
    },
    notice: [meta.notice, incomplete, scope].filter(Boolean).join(" "),
    ...(Object.keys(sectionFailures).length > 0 ? { section_errors: sectionFailures } : {}),
  };
}
