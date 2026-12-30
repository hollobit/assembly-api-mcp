/**
 * 회의 목록의 계약 (v1.1.11)
 *
 * 1.1.10 검토에서 나온 네 가지(같은 회의가 두 번, 이어 받는 기간과 겹침, 검색어가 한쪽 목록에만 적용,
 * 종류에 따라 달라지는 date_to 처리)는 모두 "목록 종류마다 따로 처리"해서 생겼다.
 * 여기서는 사례를 고정하지 않고, 회의 목록이면 종류와 관계없이 지켜야 할 계약을 모든 종류에 돌린다.
 * 새 종류를 RECORD_LIST_APIS에 더하면 이 시험이 그 종류에도 저절로 적용된다.
 *
 * 원자료는 일부러 못되게 만든다: 같은 회의를 두 번 싣고, 조회한 기간 밖의 행을 끼워 준다.
 *   계약 1. 쪽을 끝까지 넘겨 모은 회의는 서로 다르고, 그 수가 total이다 (쪽 크기와 무관)
 *   계약 2. 모든 회의일은 응답이 밝힌 기간(period) 안에 있다
 *   계약 3. next_args로 이어 받은 응답끼리는 회의가 겹치지 않고, 합치면 전체 기간의 결과와 같다
 *   계약 4. 검색어로 좁힌 결과 = 좁히지 않은 결과 중 이름·안건에 검색어가 든 회의
 *   계약 5. date_to만 준 요청은 어느 종류든 거절한다
 */
import { describe, expect, it } from "vitest";
import { API_CODES } from "../../src/api/codes.js";
import { handleMeeting, RECORD_LIST_APIS } from "../../src/tools/lite/session-meeting.js";
import { ageForDate } from "../../src/tools/shared/terms.js";
import { createFakeApi, type Params, type Row } from "./helpers/fake-api.js";

const LIMITS = { defaultPageSize: 20, maxPageSize: 100 } as const;
const SUB_LIST = "VCONFSUBCCONFLIST";
const TEAMS: readonly (readonly [string, string | undefined])[] = [
  ["기획재정위원회", "조세소위원회"], ["행정안전위원회", "법안심사제1소위원회"], ["행정안전위원회", undefined],
  ["농림축산식품해양수산위원회", "해양수산법안심사소위원회"], ["교육위원회", "의학교육소위원회"], ["국회운영위원회", undefined],
];

interface Truth { readonly id: string; readonly day: string; readonly committee: string; readonly sub?: string; readonly agenda: readonly string[] }

/** 2021-01-05부터 23일 간격으로 2025년 말까지 (임기 경계와 여러 해를 지난다) */
const MEETINGS: readonly Truth[] = Array.from({ length: 80 }, (_, i) => {
  const day = new Date(Date.UTC(2021, 0, 5) + i * 23 * 86_400_000).toISOString().slice(0, 10);
  const [committee, sub] = TEAMS[i % TEAMS.length];
  return { id: `M${String(i).padStart(3, "0")}`, day, committee, sub, agenda: [`${String(i)}번 법률안`, i % 4 === 0 ? "조세특례 관련 안건" : "기타 안건"] };
}).filter((m) => m.day <= "2025-12-31");

const eraco = (day: string): string => `제${String(ageForDate(day))}대`;
const has = (value: unknown, needle: unknown): boolean => needle === undefined || String(value ?? "").includes(String(needle));

/** 안건 단위 목록: 접두 일치·대수·안건명·위원회명을 실제 서버처럼 적용하고, 조회 범위 밖의 행 하나를 끼워 준다 */
function agendaUpstream(meetings: readonly Truth[], title: (m: Truth) => string): (params: Params) => readonly Row[] {
  const rows = meetings.flatMap((m) => m.agenda.map((sub): Row => ({
    CONF_ID: m.id, CONF_DATE: m.day, DAE_NUM: String(ageForDate(m.day)), SUB_NAME: sub,
    COMM_NAME: title(m), TITLE: `제1차 ${title(m)} (${m.day})`,
  })));
  const stray: Row = { CONF_ID: "STRAY", CONF_DATE: "2030-01-01", SUB_NAME: "기간 밖 안건", COMM_NAME: "기획재정위원회 조세소위원회", TITLE: "기간 밖" };
  return (p) => [
    ...rows.filter((r) => String(r.CONF_DATE).startsWith(String(p.CONF_DATE ?? "")) && String(r.DAE_NUM) === String(p.DAE_NUM)
      && has(r.SUB_NAME, p.SUB_NAME) && has(r.COMM_NAME, p.COMM_NAME)),
    stray,
  ];
}

