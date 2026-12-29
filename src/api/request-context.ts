/**
 * 요청 단위 메모
 *
 * 도구 한 번의 실행 동안 API 클라이언트가 알게 된 사실(체험 모드라 일부만 받음 등)을
 * 응답 봉투까지 전달한다. 핸들러마다 값을 들고 다니지 않도록 AsyncLocalStorage를 쓴다.
 */

import { AsyncLocalStorage } from "node:async_hooks";

/** 이 요청을 보낸 MCP 클라이언트에게 로그를 전달하는 함수 */
export type RequestLogSender = (params: {
  readonly level: string;
  readonly logger?: string;
  readonly data: unknown;
}) => Promise<void>;

/** 전체가 필요한 목록을 다 받지 못한 호출: 상위 API가 가진 건수와 실제로 받은 건수 */
export interface Shortfall {
  readonly code: string;
  readonly total: number;
  readonly returned: number;
}

interface RequestNotes {
  /** 체험 모드 때문에 서버가 가진 것보다 적게 받은 호출이 있었다 */
  truncated: boolean;
  /** 전체를 받으려 했으나 일부만 받은 호출들 */
  readonly shortfalls: Shortfall[];
  /** 받았지만 결과에 반영하지 못한 인자 이름 */
  readonly ignored: string[];
  /** 로그를 받을 클라이언트. 세션마다 다르므로 전역이 아니라 요청에 붙여 둔다 */
  readonly sendLog?: RequestLogSender;
}

const storage = new AsyncLocalStorage<RequestNotes>();

export interface NotedResult<T> {
  readonly result: T;
  readonly truncated: boolean;
  readonly shortfalls: readonly Shortfall[];
  readonly ignored: readonly string[];
}

/** fn을 실행하고, 그동안 남은 메모를 함께 돌려준다. */
export async function runWithRequestNotes<T>(
  fn: () => Promise<T>,
  sendLog?: RequestLogSender,
): Promise<NotedResult<T>> {
  const notes: RequestNotes = { truncated: false, shortfalls: [], ignored: [], sendLog };
  const result = await storage.run(notes, fn);
  return { result, truncated: notes.truncated, shortfalls: notes.shortfalls, ignored: notes.ignored };
}

/** 현재 요청이 일부만 받았음을 기록한다. 요청 밖(워밍업 등)에서는 아무 일도 하지 않는다. */
export function noteTruncated(): void {
  const notes = storage.getStore();
  if (notes) notes.truncated = true;
}

/** 이 요청에서 체험 모드 표본 한도에 걸린 호출이 있었는지. 다음 쪽을 안내해도 되는지 판단할 때 쓴다. */
export function wasTruncated(): boolean {
  return storage.getStore()?.truncated === true;
}

/**
 * 전체가 필요한 목록을 일부만 받았음을 기록한다. 응답 봉투가 이를 coverage로 옮겨
 * 상태가 TRUNCATED가 된다. 요청 밖에서는 아무 일도 하지 않는다.
 */
export function noteShortfall(code: string, total: number, returned: number): void {
  storage.getStore()?.shortfalls.push({ code, total, returned });
}

/**
 * 인자를 받았지만 이 조회에서는 결과에 반영할 수 없음을 기록한다 (응답의 ignored_filters에 실린다).
 * 핸들러가 인자를 읽기는 했으나 선택된 경로가 그 조건을 지원하지 않을 때 쓴다.
 */
export function noteIgnored(...names: readonly string[]): void {
  storage.getStore()?.ignored.push(...names);
}

/** 현재 요청의 클라이언트에게 로그를 보내는 함수. 요청 밖에서는 undefined. */
export function currentLogSender(): RequestLogSender | undefined {
  return storage.getStore()?.sendLog;
}
