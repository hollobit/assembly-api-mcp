/**
 * 회의 목록의 계약 3 (v1.1.13)
 *
 * 1.1.12 검토의 세 가지는 "요청마다 달라야 할 것이 요청과 무관하게 정해져서" 생겼다:
 *   - 종료일이 다른 요청이 앞선 요청의 기간 안내를 그대로 받았다 (재사용한 결과에 요청별 값이 섞임)
 *   - 다음 쪽이 남았는데 next_args가 다음 기간을 가리켰다 (한 이름에 두 단계)
 *   - include_explanations가 회의 종류에 따라 말없이 무시됐다 (종류마다 따로 붙임)
 * 사례를 고정하지 않고 계약으로 적는다. 이 시험은 실제 캐시를 켜고 돈다
 * (캐시 없는 대역으로만 시험하면 재사용이 만드는 차이는 영영 보이지 않는다).
 *   계약 10. 응답은 그 요청만으로 정해진다: 앞에 어떤 요청이 있었든 처음 받은 응답과 같다
 *   계약 11. next_args만 반복해 따라가면 요청한 기간의 회의를 빠짐없이 한 번씩 받는다
 *   계약 12. 회의록ID가 있는 조회는 종류와 관계없이 include_explanations를 같은 필드로 돌려준다
 */
import { describe, expect, it } from "vitest";
import { createCache } from "../../src/api/cache.js";
import { type ApiClient } from "../../src/api/client.js";
import { API_CODES } from "../../src/api/codes.js";
import { handleMeeting, RECORD_LIST_APIS } from "../../src/tools/lite/session-meeting.js";
import { finalize } from "../../src/tools/shared/register.js";
import { withNextStep } from "../../src/tools/shared/next-step.js";
import { ageForDate } from "../../src/tools/shared/terms.js";
import { createFakeApi, type FakeApi, type Params, type Row } from "./helpers/fake-api.js";
import { testConfig } from "./helpers/upstream.js";

const LIMITS = { defaultPageSize: 20, maxPageSize: 100 } as const;
type Result = Record<string, unknown>;
type Args = Record<string, unknown>;

interface Truth { readonly id: string; readonly day: string; readonly committee: string; readonly sub: string }

/** 2021~2026년에 17일 간격 (여섯 해에 걸쳐, 한 번에 보는 4개 연도를 넘는다) */
const MEETINGS: readonly Truth[] = Array.from({ length: 128 }, (_, i) => ({
  id: `M${String(i).padStart(3, "0")}`,
  day: new Date(Date.UTC(2021, 0, 5) + i * 17 * 86_400_000).toISOString().slice(0, 10),
  committee: ["농림축산식품해양수산위원회", "기획재정위원회"][i % 2],
  sub: ["해양수산법안심사소위원회", "조세소위원회"][i % 2],
}));
const within = (from: string, to: string, keep: (m: Truth) => boolean = () => true): string[] =>
  MEETINGS.filter((m) => m.day >= from && m.day <= to && keep(m)).map((m) => m.id).sort();
const has = (value: unknown, needle: unknown): boolean => needle === undefined || String(value ?? "").includes(String(needle));

function paged(rows: readonly Row[], p: Params): { totalCount: number; rows: readonly Row[] } {
  const size = Number(p.pSize ?? 100);
  const start = (Number(p.pIndex ?? 1) - 1) * size;
  return { totalCount: rows.length, rows: rows.slice(start, start + size) };
}

const AGENDA_ROWS: readonly Row[] = MEETINGS.flatMap((m) => ["법률안 가", "법률안 나", "법률안 다"].map((name): Row => ({
  CONF_ID: m.id, CONF_DATE: m.day, DAE_NUM: String(ageForDate(m.day)), SUB_NAME: name,
  COMM_NAME: `${m.committee} ${m.sub}`, TITLE: `제1차 ${m.committee} ${m.sub}`,
})));
const agendaStub = (p: Params) => paged(AGENDA_ROWS.filter((r) => String(r.CONF_DATE).startsWith(String(p.CONF_DATE ?? ""))
  && String(r.DAE_NUM) === String(p.DAE_NUM) && has(r.SUB_NAME, p.SUB_NAME) && has(r.COMM_NAME, p.COMM_NAME)), p);
