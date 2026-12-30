/**
 * 응답 봉투 — 모든 도구가 같은 모양으로 답하게 한다.
 *
 *   { status, ...도구 결과, returned?, notice?, hint?, next?, truncated? }
 *
 * status는 "조회했더니 없음"(NOT_FOUND)과 "조회하지 못함"(오류 코드),
 * "일부만 받음"(LIMITED), "응답이 길거나 조회 범위를 끊어 일부만 담음"(TRUNCATED)을 구분한다. 모델이 없다고 단정하면 안 되는 경우를 알리기 위해서다.
 */

import { API_KEY_GUIDE, KEYLESS_ROW_LIMIT } from "../../config.js";
import { fitPagedLists, NEXT_PAGE_PREFIX, resumeAfterCut, type PagedFit } from "./paged-fit.js";

export type Payload = Record<string, unknown>;

export interface Hints {
  /** 결과가 있을 때 이어서 쓸 만한 호출 */
  readonly next?: readonly string[];
  /** 결과가 없을 때 조건을 바꾸는 방법 */
  readonly notFound?: string;
  /**
   * 이 응답의 items는 page/page_size로 이어받을 수 있는 목록이 아니다
   * (여러 조회를 합쳤거나, 받은 뒤 걸렀거나, 호출자가 원시 인자로 쪽을 넘겼다).
   * 응답을 줄여도 쪽 번호를 안내하지 않는다.
   */
  readonly noPaging?: boolean;
}

export interface EnvelopeContext {
  readonly keyless: boolean;
  /** 체험 모드 때문에 일부만 받은 호출이 있었다 (전체를 보지 못함) */
  readonly truncated?: boolean;
  readonly hints?: Hints;
  readonly maxChars?: number;
  /** 호출자가 요청한 쪽 번호·크기. 응답을 줄였을 때 이어받을 위치를 계산하는 데 쓴다. */
  readonly paging?: { readonly page?: number; readonly pageSize?: number };
  /** 이 응답에서 page/page_size로 이어 받는 목록의 위치들. 주지 않으면 최상위 items 하나다. */
  readonly pagedLists?: (payload: Payload) => readonly string[];
  /** 목록이 줄면 그 목록에 딸린 값(부가 자료 등)을 다시 맞추는 도구의 마무리 */
  readonly finish?: (payload: Payload) => Payload;
  /** 쪽 목록의 다음 위치를 도구(finish)가 next_args에 싣는다. 봉투는 page/page_size 안내를 만들지 않는다. */
  readonly ownResume?: boolean;
}

/** 응답 최대 길이(문자). 넘으면 가장 큰 목록부터 줄인다. */
export const MAX_RESPONSE_CHARS = 40_000;
const MAX_SHRINK_ROUNDS = 24;

const KEYLESS_NOTICE =
  `인증키 없는 체험 모드입니다. 호출당 ${String(KEYLESS_ROW_LIMIT)}건만 받을 수 있어 결과가 일부일 수 있습니다. ` +
  `전체 조회: ASSEMBLY_API_KEY 설정 (${API_KEY_GUIDE})`;

const ERROR_HINTS: Readonly<Record<string, string>> = {
  MISSING_KEY: "이 자료는 해당 기관의 인증키가 따로 필요합니다. 오류 메시지의 발급 방법대로 키를 설정하세요. 열린국회정보 도구는 그대로 쓸 수 있습니다.",
  AUTH_ERROR: `인증키를 확인하세요. 발급: ${API_KEY_GUIDE}. 키를 지우면 체험 모드로 동작합니다.`,
  MISSING_PARAMETER: "discover_apis(api_code=…)로 이 API의 필수 인자와 예시를 확인한 뒤 다시 호출하세요.",
  INVALID_PARAMETER: "인자 값을 고쳐 다시 호출하세요. 날짜는 YYYY-MM-DD, YYYY-MM, YYYY 형식입니다.",
  UNKNOWN_API: "discover_apis(keyword=…)로 올바른 api_code를 찾으세요.",
  RATE_LIMITED: "요청 한도를 넘었습니다. 잠시 뒤 다시 시도하세요.",
  UPSTREAM_ERROR: "열린국회정보 서버 쪽 문제입니다. 자료가 없다는 뜻이 아닙니다. 잠시 뒤 다시 시도하세요.",
  REQUEST_TIMEOUT: "응답이 늦어 중단했습니다. 자료가 없다는 뜻이 아닙니다. 조건을 좁히거나 잠시 뒤 다시 시도하세요.",
  NETWORK_ERROR: "네트워크 문제로 조회하지 못했습니다. 자료가 없다는 뜻이 아닙니다.",
};

