/**
 * 회의 목록의 계약 4 (v1.1.14)
 *
 * 1.1.13 검토의 세 가지는 "응답을 다 만든 뒤에 바뀐 것을 딸린 값이 따라가지 못해서" 생겼다:
 *   - 길어서 줄인 쪽의 다음 위치가 맞는 쪽 크기가 없으면 같은 범위를 다시 받게 했다 (641행 중 34행 중복)
 *   - 회의 목록은 줄었는데 설명서는 줄이기 전의 쪽을 가리켰다 (다른 쪽 회의의 설명서가 남음)
 *   - 다음 기간·상세 다음 쪽이 손으로 고른 인자만 옮겨, 새 옵션(include_explanations, age)이 빠졌다
 *   계약 13. 응답이 줄어도 next_args만 따라 이어 붙이면 전체를 한 번씩 받는다 (받은 것을 버리지 않는다)
 *   계약 14. 부가 자료는 응답에 실제로 남은 회의의 것이다
 *   계약 15. 다음 단계는 이번에 쓴 인자를 모두 옮긴다
 *   계약 16. 이어지지 않은 결과보고서는 "없음"이 아니라 "이름으로 잇지 못함"으로 알린다
 * 봉투(응답 줄이기)까지 거친 응답으로 본다. 핸들러 결과만 보면 줄어든 뒤의 차이는 보이지 않는다.
 */
import { describe, expect, it } from "vitest";
import { createCache } from "../../src/api/cache.js";
import { type ApiClient } from "../../src/api/client.js";
import { API_CODES } from "../../src/api/codes.js";
import { collectByPrefix } from "../../src/tools/lite/meeting-collect.js";
import { trimRelatedToItems } from "../../src/tools/lite/meeting-related.js";
import { handleMeeting, RECORD_LIST_APIS } from "../../src/tools/lite/session-meeting.js";
import { finalize } from "../../src/tools/shared/register.js";
import { ageForDate } from "../../src/tools/shared/terms.js";
import { createFakeApi, type FakeApi, type Params, type Row } from "./helpers/fake-api.js";
import { testConfig } from "./helpers/upstream.js";

const LIMITS = { defaultPageSize: 20, maxPageSize: 100 } as const;
type Result = Record<string, unknown>;
type Args = Record<string, unknown>;

interface Truth { readonly id: string; readonly day: string; readonly committee: string }

/** 2021~2026년에 7일 간격. 회의마다 긴 안건이 여럿이라 한 쪽 100건은 응답 길이를 넘는다 */
const MEETINGS: readonly Truth[] = Array.from({ length: 300 }, (_, i) => ({
  id: `M${String(i).padStart(3, "0")}`,
  day: new Date(Date.UTC(2021, 0, 5) + i * 7 * 86_400_000).toISOString().slice(0, 10),
  committee: ["문화체육관광위원회", "기획재정위원회", "정무위원회"][i % 3],
}));
const within = (from: string, to: string): string[] => MEETINGS.filter((m) => m.day >= from && m.day <= to).map((m) => m.id).sort();
const has = (value: unknown, needle: unknown): boolean => needle === undefined || String(value ?? "").includes(String(needle));

function paged(rows: readonly Row[], p: Params): { totalCount: number; rows: readonly Row[] } {
  const size = Number(p.pSize ?? 100);
  const start = (Number(p.pIndex ?? 1) - 1) * size;
  return { totalCount: rows.length, rows: rows.slice(start, start + size) };
}

/** 회의마다 안건 수가 달라(4~9건) 쪽마다 들어가는 건수가 달라진다 */
const AGENDA_ROWS: readonly Row[] = MEETINGS.flatMap((m, i) => Array.from({ length: 4 + (i % 6) }, (_, n): Row => ({
  CONF_ID: m.id, CONF_DATE: m.day, DAE_NUM: String(ageForDate(m.day)), COMM_NAME: m.committee, TITLE: `제1차 ${m.committee}`,
  SUB_NAME: `${n === 0 ? "게임산업진흥에 관한 법률" : "그 밖의 법률"} 일부개정법률안(대안) ${"가".repeat(60)} ${String(n)}`,
  PDF_LINK_URL: `https://record.example.invalid/minutes/${m.id}.pdf`,
})));
const agendaStub = (p: Params) => paged(AGENDA_ROWS.filter((r) => String(r.CONF_DATE).startsWith(String(p.CONF_DATE ?? ""))
  && String(r.DAE_NUM) === String(p.DAE_NUM) && has(r.SUB_NAME, p.SUB_NAME) && has(r.COMM_NAME, p.COMM_NAME)), p);