const RECORD_ROWS: readonly Row[] = MEETINGS.map((m) => ({
  CONF_ID: m.id, CONF_DT: m.day, ERACO: `제${String(ageForDate(m.day))}대`, CONF_KND: "회의록", CMIT_NM: m.committee, SB_CMIT_NM: m.sub,
}));
const recordStub = (p: Params) => paged(RECORD_ROWS.filter((r) => r.ERACO === p.ERACO), p);
/** 설명 목록은 조건을 무시하고 전부 준다고 본다 (받은 뒤에 거르는지 본다). 넷에 한 회의만 설명이 있다 */
const EXPLAINED = new Set(MEETINGS.filter((_, i) => i % 4 === 0).map((m) => m.id));
const EXPLANATIONS: readonly Row[] = [...[...EXPLAINED].map((id) => ({ CONF_ID: id, FILE_CN: "[제안설명서]" })), { CONF_ID: "OTHER", FILE_CN: "[다른 회의]" }];

const STUBS = {
  [API_CODES.MEETING_PLENARY]: agendaStub,
  [API_CODES.MEETING_COMMITTEE]: agendaStub,
  ...Object.fromEntries(Object.values(RECORD_LIST_APIS).map((code) => [code, recordStub])),
  VCONFATTEXPLANLIST: (p: Params) => paged(EXPLANATIONS, p),
  VCONFDETAIL: (p: Params) => RECORD_ROWS.filter((r) => r.CONF_ID === p.CONF_ID),
};
const AGENDA_TYPES = ["본회의", "위원회", "소위원회"] as const;
const LIST_TYPES = [...AGENDA_TYPES, ...Object.keys(RECORD_LIST_APIS).filter((t) => t !== "소위원회")];

/** 실제 서버처럼 캐시를 가진 API. 여러 요청이 하나를 함께 쓴다 */
function server(): FakeApi {
  const fake = createFakeApi(STUBS);
  const cache = createCache({ enabled: true, ttlStatic: 3600, ttlDynamic: 3600 });
  return { ...fake, api: { ...fake.api, cache, keyless: false } as unknown as ApiClient };
}

/** 도구가 답하는 그대로: 핸들러 결과에 봉투와 다음 단계까지 붙인다 */
async function ask(api: ApiClient, args: Args): Promise<Result> {
  const full = { type: "meeting", ...args };
  const body = await handleMeeting(api, full as Parameters<typeof handleMeeting>[1], LIMITS);
  const done = finalize({ name: "assembly_session", title: "", description: "", paged: true }, testConfig(), full,
    { content: [{ type: "text", text: JSON.stringify({ mode: "meeting", ...body }) }] });
  // collection은 이 응답을 어떻게 얻었는지(캐시 여부·수집 시각)라, 요청이 같아도 달라지는 유일한 필드다
  // snapshot(다음 쪽이 같은 목록을 쓰게 하는 표시)도 수집 시각이라 같이 뺀다. 이 계약은 그것 없이도 성립해야 한다
  const { collection: _collection, ...result } = JSON.parse(done.content[0].text) as Result;
  const plain = (step: unknown): unknown => {
    if (!step || typeof step !== "object") return step;
    const { snapshot: _snapshot, ...rest } = step as Record<string, unknown>;
    return rest;
  };
  return {
    ...result,
    ...(result.next_page_args ? { next_page_args: plain(result.next_page_args) } : {}),
    ...(result.next_args ? { next_args: plain(result.next_args) } : {}),
  };
}
const idsOf = (r: Result): string[] => (r.items as Row[]).map((m) => String(m["회의록ID"]));

