/**
 * 예상 문제 탐침 — 모든 도구에 같은 질문을 기계적으로 던진다.
 *
 * 1.1.0~1.1.8 검토에서 되풀이된 문제는 모양이 같았다: 틀린 결과가 정상(OK)으로 나간다.
 *   - 일부 조회가 실패했는데 OK
 *   - 상위 API가 가진 것의 일부만 받았는데 OK
 * 도구·모드마다 사람이 시험을 떠올려 쓰면 빠지는 곳이 생기므로, 시나리오마다
 * 그 도구가 부르는 상위 API를 하나씩 실패시키거나 "더 있음"으로 바꿔 보고 응답을 판정한다.
 *
 * 상위 API 대역은 요청 인자를 행에 되돌려 주는 범용 행을 쓴다
 * (BILL_NO로 찾으면 그 BILL_NO를 가진 행이 온다). API별 대역을 따로 만들 필요가 없다.
 */
import { vi } from "vitest";
import { CURRENT_AGE } from "../../../src/api/codes.js";
import { mcpLogger } from "../../../src/api/mcp-logger.js";

export interface Scenario {
  readonly tool: string;
  readonly args: Readonly<Record<string, unknown>>;
}

const BILL_NO = `${String(CURRENT_AGE)}12749`;
const ERACO = `제${String(CURRENT_AGE)}대`;

/** 도구의 모드를 하나씩 대표하는 호출. 새 모드를 만들면 여기에 한 줄 더한다. */
export const SCENARIOS: readonly Scenario[] = [
  { tool: "assembly_member", args: { name: "홍길동" } },
  { tool: "assembly_member", args: { party: "가나당" } },
  { tool: "assembly_member", args: { name: "홍길동", analyze: true } },
  { tool: "assembly_member", args: { scope: "history", name: "홍길동" } },
  { tool: "assembly_member", args: { mode: "party_stats" } },
  { tool: "assembly_member", args: { lang: "en", name: "Hong" } },
  { tool: "assembly_bill", args: { bill_name: "기본법" } },
  ...["pending", "processed", "recent"].map((status) => ({ tool: "assembly_bill", args: { bill_name: "기본법", status } })),
  { tool: "assembly_bill", args: { bill_name: "기본법", status: "pending", committee: "법제사법위원회" } },
  { tool: "assembly_bill", args: { bill_name: "Act", status: "recent", lang: "en" } },
  { tool: "assembly_bill", args: { bill_name: "기본법", bill_type: "all" } },
  { tool: "assembly_bill", args: { keywords: "기본법,특별법" } },
  { tool: "assembly_bill", args: { keywords: "기본법", include_history: true } },
  { tool: "assembly_bill", args: { mode: "stats" } },
  { tool: "assembly_bill", args: { mode: "stats", stats_detail: true } },
  { tool: "assembly_bill", args: { mode: "stats", age: CURRENT_AGE - 2 } },
  { tool: "assembly_bill", args: { bill_id: BILL_NO } },
  { tool: "assembly_bill", args: { bill_id: BILL_NO, include_summary: true } },
  { tool: "assembly_bill", args: { bill_id: "PRC_PROBE" } },
  { tool: "assembly_session", args: { type: "schedule", date_from: "2026-03-01", date_to: "2026-03-31" } },
  { tool: "assembly_session", args: { type: "schedule", lang: "en" } },
  ...["본회의", "위원회", "소위원회", "국정감사", "인사청문회", "공청회", "예결위", "특별위", "국정조사", "시정연설", "인사청문", "토론회"]
    .map((meeting_type) => ({ tool: "assembly_session", args: { type: "meeting", meeting_type, date_from: "2026-03" } })),
  { tool: "assembly_session", args: { type: "meeting", meeting_type: "국정감사", include_explanations: true } },
  { tool: "assembly_session", args: { type: "meeting", conf_id: "N000001" } },
  { tool: "assembly_session", args: { type: "vote" } },
  { tool: "assembly_session", args: { type: "vote", keyword: "기본법" } },
  { tool: "assembly_session", args: { type: "vote", bill_id: BILL_NO } },
  { tool: "assembly_org", args: { type: "committee" } },
  { tool: "assembly_org", args: { type: "committee", committee_name: "법제사법위원회", include_members: true } },
  { tool: "assembly_org", args: { type: "petition" } },
  { tool: "assembly_org", args: { type: "petition", petition_status: "processed" } },
  { tool: "assembly_org", args: { type: "petition", petition_id: BILL_NO } },
  { tool: "assembly_org", args: { type: "legislation_notice" } },
  { tool: "assembly_org", args: { type: "press" } },
  { tool: "assembly_org", args: { type: "press", lang: "en" } },
  { tool: "bill_detail", args: { bill_id: BILL_NO } },
  { tool: "bill_detail", args: { bill_id: BILL_NO, fields: ["detail", "lifecycle", "proposers", "meetings", "minutes", "vote", "budget", "summary", "review", "history"] } },
  { tool: "committee_detail", args: { committee_name: "법제사법위원회" } },
  { tool: "committee_detail", args: { committee_name: "법제사법위원회", include_members: true, include_resources: true } },
  { tool: "committee_detail", args: { include_members: true } },
  { tool: "petition_detail", args: {} },
  { tool: "petition_detail", args: { status: "processed", keyword: "청원" } },
  { tool: "petition_detail", args: { mode: "stats" } },
  { tool: "petition_detail", args: { petition_id: BILL_NO } },
  { tool: "research_data", args: { keyword: "예산" } },
  { tool: "research_data", args: { keyword: "예산", source: "all" } },
  { tool: "query_assembly", args: { api_code: "ALLBILLV2", params: { ERACO, BILL_NM: "기본법" } } },
];

