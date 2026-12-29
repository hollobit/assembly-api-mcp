/**
 * 입력 정규화
 *
 * 사람이 흔히 쓰는 표현(정당·위원회 약칭, 여러 날짜 표기, "제2223695호")을
 * API가 알아듣는 값으로 바꾼다. 모르는 값은 그대로 둔다.
 */

const PARTY_ALIASES: Readonly<Record<string, string>> = {
  "민주당": "더불어민주당",
  "더민주": "더불어민주당",
  "민주": "더불어민주당",
  "국힘": "국민의힘",
  "국민의 힘": "국민의힘",
  "국민의힘당": "국민의힘",
  "조국당": "조국혁신당",
  "혁신당": "조국혁신당",
  "개신당": "개혁신당",
  "기소당": "기본소득당",
  "사민당": "사회민주당",
};

/** 위원회 약칭 → 정식 명칭에 들어 있는 핵심어 (부분 일치 검색용) */
const COMMITTEE_ALIASES: Readonly<Record<string, string>> = {
  "법사위": "법제사법",
  "정무위": "정무",
  "기재위": "기획",
  "재경위": "재정경제",
  "교육위": "교육",
  "과방위": "과학기술정보방송통신",
  "외통위": "외교통일",
  "국방위": "국방",
  "행안위": "행정안전",
  "문체위": "문화체육관광",
  "농해수위": "농림축산식품해양수산",
  "산자위": "산업통상",
  "산중위": "산업통상",
  "산자중기위": "산업통상",
  "복지위": "보건복지",
  "환노위": "환경노동",
  "기후노동위": "환경노동",
  "국토위": "국토교통",
  "정보위": "정보위원회",
  "여가위": "가족",
  "예결위": "예산결산",
  "운영위": "국회운영",
  "윤리위": "윤리",
};

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

function isoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function normalizeParty(value: string): string {
  const trimmed = value.trim();
  return Object.hasOwn(PARTY_ALIASES, trimmed) ? PARTY_ALIASES[trimmed] : trimmed;
}

export function normalizeCommittee(value: string): string {
  const trimmed = value.trim();
  const short = trimmed.replace(/원회$/, "");
  if (Object.hasOwn(COMMITTEE_ALIASES, trimmed)) return COMMITTEE_ALIASES[trimmed];
  return Object.hasOwn(COMMITTEE_ALIASES, short) ? COMMITTEE_ALIASES[short] : trimmed;
}

/** "박주민 의원", "박주민의원" → "박주민" */
export function normalizeMemberName(value: string): string {
  const trimmed = value.trim();
  const name = trimmed.replace(/\s*(국회)?의원(님)?$/, "").trim();
  // "의원"만 들어오면 조건이 사라지지 않게 그대로 둔다
  return name.length > 0 ? name : trimmed;
}

/** "제2223695호", "의안번호 2223695" → "2223695". 의안ID(PRC_…)는 그대로. */
export function normalizeBillRef(value: string): string {
  const trimmed = value.trim();
  if (/^PRC_/i.test(trimmed)) return trimmed;
  // 앞뒤로 숫자가 더 이어지면 의안번호가 아니다 (긴 숫자를 잘라 다른 번호로 만들지 않는다)
  const digits = trimmed.match(/(?<!\d)\d{6,8}(?!\d)/);
  return digits && /^[^A-Za-z]*$/.test(trimmed) ? digits[0] : trimmed;
}

export type DateEdge = "from" | "to";

const MAX_DATE_INPUT = 40;
/** 검색어 등 일반 문자열 인자의 최대 길이 */
const MAX_TEXT_INPUT = 500;

/**
 * 날짜 표기를 YYYY-MM-DD / YYYY-MM / YYYY 로 맞춘다.
 * "오늘", "내일", "이번주", "이번달", "올해" 같은 상대 표현은 KST 기준으로 풀고,
 * 기간 표현은 edge(from=시작일, to=종료일)에 맞는 날짜를 돌려준다.
 */