describe.each(AGENDA_TYPES)("계약 10 — %s: 응답은 그 요청만으로 정해진다", (type) => {
  const base = { meeting_type: type, date_from: "2021-01-01", page_size: 50 };
  const until = (year: number): Args => ({ ...base, date_to: `${String(year)}-12-31` });

  it.each([[2024, 2025], [2025, 2024], [2025, 2026], [2026, 2024], [2025, 2025]])("종료 연도 %i → %i", async (first, second) => {
    const shared = server();
    await ask(shared.api, until(first));
    const warm = await ask(shared.api, until(second));
    expect(warm).toEqual(await ask(server().api, until(second)));
    const period = warm.next_period_args as Args | undefined;
    // 2021년부터 4개 연도(2024년 말)까지 한 번에 본다. 그 뒤가 남았을 때만 다음 기간이 있고, 끝은 요청한 종료일이다
    expect(period?.date_to).toBe(second > 2024 ? `${String(second)}-12-31` : undefined);
    expect(period?.date_from).toBe(second > 2024 ? "2025-01-01" : undefined);
  });

  it("앞의 기간이 같은 요청은 수집 결과를 함께 쓴다 (안내만 다시 만든다)", async () => {
    const shared = server();
    await ask(shared.api, until(2024));
    const before = shared.calls.length;
    await ask(shared.api, until(2026));
    await ask(shared.api, { ...until(2025), page: 2, page_size: 10 });
    const agendaCalls = shared.calls.slice(before).filter((c) => c.code === API_CODES.MEETING_PLENARY || c.code === API_CODES.MEETING_COMMITTEE);
    expect(agendaCalls).toHaveLength(0);
  });

  it("조건·쪽·기간을 바꿔 가며 어떤 순서로 불러도 처음 받은 응답과 같다", async () => {
    const variants: readonly Args[] = [
      until(2024), until(2025), until(2026), { ...until(2025), page: 2, page_size: 10 }, { ...until(2026), page_size: 10 },
      { ...until(2025), keyword: "조세소위원회" }, { ...until(2024), keyword: "조세소위원회" }, { ...until(2026), committee: "기획재정위원회" },
      { ...base, date_from: "2025" }, { ...base, date_from: "2025", date_to: "2026" }, { ...base, date_from: "2021", date_to: "2021-06" },
    ];
    const cold = await Promise.all(variants.map((v) => ask(server().api, v)));
    const shared = server();
    for (const order of [variants.map((_, i) => i), variants.map((_, i) => variants.length - 1 - i)]) {
      for (const i of order) expect(await ask(shared.api, variants[i]), JSON.stringify(variants[i])).toEqual(cold[i]);
    }
  });
});

/** next_args만 따라간다. 다른 값은 보지 않는다 */
async function followNextArgs(api: ApiClient, start: Args): Promise<{ ids: string[]; steps: number; last: Result }> {
  const ids: string[] = [];
  let args: Args | undefined = start;
  let last: Result = {};
  let steps = 0;
  for (; args && steps < 200; steps += 1) {
    last = await ask(api, args);
    ids.push(...idsOf(last));
    args = last.next_args as Args | undefined;
  }
  return { ids, steps, last };
}

describe.each(LIST_TYPES)("계약 11 — %s: next_args는 지금 실행할 한 단계다", (type) => {
  it.each([10, 7, 100])("쪽 크기 %i: next_args만 따라가면 전체를 한 번씩 받는다", async (pageSize) => {
    const got = await followNextArgs(server().api, { meeting_type: type, date_from: "2021-02-01", date_to: "2025-12-31", page_size: pageSize });
    expect(new Set(got.ids).size, "같은 회의가 두 번").toBe(got.ids.length);
    expect([...got.ids].sort()).toEqual(within("2021-02-01", "2025-12-31"));
    expect(got.last.next_args).toBeUndefined();
  });

  it("다음 쪽이 남았으면 next_args는 같은 기간의 다음 쪽이다", async () => {
    // 본회의는 회의명으로 찾지 않으므로 검색어 없이 본다
    const named = type !== "본회의";
    const args = { meeting_type: type, ...(named ? { keyword: "해양수산법안심사소위원회" } : {}), date_from: "2021-02-01", date_to: "2025-12-31", page_size: 10 };
    const first = await ask(server().api, args);
    expect(Number(first.total)).toBeGreaterThan(10);
    expect(first.next_page_args).toEqual({ type: "meeting", ...args, page: 2 });
    expect(first.next_args).toEqual(first.next_page_args);
    const all = await followNextArgs(server().api, args);
    expect([...all.ids].sort()).toEqual(within("2021-02-01", "2025-12-31", (m) => !named || m.sub === "해양수산법안심사소위원회"));
  });
});