export interface UpstreamCall {
  readonly code: string;
  readonly pageSize: number | undefined;
  /** 인증키를 뺀 요청 인자 (호출끼리 비교할 때 쓴다) */
  readonly query: string;
}

/**
 * normal: 3건 / more: 요청한 만큼 주되 전체는 훨씬 많다 / empty: 데이터 없음(INFO-200)
 * fail: 통신 오류 / denied: 상위 API 오류 코드 / html: 점검 화면 같은 JSON 아닌 본문 / http500: 서버 오류
 * sample: 체험 모드처럼 쪽 인자를 무시하고 늘 앞 5건만 준다
 */
export type Behavior = "normal" | "more" | "empty" | "fail" | "denied" | "html" | "http500" | "sample";

/** 호출이 실패로 끝나야 하는 동작들 */
export const FAILURES: readonly Behavior[] = ["fail", "denied", "html", "http500"];

/** target 자리에 쓰면 모든 상위 API에 동작을 적용한다 */
export const EVERY = "*";

const SKIP_PARAMS = new Set(["KEY", "Type", "pIndex", "pSize"]);

/** 어느 도구가 읽어도 값이 있도록 흔한 필드를 채우고, 요청 인자를 그대로 되돌린 행 */
export function genericRow(params: URLSearchParams, index: number): Record<string, unknown> {
  // 날짜 조건은 접두(2026, 2026-03)로 보내므로 행에는 그 기간의 첫날을 채운다
  const fullDate = (value: string): string =>
    /^\d{4}$/.test(value) ? `${value}-01-01` : /^\d{4}-\d{2}$/.test(value) ? `${value}-01` : value;
  const echoed = Object.fromEntries(
    [...params].filter(([key]) => !SKIP_PARAMS.has(key)).map(([key, value]) => [key, /DT$|DATE$/.test(key) ? fullDate(value) : value]),
  );
  const n = String(index + 1);
  return {
    BILL_ID: `PRC_PROBE${n}`, BILL_NO, BILL_NAME: `기본법 ${n}`, BILL_NM: `기본법 ${n}`, AGE: String(CURRENT_AGE), ERACO,
    PROPOSER: "홍길동의원 등 10인", PROPOSE_DT: "2026-03-02", PPSL_DT: "2026-03-02", COMMITTEE: "법제사법위원회",
    CURR_COMMITTEE: "법제사법위원회", JRCMIT_NM: "법제사법위원회", COMMITTEE_NAME: "법제사법위원회", CMIT_NM: "법제사법위원회",
    DEPT_NM: "법제사법위원회", HG_NM: `홍길동${n}`, POLY_NM: "가나당", ORIG_NM: `서울 ${n}구`, MONA_CD: `MONA${n}`, NAAS_CD: `MONA${n}`,
    SCH_CN: `일정 ${n}`, ENG_NM: `Hong ${n}`, COMMITTEE_ENG_NAME: `Committee ${n}`, PTT_NM: `청원 ${n}`,
    CONF_ID: `N00000${n}`, CONF_DATE: "2026-03-02", CONF_DT: "2026-03-02", SCH_DT: "2026-03-02", TITLE: `제${n}차 회의`,
    SUB_NAME: `안건 ${n}`, BLL_NM: `안건 ${n}`, RESULT_VOTE_MOD: "찬성", YES_TCNT: 200, NO_TCNT: 10, BLANK_TCNT: 5, VOTE_TCNT: 215,
    PTT_ID: `PTT${n}`, RCP_CNT: 10, LINK_URL: "https://example.invalid/x",
    ...echoed,
  };
}

