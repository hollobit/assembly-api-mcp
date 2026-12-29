/**
 * 주소별 요청 수 제한 (1분 고정 창)
 *
 * 공개 서버에서 한 주소가 요청을 몰아 보내 국회 API 일일 한도나 서버 자원을
 * 혼자 쓰지 못하게 한다. 메모리 보호를 위해 기억하는 주소 수에도 상한을 둔다.
 */

const WINDOW_MS = 60_000;
/** 기억하는 주소 수 상한. 넘으면 가장 오래된 창부터 버린다. */
const MAX_TRACKED = 10_000;

interface Window {
  readonly startedAt: number;
  readonly count: number;
}

export interface RateDecision {
  readonly allowed: boolean;
  /** 거절했을 때, 다시 보내도 되는 때까지 남은 초 */
  readonly retryAfterSeconds: number;
}

export interface IpRateLimiter {
  /** 요청 cost건을 센다 (JSON-RPC 묶음은 메시지 수만큼) */
  readonly check: (ip: string, now?: number, cost?: number) => RateDecision;
  readonly size: () => number;
}

const ALLOWED: RateDecision = { allowed: true, retryAfterSeconds: 0 };

/** limitPerMinute가 0 이하이면 제한하지 않는다. */
export function createIpRateLimiter(limitPerMinute: number): IpRateLimiter {
  const windows = new Map<string, Window>();

  function check(ip: string, now: number = Date.now(), cost: number = 1): RateDecision {
    if (limitPerMinute <= 0) return ALLOWED;

    const current = windows.get(ip);
    const fresh = !current || now - current.startedAt >= WINDOW_MS;
    const units = Math.max(1, Math.floor(cost));
    const next: Window = fresh
      ? { startedAt: now, count: units }
      : { startedAt: current.startedAt, count: current.count + units };

    // 다시 넣어 삽입 순서를 최신으로 유지한다 (Map의 첫 항목이 가장 오래된 주소)
    windows.delete(ip);
    if (windows.size >= MAX_TRACKED) {
      const oldest = windows.keys().next().value;
      if (oldest !== undefined) windows.delete(oldest);
    }
    windows.set(ip, next);

    if (next.count <= limitPerMinute) return ALLOWED;
    return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((next.startedAt + WINDOW_MS - now) / 1000)) };
  }

  return { check, size: () => windows.size };
}