/** 값 안에 실제 행(비어 있지 않은 배열)이 있는지 본다. 라벨 문자열이나 0은 내용으로 치지 않는다. */
function hasRows(value: unknown): boolean {
  if (Array.isArray(value)) return value.length > 0;
  if (value && typeof value === "object") return Object.values(value).some(hasRows);
  return false;
}

/** 결과가 비었는지: total이 있으면 그것으로, 없으면 내용 유무로 판단한다. */
function isEmpty(payload: Payload): boolean {
  // discover_apis처럼 total이 모집단 크기인 도구는 matched가 실제 결과 건수다
  if (typeof payload.matched === "number") return payload.matched === 0;
  if (typeof payload.total === "number") {
    if (payload.total > 0) return false;
    // total 0이어도 다른 섹션(통계 등)에 내용이 있으면 빈 결과가 아니다
    const { total: _total, items: _items, query: _query, hint: _hint, ...rest } = payload;
    return !Object.entries(rest).some(([key, v]) => !META_KEYS.has(key) && hasRows(v));
  }
  if (Array.isArray(payload.items)) return payload.items.length === 0;
  // 표 여러 개를 묶어 주는 응답(통계 등): 표가 하나라도 있는데 모두 0행이면 빈 결과다
  const sections = Object.entries(payload).filter(([key, v]) => !META_KEYS.has(key) && isTable(v));
  return sections.length > 0 && !Object.entries(payload).some(([key, v]) => !META_KEYS.has(key) && hasRows(v));
}

/** {total, items} 모양의 표인지 */
function isTable(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const table = value as Payload;
  return typeof table.total === "number" && Array.isArray(table.items);
}

const META_KEYS: ReadonlySet<string> = new Set([
  "mode", "type", "category", "status", "scope", "age", "lang", "keyword", "source",
  "period", "query", "notice", "bill_id", "petition_id", "page", "size", "api", "name",
  // 입력을 되돌려 주거나 조회 과정을 설명하는 값은 결과가 아니다
  "keywords", "keyword_totals", "ignored_filters", "fields", "coverage",
  "ages", "sources", "requested_period", "suggestions", "collection", "retry_cursor", "next_args", "next_page_args", "next_period_args", "related_scope",
]);

/**
 * 도구가 coverage로 "전체 total건 중 returned건만 담았다"고 알린 항목이 있는지.
 * 쪽으로 나눠 주는 목록의 마지막 쪽(from이 있고 remaining이 0)은 이 쪽으로 목록이 끝난 것이라 일부가 아니다.
 * 그것까지 일부로 치면 끝까지 다 받은 호출자가 마지막 응답의 상태만 보고 덜 받았다고 읽는다.
 */
function hasPartialCoverage(payload: Payload): boolean {
  const coverage = payload.coverage;
  if (!coverage || typeof coverage !== "object" || Array.isArray(coverage)) return false;
  return Object.values(coverage).some((entry) => {
    const { total, returned, from, remaining } = (entry ?? {}) as { total?: unknown; returned?: unknown; from?: unknown; remaining?: unknown };
    const lastPage = typeof from === "number" && remaining === 0;
    return typeof total === "number" && typeof returned === "number" && returned < total && !lastPage;
  });
}

