/**
 * 표 출력 — 행 배열을 고정폭 표 문자열로 만든다.
 * 한글·한자 같은 전각 글자는 터미널에서 두 칸을 차지하므로 폭을 따로 센다.
 */

const MAX_CELL_WIDTH = 40;
const ELLIPSIS = "...";
export const EMPTY_TABLE = "  (데이터 없음)";

/** 터미널에서 두 칸을 차지하는 글자 범위 (한글 자모·음절, CJK, 전각 기호) */
const WIDE = /[\u1100-\u115F\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE30-\uFE4F\uFF00-\uFF60\uFFE0-\uFFE6]/;

const charWidth = (char: string): number => (WIDE.test(char) ? 2 : 1);

export function displayWidth(text: string): number {
  let width = 0;
  for (const char of text) width += charWidth(char);
  return width;
}

/** 표시 폭이 limit을 넘으면 잘라서 말줄임표를 붙인다. */
function fit(text: string, limit: number): string {
  if (displayWidth(text) <= limit) return text;
  let width = 0;
  let kept = "";
  for (const char of text) {
    if (width + charWidth(char) > limit - ELLIPSIS.length) break;
    width += charWidth(char);
    kept += char;
  }
  return kept + ELLIPSIS;
}

const pad = (text: string, width: number): string => text + " ".repeat(Math.max(0, width - displayWidth(text)));

const cell = (value: unknown): string => fit(String(value ?? "").replace(/\s+/g, " "), MAX_CELL_WIDTH);

export function formatTable(rows: readonly Readonly<Record<string, unknown>>[], columns: readonly string[]): string {
  if (rows.length === 0 || columns.length === 0) return EMPTY_TABLE;

  const cells = rows.map((row) => columns.map((column) => cell(row[column])));
  const widths = columns.map((column, i) => Math.max(displayWidth(column), ...cells.map((line) => displayWidth(line[i]))));
  const join = (parts: readonly string[], separator: string): string =>
    parts.map((part, i) => pad(part, widths[i])).join(separator);

  return [
    join(columns, " | "),
    widths.map((width) => "-".repeat(width)).join("-+-"),
    ...cells.map((line) => join(line, " | ")),
  ].join("\n");
}
