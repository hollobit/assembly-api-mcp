/**
 * 요청 단위 메모
 *
 * 도구 한 번의 실행 동안 API 클라이언트가 알게 된 사실(체험 모드라 일부만 받음 등)을
 * 응답 봉투까지 전달한다. 핸들러마다 값을 들고 다니지 않도록 AsyncLocalStorage를 쓴다.
 */

import { AsyncLocalStorage } from "node:async_hooks";

interface RequestNotes {
  /** 체험 모드 때문에 서버가 가진 것보다 적게 받은 호출이 있었다 */
  truncated: boolean;
}

const storage = new AsyncLocalStorage<RequestNotes>();

export interface NotedResult<T> {
  readonly result: T;
  readonly truncated: boolean;
}

/** fn을 실행하고, 그동안 남은 메모를 함께 돌려준다. */
export async function runWithRequestNotes<T>(fn: () => Promise<T>): Promise<NotedResult<T>> {
  const notes: RequestNotes = { truncated: false };
  const result = await storage.run(notes, fn);
  return { result, truncated: notes.truncated };
}

/** 현재 요청이 일부만 받았음을 기록한다. 요청 밖(워밍업 등)에서는 아무 일도 하지 않는다. */
export function noteTruncated(): void {
  const notes = storage.getStore();
  if (notes) notes.truncated = true;
}