const RECORD_ROWS: readonly Row[] = MEETINGS.map((m) => ({
  CONF_ID: m.id, CONF_DT: m.day, ERACO: `제${String(ageForDate(m.day))}대`, CONF_KND: "국정감사", CMIT_NM: m.committee,
  DOWN_URL: `https://record.example.invalid/${m.id}/${"x".repeat(300)}`,
}));
const recordStub = (p: Params) => paged(RECORD_ROWS.filter((r) => r.ERACO === p.ERACO), p);
/** 셋에 한 회의는 설명서가 둘 있다. 원자료는 같은 문서를 두 번 싣기도 한다 */
const EXPLAINED = MEETINGS.filter((_, i) => i % 3 === 0);
const EXPLANATIONS: readonly Row[] = EXPLAINED.flatMap((m, i) => [
  { CONF_ID: m.id, FILE_CN: "[제안설명서]", DOWN_URL: `https://x.invalid/${m.id}/1` },
  { CONF_ID: m.id, FILE_CN: "[검토보고서]", DOWN_URL: `https://x.invalid/${m.id}/2` },
  ...(i % 5 === 0 ? [{ CONF_ID: m.id, FILE_CN: "[제안설명서] (다시 실림)", DOWN_URL: `https://x.invalid/${m.id}/1` }] : []),
]);
/** 2025년부터 기획재정위원회의 보고서는 바뀐 이름으로 나온다 */
const AUDIT_REPORTS: readonly Row[] = ["2021", "2022", "2023", "2024", "2025", "2026"].flatMap((year) =>
  ["문화체육관광위원회", Number(year) >= 2025 ? "재정경제기획위원회" : "기획재정위원회", "정무위원회"].map((c) => ({ RPT_YR: year, CMIT_NM: c, RPT_TTL: `${year}년도 국정감사 결과보고서` })));
const BILLS: readonly Row[] = Array.from({ length: 50 }, (_, i) => ({ BILL_ID: `B${String(i)}`, BILL_NM: `의안 ${String(i)}` }));

const STUBS = {
  [API_CODES.MEETING_PLENARY]: agendaStub,
  [API_CODES.MEETING_COMMITTEE]: agendaStub,
  ...Object.fromEntries(Object.values(RECORD_LIST_APIS).map((code) => [code, recordStub])),
  VCONFATTEXPLANLIST: (p: Params) => paged(EXPLANATIONS, p),
  AUDITREPORTRESULT: (p: Params) => paged(AUDIT_REPORTS.filter((r) => r.RPT_YR === String(p.RPT_YR)), p),
  VCONFDETAIL: (p: Params) => RECORD_ROWS.filter((r) => r.CONF_ID === p.CONF_ID),
  VCONFBILLLIST: (p: Params) => paged(BILLS, p),
};
const LIST_TYPES = ["본회의", "위원회", "소위원회", "국정감사", "공청회"] as const;

function server(): FakeApi {
  const fake = createFakeApi(STUBS);
  const cache = createCache({ enabled: true, ttlStatic: 3600, ttlDynamic: 3600 });
  return { ...fake, api: { ...fake.api, cache, keyless: false } as unknown as ApiClient };
}

const META = { name: "assembly_session", title: "", description: "", paged: true, finish: trimRelatedToItems };

/** 도구가 답하는 그대로: 핸들러 결과에 봉투(길이 줄이기)와 다음 단계까지 붙인다 */
async function ask(api: ApiClient, args: Args): Promise<Result> {
  const full = { type: "meeting", ...args };
  const body = await handleMeeting(api, full as Parameters<typeof handleMeeting>[1], LIMITS);
  const done = finalize(META, testConfig(), full, { content: [{ type: "text", text: JSON.stringify({ mode: "meeting", ...body }) }] });
  return JSON.parse(done.content[0].text) as Result;
}
const idsOf = (r: Result): string[] => (r.items as Row[]).map((m) => String(m["회의록ID"]));
const rowsOf = (r: Result, name: string): Row[] => (Array.isArray(r[name]) ? (r[name] as Row[]) : []);

