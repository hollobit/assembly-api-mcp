/**
 * 회의 목록의 계약 2 (v1.1.12)
 *
 * 1.1.11 검토의 세 가지는 "같은 것을 달리 다뤄서" 생겼다:
 *   - 같은 2025년인데 "2025"는 5,000행에서 끊기고 "2025"~"2025"는 다 받았다 (표기에 따라 다른 길)
 *   - 회의와 무관한 보고서·설명이 회의 목록에 붙었다 (본 결과와 다른 조건으로 조회)
 *   - 안건수가 검색어에 맞은 수일 때도, 회의 전체 수일 때도 있었다 (한 이름에 두 뜻)
 * 사례를 고정하지 않고, 어느 회의 종류에서든 지켜야 할 계약으로 적는다.
 *   계약 6. 같은 달력 기간은 어떻게 적든(연, 연~연, 날짜~날짜, 달마다 따로) 같은 회의 집합이다
 *   계약 7. 한 번에 다 받지 못하면 받은 기간과 이어 받을 인자를 주고, 따라가면 같은 집합이 된다
 *   계약 8. 목록에 붙는 부가 자료는 그 쪽에 실린 회의와 이어진다 (서버가 조건을 무시해도)
 *   계약 9. 일치안건수 ≤ 전체안건수이고, 검색어가 없으면 일치안건수는 없다
 */
import { describe, expect, it } from "vitest";
import { API_CODES } from "../../src/api/codes.js";
import { collectByPrefix } from "../../src/tools/lite/meeting-collect.js";
import { handleMeeting, RECORD_LIST_APIS } from "../../src/tools/lite/session-meeting.js";
import { ageForDate } from "../../src/tools/shared/terms.js";
import { createFakeApi, type Params, type Row } from "./helpers/fake-api.js";

const LIMITS = { defaultPageSize: 20, maxPageSize: 100 } as const;
type Result = Record<string, unknown>;
const itemsOf = (r: Result): Row[] => r.items as Row[];
const idsOf = (r: Result): string[] => itemsOf(r).map((m) => String(m["회의록ID"]));

interface Truth { readonly id: string; readonly day: string; readonly committee: string; readonly sub: string; readonly agenda: readonly string[] }

/** 2024~2026년에 9일 간격. 회의마다 안건 수가 달라 한 해의 안건 행이 연 접두 상한(5,000)을 넘는다 */
const MEETINGS: readonly Truth[] = Array.from({ length: 120 }, (_, i) => {
  const day = new Date(Date.UTC(2024, 0, 3) + i * 9 * 86_400_000).toISOString().slice(0, 10);
  const committee = ["정무위원회", "국회운영위원회", "과학기술정보방송통신위원회"][i % 3];
  const sub = ["법안심사제1소위원회", "정보통신방송법안심사소위원회"][i % 2];
  const agenda = Array.from({ length: 150 + (i % 7) * 10 }, (_, n) => (n % 5 === 0 ? `정보통신망법 일부개정법률안 ${String(n)}` : `기타 법률안 ${String(n)}`));
  return { id: `M${String(i).padStart(3, "0")}`, day, committee, sub, agenda };
});
const within = (from: string, to: string): string[] => MEETINGS.filter((m) => m.day >= from && m.day <= to).map((m) => m.id).sort();
const has = (value: unknown, needle: unknown): boolean => needle === undefined || String(value ?? "").includes(String(needle));

/** 실제 서버처럼 쪽을 나눠 주고 전체 건수를 알린다 */
function paged(rows: readonly Row[], p: Params): { totalCount: number; rows: readonly Row[] } {
  const size = Number(p.pSize ?? 100);
  const start = (Number(p.pIndex ?? 1) - 1) * size;
  return { totalCount: rows.length, rows: rows.slice(start, start + size) };
}

const AGENDA_ROWS: readonly Row[] = MEETINGS.flatMap((m) => m.agenda.map((name): Row => ({
  CONF_ID: m.id, CONF_DATE: m.day, DAE_NUM: String(ageForDate(m.day)), SUB_NAME: name,
  COMM_NAME: `${m.committee} ${m.sub}`, TITLE: `제1차 ${m.committee} ${m.sub}`,
})));
const agendaStub = (p: Params) => paged(AGENDA_ROWS.filter((r) => String(r.CONF_DATE).startsWith(String(p.CONF_DATE ?? ""))
  && String(r.DAE_NUM) === String(p.DAE_NUM) && has(r.SUB_NAME, p.SUB_NAME) && has(r.COMM_NAME, p.COMM_NAME)), p);