const DEFAULT_ROWS = 3;
const MORE_ROWS = 40;
/** ID 하나로 찾는 조회에 쓰는 인자: 체험 모드에서도 전체가 1건이다 */
const ID_PARAMS = ["BILL_ID", "BILL_NO", "CONF_ID", "PTT_ID"] as const;

export interface ProbeUpstream {
  /** 다음 호출부터 적용할 동작을 정하고, 그 뒤의 상위 요청이 쌓일 새 기록을 돌려준다. */
  arrange(target?: string, behavior?: Behavior): UpstreamCall[];
}

/**
 * fetch를 한 번만 가로채 두고, 실행마다 동작만 바꾼다.
 * (실행마다 가로채고 되돌리면 수만 번의 실행에서 모의 객체 정리 비용이 실행 수의 제곱으로 늘어난다.)
 *   target 코드에만 behavior를 적용하고 나머지는 정상 응답한다. target이 EVERY면 모든 코드에 적용한다.
 */
export function installProbeUpstream(): ProbeUpstream {
  let calls: UpstreamCall[] = [];
  let target: string | undefined;
  let behavior: Behavior = "normal";
  // 수만 번 부르면 호출마다 남는 경고·오류 로그가 실행 시간의 대부분을 차지한다
  vi.spyOn(mcpLogger, "log").mockImplementation(() => undefined);
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = new URL(String(input));
    const code = url.pathname.split("/").at(-1) ?? "";
    const asked = url.searchParams.get("pSize");
    const pageSize = asked === null ? undefined : Number(asked);
    const query = [...url.searchParams].filter(([key]) => key !== "KEY").map(([k, v]) => `${k}=${v}`).sort().join("&");
    calls.push({ code, pageSize, query });
    const hit = code === target || target === EVERY;
    if (hit && behavior === "fail") throw new Error("probe: network down");
    if (hit && behavior === "html") return new Response("<html><body>시스템 점검 중입니다</body></html>", { headers: { "content-type": "text/html" } });
    if (hit && behavior === "http500") return new Response("Internal Server Error", { status: 500 });
    if (hit && behavior === "denied") return new Response(JSON.stringify({ RESULT: { CODE: "ERROR-300", MESSAGE: "필수 값이 누락되어 있습니다." } }));
    if (hit && behavior === "empty") return new Response(JSON.stringify({ RESULT: { CODE: "INFO-200", MESSAGE: "해당하는 데이터가 없습니다." } }));
    if (hit && behavior === "sample") {
      const single = pageSize === 1 && ID_PARAMS.some((name) => url.searchParams.has(name));
      const sample = Array.from({ length: single ? 1 : 5 }, (_, i) => genericRow(url.searchParams, i));
      return new Response(JSON.stringify({
        [code]: [{ head: [{ list_total_count: single ? 1 : 1005 }, { RESULT: { CODE: "INFO-000", MESSAGE: "정상" } }] }, { row: sample }],
      }));
    }
    const more = hit && behavior === "more";
    // 1건만 요청하는 조회(ID로 찾기)는 목록이 아니므로 "더 있음"을 흉내 내지 않는다
    // 큰 쪽을 요청해도 MORE_ROWS건만 준다: 한 쪽을 다 채우지 못한 채 전체는 더 많은 상황 (빠르고, 끝까지 받을 수 없다)
    const count = more && pageSize !== undefined && pageSize > 1 ? Math.min(pageSize, MORE_ROWS) : Math.min(pageSize ?? DEFAULT_ROWS, DEFAULT_ROWS);
    // 쪽마다 다른 행을 준다 (쪽 인자가 실제로 전달되는지 알 수 있도록)
    const offset = more ? (Math.max(1, Number(url.searchParams.get("pIndex") ?? 1)) - 1) * count : 0;
    const rows = Array.from({ length: count }, (_, i) => genericRow(url.searchParams, offset + i));
    const total = more ? count + 1000 : count;
    return new Response(JSON.stringify({
      [code]: [{ head: [{ list_total_count: total }, { RESULT: { CODE: "INFO-000", MESSAGE: "정상" } }] }, { row: rows }],
    }));
  });
  return {
    arrange(nextTarget, nextBehavior = "normal") {
      calls = [];
      target = nextTarget;
      behavior = nextBehavior;
      return calls;
    },
  };
}