/** next_args만 따라가고, 받은 것은 그대로 이어 붙인다 */
async function follow(api: ApiClient, start: Args): Promise<{ responses: Result[]; ids: string[] }> {
  const responses: Result[] = [];
  let args: Args | undefined = start;
  for (let step = 0; args && step < 300; step += 1) {
    const response = await ask(api, args);
    responses.push(response);
    args = response.next_args as Args | undefined;
  }
  return { responses, ids: responses.flatMap(idsOf) };
}

describe.each(LIST_TYPES)("계약 13·14 — %s: 응답이 줄어도 이어 붙이기만으로 전체, 부가 자료는 남은 회의의 것", (type) => {
  it.each([69, 67, 99, 100, 31])("쪽 크기 %i", async (pageSize) => {
    const got = await follow(server().api, { meeting_type: type, date_from: "2021-01-01", date_to: "2026-12-31", page_size: pageSize, include_explanations: true });
    expect(new Set(got.ids).size, "같은 회의가 두 번").toBe(got.ids.length);
    expect([...got.ids].sort()).toEqual(within("2021-01-01", "2026-12-31"));
    // 설명서는 그 응답에 남은 회의의 것만, 전체로는 문서마다 한 번
    for (const response of got.responses) {
      const shown = new Set(idsOf(response));
      expect(rowsOf(response, "explanations").every((r) => shown.has(String(r.CONF_ID))), "남지 않은 회의의 설명서").toBe(true);
      const scope = (response.related_scope as Record<string, { conf_ids?: number }> | undefined)?.explanations;
      if (scope) expect(scope.conf_ids).toBe(shown.size);
    }
    const urls = got.responses.flatMap((r) => rowsOf(r, "explanations").map((e) => String(e.DOWN_URL)));
    expect(new Set(urls).size, "같은 설명서가 두 번").toBe(urls.length);
    expect(urls.length).toBe(EXPLAINED.length * 2);
  });
});

describe("계약 13 — 줄어든 응답", () => {
  it("실제로 줄어든 쪽이 있고, 그 쪽의 next_args는 남긴 행의 바로 다음을 가리킨다", async () => {
    const got = await follow(server().api, { meeting_type: "위원회", date_from: "2021-01-01", date_to: "2024-12-31", page_size: 69 });
    const cut = got.responses.filter((r) => r.truncated !== undefined);
    expect(cut.length).toBeGreaterThan(0);
    let seen = 0;
    for (const response of got.responses) {
      const next = response.next_page_args as { page: number; page_size: number } | undefined;
      seen += idsOf(response).length;
      if (next) expect((next.page - 1) * next.page_size, "다음 쪽이 받은 행과 겹치거나 건너뛴다").toBe(seen);
    }
    expect(JSON.stringify(got.responses)).not.toContain("같은 범위 다시 받기");
  });
});

describe("계약 15 — 다음 단계는 이번에 쓴 인자를 모두 옮긴다", () => {
  const search = { meeting_type: "위원회", date_from: "2020-12-31", date_to: "2026-05-09", committee: "문화체육관광위원회", keyword: "게임산업진흥", include_explanations: true, page_size: 50 };

  it("다음 기간으로 넘어가도 include_explanations가 남아 설명서가 붙는다", async () => {
    const first = await ask(server().api, search);
    const period = first.next_period_args as Args;
    expect(period).toMatchObject({ include_explanations: true, committee: "문화체육관광위원회", keyword: "게임산업진흥", page_size: 50 });
    expect(period).not.toHaveProperty("page");
    const got = await follow(server().api, search);
    expect(got.responses.length).toBeGreaterThan(1);
    for (const response of got.responses) expect(response, String(response.period)).toHaveProperty("explanations");
  });

  it("첫 기간에 회의가 없어도 다음 기간 안내가 있고 옵션이 남는다", async () => {
    const first = await ask(server().api, { ...search, date_from: "2017-01-01", date_to: "2021-06-30" });
    expect(first.total).toBe(0);
    expect(first.status).toBe("TRUNCATED");
    expect(first.next_args).toMatchObject({ date_from: "2021-01-01", date_to: "2021-06-30", include_explanations: true });
    const second = await ask(server().api, first.next_args as Args);
    expect(Number(second.total)).toBeGreaterThan(0);
    expect(second).toHaveProperty("explanations");
  });

  it("회의 상세의 다음 쪽에도 age와 include_explanations가 남는다", async () => {
    const target = MEETINGS[0];
    const args = { conf_id: target.id, age: ageForDate(target.day), page_size: 20, include_explanations: true };
    const first = await ask(server().api, args);
    expect(first.next_args).toEqual({ type: "meeting", ...args, page: 2 });
    const second = await ask(server().api, first.next_args as Args);
    expect(rowsOf(second, "explanations").map((r) => r.DOWN_URL)).toEqual(rowsOf(first, "explanations").map((r) => r.DOWN_URL));
    expect(rowsOf(first, "explanations")).toHaveLength(2);
  });
});