const COVERAGE_HINT =
  "일부 항목만 조회했습니다. coverage의 total(전체)과 returned(담은 건수)를 확인하세요. 담기지 않은 것을 없다고 읽으면 안 됩니다.";

/** 일부 조회가 실패했는지: 섹션에 error가 있거나 section_errors가 비어 있지 않다. */
function hasFailedSection(payload: Payload): boolean {
  const sectionErrors = payload.section_errors;
  if (sectionErrors && typeof sectionErrors === "object" && Object.keys(sectionErrors).length > 0) return true;
  return Object.values(payload).some(
    (v) => v !== null && typeof v === "object" && !Array.isArray(v) && typeof (v as Payload).error === "string",
  );
}

const LIMITED_EMPTY_HINT =
  "체험 모드에서는 자료의 일부(5건)만 받아 조건에 맞는 것을 찾지 못했을 수 있습니다. 없다고 단정하지 말고 인증키를 설정해 다시 조회하세요.";

const LIMITED_PAGE_HINT =
  "체험 모드에서는 조건마다 앞의 5건까지만 받을 수 있어 이 쪽은 비어 있습니다. 자료가 끝났다는 뜻이 아닙니다. 쪽을 더 넘기지 말고 인증키를 설정해 다시 조회하세요.";

export { NEXT_PAGE_PREFIX, resumeAfterCut };

const INCOMPLETE_HINT =
  "일부 조회가 실패했습니다. 자료가 없다고 단정하지 말고, 실패한 항목(error)을 확인해 다시 조회하세요.";

function returnedCount(payload: Payload): number | undefined {
  if (typeof payload.returned === "number") return payload.returned;
  return Array.isArray(payload.items) ? payload.items.length : undefined;
}

function joinNotices(...parts: readonly unknown[]): string | undefined {
  const texts = parts.filter((p): p is string => typeof p === "string" && p.length > 0);
  return texts.length > 0 ? texts.join(" ") : undefined;
}

interface ArrayRef {
  readonly path: readonly string[];
  readonly size: number;
  readonly length: number;
}

/** 최상위와 한 단계 아래에서 가장 큰 배열을 찾는다. */
function largestArray(payload: Payload, locked: ReadonlySet<string>): ArrayRef | undefined {
  const refs: ArrayRef[] = [];
  for (const [key, value] of Object.entries(payload)) {
    if (Array.isArray(value)) {
      refs.push({ path: [key], size: JSON.stringify(value).length, length: value.length });
    } else if (value && typeof value === "object") {
      for (const [inner, innerValue] of Object.entries(value)) {
        if (Array.isArray(innerValue)) {
          refs.push({ path: [key, inner], size: JSON.stringify(innerValue).length, length: innerValue.length });
        }
      }
    }
  }
  return refs.filter((r) => r.length > 1 && !locked.has(r.path.join("."))).sort((a, b) => b.size - a.size)[0];
}

function cutArray(payload: Payload, ref: ArrayRef, keep: number): Payload {
  const [first, second] = ref.path;
  if (second === undefined) {
    return { ...payload, [first]: (payload[first] as readonly unknown[]).slice(0, keep) };
  }
  const parent = payload[first] as Record<string, unknown>;
  return { ...payload, [first]: { ...parent, [second]: (parent[second] as readonly unknown[]).slice(0, keep) } };
}