/** 회의록 목록: 대수만 거른다. 다섯 건에 한 건은 같은 행을 두 번, 한 건은 회의종류만 다른 행으로 한 번 더 싣는다 */
function recordUpstream(meetings: readonly Truth[]): (params: Params) => readonly Row[] {
  const rows = meetings.flatMap((m, i): Row[] => {
    const row = { CONF_ID: m.id, CONF_DT: m.day, ERACO: eraco(m.day), CONF_KND: "상임위원회 회의록", CMIT_NM: m.committee, SB_CMIT_NM: m.sub ?? "", DOWN_URL: `https://x.kr/${m.id}` };
    return i % 5 === 0 ? [row, row, { ...row, CONF_KND: "소위원회 회의록" }] : [row];
  });
  return (p) => rows.filter((r) => r.ERACO === p.ERACO);
}

const fullName = (m: Truth): string => (m.sub ? `${m.committee} ${m.sub}` : m.committee);
const SUBS = MEETINGS.filter((m) => m.sub);

interface Kind { readonly type: string; readonly truth: readonly Truth[]; readonly stubs: Record<string, (params: Params) => readonly Row[]> }

const KINDS: readonly Kind[] = [
  { type: "본회의", truth: MEETINGS, stubs: { [API_CODES.MEETING_PLENARY]: agendaUpstream(MEETINGS, () => "국회본회의") } },
  { type: "위원회", truth: MEETINGS, stubs: { [API_CODES.MEETING_COMMITTEE]: agendaUpstream(MEETINGS, fullName) } },
  ...Object.entries(RECORD_LIST_APIS).map(([type, code]): Kind => (type === "소위원회"
    // 전용 목록에는 소위원회 회의의 일부(세 건에 한 건)만 실려 있다
    ? { type, truth: SUBS, stubs: { [SUB_LIST]: recordUpstream(SUBS.filter((_, i) => i % 3 === 0)), [API_CODES.MEETING_COMMITTEE]: agendaUpstream(MEETINGS, fullName) } }
    : { type, truth: MEETINGS, stubs: { [code]: recordUpstream(MEETINGS) } })),
];

type Result = Record<string, unknown>;
const ids = (r: Result): string[] => (r.items as Row[]).map((m) => String(m["회의록ID"]));
const days = (r: Result): string[] => (r.items as Row[]).map((m) => String(m["회의일"]).slice(0, 10));
const within = (truth: readonly Truth[], from: string, to: string): string[] => truth.filter((m) => m.day >= from && m.day <= to).map((m) => m.id).sort();

async function call(kind: Kind, args: Record<string, unknown>): Promise<Result> {
  return handleMeeting(createFakeApi(kind.stubs).api, { meeting_type: kind.type, ...args }, LIMITS);
}

/** 쪽을 끝까지 넘겨 한 응답의 모든 회의를 모은다 */
async function allPages(kind: Kind, args: Record<string, unknown>, pageSize: number): Promise<{ first: Result; ids: string[]; days: string[] }> {
  const first = await call(kind, { ...args, page_size: pageSize, page: 1 });
  const pages = [first];
  for (let page = 2; ids(pages[pages.length - 1]).length > 0 && page < 200; page += 1) {
    pages.push(await call(kind, { ...args, page_size: pageSize, page }));
  }
  return { first, ids: pages.flatMap(ids), days: pages.flatMap(days) };
}

