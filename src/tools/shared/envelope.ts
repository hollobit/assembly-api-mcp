/**
 * 응답 봉투 — 모든 도구가 같은 모양으로 답하게 한다.
 *
 *   { status, ...도구 결과, returned?, notice?, hint?, next?, truncated? }
 *
 * status는 "조회했더니 없음"(NOT_FOUND)과 "조회하지 못함"(오류 코드),
 * "일부만 받음"(LIMITED), "응답이 길거나 조회 범위를 끊어 일부만 담음"(TRUNCATED)을 구분한다. 모델이 없다고 단정하면 안 되는 경우를 알리기 위해서다.
 */

import { API_KEY_GUIDE, KEYLESS_ROW_LIMIT } from "../../config.js";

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
  "ages", "sources", "requested_period", "next_args", "next_page_args", "next_period_args", "related_scope",
]);

/** 도구가 coverage로 "전체 total건 중 returned건만 담았다"고 알린 항목이 있는지 */
function hasPartialCoverage(payload: Payload): boolean {
  const coverage = payload.coverage;
  if (!coverage || typeof coverage !== "object" || Array.isArray(coverage)) return false;
  return Object.values(coverage).some((entry) => {
    const { total, returned } = (entry ?? {}) as { total?: unknown; returned?: unknown };
    return typeof total === "number" && typeof returned === "number" && returned < total;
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

/** hints.ts의 다음 페이지 안내 접두어 */
export const NEXT_PAGE_PREFIX = "다음 페이지";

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
function largestArray(payload: Payload): ArrayRef | undefined {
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
  return refs.filter((r) => r.length > 1).sort((a, b) => b.size - a.size)[0];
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
export function shrinkToFit(payload: Payload, maxChars: number = MAX_RESPONSE_CHARS): Payload {
  let current = payload;
  const omitted: Record<string, number> = {};
  for (let round = 0; round < MAX_SHRINK_ROUNDS && JSON.stringify(current).length > maxChars; round += 1) {
    const target = largestArray(current);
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
  return {
    ...resized,
    truncated: {
      omitted,
      message: "응답이 길어 일부 항목을 뺐습니다. page_size를 줄이거나 조건을 좁혀 다시 조회하세요.",
    },
  };
}

/**
 * 목록을 줄인 뒤 이어받을 위치를 계산한다.
 *
 * 쪽은 (쪽 번호, 쪽 크기)로만 가리킬 수 있어, 다음 행의 위치가 새 쪽 크기로 나누어떨어져야 한다.
 * 남은 건수를 그대로 두고 맞는 크기를 찾으면 없을 때가 있고, 그때 같은 범위를 처음부터 다시 받게 하면
 * 이 응답과 다음 응답에 같은 행이 실린다(받은 것을 버려야 한다는 것을 자동 수집기는 알 수 없다).
 * 그래서 순서를 뒤집는다: 다음 위치를 나누는 크기가 나오도록 남길 건수(keep)를 조금 더 줄인다.
 * 이어 받는 응답은 늘 이 응답의 다음 행부터 시작한다. keep은 fit의 절반보다 많다.
 */
export function resumeAfterCut(
  page: number,
  pageSize: number,
  fit: number,
): { readonly keep: number; readonly pageSize: number; readonly page: number } {
  const start = (page - 1) * pageSize;
  for (let size = fit; size > 1; size -= 1) {
    const keep = fit - ((start + fit) % size);
    if (keep >= size) return { keep, pageSize: size, page: (start + keep) / size + 1 };
  }
  return { keep: fit, pageSize: 1, page: start + fit + 1 };
}

interface Resume {
  /** 이 쪽에 남길 건수 (길이에 맞춰 줄인 것보다 적을 수 있다) */
  readonly keep: number;
  /** 이어받기 안내. 더 받을 것이 없으면 없다 */
  readonly line?: string;
}

/** 줄어든 items에 맞는 이어받기 위치. 쪽으로 이어받을 수 없으면 undefined. */
function resumeOf(
  paging: EnvelopeContext["paging"],
  fit: number,
  cut: number,
  total: number | undefined,
): Resume | undefined {
  const page = paging?.page ?? 1;
  // 크기를 주지 않은 1쪽 요청은 줄이기 전 건수가 곧 쪽 크기다
  const pageSize = paging?.pageSize ?? (page === 1 ? fit + cut : undefined);
  if (pageSize === undefined || fit < 1) return undefined;
  const resume = resumeAfterCut(page, pageSize, fit);
  if (total !== undefined && total <= (page - 1) * pageSize + resume.keep) return { keep: resume.keep };
  return { keep: resume.keep, line: `${NEXT_PAGE_PREFIX}: page_size=${String(resume.pageSize)}, page=${String(resume.page)}` };
}

/**
 * items를 줄인 응답은 "이 쪽을 다 봤다"가 아니다.
 * 원래의 다음 쪽 안내(page+1)를 지우고, 줄어든 크기에 맞는 위치로 바꾼다.
 */
function repairPaging(shrunk: Payload, context: EnvelopeContext): Payload {
  const truncated = shrunk.truncated as { omitted: Record<string, number>; message: string } | undefined;
  const fitCut = truncated?.omitted.items;
  if (!truncated || fitCut === undefined || !Array.isArray(shrunk.items)) return shrunk;

  const total = typeof shrunk.total === "number" ? shrunk.total : undefined;
  const pageable = !context.keyless && context.paging !== undefined && context.hints?.noPaging !== true;
  const resume = pageable ? resumeOf(context.paging, shrunk.items.length, fitCut, total) : undefined;
  const line = resume?.line;
  // 이어받을 위치에 맞추느라 더 줄였으면 그만큼 뺀 건수에 더한다
  const items = resume ? shrunk.items.slice(0, resume.keep) : shrunk.items;
  const cut = fitCut + (shrunk.items.length - items.length);
  const kept = Array.isArray(shrunk.next)
    ? (shrunk.next as readonly unknown[]).filter((l) => typeof l !== "string" || !l.startsWith(NEXT_PAGE_PREFIX))
    : [];
  const next = line ? [...kept, line] : kept;
  const { next: _oldNext, ...rest } = shrunk;
  return {
    ...rest,
    items,
    ...(typeof rest.returned === "number" ? { returned: items.length } : {}),
    // 성공 응답이지만 이 쪽의 일부만 담겼다는 것을 상태로도 드러낸다
    ...(rest.status === "OK" ? { status: "TRUNCATED" } : {}),
    ...(next.length > 0 ? { next } : {}),
    truncated: {
      omitted: { ...truncated.omitted, items: cut },
      message: line
        ? `응답이 길어 이 쪽에서 ${String(cut)}건을 뺐습니다. 빠진 항목은 next의 "${line}"(next_args)로 이어 받으세요. 이 응답의 다음 행부터 시작하므로 그대로 이어 붙이면 됩니다. page만 1 올리면 건너뜁니다.`
        : `응답이 길어 이 쪽에서 ${String(cut)}건을 뺐습니다. page_size를 줄여 처음부터 다시 조회하세요.`,
    },
  };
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
  return syncCoverage(repairPaging(shrinkToFit(wrapped, context.maxChars), context));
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