/** 길이 제한을 넘으면 가장 큰 목록을 절반씩 줄이고, 줄인 건수를 truncated에 남긴다. */
export function shrinkToFit(
  payload: Payload,
  maxChars: number = MAX_RESPONSE_CHARS,
  /** 이미 이어받을 위치에 맞춰 줄인 쪽 목록. 여기서 더 줄이면 그 위치가 틀어지므로 건드리지 않는다. */
  locked: ReadonlySet<string> = new Set(),
): Payload {
  let current = payload;
  const omitted: Record<string, number> = {};
  for (let round = 0; round < MAX_SHRINK_ROUNDS && JSON.stringify(current).length > maxChars; round += 1) {
    const target = largestArray(current, locked);
    if (!target) break;
    const keep = Math.max(1, Math.floor(target.length / 2));
    const label = target.path.join(".");
    omitted[label] = (omitted[label] ?? 0) + (target.length - keep);
    current = cutArray(current, target, keep);
  }
  if (Object.keys(omitted).length === 0) return current;
  // items를 줄였으면 returned도 실제 남은 건수로 맞춘다
  const items = current.items;
  const resized = typeof current.returned === "number" && Array.isArray(items) && omitted.items !== undefined
    ? { ...current, returned: items.length }
    : current;
  // 쪽 목록을 먼저 줄인 응답이면 그 기록에 더한다
  const prior = truncatedOf(payload);
  return {
    ...resized,
    truncated: {
      omitted: { ...prior?.omitted, ...omitted },
      message: prior?.message ?? "응답이 길어 일부 항목을 뺐습니다. page_size를 줄이거나 조건을 좁혀 다시 조회하세요.",
    },
  };
}

type Truncated = { readonly omitted: Readonly<Record<string, number>>; readonly message: string };

function truncatedOf(payload: Payload): Truncated | undefined {
  return payload.truncated as Truncated | undefined;
}

/** 쪽 안내를 뺀 나머지 next 줄 */
function otherNextLines(payload: Payload): readonly unknown[] {
  return Array.isArray(payload.next)
    ? (payload.next as readonly unknown[]).filter((l) => typeof l !== "string" || !l.startsWith(NEXT_PAGE_PREFIX))
    : [];
}

/** 이 응답에서 page/page_size로 이어 받는 목록들. 이어받을 수 없는 응답이면 없다. */
function pagedPaths(wrapped: Payload, context: EnvelopeContext): readonly string[] {
  const pageable = !context.keyless && context.paging !== undefined && context.hints?.noPaging !== true;
  if (!pageable) return [];
  return context.pagedLists?.(wrapped) ?? (Array.isArray(wrapped.items) ? ["items"] : []);
}

/**
 * 쪽 목록을 함께 줄인 응답에 이어받을 위치를 싣는다.
 * 원래의 다음 쪽 안내(page+1)는 줄어든 목록을 건너뛰므로 지우고, 모든 목록의 다음 행을 가리키는 위치로 바꾼다.
 */
function applyPagedFit(wrapped: Payload, fit: PagedFit, context: EnvelopeContext): Payload {
  const paths = Object.keys(fit.omitted);
  const cut = Object.values(fit.omitted).reduce((sum, n) => sum + n, 0);
  const items = fit.payload.items;
  const kept = Array.isArray(items) ? items.length : 0;
  const total = typeof wrapped.total === "number" ? wrapped.total : undefined;
  const pageSize = context.paging?.pageSize ?? (kept + (fit.omitted.items ?? 0));
  // items 하나뿐이고 전체 건수가 이미 다 실렸다면 이어받을 것이 없다
  const done = paths.length === 1 && paths[0] === "items" && total !== undefined
    && total <= ((context.paging?.page ?? 1) - 1) * pageSize + kept;
  const line = done ? undefined : fit.line;
  const next = line ? [...otherNextLines(wrapped), line] : otherNextLines(wrapped);
  const { next: _oldNext, ...rest } = fit.payload;
  return {
    ...rest,
    ...(typeof rest.returned === "number" && Array.isArray(items) ? { returned: kept } : {}),
    ...(next.length > 0 ? { next } : {}),
    truncated: { omitted: fit.omitted, message: cutMessage(paths, cut, done, fit.line) },
  };
}

