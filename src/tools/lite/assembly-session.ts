/**
 * 국회 일정/회의록/표결 통합 도구
 *
 * get_schedule, search_meetings, get_votes를 하나의 assembly_session 도구로 통합합니다.
 * type 파라미터로 모드를 선택하거나, 파라미터 조합으로 자동 감지합니다.
 */
import { z } from "zod";
import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../../config.js";
import { createApiClient } from "../../api/client.js";
import { CURRENT_AGE } from "../../api/codes.js";
import { formatToolError } from "../helpers.js";
import { handleSchedule } from "./session-schedule.js";
import { handleVote } from "./session-vote.js";
import { DETAIL_LISTS, detailNoticeAfterCut, handleMeeting } from "./session-meeting.js";
import { trimRelatedToItems } from "./meeting-related.js";
import { registerAssemblyTool } from "../shared/register.js";
import { pageParam, pageSizeParam } from "../shared/paging.js";

type SessionType = "schedule" | "meeting" | "vote";
// -- Auto-detection -----------------------------------------------------------

function detectType(params: {
  type?: SessionType; bill_id?: string; vote_type?: string; meeting_type?: string; conf_id?: string;
}): SessionType {
  if (params.type) return params.type;
  if (params.bill_id || params.vote_type) return "vote";
  if (params.meeting_type || params.conf_id) return "meeting";
  return "schedule";
}

// -- Registration -------------------------------------------------------------

export function registerAssemblySessionTool(server: McpServer, config: AppConfig): void {
  const api = createApiClient(config);

  registerAssemblyTool(
    server,
    config,
    {
      name: "assembly_session",
      title: "일정·회의록·표결",
      description: "국회 일정·회의록·표결을 조회합니다. type=schedule로 일정, meeting으로 회의록, vote로 표결. 자동 감지 가능.",
      // 응답이 길어 회의 목록이 줄면 부가 자료도 남은 회의에 맞춘다
      finish: (payload) => detailNoticeAfterCut(trimRelatedToItems(payload)),
      // 회의 상세는 의안·안건·부록이 같은 page/page_size로 함께 넘어간다
      pagedLists: (payload) => (payload.detail ? DETAIL_LISTS.filter((name) => Array.isArray(payload[name])) : Array.isArray(payload.items) ? ["items"] : []),
    },
    {
      type: z.enum(["schedule", "meeting", "vote"]).optional()
        .describe("조회 유형. 생략 시 파라미터로 자동 감지"),
      date_from: z.string().optional()
        .describe("시작 날짜 (YYYY-MM-DD, YYYY-MM 또는 YYYY). schedule: 생략 시 오늘부터 2주, meeting: 회의일 접두 일치(생략 시 올해)"),
      date_to: z.string().optional()
        .describe("종료 날짜 (YYYY-MM-DD, YYYY-MM 또는 YYYY). schedule: 범위 검색(최대 6개월). meeting: date_from과 함께 범위 조회(어느 회의 종류든 date_to만 주면 거절). 생략하면 date_from이 가리키는 기간 전체(date_from=\"2025\"는 date_from=\"2025\", date_to=\"2025\"와 같다). 한 번에 받을 수 없는 긴 범위는 앞부분만 조회한다. next_args만 반복해 따라가면 전부 받는다(이 기간의 다음 쪽이 남았으면 next_page_args, 다 받았으면 다음 기간 next_period_args를 가리킨다. 이어 받은 응답끼리 회의가 겹치지 않는다)"),
      meeting_type: z.enum(["본회의", "위원회", "소위원회", "국정감사", "인사청문회", "공청회", "예결위", "특별위", "국정조사", "시정연설", "인사청문", "토론회"]).optional()
        .describe("회의 종류 (meeting 모드, 기본: 위원회). 소위원회는 date_from을 주면 전용 목록과 위원회 회의 목록을 합쳐 찾는다(전용 목록은 일부만 싣는다). 인사청문=인사청문 요청안 처리현황, 토론회=세미나 일정"),
      conf_id: z.string().optional().describe("회의록 ID (meeting 모드: 안건·의안 목록 포함 상세 조회). 의안·안건은 한 쪽에 100건씩이며 더 있으면 coverage와 다음 page를 안내"),
      include_explanations: z.boolean().optional().describe("이 쪽에 실린 회의(conf_id를 주면 그 회의)의 제안설명서를 회의록ID로 이어 explanations에 포함 (meeting 모드, 기본: false). 본회의·위원회·소위원회·국정감사 등 회의 목록과 회의 상세에서 모두 같다(인사청문·토론회는 회의록이 아니라 해당 없음). 없으면 빈 배열"),
      keyword: z.string().optional()
        .describe("검색 키워드. schedule: 일정 내용, meeting: 안건명과 회의명(위원회·소위원회 이름) 양쪽에서 찾아 합친다(본회의는 안건명만, 국정감사 등 회의록 목록은 위원회·소위원회 이름만)"),
      committee: z.string().optional().describe("위원회명 (schedule/meeting 모드)"),
      bill_id: z.string().optional().describe("의안 ID 또는 의안번호 (vote 모드: 찬반 집계 + 정당별 집계 + 반대·기권 의원 명단)"),
      vote_type: z.enum(["법률안", "예산안", "결산", "기타"]).optional()
        .describe("본회의 처리안건 유형 (vote 모드)"),
      lang: z.enum(["en"]).optional().describe("언어: en이면 영문 API 사용 (schedule 모드만 지원)"),
      age: z.number().optional().describe(`대수 (기본: ${CURRENT_AGE} = 제${CURRENT_AGE}대 국회). meeting 모드에서 날짜를 주고 대수를 빼면 그 날짜가 속한 대수를 조회하고 결과의 age/ages로 알린다`),
      page: pageParam("페이지 번호 (기본: 1)"),
      snapshot: z.string().regex(/^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/, "snapshot은 응답의 next_args가 준 값을 그대로 넘깁니다").optional()
        .describe("meeting 모드에서 다음 쪽을 받을 때 응답의 next_args가 주는 값(목록의 수집 시각). 쪽을 넘기는 동안 같은 목록을 쓰게 한다. 직접 만들지 말고, 조건을 바꾸거나 처음부터 받을 때는 뺀다. 그 목록이 더 없으면 INVALID_PARAMETER"),
      page_size: pageSizeParam("페이지 크기 (기본: 20, 최대: 100)"),
    },
    async (params) => {
      try {
        const mode = detectType(params);
        switch (mode) {
          case "schedule": {
            const schedule = await handleSchedule(api, params, config.apiResponse);
            return { content: [{ type: "text" as const, text: JSON.stringify({ mode, ...schedule }) }] };
          }
          case "meeting": {
            const meeting = await handleMeeting(api, params, config.apiResponse);
            return { content: [{ type: "text" as const, text: JSON.stringify({ mode, ...meeting }) }] };
          }
          case "vote": {
            const vote = await handleVote(api, params, config.apiResponse);
            return { content: [{ type: "text" as const, text: JSON.stringify({ mode, ...vote }) }] };
          }
        }
      } catch (err: unknown) {
        return formatToolError(err);
      }
    },
  );
}