export function normalizeDate(value: string, edge: DateEdge = "from", now: Date = new Date()): string {
  // 날짜로 볼 수 없는 긴 입력은 해석하지 않는다 (정규식 처리 시간이 입력 길이에 따라 급증하는 것을 막는다)
  if (value.length > MAX_DATE_INPUT) return value.slice(0, MAX_DATE_INPUT);
  const v = value.trim();
  const todayMs = Math.floor((now.getTime() + KST_OFFSET_MS) / DAY_MS) * DAY_MS;
  const today = isoDate(todayMs);

  switch (v.replace(/\s+/g, "")) {
    case "오늘": case "today": return today;
    case "내일": case "tomorrow": return isoDate(todayMs + DAY_MS);
    case "어제": case "yesterday": return isoDate(todayMs - DAY_MS);
    case "이번주": case "금주": {
      // 월요일 시작
      const weekday = (new Date(todayMs).getUTCDay() + 6) % 7;
      const monday = todayMs - weekday * DAY_MS;
      return isoDate(edge === "from" ? monday : monday + 6 * DAY_MS);
    }
    case "다음주": case "차주": {
      const weekday = (new Date(todayMs).getUTCDay() + 6) % 7;
      const monday = todayMs - weekday * DAY_MS + 7 * DAY_MS;
      return isoDate(edge === "from" ? monday : monday + 6 * DAY_MS);
    }
    case "이번달": case "이달": return today.slice(0, 7);
    case "올해": case "금년": return today.slice(0, 4);
    default: break;
  }

  const compact = v.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
  const compactMonth = v.match(/^(\d{4})(\d{2})$/);
  if (compactMonth && Number(compactMonth[2]) >= 1 && Number(compactMonth[2]) <= 12) {
    return `${compactMonth[1]}-${compactMonth[2]}`;
  }

  // 2026.12.29 / 2026/12/29 / 2026년 12월 29일 / 2026-1-5
  const parts = v.match(/^(\d{4})\s*[-./년]\s*(\d{1,2})\s*(?:[-./월]\s*(\d{1,2})\s*일?)?\s*[.월]?$/);
  if (parts) {
    const month = parts[2].padStart(2, "0");
    return parts[3] ? `${parts[1]}-${month}-${parts[3].padStart(2, "0")}` : `${parts[1]}-${month}`;
  }
  const yearOnly = v.match(/^(\d{4})년?$/);
  if (yearOnly) return yearOnly[1];
  return v;
}

const TEXT_NORMALIZERS: Readonly<Record<string, (value: string) => string>> = {
  party: normalizeParty,
  committee: normalizeCommittee,
  committee_name: normalizeCommittee,
  name: normalizeMemberName,
  proposer: normalizeMemberName,
  bill_id: normalizeBillRef,
  petition_id: normalizeBillRef,
};

/** 알려진 인자 이름에 맞는 정규화를 적용한 새 인자 객체를 돌려준다. */
export function normalizeArgs<T extends Readonly<Record<string, unknown>>>(args: T, now: Date = new Date()): T {
  const entries = Object.entries(args).map(([key, value]): [string, unknown] => {
    // 쪽 번호는 1부터다
    if (key === "page" && typeof value === "number") return [key, Math.max(1, Math.floor(value))];
    if (typeof value !== "string") return [key, value];
    if (value.length > MAX_TEXT_INPUT) return [key, value.slice(0, MAX_TEXT_INPUT).trim()];
    if (key === "date_from") return [key, normalizeDate(value, "from", now)];
    if (key === "date_to") return [key, normalizeDate(value, "to", now)];
    // 정당 약칭은 현재 정당 기준이다. 역대 의원 검색에서는 "민주당"이 옛 정당명일 수 있어 그대로 둔다.
    if (key === "party" && args.scope === "history") return [key, value.trim()];
    const normalizer = TEXT_NORMALIZERS[key];
    return [key, normalizer ? normalizer(value) : value.trim()];
  });
  // 빈 문자열·공백뿐인 값은 "주지 않은 인자"다. 남겨 두면 같은 뜻의 다른 인자(bill_name↔keyword)를
  // 가리거나, 검사 단계와 조회 단계가 서로 다르게 읽어 조건이 통째로 빠진다.
  const normalized = Object.fromEntries(entries.filter(([, value]) => value !== "")) as Record<string, unknown>;
  // date_from에 기간 표현(이번주 등)만 주면 그 기간의 끝을 date_to로 채운다
  const from = args.date_from;
  if (typeof from === "string" && args.date_to === undefined) {
    const end = normalizeDate(from, "to", now);
    if (end !== normalized.date_from) return { ...normalized, date_to: end } as unknown as T;
  }
  return normalized as T;
}
