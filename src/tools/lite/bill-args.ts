/**
 * assembly_bill의 모드별 허용 인자
 *
 * 한 도구가 네 가지 모드를 겸하므로, 모드가 쓰지 않는 조건이 들어와도 조용히 버려지기 쉽다.
 * 예: mode="stats"에 bill_name을 주면 그 법률의 통계가 아니라 전체 통계가 나간다.
 * 모드마다 실제로 반영하는 인자를 이 표 하나로 관리하고, 나머지는 실행 전에 찾아낸다.
 */

import { invalidParameter } from "../../api/errors.js";
import { searchIgnores, selectSearchRoute } from "./bill-search.js";

export type BillToolMode = "detail" | "track" | "stats" | "search";

type Args = Readonly<Record<string, unknown>>;

/** 모드가 실제로 결과에 반영하는 인자 */
const MODE_ARGS: Readonly<Record<BillToolMode, ReadonlySet<string>>> = {
  detail: new Set(["bill_id", "include_summary", "age"]),
  track: new Set(["keywords", "bill_type", "include_history", "age"]),
  stats: new Set(["stats_detail", "age"]),
  search: new Set(["bill_name", "keyword", "proposer", "committee", "status", "bill_type", "lang", "age", "page"]),
};

/**
 * 검사 대상 인자. 순서가 ignored_filters의 순서가 된다.
 * page_size와 strict는 결과 범위를 좁히는 조건이 아니라 검사하지 않는다.
 */
const CHECKED_ARGS: readonly string[] = [
  "mode", "bill_id", "keywords", "bill_name", "keyword", "proposer", "committee", "age", "status",
  "bill_type", "lang", "stats_detail", "include_history", "include_summary", "page",
];

const MODE_LABEL: Readonly<Record<BillToolMode, string>> = {
  detail: "상세 모드(bill_id)",
  track: "추적 모드(keywords)",
  stats: "통계 모드(mode=\"stats\")",
  search: "검색 모드",
};

/** 호출자가 뜻을 담아 준 값인지. 기본값과 같은 값(status="all", page=1, false)은 준 것으로 치지 않는다. */
function isGiven(name: string, value: unknown): boolean {
  if (value === undefined || value === null || value === "" || value === false) return false;
  if (name === "status") return value !== "all";
  if (name === "page") return typeof value === "number" && value > 1;
  return true;
}

/** 허용 표에는 있지만 다른 인자와의 조합 때문에 반영되지 않는 조건 */
function ignoredByCombination(mode: BillToolMode, name: string, args: Args): boolean {
  if (name === "mode") return args.mode !== (mode === "detail" ? undefined : mode);
  if (mode !== "search") return false;
  // keyword는 bill_name의 다른 이름이라, 둘이 다르면 bill_name만 쓰인다
  if (name === "keyword") {
    return isGiven("bill_name", args.bill_name) ? args.bill_name !== args.keyword : searchIgnores("bill_name", args);
  }
  // 나머지는 고른 API(경로)의 조건표가 정한다
  return searchIgnores(name, args);
}

/** 이 모드에서 결과에 반영되지 않는 인자 이름 목록 */
export function ignoredArgs(mode: BillToolMode, args: Args): readonly string[] {
  return CHECKED_ARGS.filter((name) => {
    if (!isGiven(name, args[name])) return false;
    if (name !== "mode" && !MODE_ARGS[mode].has(name)) return true;
    return ignoredByCombination(mode, name, args);
  });
}

function reasonOf(mode: BillToolMode, args: Args): string {
  if (mode !== "search") return MODE_LABEL[mode];
  const route = selectSearchRoute(args);
  // 처리상태별 경로는 모두 "검색 모드"로 부른다. 조건 체계가 다른 통합·영문 검색만 따로 이름을 댄다.
  return route.key === "all" || route.key === "recentEnglish" ? route.label : MODE_LABEL.search;
}

/** strict=true면 반영하지 못한 조건이 하나라도 있을 때 조회하지 않고 거절한다. */
export function assertNothingIgnored(mode: BillToolMode, args: Args, ignored: readonly string[]): void {
  if (args.strict !== true || ignored.length === 0) return;
  throw invalidParameter(
    `조건을 모두 적용할 수 없어 올바르지 않습니다(strict=true): ${reasonOf(mode, args)}에서는 ${ignored.join("·")} 조건이 적용되지 않습니다. 그 조건을 빼거나 strict를 끄세요.`,
  );
}

/** 기본 모드(경고만)에서 응답에 붙이는 안내 */
export function ignoredNotice(mode: BillToolMode, args: Args, ignored: readonly string[]): string {
  const tail = mode === "search" && args.bill_type
    ? "이 조건으로 찾으려면 bill_type 없이 검색하세요."
    : mode === "track"
      ? "이 조건으로 찾으려면 keywords 없이 bill_name으로 검색하세요."
      : "이 결과는 그 조건으로 걸러진 것이 아닙니다.";
  return `${reasonOf(mode, args)}에서는 ${ignored.join("·")} 조건이 적용되지 않습니다. ${tail}`;
}

type ToolText = { content: { type: "text"; text: string }[] };

/** 도구 결과(JSON 본문)에 ignored_filters와 안내를 덧붙인 새 결과를 만든다. */
export function withIgnored(result: ToolText, ignored: readonly string[], notice: string): ToolText {
  const first = result.content[0];
  if (ignored.length === 0 || !first) return result;
  const body = JSON.parse(first.text) as Record<string, unknown>;
  const notices = [body.notice, notice].filter((n): n is string => typeof n === "string" && n !== "");
  return {
    content: [{ type: "text" as const, text: JSON.stringify({ ...body, ignored_filters: ignored, notice: notices.join(" ") }) }],
  };
}
