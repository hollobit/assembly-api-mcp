/**
 * 쓰이지 않은 인자 찾기
 *
 * 도구 하나가 여러 모드를 겸하다 보니, 어떤 모드는 받은 조건을 아예 읽지 않는다
 * (예: 표결 상세에 keyword, 영문 일정에 date_from). 그대로 두면 호출자는 그 조건으로
 * 걸러진 결과라고 믿는다. 모드별 허용 표를 도구마다 손으로 관리하는 대신,
 * 핸들러가 실제로 읽은 인자를 기록해 한 번도 읽지 않은 것을 응답에 알린다.
 *
 * 읽었지만 결과에 반영하지 못한 조건(상위 API가 지원하지 않는 조합 등)은 여기서 알 수 없다.
 * 그런 것은 도구가 직접 ignored_filters에 싣는다 (bill-args.ts).
 */

type Args = Readonly<Record<string, unknown>>;
type Payload = Record<string, unknown>;

/** 조회 조건이 아닌 인자: 읽지 않았어도 알릴 필요가 없다 */
const NOT_CONDITIONS: ReadonlySet<string> = new Set(["page_size", "strict"]);

/** 읽지 않았을 때 알려야 하는 값인지. 1쪽은 쪽을 나누지 않는 조회에서도 같은 결과라 알리지 않는다. */
function matters(key: string, value: unknown): boolean {
  if (value === undefined || NOT_CONDITIONS.has(key)) return false;
  return key !== "page" || (typeof value === "number" && value > 1);
}

export interface TrackedArgs {
  readonly args: Args;
  /** 값이 있는데 핸들러가 한 번도 읽지 않은 조건 이름 (받은 순서) */
  unused(): readonly string[];
}

export function trackArgs(given: Args): TrackedArgs {
  const read = new Set<string>();
  const markAll = (): void => Object.keys(given).forEach((key) => read.add(key));
  const args = new Proxy(given, {
    get(target, key, receiver) {
      if (typeof key === "string") read.add(key);
      return Reflect.get(target, key, receiver) as unknown;
    },
    has(target, key) {
      if (typeof key === "string") read.add(key);
      return Reflect.has(target, key);
    },
    // 펼치기·순회·직렬화는 전부 읽은 것으로 본다 (어디로 넘겼는지 알 수 없다)
    ownKeys(target) {
      markAll();
      return Reflect.ownKeys(target);
    },
  });
  return {
    args,
    unused: () => Object.keys(given).filter((key) => !read.has(key) && matters(key, given[key])),
  };
}

/** 쓰이지 않은 인자를 ignored_filters와 안내에 더한 새 본문 */
export function withUnusedArgs(payload: Payload, unused: readonly string[]): Payload {
  if (unused.length === 0) return payload;
  const already = Array.isArray(payload.ignored_filters) ? payload.ignored_filters.map(String) : [];
  const added = unused.filter((name) => !already.includes(name));
  if (added.length === 0) return payload;
  const conditions = added.filter((name) => name !== "page");
  const notice = [
    ...(conditions.length > 0 ? [`이 조회는 ${conditions.join("·")} 인자를 쓰지 않았습니다. 결과는 그 조건으로 걸러진 것이 아닙니다.`] : []),
    // 쪽을 나누지 않는 조회에 2쪽 이상을 요청했다: 같은 내용을 새 쪽으로 오해하지 않게 한다
    ...(added.includes("page") ? ["이 조회는 쪽을 나누지 않아 page와 관계없이 같은 전체 결과를 돌려줍니다. 다음 쪽은 없습니다."] : []),
  ].join(" ");
  return {
    ...payload,
    ignored_filters: [...already, ...added],
    notice: typeof payload.notice === "string" && payload.notice !== "" ? `${payload.notice} ${notice}` : notice,
  };
}
