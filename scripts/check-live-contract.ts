/**
 * 회의 목록 계약을 실제 열린국회정보 자료로 확인한다.
 *
 *   npm run check:live            (.env의 ASSEMBLY_API_KEY 사용)
 *   npm run check:live:ci         (환경 변수의 ASSEMBLY_API_KEY 사용: .github/workflows/live-check.yml이 날마다 돌린다)
 *
 * 단위 시험(tests/unit/meeting-list-contract.test.ts)은 우리가 아는 원자료의 버릇만 흉내 낸다.
 * 원자료가 같은 회의를 두 번 싣는 것처럼 몰랐던 버릇은 실제 자료로만 드러나므로,
 * 릴리스 전에 같은 계약을 실제 자료에 한 번 돌린다. 기대 건수는 적지 않는다(자료는 늘 바뀐다).
 * 확인하는 것은 성질뿐이다: 중복 없음, 기간 준수, 쪽 크기 무관, 이어 받기에 겹침 없음, 좁힌 결과 ⊆ 넓힌 결과,
 * 같은 기간의 여러 표기가 같은 집합, 부가 자료가 실린 회의와 이어짐, 일치안건수 ≤ 전체안건수,
 * 앞선 요청과 무관한 기간 안내, next_args만 따라가도 전체, 종류와 무관한 include_explanations,
 * 길어서 줄어든 쪽도 이어 붙이기만으로 전체, 부가 자료는 남은 회의의 것, 다음 단계에 옵션 보존,
 * 연구자료는 기관마다 이어 받아도 같은 행, 별칭 표의 법률명이 의안명에 그 표기대로 나옴.
 */
import { createApiClient } from "../src/api/client.js";
import { API_CODES } from "../src/api/codes.js";
import { loadConfig } from "../src/config.js";
import { LAW_ALIASES } from "../src/tools/lite/law-aliases.js";
import { createToolRunner } from "../src/services/tool-runner.js";

type Payload = Record<string, unknown>;
type Item = Record<string, unknown>;

const TYPES = ["본회의", "위원회", "소위원회", "국정감사", "인사청문회", "공청회", "예결위", "특별위", "국정조사", "시정연설"] as const;
const RANGES: readonly (readonly [string, string])[] = [["2025-11-18", "2025-11-20"], ["2024-08-01", "2024-08-31"], ["2024-05-01", "2024-06-30"]];
const LONG: readonly [string, string] = ["2021-01-01", "2025-12-31"];
const MAX_PAGES = 400;
const SAFE_PAGE_SIZE = 20;

const runner = createToolRunner(loadConfig());
const failures: string[] = [];
let checks = 0;

function check(ok: boolean, label: string): void {
  checks += 1;
  if (!ok) failures.push(label);
}

async function call(args: Record<string, unknown>): Promise<Payload> {
  return (await runner.run("assembly_session", { type: "meeting", ...args })).payload as Payload;
}

const itemsOf = (p: Payload): readonly Item[] => (Array.isArray(p.items) ? (p.items as Item[]) : []);
const idOf = (m: Item): string => String(m["회의록ID"] ?? m["회의록URL"]);
const dayOf = (m: Item): string => String(m["회의일"] ?? "").slice(0, 10);

async function allPages(args: Record<string, unknown>, pageSize: number): Promise<{ first: Payload; items: Item[] }> {
  const first = await call({ ...args, page_size: pageSize, page: 1 });
  const items = [...itemsOf(first)];
  const total = Number(first.total ?? 0);
  for (let page = 2; items.length < total && page <= MAX_PAGES; page += 1) {
    const next = itemsOf(await call({ ...args, page_size: pageSize, page }));
    if (next.length === 0) break;
    items.push(...next);
  }
  return { first, items };
}

function periodOf(payload: Payload, requested: readonly [string, string]): readonly [string, string] {
  const [from, to] = String(payload.period ?? "").split("~");
  return from && to ? [from, to] : requested;
}