const RECORD_ROWS: readonly Row[] = MEETINGS.map((m) => ({
  CONF_ID: m.id, CONF_DT: m.day, ERACO: `제${String(ageForDate(m.day))}대`, CONF_KND: "회의록", CMIT_NM: m.committee, SB_CMIT_NM: m.sub, DOWN_URL: `https://x.kr/${m.id}`,
}));
const recordStub = (p: Params) => paged(RECORD_ROWS.filter((r) => r.ERACO === p.ERACO), p);

/** 부가 자료 API는 조건을 모두 무시하고 전부 준다고 본다 (실제로 AUDITREPORTRESULT는 CMIT_NM을 무시한다) */
const YEARS = ["2023", "2024", "2025", "2026"];
const COMMITTEES = ["정무위원회", "국회운영위원회", "과학기술정보방송통신위원회", "행정안전위원회"];
const AUDIT_REPORTS: readonly Row[] = YEARS.flatMap((y) => COMMITTEES.filter((c) => !(y === "2024" && c === "국회운영위원회"))
  .map((c) => ({ RPT_YR: y, CMIT_NM: c, RPT_TTL: `${y}년도 국정감사 결과보고서` })));
const EXPLANATIONS: readonly Row[] = [...MEETINGS.filter((_, i) => i % 4 === 0).map((m) => ({ CONF_ID: m.id, FILE_CN: "[제안설명서]" })), { CONF_ID: "OTHER", FILE_CN: "[다른 회의]" }];
const INVESTIGATIONS: readonly Row[] = [{ ERACO: "제22대", BILL_NM: "국정조사 결과보고서" }, { ERACO: "제20대", BILL_NM: "옛 결과보고서" }];
const EXTRA = {
  AUDITREPORTRESULT: (p: Params) => paged(AUDIT_REPORTS, p),
  VCONFATTEXPLANLIST: (p: Params) => paged(EXPLANATIONS, p),
  INVESTREPORTRESULT: (p: Params) => paged(INVESTIGATIONS, p),
};

interface Kind { readonly type: string; readonly stubs: Record<string, (p: Params) => { totalCount: number; rows: readonly Row[] }> }
const KINDS: readonly Kind[] = [
  { type: "본회의", stubs: { [API_CODES.MEETING_PLENARY]: agendaStub } },
  { type: "위원회", stubs: { [API_CODES.MEETING_COMMITTEE]: agendaStub } },
  ...Object.entries(RECORD_LIST_APIS).map(([type, code]): Kind => ({
    type, stubs: { [code]: recordStub, [API_CODES.MEETING_COMMITTEE]: agendaStub, ...EXTRA },
  })),
];
const AGENDA_KINDS = KINDS.filter((k) => ["본회의", "위원회", "소위원회"].includes(k.type));

async function call(kind: Kind, args: Record<string, unknown>): Promise<Result> {
  return handleMeeting(createFakeApi(kind.stubs).api, { meeting_type: kind.type, ...args }, LIMITS);
}

/** 쪽과 next_period_args를 끝까지 따라가 모은다 */
async function everything(kind: Kind, args: Record<string, unknown>): Promise<{ ids: string[]; steps: number }> {
  const ids: string[] = [];
  let next: Record<string, unknown> | undefined = args;
  let steps = 0;
  for (; next && steps < 20; steps += 1) {
    let first: Result | undefined;
    for (let page = 1; page < 50; page += 1) {
      const result = await call(kind, { ...next, page_size: 100, page });
      first ??= result;
      if (idsOf(result).length === 0) break;
      ids.push(...idsOf(result));
    }
    const more = first?.next_period_args as Record<string, unknown> | undefined;
    next = more ? Object.fromEntries(Object.entries(more).filter(([k]) => !["type", "meeting_type", "page_size"].includes(k))) : undefined;
  }
  return { ids, steps };
}