describe("계약 16 — 이름으로 잇지 못한 결과보고서", () => {
  it("위원회 이름이 바뀐 해에는 빈 배열과 함께 잇지 못한 회의와 그 해의 위원회 이름을 알린다", async () => {
    const result = await ask(server().api, { meeting_type: "국정감사", date_from: "2025", committee: "기획재정위원회", page_size: 10 });
    expect(Number(result.total)).toBeGreaterThan(0);
    expect(result.audit_reports).toEqual([]);
    const scope = (result.related_scope as Record<string, Record<string, unknown>>).audit_reports;
    expect(scope.unmatched).toEqual([{ 연도: "2025", 위원회: "기획재정위원회" }]);
    expect((scope.same_year_committees as Record<string, string[]>)["2025"]).toContain("재정경제기획위원회");
    expect(String(scope.unmatched_notice)).toContain("없다는 뜻이 아닙니다");
  });

  it("이름이 같아 이어졌으면 알릴 것이 없다", async () => {
    const result = await ask(server().api, { meeting_type: "국정감사", date_from: "2024", committee: "기획재정위원회", page_size: 10 });
    expect(rowsOf(result, "audit_reports")).toHaveLength(1);
    expect((result.related_scope as Record<string, Record<string, unknown>>).audit_reports).not.toHaveProperty("unmatched");
  });
});

describe("수집 비용", () => {
  it("같은 조건의 요청이 겹치면 한 번만 수집한다", async () => {
    const alone = server();
    await ask(alone.api, { meeting_type: "위원회", date_from: "2023", page_size: 10 });
    const shared = server();
    const [first, second] = await Promise.all([
      ask(shared.api, { meeting_type: "위원회", date_from: "2023", page_size: 10 }),
      ask(shared.api, { meeting_type: "위원회", date_from: "2023", page_size: 10, page: 2 }),
    ]);
    expect(shared.calls).toHaveLength(alone.calls.length);
    expect(idsOf(first).filter((id) => idsOf(second).includes(id))).toEqual([]);
  });

  it("행 예산을 넘긴 뒤의 연도는 달마다 풀어 보지 않는다", async () => {
    // 해마다 6,000행(연 접두 상한 5,000 초과), 달마다 500행
    const asked: string[] = [];
    const api = createFakeApi({ X: (p: Params) => {
      asked.push(String(p.CONF_DATE));
      const total = String(p.CONF_DATE).length === 4 ? 6000 : 500;
      const size = Math.min(Number(p.pSize ?? 100), total - (Number(p.pIndex ?? 1) - 1) * Number(p.pSize ?? 100));
      return { totalCount: total, rows: Array.from({ length: Math.max(0, size) }, () => ({ CONF_DATE: `${String(p.CONF_DATE)}-01`.slice(0, 10) })) };
    } }).api;
    const result = await collectByPrefix({
      api, apiCode: "X", prefixes: ["2023", "2024", "2025", "2026"], range: { from: "2023-01-01", to: "2026-12-31" },
      queriesFor: (prefix: string) => [prefix], paramsOf: (prefix: string) => ({ CONF_DATE: prefix }), budget: 7000,
    });
    expect(result.resumeFrom).toBe("2024-03-01");
    expect(result.collected.map((c) => c.query)).toEqual([...Array.from({ length: 12 }, (_, i) => `2023-${String(i + 1).padStart(2, "0")}`), "2024-01", "2024-02"]);
    expect(asked.filter((d) => /^202[56]-/.test(d)), "받지 않을 연도의 달까지 조회했다").toEqual([]);
  });
});