/** 계약 1·2: 중복 없음, total과 같음, 기간 안 */
function checkList(label: string, first: Payload, items: readonly Item[], requested: readonly [string, string]): void {
  const [from, to] = periodOf(first, requested);
  const ids = items.map(idOf);
  check(new Set(ids).size === ids.length, `${label}: 같은 회의가 두 번 나왔다 (${String(ids.length - new Set(ids).size)}건)`);
  // 안건 행을 다 받지 못한 응답(TRUNCATED)은 total이 쪽 합과 같아도 전부가 아니므로 건수는 견주지 않는다
  if (first.status === "OK") check(Number(first.total) === ids.length, `${label}: total ${String(first.total)} ≠ 쪽을 모은 ${String(ids.length)}건`);
  check(from >= requested[0] && to <= requested[1], `${label}: period ${from}~${to}가 요청(${requested.join("~")})을 벗어났다`);
  const outside = items.map(dayOf).filter((d) => d < from || d > to);
  check(outside.length === 0, `${label}: 기간(${from}~${to}) 밖 회의일 ${outside.slice(0, 3).join(",")}`);
}

async function checkType(type: string): Promise<void> {
  for (const range of RANGES) {
    const args = { meeting_type: type, date_from: range[0], date_to: range[1] };
    const big = await allPages(args, 100);
    checkList(`${type} ${range.join("~")}`, big.first, big.items, range);
    if (big.items.length > 0 && big.items.length <= 60) {
      const small = await allPages(args, 7);
      check(small.items.map(idOf).join() === big.items.map(idOf).join(), `${type} ${range.join("~")}: 쪽 크기를 바꾸니 결과가 달라졌다`);
    }
    // 계약 4: 첫 회의의 위원회 이름으로 좁힌 결과는 넓힌 결과의 부분집합이고, 그 이름이 든 회의를 모두 담는다
    const name = String(big.items[0]?.["소위원회"] ?? big.items[0]?.["위원회"] ?? "").split(" ").pop() ?? "";
    if (name && type !== "본회의") {
      const narrow = await allPages({ ...args, keyword: name }, 100);
      const wide = new Set(big.items.map(idOf));
      check(narrow.items.every((m) => wide.has(idOf(m))), `${type} keyword=${name}: 넓힌 결과에 없는 회의가 나왔다`);
      const named = big.items.filter((m) => `${String(m["회의명"] ?? "")} ${String(m["위원회"] ?? "")} ${String(m["소위원회"] ?? "")}`.includes(name)).map(idOf);
      const got = new Set(narrow.items.map(idOf));
      if (narrow.first.status === "OK" && big.first.status === "OK") {
        check(named.every((id) => got.has(id)), `${type} keyword=${name}: 이름에 검색어가 든 ${String(named.length)}건 중 ${String(named.filter((id) => !got.has(id)).length)}건이 빠졌다`);
      }
    }
  }
  // 계약 5
  const rejected = await call({ meeting_type: type, date_to: "2025-11-20" });
  check(rejected.status === "INVALID_PARAMETER", `${type}: date_to만 줬는데 ${String(rejected.status)}`);
}

/** 계약 3: 이어 받기. 검색어로 좁혀 여러 해를 가볍게 지난다 */
async function checkContinuation(type: string, keyword: string): Promise<void> {
  const seen: string[] = [];
  let args: Record<string, unknown> | undefined = { meeting_type: type, keyword, date_from: LONG[0], date_to: LONG[1] };
  for (let step = 0; args && step < 6; step += 1) {
    const requested: readonly [string, string] = [String(args.date_from), String(args.date_to)];
    const part = await allPages(args, 100);
    checkList(`${type} ${keyword} ${requested.join("~")}`, part.first, part.items, requested);
    seen.push(...part.items.map(idOf));
    const next = part.first.next_period_args as Record<string, unknown> | undefined;
    args = next ? Object.fromEntries(Object.entries(next).filter(([k]) => k !== "type" && k !== "page_size")) : undefined;
  }
  check(new Set(seen).size === seen.length, `${type} ${keyword}: 이어 받은 기간끼리 회의 ${String(seen.length - new Set(seen).size)}건이 겹쳤다`);
  process.stdout.write(`  이어 받기 ${type} "${keyword}": ${String(seen.length)}건\n`);
}

