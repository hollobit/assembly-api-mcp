/**
 * 국회 Open API 카탈로그 조회
 *
 * 카탈로그 데이터(catalog.generated.ts)는 scripts/build-catalog.ts 가
 * 열린국회정보의 API별 명세서에서 추출한 것으로, 호출 코드·요청인자·출력 필드를 담는다.
 */

import { CATALOG_ENTRIES as GENERATED_ENTRIES } from "./catalog.generated.js";
import { EXTRA_CATALOG_ENTRIES } from "./catalog-extra.js";

export interface CatalogParam {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly description: string;
  readonly example: string;
}

export interface CatalogField {
  readonly name: string;
  readonly description: string;
}

export interface CatalogEntry {
  /** 메타 API의 정보 ID (호출에는 쓸 수 없다) */
  readonly infId: string;
  /** 실제 호출 코드 (명세서에 없으면 null) */
  readonly code: string | null;
  readonly name: string;
  readonly category: string;
  readonly org: string;
  readonly description: string;
  readonly params: readonly CatalogParam[];
  readonly fields: readonly CatalogField[];
}

const generatedCodes: ReadonlySet<string> = new Set(
  GENERATED_ENTRIES.flatMap((e) => (e.code ? [e.code.toLowerCase()] : [])),
);
/** 공식 목록에서 만든 항목 + 목록에 없지만 호출되는 보충 항목 (같은 코드는 공식 항목 우선) */
const CATALOG_ENTRIES: readonly CatalogEntry[] = [
  ...GENERATED_ENTRIES,
  ...EXTRA_CATALOG_ENTRIES.filter((e) => e.code !== null && !generatedCodes.has(e.code.toLowerCase())),
];

const byCode: ReadonlyMap<string, CatalogEntry> = new Map(
  CATALOG_ENTRIES.filter((e) => e.code !== null).map((e) => [e.code!.toLowerCase(), e]),
);
const byInfId: ReadonlyMap<string, CatalogEntry> = new Map(
  CATALOG_ENTRIES.map((e) => [e.infId.toLowerCase(), e]),
);

export function allCatalogEntries(): readonly CatalogEntry[] {
  return CATALOG_ENTRIES;
}

/** 호출 코드 또는 정보 ID(INF_ID)로 항목을 찾는다. */
export function findCatalogEntry(codeOrInfId: string): CatalogEntry | undefined {
  const key = codeOrInfId.trim().toLowerCase();
  return byCode.get(key) ?? byInfId.get(key);
}

export function requiredParams(entry: CatalogEntry): readonly CatalogParam[] {
  return entry.params.filter((p) => p.required);
}

export interface CatalogQuery {
  readonly keyword?: string;
  readonly category?: string;
}

function includes(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

/**
 * 키워드(공백으로 구분하면 모두 포함)와 카테고리로 검색한다.
 * 이름에 일치하는 항목이 설명에만 일치하는 항목보다 앞에 온다.
 */
export function searchCatalog(query: CatalogQuery): readonly CatalogEntry[] {
  const terms = (query.keyword ?? "").split(/\s+/).filter((t) => t.length > 0);
  const matched = CATALOG_ENTRIES.filter((e) => {
    const categoryOk = !query.category
      || includes(e.category, query.category)
      || includes(e.org, query.category);
    const text = `${e.name} ${e.description} ${e.category} ${e.org} ${e.code ?? ""}`;
    return categoryOk && terms.every((t) => includes(text, t));
  });
  const nameHits = matched.filter((e) => terms.every((t) => includes(e.name, t)));
  const rest = matched.filter((e) => !nameHits.includes(e));
  return [...nameHits, ...rest];
}