type Payload = Record<string, unknown>;

/** 응답 어딘가에 "전체가 더 많다"는 사실이 드러나는지: total이 함께 실린 목록, 총수 필드 등 */
function showsMore(value: unknown, depth = 0): boolean {
  if (!value || typeof value !== "object" || depth > 4) return false;
  if (Array.isArray(value)) return value.some((v) => showsMore(v, depth + 1));
  const node = value as Payload;
  const list = Array.isArray(node.items) ? node.items : undefined;
  if (typeof node.total === "number" && list && node.total > list.length) return true;
  if (Object.entries(node).some(([key, v]) => /총수|_total$|totalCount/.test(key) && typeof v === "number" && v > 100)) return true;
  return Object.values(node).some((v) => showsMore(v, depth + 1));
}

/** 일부만 받은 사실이 호출자에게 보이는가 */
export function revealsTruncation(payload: Payload): boolean {
  if (payload.status !== "OK") return true;
  if (payload.coverage !== undefined || payload.truncated !== undefined) return true;
  // 여럿 중 하나만 골랐다면 나머지 후보를 실었는가, 키워드별 전체 건수를 실었는가
  if (Array.isArray(payload.candidates) || payload.keyword_totals !== undefined) return true;
  const next = Array.isArray(payload.next) ? payload.next.join(" ") : "";
  return /page=/.test(next) || showsMore(payload);
}

/** 실패가 호출자에게 보이는가: OK·NOT_FOUND·TRUNCATED로 답하면 감춘 것이다 */
export function revealsFailure(payload: Payload): boolean {
  return !["OK", "NOT_FOUND", "TRUNCATED"].includes(String(payload.status));
}

export function label(scenario: Scenario, code: string): string {
  return `${scenario.tool} ${JSON.stringify(scenario.args)} ← ${code}`;
}

/** 탐침용 인자 값: 스키마가 받는 값 가운데 결과를 바꿀 만한 것 하나 */
export function sentinelFor(name: string, schema: { safeParse(value: unknown): { success: boolean } }): unknown {
  const candidates: readonly unknown[] = name === "age"
    ? [CURRENT_AGE - 1]
    : ["탐침값", true, 7, "en", "processed", "library", "all", "history", "party_stats", "stats", "법률안", "소위원회", "admin", ["detail"]];
  return candidates.find((value) => schema.safeParse(value).success);
}

/** 한 실행의 지문: 상위 API에 보낸 요청과 돌려준 응답. 인자를 더해도 지문이 같으면 그 인자는 조용히 버려진 것이다. */
export function fingerprint(calls: readonly UpstreamCall[], payload: Payload): string {
  const requests = calls.map((c) => `${c.code}?${c.query}`).sort().join("|");
  return `${requests}#${JSON.stringify(payload).replace(/\d{4}-\d{2}-\d{2}T[\d:.]+Z?/g, "T")}`;
}

