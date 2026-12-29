/**
 * 응답 문자열 정리
 *
 * 열린국회정보 응답에는 HTML 엔티티(&middot;, &lt;p&gt; …), 편집기 태그,
 * CDATA 잔재, CRLF, 고정폭 패딩 공백이 섞여 온다. 모델이 읽기 좋게 평문으로 바꾼다.
 */

const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " ",
  middot: "·", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  hellip: "…", ndash: "–", mdash: "—", bull: "•", times: "×",
  rarr: "→", larr: "←", deg: "°", sim: "∼", tilde: "~",
  lsaquo: "‹", rsaquo: "›", laquo: "«", raquo: "»",
};

// 속성은 반드시 "이름=값" 꼴이어야 태그로 본다 ("a<b and c>d" 같은 평문을 지우지 않기 위해)
const ATTRS = "(?:\\s+[^<>]*=[^<>]*)?\\s*\\/?";
const BLOCK_TAGS = new RegExp(`<\\s*(?:\\/?br|\\/p|\\/div|\\/li|\\/tr|\\/h[1-6])${ATTRS}>`, "gi");
const KNOWN_TAGS = new RegExp(
  `<\\/?(?:p|br|span|div|strong|b|i|u|em|font|table|thead|tbody|tr|td|th|ul|ol|li|a|img|h[1-6]|style|script|sup|sub|hr|col|colgroup|blockquote|pre)${ATTRS}>`,
  "gi",
);
const ENTITY = /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi;
const MAX_CODE_POINT = 0x10ffff;

function decodeEntity(match: string, body: string): string {
  if (body.startsWith("#")) {
    const hex = body[1] === "x" || body[1] === "X";
    const code = Number.parseInt(body.slice(hex ? 2 : 1), hex ? 16 : 10);
    return Number.isFinite(code) && code > 0 && code <= MAX_CODE_POINT
      ? String.fromCodePoint(code)
      : match;
  }
  const name = body.toLowerCase();
  // 프로토타입 속성(constructor 등)을 엔티티로 오인하지 않는다
  return Object.hasOwn(NAMED_ENTITIES, name) ? NAMED_ENTITIES[name] : match;
}

export function decodeEntities(text: string): string {
  return text.includes("&") ? text.replace(ENTITY, decodeEntity) : text;
}

/** 문자열 하나를 평문으로 정리한다. URL은 엔티티만 풀고 그대로 둔다. */
export function cleanText(value: string): string {
  if (value.length === 0) return value;
  // &amp;lt; 처럼 이중으로 인코딩된 경우까지 푼다
  const decoded = decodeEntities(decodeEntities(value));
  if (/^https?:\/\//i.test(decoded)) return decoded.trim();

  const withoutMarkup = decoded.includes("<")
    ? decoded
        .replace(/<!\[CDATA\[/g, "")
        .replace(/\]\]>/g, "")
        .replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
        .replace(BLOCK_TAGS, "\n")
        .replace(KNOWN_TAGS, "")
    : decoded;

  return withoutMarkup
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\u00a0]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** 행의 문자열 값만 정리한 새 객체를 돌려준다. */
export function cleanRow(row: Readonly<Record<string, unknown>>): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(row).map(([key, value]) => [key, typeof value === "string" ? cleanText(value) : value]),
  );
}

/**
 * 본문이 자료가 아니라 웹 화면(점검 안내·로그인·오류 페이지)인지.
 * XML 해석기는 HTML도 그럴듯한 객체로 바꾸므로, 걸러 내지 않으면 "자료 0건"으로 읽힌다.
 */
export function looksLikeHtml(body: string): boolean {
  return /^\s*(<!doctype\s+html|<html[\s>])/i.test(body);
}
