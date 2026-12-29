/**
 * 회의 목록 계약을 실제 열린국회정보 자료로 확인한다.
 *
 *   npm run check:live            (.env의 ASSEMBLY_API_KEY 사용)
 *
 * 단위 시험(tests/unit/meeting-list-contract.test.ts)은 우리가 아는 원자료의 버릇만 흉내 낸다.
 * 원자료가 같은 회의를 두 번 싣는 것처럼 몰랐던 버릇은 실제 자료로만 드러나므로,
 * 릴리스 전에 같은 계약을 실제 자료에 한 번 돌린다. 기대 건수는 적지 않는다(자료는 늘 바뀐다).
 * 확인하는 것은 성질뿐이다: 중복 없음, 기간 준수, 쪽 크기 무관, 이어 받기에 겹침 없음, 좁힌 결과 ⊆ 넓힌 결과.
 */
import { loadConfig } from "../src/config.js";
import { createToolRunner } from "../src/services/tool-runner.js";

type Payload = Record<string, unknown>;
type Item = Record<string, unknown>;

const TYPES = ["본회의", "위원회", "소위원회", "국정감사", "인사청문회", "공청회", "예결위", "특별위", "국정조사", "시정연설"] as const;
const RANGES: readonly (readonly [string, string])[] = [["2025-11-18", "2025-11-20"], ["2024-08-01", "2024-08-31"], ["2024-05-01", "2024-06-30"]];
const LONG: readonly [string, string] = ["2021-01-01", "2025-12-31"];
const MAX_PAGES = 400;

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
    const next = part.first.next_args as Record<string, unknown> | undefined;
    args = next ? Object.fromEntries(Object.entries(next).filter(([k]) => k !== "type" && k !== "page_size")) : undefined;
  }
  check(new Set(seen).size === seen.length, `${type} ${keyword}: 이어 받은 기간끼리 회의 ${String(seen.length - new Set(seen).size)}건이 겹쳤다`);
  process.stdout.write(`  이어 받기 ${type} "${keyword}": ${String(seen.length)}건\n`);
}

for (const type of TYPES) {
  const before = failures.length;
  await checkType(type);
  process.stdout.write(`${failures.length === before ? "통과" : "실패"}  ${type}\n`);
}
await checkContinuation("소위원회", "해양수산법안심사소위원회");
await checkContinuation("위원회", "조세소위원회");
await checkContinuation("본회의", "인공지능");

process.stdout.write(`\n확인 ${String(checks)}건, 실패 ${String(failures.length)}건\n`);
for (const failure of failures) process.stdout.write(`  - ${failure}\n`);
process.exitCode = failures.length > 0 ? 1 : 0;