describe.each(KINDS)("계약 6 — $type: 같은 기간은 어떻게 적든 같은 집합", (kind) => {
  it.each(["2024", "2025"])("%s년: 연, 연~연, 날짜~날짜, 달마다 따로", async (year) => {
    const expected = within(`${year}-01-01`, `${year}-12-31`);
    const alone = await everything(kind, { date_from: year });
    const both = await everything(kind, { date_from: year, date_to: year });
    const days = await everything(kind, { date_from: `${year}-01-01`, date_to: `${year}-12-31` });
    const months: string[] = [];
    for (let m = 1; m <= 12; m += 1) months.push(...(await everything(kind, { date_from: `${year}-${String(m).padStart(2, "0")}` })).ids);
    for (const got of [alone.ids, both.ids, days.ids, months]) {
      expect(new Set(got).size, "같은 회의가 두 번").toBe(got.length);
      expect([...got].sort()).toEqual(expected);
    }
  });

  it("첫 응답의 상태와 기간도 표기에 따라 달라지지 않는다", async () => {
    // collection(수집 시각·캐시 여부)은 요청이 같아도 달라진다
    const strip = (r: Result): Result => ({ ...r, next_period_args: undefined, collection: undefined });
    expect(strip(await call(kind, { date_from: "2025", page_size: 50 }))).toEqual(strip(await call(kind, { date_from: "2025", date_to: "2025", page_size: 50 })));
  });
});

describe.each(AGENDA_KINDS)("계약 7 — $type: 다 받지 못한 기간은 이어 받는다", (kind) => {
  it("여러 해를 요청하면 next_period_args를 따라가 전체와 같은 집합을 얻는다", async () => {
    const got = await everything(kind, { date_from: "2024-01-01", date_to: "2026-12-31" });
    expect(new Set(got.ids).size).toBe(got.ids.length);
    expect([...got.ids].sort()).toEqual(within("2024-01-01", "2026-12-31"));
  });
});

describe("계약 7 — 행 예산", () => {
  const rows: readonly Row[] = Array.from({ length: 36 }, (_, i) => ({ CONF_DATE: `2025-${String((i % 12) + 1).padStart(2, "0")}-10`, CONF_ID: `R${String(i)}` }));
  const options = (budget: number, calls: Params[]) => ({
    api: createFakeApi({ X: (p: Params) => { calls.push(p); return paged(rows.filter((r) => String(r.CONF_DATE).startsWith(String(p.CONF_DATE))), p); } }).api,
    apiCode: "X",
    prefixes: Array.from({ length: 12 }, (_, i) => `2025-${String(i + 1).padStart(2, "0")}`),
    range: { from: "2025-01-01", to: "2025-12-31" },
    queriesFor: (prefix: string) => [prefix],
    paramsOf: (prefix: string) => ({ CONF_DATE: prefix }),
    budget,
  });

  it("예산 안에 드는 앞 구간만 받고, 받지 않은 첫날을 돌려준다", async () => {
    const result = await collectByPrefix(options(10, []));
    expect(result.collected.map((c) => c.query)).toEqual(["2025-01", "2025-02", "2025-03"]);
    expect(result.resumeFrom).toBe("2025-04-01");
  });

  it("첫 구간이 예산을 넘어도 첫 구간은 받는다 (빈 응답으로 끝나지 않는다)", async () => {
    const result = await collectByPrefix(options(1, []));
    expect(result.collected.map((c) => c.query)).toEqual(["2025-01"]);
    expect(result.resumeFrom).toBe("2025-02-01");
  });

  it("예산이 넉넉하면 전부 받고 이어 받을 날짜가 없다", async () => {
    const result = await collectByPrefix(options(1000, []));
    expect(result.collected).toHaveLength(12);
    expect(result.resumeFrom).toBeUndefined();
  });

  it("일부만 주는 상위 API(체험 모드)는 더 잘게 나누지 않는다", async () => {
    const calls: Params[] = [];
    const api = createFakeApi({ X: (p: Params) => { calls.push(p); return { totalCount: 22_792, rows: rows.slice(0, 5) }; } }).api;
    const result = await collectByPrefix({ ...options(40_000, []), api, prefixes: ["2025"] });
    expect(calls.map((p) => p.CONF_DATE)).toEqual(["2025"]);
    expect(result.collected[0].result).toMatchObject({ complete: false, totalCount: 22_792 });
  });
});