/** 응답이 밝힌 실제 조회 기간 ("2021-01-01~2024-12-31" 또는 접두 하나) */
function periodOf(result: Result, fallback: readonly [string, string]): readonly [string, string] {
  const [from, to] = String(result.period ?? "").split("~");
  return from && to ? [from, to] : fallback;
}

const RANGES: readonly (readonly [string, string])[] = [
  ["2024-08-01", "2024-08-31"], ["2024-05-01", "2024-06-30"], ["2023-03-01", "2024-02-29"], ["2022-01-01", "2025-12-31"],
];

describe.each(KINDS)("회의 목록 계약 — $type", (kind) => {
  it.each(RANGES)("계약 1·2: %s~%s — 중복 없이 기간 안의 회의 전부, 쪽 크기와 무관", async (date_from, date_to) => {
    const big = await allPages(kind, { date_from, date_to }, 100);
    const [from, to] = periodOf(big.first, [date_from, date_to]);
    expect(to <= date_to && from >= date_from, `period ${from}~${to}`).toBe(true);
    expect(new Set(big.ids).size, "같은 회의가 두 번 나왔다").toBe(big.ids.length);
    expect(big.first.total).toBe(big.ids.length);
    expect([...big.ids].sort()).toEqual(within(kind.truth, from, to));
    expect(big.days.every((d) => d >= from && d <= to), `기간 밖 회의일: ${big.days.join(",")}`).toBe(true);
    const small = await allPages(kind, { date_from, date_to }, 3);
    expect(small.ids).toEqual(big.ids);
  });

  it("계약 1: 날짜가 하루여도 같은 회의는 한 건이고 2쪽에 다시 나오지 않는다", async () => {
    const target = kind.truth[0];
    const one = await allPages(kind, { date_from: target.day }, 1);
    expect(one.ids).toEqual([target.id]);
    expect(one.first.total).toBe(1);
  });

  it("계약 3: next_period_args를 따라 이어 받으면 겹치지 않고, 합치면 전체 기간과 같다", async () => {
    const seen: string[] = [];
    let args: Record<string, unknown> | undefined = { date_from: "2021-01-01", date_to: "2025-12-31" };
    for (let step = 0; args && step < 10; step += 1) {
      const part = await allPages(kind, args, 100);
      const [from, to] = periodOf(part.first, ["2021-01-01", "2025-12-31"]);
      expect(part.days.every((d) => d >= from && d <= to), `${from}~${to} 밖: ${part.days.join(",")}`).toBe(true);
      seen.push(...part.ids);
      const next = part.first.next_period_args as Record<string, unknown> | undefined;
      if (next) expect(String(next.date_from) > to, "다음 기간이 이번 기간과 겹친다").toBe(true);
      args = next ? Object.fromEntries(Object.entries(next).filter(([k]) => k !== "type" && k !== "meeting_type")) : undefined;
    }
    expect(new Set(seen).size, "이어 받은 기간끼리 회의가 겹쳤다").toBe(seen.length);
    expect([...seen].sort()).toEqual(within(kind.truth, "2021-01-01", "2025-12-31"));
  });

  it.each(["조세소위원회", "행정안전위원회", "해양수산법안심사소위원회", "조세특례", "없는검색어"])("계약 4: 검색어 %s — 좁힌 결과는 넓힌 결과에서 검색어가 든 회의와 같다", async (keyword) => {
    const range = { date_from: "2024-01-01", date_to: "2024-12-31" };
    const wide = await allPages(kind, range, 100);
    const narrow = await allPages(kind, { ...range, keyword }, 100);
    const inWide = new Set(wide.ids);
    expect(narrow.ids.every((id) => inWide.has(id)), "넓힌 결과에 없는 회의").toBe(true);
    // 회의록 목록은 안건이 없으므로 이름만, 안건 단위 목록은 이름과 안건을 함께 본다 (본회의는 이름이 모두 같아 안건만)
    const agendaBased = kind.type === "본회의" || kind.type === "위원회" || kind.type === "소위원회";
    const expected = kind.truth
      .filter((m) => inWide.has(m.id))
      .filter((m) => (kind.type !== "본회의" && fullName(m).includes(keyword)) || (agendaBased && m.agenda.some((a) => a.includes(keyword))))
      .map((m) => m.id).sort();
    expect([...narrow.ids].sort()).toEqual(expected);
  });

  it("계약 4: 위원회 조건으로 좁혀도 같다 (이름에 든 회의만, 빠짐없이)", async () => {
    const range = { date_from: "2023-01-01", date_to: "2023-12-31" };
    if (kind.type === "본회의") return; // 본회의에는 위원회 조건이 없다
    const narrow = await allPages(kind, { ...range, committee: "행정안전위원회" }, 100);
    expect([...narrow.ids].sort()).toEqual(
      kind.truth.filter((m) => m.day >= range.date_from && m.day <= range.date_to && m.committee === "행정안전위원회").map((m) => m.id).sort());
  });

  it("계약 5: date_to만 주면 거절하고 상위 API를 부르지 않는다", async () => {
    const fake = createFakeApi(kind.stubs);
    await expect(handleMeeting(fake.api, { meeting_type: kind.type, date_to: "2025-11-20" }, LIMITS))
      .rejects.toMatchObject({ kind: "INVALID_PARAM" });
    expect(fake.calls).toEqual([]);
  });
});