/** 줄인 응답의 안내: 무엇을 뺐고 어떻게 이어 받는지 */
function cutMessage(paths: readonly string[], cut: number, done: boolean, line: string | undefined): string {
  if (line === undefined && !done) {
    return `응답이 길어 목록(${paths.join(", ")})에서 ${String(cut)}건을 뺐습니다. 빠진 항목은 next_args를 그대로 넘겨 이어 받으세요. 목록마다 이 응답의 다음 행부터 시작하므로 그대로 이어 붙이면 됩니다.`;
  }
  const what = paths.length > 1 || paths[0] !== "items"
    ? `쪽 목록(${paths.join(", ")})을 모두 같은 위치까지만 남기고 ${String(cut)}건을 뺐습니다`
    : `이 쪽에서 ${String(cut)}건을 뺐습니다`;
  return done
    ? `응답이 길어 ${what}. page_size를 줄여 처음부터 다시 조회하세요.`
    : `응답이 길어 ${what}. 빠진 항목은 next의 "${String(line)}"(next_args)로 이어 받으세요. 이 응답의 다음 행부터 시작하므로 그대로 이어 붙이면 됩니다. page만 1 올리면 건너뜁니다.`;
}

/**
 * 쪽으로 이어받을 수 없는 응답에서 items가 줄었다. 원래의 다음 쪽 안내(page+1)는 줄어든 만큼을 건너뛰므로 지운다.
 */
function dropStalePaging(shrunk: Payload): Payload {
  const truncated = truncatedOf(shrunk);
  const cut = truncated?.omitted.items;
  if (!truncated || cut === undefined) return shrunk;
  const kept = otherNextLines(shrunk);
  const { next: _oldNext, ...rest } = shrunk;
  return {
    ...rest,
    ...(kept.length > 0 ? { next: kept } : {}),
    truncated: { ...truncated, message: `응답이 길어 이 쪽에서 ${String(cut)}건을 뺐습니다. page_size를 줄여 처음부터 다시 조회하세요.` },
  };
}

/** 무엇이든 뺀 응답은 "다 담았다"가 아니다. 성공 응답이어도 상태로 드러낸다. */
function markTruncated(payload: Payload): Payload {
  return truncatedOf(payload) && payload.status === "OK" ? { ...payload, status: "TRUNCATED" } : payload;
}

/**
 * 길이 때문에 목록을 더 줄였으면 coverage의 returned도 실제 남은 건수로 맞춘다.
 * (줄인 목록의 경로는 "minutes", "meetings.committee_meetings", "proposers.items" 꼴이다.)
 */
function syncCoverage(shrunk: Payload): Payload {
  const omitted = (shrunk.truncated as { omitted?: Record<string, number> } | undefined)?.omitted;
  const coverage = shrunk.coverage;
  if (!omitted || !coverage || typeof coverage !== "object" || Array.isArray(coverage)) return shrunk;
  const synced = Object.fromEntries(
    Object.entries(coverage as Record<string, unknown>).map(([key, entry]) => {
      const cut = omitted[key] ?? omitted[`${key}.items`];
      const returned = (entry as { returned?: unknown } | null)?.returned;
      return cut !== undefined && typeof returned === "number"
        ? [key, { ...(entry as object), returned: Math.max(0, returned - cut) }]
        : [key, entry];
    }),
  );
  return { ...shrunk, coverage: synced };
}