/** 쪽과 next_period_args를 끝까지 따라가 모은다 */
async function everything(args: Record<string, unknown>): Promise<{ ids: string[]; statuses: string[] }> {
  const ids: string[] = [];
  const statuses: string[] = [];
  let next: Record<string, unknown> | undefined = args;
  for (let step = 0; next && step < 12; step += 1) {
    // 쪽이 크면 응답 길이 때문에 항목이 줄어 쪽 번호만으로는 이어 받지 못한다. 줄지 않을 크기로 받는다.
    const part = await allPages(next, SAFE_PAGE_SIZE);
    check(part.first.truncated === undefined, `${JSON.stringify(next)}: 쪽 크기 ${String(SAFE_PAGE_SIZE)}에서도 응답이 줄었다`);
    ids.push(...part.items.map(idOf));
    statuses.push(String(part.first.status));
    const more = part.first.next_period_args as Record<string, unknown> | undefined;
    next = more ? Object.fromEntries(Object.entries(more).filter(([k]) => k !== "type" && k !== "page_size")) : undefined;
  }
  return { ids, statuses };
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && [...a].sort().join() === [...b].sort().join();

/** 계약 6·7: 같은 해를 어떻게 적든(연, 연~연, 달마다 따로) 끝까지 받으면 같은 집합이다 */
async function checkNotations(type: string, year: string): Promise<void> {
  const alone = await everything({ meeting_type: type, date_from: year });
  const both = await everything({ meeting_type: type, date_from: year, date_to: year });
  const months: string[] = [];
  for (let m = 1; m <= 12; m += 1) months.push(...(await everything({ meeting_type: type, date_from: `${year}-${String(m).padStart(2, "0")}` })).ids);
  check(new Set(alone.ids).size === alone.ids.length, `${type} ${year}: 같은 회의가 두 번 나왔다`);
  check(sameSet(alone.ids, both.ids), `${type} ${year}: date_from만 ${String(alone.ids.length)}건 ≠ date_from·date_to ${String(both.ids.length)}건`);
  check(sameSet(alone.ids, months), `${type} ${year}: date_from만 ${String(alone.ids.length)}건 ≠ 달마다 ${String(months.length)}건`);
  process.stdout.write(`  표기 ${type} ${year}: ${String(alone.ids.length)}건 (${alone.statuses.join(",")})\n`);
}

/** 계약 8: 부가 자료는 그 쪽에 실린 회의와 이어진다 */
async function checkRelated(type: string, args: Record<string, unknown>): Promise<void> {
  const payload = await call({ meeting_type: type, include_explanations: true, page_size: 30, ...args });
  const items = itemsOf(payload);
  const pairs = new Set(items.map((m) => `${dayOf(m).slice(0, 4)}|${String(m["위원회"]).replace(/\s+/g, "")}`));
  const confIds = new Set(items.map((m) => String(m["회의록ID"])));
  const rows = (name: string): readonly Item[] => (Array.isArray(payload[name]) ? (payload[name] as Item[]) : []);
  const label = `${type} ${JSON.stringify(args)}`;
  check(rows("audit_reports").every((r) => pairs.has(`${String(r.RPT_YR)}|${String(r.CMIT_NM).replace(/\s+/g, "")}`)), `${label}: 실린 회의와 연도·위원회가 다른 감사보고서가 붙었다`);
  check(rows("explanations").every((r) => confIds.has(String(r.CONF_ID))), `${label}: 실린 회의가 아닌 회의의 설명이 붙었다`);
  if (items.length > 0) check(Array.isArray(payload.explanations) && payload.related_scope !== undefined, `${label}: 부가 자료의 범위(related_scope)가 없다`);
}

/** 계약 9: 검색어를 주면 일치안건수 ≤ 전체안건수, 안 주면 일치안건수가 없다 */
async function checkCounts(type: string, keyword: string): Promise<void> {
  const range = { meeting_type: type, date_from: "2025-11-18", date_to: "2025-11-20", page_size: 100 };
  const plain = itemsOf(await call(range));
  check(plain.every((m) => !("일치안건수" in m) && m["안건수"] === m["전체안건수"]), `${type}: 검색어 없이 일치안건수가 있거나 안건수 ≠ 전체안건수`);
  const total = new Map(plain.map((m) => [idOf(m), Number(m["전체안건수"])]));
  const found = itemsOf(await call({ ...range, keyword }));
  check(found.every((m) => !("안건수" in m) && typeof m["일치안건수"] === "number"), `${type} ${keyword}: 일치안건수가 없거나 뜻이 모호한 안건수가 남았다`);
  check(found.every((m) => m["전체안건수"] === null || (m["전체안건수"] === total.get(idOf(m)) && Number(m["일치안건수"]) <= Number(m["전체안건수"]))),
    `${type} ${keyword}: 전체안건수가 검색어 없는 조회와 다르거나 일치안건수보다 작다`);
}

/** 계약 10: 종료일만 다른 요청을 이어 보내도, 다음 기간은 지금 요청의 종료일까지다 (앞선 요청의 안내를 물려받지 않는다) */
async function checkEndDates(type: string, keyword: string): Promise<void> {
  const until = (year: number): Record<string, unknown> => ({ meeting_type: type, keyword, date_from: "2021-01-01", date_to: `${String(year)}-12-31`, page_size: 50 });
  for (const year of [2024, 2025, 2024, 2026, 2025]) {
    const period = (await call(until(year))).next_period_args as Record<string, unknown> | undefined;
    const expected = year > 2024 ? `${String(year)}-12-31` : undefined;
    check(period?.date_to === expected, `${type} ${keyword} ~${String(year)}: 다음 기간의 끝이 ${String(period?.date_to)} (기대 ${String(expected)})`);
  }
}

/** 계약 11: next_args만 따라가면, 기간마다 쪽을 모두 모은 것과 같은 집합을 한 번씩 받는다 */
async function checkSingleStep(type: string, keyword: string, pageSize: number): Promise<void> {
  const start = { meeting_type: type, keyword, date_from: "2021-02-01", date_to: "2025-12-31" };
  const expected = await everything(start);
  const ids: string[] = [];
  let args: Record<string, unknown> | undefined = { ...start, page_size: pageSize };
  for (let step = 0; args && step < MAX_PAGES; step += 1) {
    const payload: Payload = await call(args);
    ids.push(...itemsOf(payload).map(idOf));
    args = payload.next_args as Record<string, unknown> | undefined;
  }
  check(new Set(ids).size === ids.length, `${type} ${keyword}: next_args만 따라가니 같은 회의가 두 번 나왔다`);
  check(sameSet(ids, expected.ids), `${type} ${keyword}: next_args만 따라간 ${String(ids.length)}건 ≠ 기간마다 모은 ${String(expected.ids.length)}건`);
  process.stdout.write(`  한 단계씩 ${type} "${keyword}" (쪽 ${String(pageSize)}): ${String(ids.length)}건\n`);
}

/** 계약 13·14: 응답이 길어 줄어도 next_args만 따라 이어 붙이면 한 번씩 받고, 설명서는 남은 회의의 것이다 */
async function checkCutPages(args: Record<string, unknown>, pageSize: number): Promise<void> {
  const label = `${JSON.stringify(args)} 쪽 ${String(pageSize)}`;
  const ids: string[] = [];
  const urls: string[] = [];
  let cut = 0;
  let total = -1;
  let next: Record<string, unknown> | undefined = { ...args, page_size: pageSize, include_explanations: true };
  for (let step = 0; next && step < MAX_PAGES; step += 1) {
    const payload: Payload = await call(next);
    if (total < 0) total = Number(payload.total);
    if (payload.truncated !== undefined) cut += 1;
    const shown = new Set(itemsOf(payload).map((m) => String(m["회의록ID"])));
    const rows = Array.isArray(payload.explanations) ? (payload.explanations as Item[]) : [];
    check(rows.every((r) => shown.has(String(r.CONF_ID))), `${label}: 이 응답에 남지 않은 회의의 설명서가 붙었다`);
    ids.push(...itemsOf(payload).map(idOf));
    urls.push(...rows.map((r) => `${String(r.CONF_ID)}|${String(r.DOWN_URL)}`));
    next = payload.next_args as Record<string, unknown> | undefined;
  }
  check(new Set(ids).size === ids.length, `${label}: 이어 붙이니 같은 회의가 ${String(ids.length - new Set(ids).size)}건 겹쳤다`);
  check(ids.length === total, `${label}: 이어 붙인 ${String(ids.length)}건 ≠ total ${String(total)}`);
  check(new Set(urls).size === urls.length, `${label}: 같은 설명서가 두 번 실렸다`);
  process.stdout.write(`  줄어든 쪽 ${label}: 회의 ${String(ids.length)}건, 설명서 ${String(urls.length)}건, 줄어든 응답 ${String(cut)}개\n`);
}

const fullRunner = createToolRunner({ ...loadConfig(), profile: "full" });
const RESEARCH_ORGS = ["library", "research", "budget", "publications", "future"] as const;

/** next_args만 따라 연구자료를 끝까지 받는다: 기관별 행, 응답마다의 total, 뺐는데 OK인 응답 수 */
async function followResearch(keyword: string, pageSize: number): Promise<{ rows: Record<string, string[]>; totals: number[]; cutButOk: number; steps: number }> {
  const rows: Record<string, string[]> = {};
  const totals: number[] = [];
  let cutButOk = 0;
  let steps = 0;
  let next: Record<string, unknown> | undefined = { keyword, page_size: pageSize };
  for (; next && steps < MAX_PAGES; steps += 1) {
    const payload = (await fullRunner.run("research_data", next)).payload as Payload;
    totals.push(Number(payload.total));
    if (payload.truncated !== undefined && payload.status === "OK") cutButOk += 1;
    for (const org of RESEARCH_ORGS) {
      const items = ((payload[org] as { items?: Item[] } | undefined)?.items ?? []);
      (rows[org] ??= []).push(...items.map((item) => `${String(item["제목"])}|${String(item["작성일"])}|${String(item["링크"])}`));
    }
    next = payload.next_args as Record<string, unknown> | undefined;
  }
  return { rows, totals, cutButOk, steps };
}

/** 계약 17·18: 기관별 목록이 줄어도 큰 쪽으로 받은 행이 작은 쪽으로 받은 행과 같고, total은 쪽마다 같다 */
async function checkResearch(keyword: string): Promise<void> {
  const base = await followResearch(keyword, 25);
  const received = RESEARCH_ORGS.reduce((sum, org) => sum + base.rows[org].length, 0);
  check(new Set(base.totals).size === 1, `연구자료 ${keyword}: total이 쪽마다 다르다 (${[...new Set(base.totals)].join(", ")})`);
  check(base.totals[0] === received, `연구자료 ${keyword}: total ${String(base.totals[0])} ≠ 받은 ${String(received)}행`);
  for (const size of [100, 97, 50]) {
    const big = await followResearch(keyword, size);
    for (const org of RESEARCH_ORGS) {
      check(JSON.stringify(big.rows[org]) === JSON.stringify(base.rows[org]), `연구자료 ${keyword} ${String(size)}건씩 ${org}: ${String(big.rows[org].length)}행 ≠ 25건씩 ${String(base.rows[org].length)}행`);
    }
    check(big.cutButOk === 0, `연구자료 ${keyword} ${String(size)}건씩: 목록을 뺐는데 OK인 응답 ${String(big.cutButOk)}개`);
    check(new Set(big.totals).size === 1, `연구자료 ${keyword} ${String(size)}건씩: total이 쪽마다 다르다`);
  }
  // 기관마다 위치가 따로라, 한 번에 많이 요청하면 25건씩보다 적은 횟수로 끝난다
  const large = await followResearch(keyword, 100);
  check(large.steps <= base.steps, `연구자료 ${keyword}: 100건씩 ${String(large.steps)}회가 25건씩 ${String(base.steps)}회보다 많다`);
  process.stdout.write(`  연구자료 ${keyword}: ${String(received)}행 (25건씩 ${String(base.steps)}회, 100건씩 ${String(large.steps)}회)\n`);
}

/** 계약 20: cursor는 그 검색에서만 쓴다. 다른 검색어에 넘기면 거절하고, 따라가는 동안 같은 cursor가 되풀이되지 않는다 */
async function checkCursorSafety(): Promise<void> {
  const first = (await fullRunner.run("research_data", { keyword: "경제", page_size: 100 })).payload as Payload;
  const cursor = (first.next_args as Record<string, unknown> | undefined)?.cursor;
  check(typeof cursor === "string", "연구자료 경제: 첫 응답에 cursor가 없다");
  for (const given of [cursor, String(cursor).split(";")[0]]) {
    const other = await fullRunner.run("research_data", { keyword: "인공지능", page_size: 100, cursor: given });
    const payload = other.payload as Payload;
    check(other.isError === true && payload.status === "INVALID_PARAMETER" && payload.next_args === undefined, `다른 검색어에 넘긴 cursor(${String(given)})를 거절하지 않았다: ${String(payload.status)}`);
  }
  const seen = new Set<string>();
  let next: Record<string, unknown> | undefined = { keyword: "경제", page_size: 100 };
  for (let steps = 0; next && steps < MAX_PAGES; steps += 1) {
    const payload = (await fullRunner.run("research_data", next)).payload as Payload;
    next = payload.next_args as Record<string, unknown> | undefined;
    if (!next) break;
    check(!seen.has(String(next.cursor)), `연구자료 경제: 같은 cursor가 되풀이됐다 (${String(next.cursor)})`);
    seen.add(String(next.cursor));
  }
}

/** 계약 21: 이어 받는 값은 같은 목록에서만 통하고, 의안 상세의 안내는 고른 항목과 따로 처리 결과를 본다 */
async function checkResumeGuards(): Promise<void> {
  // 예산정책처만 받던 cursor를 전체 검색에 넘기면 거절한다
  const narrow = (await fullRunner.run("research_data", { keyword: "경제", source: "budget", page_size: 25 })).payload as Payload;
  const cursor = (narrow.next_args as Record<string, unknown> | undefined)?.cursor;
  const widened = await fullRunner.run("research_data", { keyword: "경제", page_size: 25, cursor });
  check(widened.isError === true && (widened.payload as Payload).status === "INVALID_PARAMETER", `기관 범위를 넓힌 cursor(${String(cursor)})를 거절하지 않았다`);

  // 회의 목록: 다음 쪽 인자에 snapshot이 실리고, 끝까지 같은 수집 시각의 목록이다
  const collected = new Set<string>();
  const ids: string[] = [];
  let next: Record<string, unknown> | undefined = { type: "meeting", meeting_type: "위원회", date_from: "2025-11", page_size: 50 };
  for (let steps = 0; next && steps < MAX_PAGES; steps += 1) {
    const payload = (await runner.run("assembly_session", next)).payload as Payload;
    collected.add(String((payload.collection as Record<string, unknown> | undefined)?.collected_at));
    ids.push(...itemsOf(payload).map((item) => String(item["회의록ID"])));
    next = payload.next_args as Record<string, unknown> | undefined;
    if (next) check(typeof next.snapshot === "string", "회의 목록: 다음 쪽 인자에 snapshot이 없다");
  }
  check(collected.size === 1, `회의 목록: 쪽을 넘기는 동안 수집 시각이 ${String(collected.size)}가지였다`);
  check(new Set(ids).size === ids.length && ids.length > 50, `회의 목록 2025-11 위원회: ${String(ids.length)}건 중 고유 ${String(new Set(ids).size)}건`);
  const gone = await runner.run("assembly_session", { type: "meeting", meeting_type: "위원회", date_from: "2025-11", page_size: 50, page: 2, snapshot: "2020-01-01T00:00:00.000Z" });
  check(gone.isError === true && (gone.payload as Payload).status === "INVALID_PARAMETER", "회의 목록: 없는 snapshot을 거절하지 않았다");

  // 대안반영폐기된 원안은 어떤 항목만 골라도 원안의 표결 조회를 권하지 않는다
  for (const field of ["vote", "summary", "minutes"]) {
    const payload = (await fullRunner.run("bill_detail", { bill_id: "2203072", fields: [field] })).payload as Payload;
    const lines = (Array.isArray(payload.next) ? payload.next : []).join("\n");
    check(!lines.includes('assembly_session(type="vote"') && lines.includes('"age":22'), `bill_detail 2203072 fields=[${field}]: 원안의 표결을 안내했거나 대수가 없다`);
  }
}

const AGES_TO_SEARCH = [22, 21, 20] as const;

/** 별칭 표의 정식 법률명은 의안명에 그 표기 그대로 나온다 (가운뎃점 같은 글자 하나만 달라도 후보가 0건이 된다) */
async function checkAliases(): Promise<void> {
  const api = createApiClient(loadConfig());
  const names = [...new Set(Object.values(LAW_ALIASES).flat())];
  for (const name of names) {
    let found = 0;
    for (const age of AGES_TO_SEARCH) {
      if (found > 0) break;
      found = (await api.fetchOpenAssembly(API_CODES.ALL_BILLS, { ERACO: `제${String(age)}대`, BILL_NM: name, pIndex: 1, pSize: 1 })).totalCount;
    }
    check(found > 0, `별칭 표의 법률명이 의안명에 없다: ${name}`);
  }
  // 후보의 args는 이번 검색의 대수·발의 유형을 그대로 둔다 (법률명만 넘기면 22대 의원발의로 바뀐다)
  const older = (await runner.run("assembly_bill", { bill_name: "김영란법", age: 21, bill_type: "all" })).payload as Payload;
  const retry = (older.suggestions as { args: Record<string, unknown> }[] | undefined)?.[0]?.args;
  check(retry?.age === 21 && retry.bill_type === "all", `김영란법 21대: 후보의 args에 조건이 없다 (${JSON.stringify(retry)})`);
  if (retry) {
    const again = (await runner.run("assembly_bill", retry)).payload as Payload;
    check(Number(again.total) > 0 && itemsOf(again).every((item) => String(item["의안번호"]).startsWith("21")), `김영란법 21대: args로 다시 찾은 결과에 다른 대수가 섞였다 (total ${String(again.total)})`);
  }
  const yellow = (await runner.run("assembly_bill", { bill_name: "노란봉투법" })).payload as Payload;
  check(yellow.status === "NOT_FOUND" && Array.isArray(yellow.suggestions) && yellow.suggestions.length > 0, `노란봉투법: 후보가 없다 (${String(yellow.status)})`);
  process.stdout.write(`  별칭 표: 법률명 ${String(names.length)}개\n`);
}

/** 계약 15: 다음 기간과 상세 다음 쪽이 이번에 쓴 옵션을 옮긴다 */
async function checkCarriedOptions(): Promise<void> {
  const search = { meeting_type: "위원회", date_from: "2020-12-31", date_to: "2024-05-09", committee: "문화체육관광위원회", keyword: "게임산업진흥", include_explanations: true, page_size: 50 };
  const first = await call(search);
  const period = first.next_period_args as Record<string, unknown> | undefined;
  check(period?.include_explanations === true, `다음 기간 인자에 include_explanations가 없다: ${JSON.stringify(period)}`);
  if (period) check(Array.isArray((await call(period)).explanations), "다음 기간 응답에 explanations가 없다");
  const detail = await call({ conf_id: "053838", age: 21, page_size: 20, include_explanations: true });
  const nextDetail = detail.next_args as Record<string, unknown> | undefined;
  check(nextDetail === undefined || (nextDetail.age === 21 && nextDetail.include_explanations === true), `상세 다음 쪽 인자에 옵션이 빠졌다: ${JSON.stringify(nextDetail)}`);
}

/** 계약 12: 회의 상세도 목록과 같은 필드로 그 회의의 설명을 준다 */
async function checkDetailExplanations(confId: string): Promise<void> {
  const payload = await call({ conf_id: confId, include_explanations: true });
  const rows = Array.isArray(payload.explanations) ? (payload.explanations as Item[]) : undefined;
  check(rows !== undefined && rows.every((r) => String(r.CONF_ID) === confId), `상세 ${confId}: explanations가 없거나 다른 회의의 설명이 붙었다`);
  check(!(Array.isArray(payload.ignored_filters) && payload.ignored_filters.includes("include_explanations")), `상세 ${confId}: include_explanations가 무시됐다`);
}

for (const type of TYPES) {
  const before = failures.length;
  await checkType(type);
  process.stdout.write(`${failures.length === before ? "통과" : "실패"}  ${type}\n`);
}
await checkContinuation("소위원회", "해양수산법안심사소위원회");
await checkContinuation("위원회", "조세소위원회");
await checkContinuation("본회의", "인공지능");
for (const type of ["소위원회", "위원회", "본회의"]) await checkNotations(type, "2025");
for (const type of ["국정감사", "공청회"]) await checkNotations(type, "2024");
for (const args of [{ date_from: "2023-11-08", committee: "국회운영위원회" }, { date_from: "2024-10-07", committee: "정무위원회" }, { date_from: "2024" }, {}]) await checkRelated("국정감사", args);
for (const args of [{ date_from: "2024-01-10" }, { age: 21 }, {}]) await checkRelated("공청회", args);
await checkRelated("국정조사", {});
for (const type of ["위원회", "소위원회", "본회의"]) await checkRelated(type, { date_from: "2024-05-09" });
await checkRelated("위원회", { date_from: "2024-05-09", committee: "문화체육관광위원회" });
for (const confId of ["053838", "053772"]) await checkDetailExplanations(confId);
await checkCutPages({ meeting_type: "위원회", date_from: "2024" }, 69);
await checkCutPages({ meeting_type: "위원회", date_from: "2025-11" }, 99);
await checkCutPages({ meeting_type: "소위원회", date_from: "2025" }, 100);
await checkCarriedOptions();
for (const keyword of ["경제", "인공지능"]) await checkResearch(keyword);
await checkCursorSafety();
await checkResumeGuards();
await checkAliases();
await checkEndDates("소위원회", "해양수산법안심사소위원회");
await checkEndDates("위원회", "조세소위원회");
await checkSingleStep("소위원회", "해양수산법안심사소위원회", 10);
await checkSingleStep("위원회", "조세소위원회", 20);
await checkSingleStep("본회의", "인공지능", 10);
for (const [type, keyword] of [["소위원회", "정보통신"], ["위원회", "정보통신"], ["위원회", "인공지능"], ["본회의", "법률안"]] as const) await checkCounts(type, keyword);

process.stdout.write(`\n확인 ${String(checks)}건, 실패 ${String(failures.length)}건\n`);
for (const failure of failures) process.stdout.write(`  - ${failure}\n`);
process.exitCode = failures.length > 0 ? 1 : 0;
