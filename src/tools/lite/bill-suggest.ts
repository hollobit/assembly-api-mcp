/**
 * 약칭으로 찾았을 때의 정식 법률명 후보
 *
 * 의안명 검색은 의안명에 들어 있는 표기 그대로만 찾는다. "인공지능기본법"처럼 붙여 쓴 약칭은 0건이 나오고,
 * 호출자는 없다고 읽기 쉽다. 0건일 때 약칭을 핵심어(인공지능)와 법 종류(기본법)로 나눠 통합 검색을 한 번 더 하고,
 * 핵심어가 들어 있고 같은 종류로 끝나는 법률명을 후보로 돌려준다. 후보는 제안일 뿐 검색 결과가 아니다.
 *
 * "김영란법"·"노란봉투법"처럼 정식 법률명과 겹치는 글자가 없는 별칭은 풀어서 찾을 수 없다.
 * 이런 이름은 별칭 표(law-aliases)에서 먼저 찾고, 그 법률의 의안이 해당 대수에 있을 때만 후보로 낸다.
 */

import { type ApiClient } from "../../api/client.js";
import { API_CODES, CURRENT_AGE } from "../../api/codes.js";
import { lawNamesOfAlias } from "./law-aliases.js";

export interface LawNameSuggestion {
  /** 그대로 bill_name에 넣을 수 있는 법률명 */
  readonly bill_name: string;
  /**
   * 후보를 찾느라 본 의안(앞 100건) 가운데 이 법률의 의안 수. 그 법률명의 의안 수이지,
   * 별칭이 가리키는 특정 개정안만 센 수가 아니다.
   */
  readonly bills: number;
  /** 본 것이 검색 결과의 일부다: 실제 의안 수는 bills보다 많을 수 있다 */
  readonly at_least?: true;
  /**
   * 본 의안 가운데 이 법률의 폐지법률안 수. 의안이 검색된다는 것과 그 법률이 지금 시행 중이라는 것은 다르다
   * (단통법은 폐지안이 가결되어 폐지됐다). 현행 여부는 이 서버의 자료가 아니므로 폐지안이 있다는 사실만 알린다.
   */
  readonly repeal_bills?: number;
}

const SAMPLE_SIZE = 100;
const MAX_SUGGESTIONS = 5;
const KINDS = ["기본법", "특별법", "법"] as const;

/** "인공지능기본법" → 핵심어 "인공지능", 종류 "기본법". 법 이름 꼴이 아니면 undefined. */
export function splitAbbreviation(name: string): { readonly core: string; readonly kind: string } | undefined {
  const compact = name.replace(/\s+/g, "");
  const kind = KINDS.find((suffix) => compact.endsWith(suffix));
  if (!kind) return undefined;
  const core = compact.slice(0, compact.length - kind.length);
  return core.length >= 2 ? { core, kind } : undefined;
}

/** "… 기본법 일부개정법률안(대안)" → "… 기본법" */
export function lawNameOf(billName: string): string {
  const bare = billName.replace(/\([^)]*\)\s*$/, "").trim();
  const amended = bare.replace(/\s*(일부개정|전부개정|폐지)법률안$/, "");
  return amended !== bare ? amended : bare.replace(/안$/, "");
}

const isRepeal = (billName: string): boolean => /폐지법률안(\([^)]*\))?\s*$/.test(billName);

/** 본 의안들에서 한 법률의 의안 수와 폐지법률안 수 */
function tally(billNames: readonly string[], lawName: string): { readonly bills: number; readonly repeal_bills?: number } {
  const own = billNames.filter((billName) => lawNameOf(billName) === lawName);
  const repeals = own.filter(isRepeal).length;
  return { bills: own.length, ...(repeals > 0 ? { repeal_bills: repeals } : {}) };
}

/** 법률명에서 띄어쓰기와 이음말을 뺀 꼴: "중대재해 처벌 등에 관한 법률" → "중대재해처벌법률" */
function squeeze(lawName: string): string {
  return lawName.replace(/\s+/g, "").replace(/등에관한|에관한|및/g, "");
}

function matches(lawName: string, core: string, kind: string): boolean {
  const compact = lawName.replace(/\s+/g, "");
  const ends = kind === "법" ? /법(률)?$/.test(compact) : compact.endsWith(kind);
  return ends && compact !== core + kind && (compact.includes(core) || squeeze(lawName).includes(core));
}

/** 긴 핵심어는 정식명에서 띄어 쓰였을 수 있어(중대재해처벌 → 중대재해 처벌) 앞부분으로 한 번 더 찾는다 */
const SHORT_CORE = 4;

async function candidates(api: ApiClient, query: string, core: string, kind: string, age: number): Promise<readonly LawNameSuggestion[]> {
  const result = await api.fetchOpenAssembly(API_CODES.ALL_BILLS, {
    ERACO: `제${String(age)}대`, BILL_NM: query, pIndex: 1, pSize: SAMPLE_SIZE,
  });
  const billNames = result.rows.map((row) => String(row.BILL_NM ?? ""));
  const lawNames = [...new Set(billNames.map(lawNameOf).filter((lawName) => matches(lawName, core, kind)))];
  return lawNames
    .map((lawName) => ({ bill_name: lawName, ...tally(billNames, lawName), ...partial(result) }))
    .sort((a, b) => b.bills - a.bills)
    .slice(0, MAX_SUGGESTIONS);
}

/** 표본이 검색 결과를 다 담지 못했으면 센 수는 하한이다 */
function partial(result: { readonly totalCount: number; readonly rows: readonly unknown[] }): { readonly at_least?: true } {
  return result.totalCount > result.rows.length ? { at_least: true } : {};
}

/** 별칭 표의 법률명 가운데 이 대수에 의안이 있는 것. 의안 수는 그 법률명으로 찾은 표본에서 센다. */
async function aliasCandidates(api: ApiClient, lawNames: readonly string[], age: number): Promise<readonly LawNameSuggestion[]> {
  const found = await Promise.all(lawNames.map(async (lawName): Promise<LawNameSuggestion> => {
    const result = await api.fetchOpenAssembly(API_CODES.ALL_BILLS, {
      ERACO: `제${String(age)}대`, BILL_NM: lawName, pIndex: 1, pSize: SAMPLE_SIZE,
    });
    return { bill_name: lawName, ...tally(result.rows.map((row) => String(row.BILL_NM ?? "")), lawName), ...partial(result) };
  }));
  return found.filter((suggestion) => suggestion.bills > 0);
}

/** 0건이 나온 의안명 검색어의 정식 법률명 후보. 별칭 표에도 없고 약칭 꼴도 아니거나 후보가 없으면 빈 배열. */
export async function suggestLawNames(
  api: ApiClient,
  name: string,
  age: number = CURRENT_AGE,
): Promise<readonly LawNameSuggestion[]> {
  const aliased = lawNamesOfAlias(name);
  if (aliased.length > 0) {
    const known = await aliasCandidates(api, aliased, age);
    if (known.length > 0) return known;
  }
  const parts = splitAbbreviation(name);
  if (!parts) return [];
  const found = await candidates(api, parts.core, parts.core, parts.kind, age);
  if (found.length > 0 || parts.core.length <= SHORT_CORE) return found;
  return candidates(api, parts.core.slice(0, SHORT_CORE), parts.core, parts.kind, age);
}