describe.each(KINDS.filter((k) => !AGENDA_KINDS.includes(k)))("계약 8 — $type: 부가 자료는 이 쪽의 회의와 이어진다", (kind) => {
  it.each([{ date_from: "2024" }, { date_from: "2025-03", date_to: "2025-09" }, { date_from: "2024", committee: "국회운영위원회" }, {}])("%j", async (args) => {
    const result = await call(kind, { ...args, include_explanations: true, page_size: 7 });
    const items = itemsOf(result);
    const pairs = new Set(items.map((m) => `${String(m["회의일"]).slice(0, 4)}|${String(m["위원회"])}`));
    const confIds = new Set(items.map((m) => String(m["회의록ID"])));
    for (const report of (result.audit_reports ?? []) as Row[]) expect(pairs.has(`${String(report.RPT_YR)}|${String(report.CMIT_NM)}`), JSON.stringify(report)).toBe(true);
    for (const row of (result.explanations ?? []) as Row[]) expect(confIds.has(String(row.CONF_ID)), JSON.stringify(row)).toBe(true);
    for (const row of (result.investigation_reports ?? []) as Row[]) expect(row.ERACO).toBe("제22대");
    if (items.length > 0) {
      expect(result.explanations).toEqual(EXPLANATIONS.filter((e) => confIds.has(String(e.CONF_ID))));
      expect(result.related_scope).toHaveProperty("explanations");
    }
    if (kind.type === "국정감사" && items.length > 0) {
      expect(result.audit_reports).toEqual(AUDIT_REPORTS.filter((r) => pairs.has(`${String(r.RPT_YR)}|${String(r.CMIT_NM)}`)));
    }
  });

  it("이어지는 자료가 없으면 빈 배열이고, 다른 해·다른 회의의 자료를 대신 붙이지 않는다", async () => {
    const result = await call(kind, { date_from: "2024", committee: "국회운영위원회", include_explanations: true, page_size: 1 });
    if (kind.type === "국정감사") expect(result.audit_reports).toEqual([]);
    expect(result.explanations).toEqual(EXPLANATIONS.filter((e) => e.CONF_ID === idsOf(result)[0]));
  });
});

describe.each(AGENDA_KINDS)("계약 9 — $type: 일치안건수와 전체안건수", (kind) => {
  const range = { date_from: "2025-11-01", date_to: "2025-11-30", page_size: 100 };
  const truth = new Map(MEETINGS.map((m) => [m.id, m]));

  it("검색어가 없으면 전체안건수만 있고 안건수와 같다", async () => {
    for (const m of itemsOf(await call(kind, range))) {
      expect(m).not.toHaveProperty("일치안건수");
      expect(m["전체안건수"]).toBe(truth.get(String(m["회의록ID"]))?.agenda.length);
      expect(m["안건수"]).toBe(m["전체안건수"]);
    }
  });

  it.each(["정보통신", "정보통신망법", "법안심사제1소위원회", "기타 법률안 3"])("검색어 %s: 일치안건수는 맞은 안건, 전체안건수는 회의 전부(모르면 null)", async (keyword) => {
    const items = itemsOf(await call(kind, { ...range, keyword }));
    for (const m of items) {
      const meeting = truth.get(String(m["회의록ID"])) as Truth;
      expect(m).not.toHaveProperty("안건수");
      expect(m["일치안건수"]).toBe(meeting.agenda.filter((a) => a.includes(keyword)).length);
      expect([null, meeting.agenda.length]).toContain(m["전체안건수"]);
      if (m["전체안건수"] !== null) expect(Number(m["일치안건수"])).toBeLessThanOrEqual(Number(m["전체안건수"]));
      // 회의명으로 찾은 회의는 안건을 다 받았으므로 전체안건수를 안다
      const byName = kind.type !== "본회의" && `${meeting.committee} ${meeting.sub}`.includes(keyword);
      expect(m["전체안건수"] !== null).toBe(byName);
    }
    if (items.some((m) => m["전체안건수"] === null)) expect(String((await call(kind, { ...range, keyword })).notice)).toContain("전체안건수가 null");
  });
});
