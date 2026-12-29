/**
 * MCP 세션 보관소
 *
 * 세션은 메모리를 쓰므로 전체 수와 주소별 수에 상한을 둔다. 상한에 닿으면 새 접속을
 * 거절하지 않고 가장 오래 쓰지 않은 세션을 닫는다. 거절하면 초기화 요청만 반복해도
 * 다른 사용자가 접속하지 못하게 만들 수 있기 때문이다. 주소별 상한이 있으므로
 * 한 주소가 닫을 수 있는 것은 자기 세션뿐이다 (전체가 가득 찬 경우는 예외).
 */

export interface Closable {
  readonly close: () => Promise<void>;
}

interface Entry<T extends Closable> {
  readonly session: T;
  readonly ip: string;
  readonly lastUsed: number;
}

export interface SessionLimits {
  readonly maxSessions: number;
  readonly maxSessionsPerIp: number;
  readonly ttlMs: number;
}

export interface SessionStore<T extends Closable> {
  /** 세션을 찾고, 찾았으면 사용 시각을 갱신한다 */
  readonly touch: (id: string, now?: number) => T | undefined;
  /** 새 세션 자리를 만든다. 닫은 세션 ID 목록을 돌려준다 */
  readonly makeRoom: (ip: string) => readonly string[];
  /** 자리를 만들고 바로 넣는다. 사이에 기다림이 없어 동시에 여러 접속이 와도 상한을 넘지 않는다 */
  readonly add: (id: string, session: T, ip: string, now?: number) => void;
  /** 넣었던 세션을 닫고 뺀다 (초기화가 끝나지 않은 접속용) */
  readonly discard: (id: string) => void;
  /** 보관소에서만 뺀다 (이미 닫힌 세션용) */
  readonly forget: (id: string) => void;
  /** TTL이 지난 세션을 닫는다. 닫은 세션 ID 목록을 돌려준다 */
  readonly sweep: (now?: number) => readonly string[];
  readonly closeAll: () => Promise<void>;
  readonly size: () => number;
}

export function createSessionStore<T extends Closable>(limits: SessionLimits): SessionStore<T> {
  const entries = new Map<string, Entry<T>>();

  function close(id: string): void {
    const entry = entries.get(id);
    if (!entry) return;
    entries.delete(id);
    void entry.session.close().catch(() => undefined);
  }

  function oldest(filter: (entry: Entry<T>) => boolean): string | undefined {
    let found: { id: string; lastUsed: number } | undefined;
    for (const [id, entry] of entries) {
      if (filter(entry) && (!found || entry.lastUsed < found.lastUsed)) found = { id, lastUsed: entry.lastUsed };
    }
    return found?.id;
  }

  function countFor(ip: string): number {
    let count = 0;
    for (const entry of entries.values()) if (entry.ip === ip) count += 1;
    return count;
  }

  function makeRoom(ip: string): readonly string[] {
    const closed: string[] = [];
    const evict = (id: string | undefined): void => {
      if (id === undefined) return;
      close(id);
      closed.push(id);
    };
    while (limits.maxSessionsPerIp > 0 && countFor(ip) >= limits.maxSessionsPerIp) {
      evict(oldest((entry) => entry.ip === ip));
    }
    while (entries.size > 0 && entries.size >= limits.maxSessions) {
      evict(oldest(() => true));
    }
    return closed;
  }

  function touch(id: string, now: number = Date.now()): T | undefined {
    const entry = entries.get(id);
    if (!entry) return undefined;
    entries.set(id, { ...entry, lastUsed: now });
    return entry.session;
  }

  function sweep(now: number = Date.now()): readonly string[] {
    const expired = [...entries].filter(([, entry]) => now - entry.lastUsed > limits.ttlMs).map(([id]) => id);
    expired.forEach(close);
    return expired;
  }

  async function closeAll(): Promise<void> {
    const sessions = [...entries.values()].map((entry) => entry.session);
    entries.clear();
    await Promise.allSettled(sessions.map((session) => session.close()));
  }

  return {
    touch,
    makeRoom,
    add: (id, session, ip, now = Date.now()) => {
      makeRoom(ip);
      entries.set(id, { session, ip, lastUsed: now });
    },
    discard: close,
    forget: (id) => { entries.delete(id); },
    sweep,
    closeAll,
    size: () => entries.size,
  };
}