describe("계약 11 — 다음 단계는 문장형 안내와 같은 곳을 가리킨다", () => {
  const args = { type: "meeting", keyword: "가", page: 3, page_size: 50 };

  it("다음 쪽 안내가 있으면 next_page_args와 next_args가 그 쪽이다", () => {
    const out = withNextStep({ status: "OK", next: ["회의록 상세: …", "다음 페이지: page=4, page_size=50"], next_period_args: { date_from: "2025-01-01" } }, args);
    expect(out.next_page_args).toEqual({ ...args, page: 4 });
    expect(out.next_args).toEqual(out.next_page_args);
    // 다음 기간은 이번에 쓴 인자를 그대로 옮기고 1쪽부터다
    expect(out.next_period_args).toEqual({ type: "meeting", keyword: "가", page_size: 50, date_from: "2025-01-01" });
  });

  it("응답이 길어 줄인 쪽은 줄어든 크기에 맞는 위치를 가리킨다", () => {
    const cut = withNextStep({ status: "TRUNCATED", next: ["다음 페이지: page_size=25, page=6"] }, args);
    expect(cut.next_args).toEqual({ ...args, page: 6, page_size: 25 });
  });

  it("다음 쪽이 없으면 다음 기간이고, 그것도 없으면 도구가 준 다음 단계에 쓴 인자를 채운다", () => {
    expect(withNextStep({ status: "OK", next_period_args: { date_from: "2025-01-01" } }, args).next_args)
      .toEqual({ type: "meeting", keyword: "가", page_size: 50, date_from: "2025-01-01" });
    const detail = { type: "meeting", conf_id: "N1", age: 21, include_explanations: true, page_size: 20 };
    expect(withNextStep({ status: "OK", next_args: { type: "meeting", conf_id: "N1", page: 2, page_size: 20 } }, detail).next_args)
      .toEqual({ ...detail, page: 2 });
    const none = { status: "OK" };
    expect(withNextStep(none, args)).toBe(none);
  });

  it("쓰이지 않은 인자(ignored_filters)는 다음 단계로 옮기지 않는다", () => {
    const out = withNextStep({ status: "OK", ignored_filters: ["committee"], next: ["다음 페이지: page=2"], next_period_args: { date_from: "2025-01-01" } },
      { type: "meeting", meeting_type: "본회의", committee: "법제사법위원회", include_explanations: true });
    expect(out.next_page_args).toEqual({ type: "meeting", meeting_type: "본회의", include_explanations: true, page: 2 });
    expect(out.next_period_args).toEqual({ type: "meeting", meeting_type: "본회의", include_explanations: true, date_from: "2025-01-01" });
  });
});

describe.each(LIST_TYPES)("계약 12 — %s: include_explanations는 종류와 관계없이 같은 필드로 온다", (type) => {
  it("이 쪽에 실린 회의의 설명만 붙고, 옵션이 무시되지 않는다", async () => {
    const result = await ask(server().api, { meeting_type: type, date_from: "2024", page_size: 10, include_explanations: true });
    const shown = new Set(idsOf(result));
    expect(shown.size).toBeGreaterThan(0);
    const rows = result.explanations as Row[];
    expect(rows.map((r) => String(r.CONF_ID)).sort()).toEqual([...shown].filter((id) => EXPLAINED.has(id)).sort());
    expect(result.related_scope).toHaveProperty("explanations");
    expect(result.ignored_filters ?? []).not.toContain("include_explanations");
  });

  it("옵션을 주지 않으면 붙이지 않는다", async () => {
    const result = await ask(server().api, { meeting_type: type, date_from: "2024", page_size: 10 });
    expect(result).not.toHaveProperty("explanations");
  });
});

describe("계약 12 — 회의 상세", () => {
  it.each([[MEETINGS[0].id, 1], [MEETINGS[1].id, 0]])("회의 %s: 그 회의의 설명 %i건", async (confId, count) => {
    const result = await ask(server().api, { conf_id: confId, include_explanations: true });
    expect((result.explanations as Row[]).map((r) => r.CONF_ID)).toEqual(Array.from({ length: count }, () => confId));
    expect(result.ignored_filters ?? []).not.toContain("include_explanations");
  });
});