describe("1.1.10 검토의 사례 (계약에서 따라 나오는 것을 한 번 더 확인)", () => {
  const sub = KINDS.find((k) => k.type === "소위원회") as Kind;

  it("전용 목록이 같은 회의를 세 번 실어도 회의 1건·공통 1건이고, 원자료 행 수는 따로 적는다", async () => {
    const target = SUBS[0];
    const result = await call(sub, { date_from: target.day, committee: target.committee });
    expect(result.total).toBe(1);
    expect(result.sources).toEqual({ dedicated_rows: 3, dedicated: 1, general: 1, overlap: 1 });
    expect((result.items as Row[])[0]).toMatchObject({ 회의록ID: target.id, 회의종류: "상임위원회 회의록, 소위원회 회의록", 안건수: 2 });
    expect(ids(await call(sub, { date_from: target.day, committee: target.committee, page_size: 1, page: 2 }))).toEqual([]);
  });

  it("5년을 요청해 4년만 조회했으면, 전용 목록의 5년째 회의를 이번 응답에 섞지 않는다", async () => {
    const result = await call(sub, { date_from: "2021-01-01", date_to: "2025-12-31", keyword: "해양수산법안심사소위원회", page_size: 100 });
    expect(result.period).toBe("2021-01-01~2024-12-31");
    expect(days(result).filter((d) => d > "2024-12-31")).toEqual([]);
    const manual = await call(sub, { date_from: "2021-01-01", date_to: "2024-12-31", keyword: "해양수산법안심사소위원회", page_size: 100 });
    expect(ids(result)).toEqual(ids(manual));
  });

  it("검색어가 회의명에 맞았는지 안건에 맞았는지 항목에 적는다", async () => {
    const result = await call(KINDS[1], { date_from: "2021-01-01", date_to: "2021-03-31", keyword: "조세", page_size: 100 });
    const matched = Object.fromEntries((result.items as Row[]).map((m) => [m["회의록ID"], m["검색어일치"]]));
    expect(matched).toMatchObject({ M000: ["회의명", "안건"] });
    expect(Object.values(matched).every((v) => Array.isArray(v) && v.length > 0)).toBe(true);
  });

  it("날짜 없는 소위원회 조회도 같은 회의를 한 건으로 싣고, 전용 목록만 봤다고 밝힌다", async () => {
    const result = await call(sub, { age: 22, page_size: 100 });
    expect(new Set(ids(result)).size).toBe(ids(result).length);
    expect(result.total).toBe(ids(result).length);
    expect((result.sources as Record<string, number>).dedicated_rows).toBeGreaterThan(Number(result.total));
    expect(String(result.notice)).toContain("전용 목록");
  });
});