/** 성공 결과에 status·안내·다음 단계를 붙인다. */
export function wrapSuccess(payload: Payload, context: EnvelopeContext): Payload {
  const { notice: ownNotice, hint: ownHint, status: ownStatus, ...body } = payload;
  const returned = returnedCount(payload);
  const total = typeof payload.total === "number" ? payload.total : undefined;
  const empty = isEmpty(payload);
  const partial = context.keyless
    && (context.truncated === true || (total !== undefined && returned !== undefined && returned < total));
  const failed = hasFailedSection(payload);
  // 실패한 조회가 있으면 "없음"·"성공"이 아니라 "확인 못 함", 일부만 받았으면 "없음"이라 단정하지 않는다
  const covered = hasPartialCoverage(payload);
  // 조회하지 못한 범위가 있으면 0건이어도 "없음"이 아니다 (TRUNCATED가 NOT_FOUND보다 먼저다)
  const status = failed ? "INCOMPLETE" : partial ? "LIMITED" : covered ? "TRUNCATED" : empty ? "NOT_FOUND" : "OK";

  const notice = joinNotices(ownNotice, context.keyless ? KEYLESS_NOTICE : undefined);
  const emptyHint = failed ? INCOMPLETE_HINT : partial ? LIMITED_EMPTY_HINT : context.hints?.notFound;
  // 체험 모드에서 표본(앞 5건) 밖의 쪽을 요청했다: 전체는 있는데 이 쪽에 담을 것이 없다
  const beyondSample = context.keyless && context.truncated === true && !empty && returned === 0 && total !== undefined && total > 0;
  const hint = empty
    ? joinNotices(ownHint, emptyHint)
    : joinNotices(
        ownHint,
        failed ? INCOMPLETE_HINT : undefined,
        covered ? COVERAGE_HINT : undefined,
        beyondSample ? LIMITED_PAGE_HINT : undefined,
      );
  // 체험 모드는 페이지를 넘길 수 없으므로 다음 페이지 안내를 뺀다
  const nextAll = empty ? undefined : context.hints?.next;
  const next = context.keyless ? nextAll?.filter((line) => !line.startsWith(NEXT_PAGE_PREFIX)) : nextAll;

  const wrapped: Payload = {
    status,
    // 도구가 쓰던 status(예: 청원 처리상태)는 filter로 옮겨 봉투의 status와 겹치지 않게 한다
    ...(ownStatus !== undefined ? { filter: ownStatus } : {}),
    ...body,
    ...(returned !== undefined && body.returned === undefined && total !== undefined ? { returned } : {}),
    ...(notice ? { notice } : {}),
    ...(hint ? { hint } : {}),
    ...(next && next.length > 0 ? { next } : {}),
  };
  return fitToLength(wrapped, context);
}

/**
 * 길이 제한에 맞춘다. 쪽 목록은 함께 줄여 이어받을 위치를 남기고(paged-fit),
 * 그래도 길거나 쪽 목록이 없으면 가장 큰 목록부터 절반씩 줄인다. 줄인 목록에 딸린 값은 도구의 finish가 다시 맞춘다.
 */
function fitToLength(wrapped: Payload, context: EnvelopeContext): Payload {
  const finish = context.finish ?? ((payload: Payload) => payload);
  const maxChars = context.maxChars ?? MAX_RESPONSE_CHARS;
  const paths = pagedPaths(wrapped, context);
  const fit = paths.length > 0
    ? fitPagedLists({ payload: wrapped, paths, page: context.paging?.page ?? 1, pageSize: context.paging?.pageSize, maxChars, finish, ...(context.ownResume ? { ownResume: true } : {}) })
    : undefined;
  const fitted = finish(fit ? applyPagedFit(wrapped, fit, context) : wrapped);
  const shrunk = shrinkToFit(fitted, maxChars, new Set(fit ? paths : []));
  const settled = shrunk === fitted ? fitted : finish(fit ? shrunk : dropStalePaging(shrunk));
  return syncCoverage(markTruncated(settled));
}

/** 오류 결과({error, code, …})를 봉투 형식으로 바꾼다. */
export function wrapError(payload: Payload): Payload {
  const { code, error, ...rest } = payload;
  const status = typeof code === "string" && code.length > 0 ? code : "UNKNOWN";
  const hint = ERROR_HINTS[status];
  return {
    status,
    // code는 0.7 이하 클라이언트 호환용 (status와 같은 값)
    code: status,
    error: typeof error === "string" ? error : String(error ?? "알 수 없는 오류"),
    ...rest,
    ...(hint ? { hint } : {}),
  };
}