/** 열린국회정보가 아닌 상위 서비스(국민참여입법센터·국회예산정책처)를 쓰는 호출. 응답 형식이 달라 실패 탐침에만 쓴다. */
export const OTHER_UPSTREAM_SCENARIOS: readonly Scenario[] = [
  ...["legislation", "admin", "interpretation", "opinion"].map((category) => ({ tool: "assembly_org", args: { type: "lawmaking", category } })),
  ...["report", "periodical", "recruitments"].map((type) => ({ tool: "get_nabo", args: { type } })),
];

/** 응답에 실린 쪽 넘김 안내 (next 줄, notice, next_args) */
export function pageHints(payload: Payload): readonly string[] {
  const lines = [...(Array.isArray(payload.next) ? payload.next : []), payload.notice ?? ""].map(String);
  return [
    ...lines.filter((line) => /page=\d/.test(line)),
    ...(payload.next_args !== undefined ? [`next_args=${JSON.stringify(payload.next_args)}`] : []),
  ];
}

type Parser = { safeParse(value: unknown): { success: boolean } };

/** 열거형 인자에 넣어 볼 값의 모음 (도구들이 받는 모든 열거 값) */
const ENUM_POOL: readonly string[] = [
  "en", "current", "history", "party_stats", "search", "track", "stats", "all", "pending", "processed", "recent",
  "alternative", "government", "schedule", "meeting", "vote", "committee", "petition", "legislation_notice", "press", "lawmaking",
  "legislation", "admin", "interpretation", "opinion", "법률안", "예산안", "결산", "기타",
  "본회의", "위원회", "소위원회", "국정감사", "인사청문회", "공청회", "예결위", "특별위", "국정조사", "시정연설", "인사청문", "토론회",
  "library", "research", "budget", "publications", "future", "all_integrated", "report", "periodical", "recruitments",
];

/** 인자 하나에 넣어 볼 값들: 열거형은 모든 값, 날짜는 형식별·임기 경계, 숫자는 대수·쪽 */
export function valuesFor(name: string, schema: Parser): readonly unknown[] {
  const ok = (value: unknown): boolean => schema.safeParse(value).success;
  if (name === "age") return [CURRENT_AGE, CURRENT_AGE - 1, CURRENT_AGE - 2, 10].filter(ok);
  if (name === "page") return [2, 999].filter(ok);
  if (name === "page_size") return [1, 100].filter(ok);
  if (/^date_/.test(name)) return ["2024", "2024-05", "2024-05-28", "2026-03-02", "탐침값"].filter(ok);
  if (ok("탐침값")) return /_id$/.test(name) ? [BILL_NO, "PRC_PROBE", "N000001"] : ["탐침값"];
  const enums = ENUM_POOL.filter(ok);
  if (enums.length > 0) return enums;
  return [true, false, 7, ["detail"], ["summary", "vote"], { BILL_NM: "탐침값" }].filter(ok);
}

/**
 * 기본 시나리오마다 나머지 인자를 하나씩 더한 조합 전체.
 * 사람이 떠올린 호출만이 아니라 도구가 받을 수 있는 모양을 기계적으로 훑기 위한 것이다.
 */
export function expandScenarios(schemaOf: (tool: string) => Readonly<Record<string, Parser>> | undefined): readonly Scenario[] {
  const seen = new Set<string>();
  const all: Scenario[] = [];
  const push = (scenario: Scenario): void => {
    const key = `${scenario.tool}${JSON.stringify(Object.entries(scenario.args).sort())}`;
    if (seen.has(key)) return;
    seen.add(key);
    all.push(scenario);
  };
  for (const base of SCENARIOS) {
    push(base);
    for (const [name, schema] of Object.entries(schemaOf(base.tool) ?? {})) {
      if (name in base.args) continue;
      for (const value of valuesFor(name, schema)) push({ tool: base.tool, args: { ...base.args, [name]: value } });
    }
  }
  return all;
}
