#!/usr/bin/env npx tsx
/**
 * 국회 Open API 카탈로그 생성 스크립트
 *
 * OPENSRVAPI 메타 API의 전체 목록을 받아, API별 Excel 명세서에서
 * 호출 코드·요청인자(필수/선택)·출력 필드를 추출해
 * src/api/catalog.generated.ts 로 저장한다.
 *
 * 사용법:
 *   ASSEMBLY_API_KEY=your-key npx tsx scripts/build-catalog.ts
 *
 * 생성물에는 인증키가 포함되지 않는다.
 */

import "dotenv/config";
import { writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import * as XLSX from "xlsx";

const API_KEY = process.env.ASSEMBLY_API_KEY;
if (!API_KEY) {
  console.error("ERROR: ASSEMBLY_API_KEY가 필요합니다.");
  process.exit(1);
}

const BASE_URL = "https://open.assembly.go.kr/portal/openapi";
const SPEC_URL = "https://open.assembly.go.kr/portal/data/openapi/downloadOpenApiSpec.do";
const BATCH_SIZE = 6;
const BATCH_DELAY_MS = 400;
const FETCH_TIMEOUT_MS = 20_000;
const MAX_ATTEMPTS = 3;

const OUTPUT_PATH = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../src/api/catalog.generated.ts",
);

interface CatalogParam {
  readonly name: string;
  readonly type: string;
  readonly required: boolean;
  readonly description: string;
  readonly example: string;
}

interface CatalogField {
  readonly name: string;
  readonly description: string;
}

interface CatalogEntry {
  readonly infId: string;
  readonly code: string | null;
  readonly name: string;
  readonly category: string;
  readonly org: string;
  readonly description: string;
  readonly params: readonly CatalogParam[];
  readonly fields: readonly CatalogField[];
}

type SheetRow = readonly unknown[];

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

function cell(row: SheetRow, index: number): string {
  return String(row[index] ?? "").trim();
}

async function fetchMeta(): Promise<readonly Record<string, unknown>[]> {
  const resp = await fetch(`${BASE_URL}/OPENSRVAPI?Type=json&pSize=1000&KEY=${API_KEY}`, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  const json = (await resp.json()) as Record<string, unknown>;
  const body = json.OPENSRVAPI as readonly Record<string, unknown>[] | undefined;
  const rows = body?.[1]?.row as readonly Record<string, unknown>[] | undefined;
  if (!rows) throw new Error(`OPENSRVAPI 응답 파싱 실패: ${JSON.stringify(json).slice(0, 200)}`);
  return rows;
}

async function downloadSpec(infId: string): Promise<readonly SheetRow[] | null> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    try {
      const resp = await fetch(`${SPEC_URL}?infId=${encodeURIComponent(infId)}&infSeq=2`, {
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const workbook = XLSX.read(Buffer.from(await resp.arrayBuffer()), { type: "buffer" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      if (!sheet) return null;
      return XLSX.utils.sheet_to_json<SheetRow>(sheet, { header: 1 });
    } catch (err: unknown) {
      if (attempt === MAX_ATTEMPTS) {
        console.error(`  ! ${infId} 명세서 다운로드 실패: ${String(err)}`);
        return null;
      }
      await sleep(1000 * attempt);
    }
  }
  return null;
}

/** "• 요청인자" 같은 구획 제목 다음의 표(머리글 제외)를 돌려준다. */
function section(rows: readonly SheetRow[], title: string): readonly SheetRow[] {
  const start = rows.findIndex((r) => cell(r, 0).includes(title));
  if (start < 0) return [];
  const result: SheetRow[] = [];
  for (const row of rows.slice(start + 2)) {
    if (row.length === 0 || cell(row, 0).startsWith("•")) break;
    result.push(row);
  }
  return result;
}

function parseSpec(rows: readonly SheetRow[]): Pick<CatalogEntry, "code" | "params" | "fields"> {
  const flat = rows.map((r) => cell(r, 0)).join("\n");
  const code = flat.match(/\/portal\/openapi\/([A-Za-z0-9_]+)/)?.[1] ?? null;

  const params = section(rows, "요청인자").map((r) => ({
    name: cell(r, 0),
    type: cell(r, 1).replace(/\(.*\)/, ""),
    required: cell(r, 1).includes("필수"),
    description: cell(r, 2),
    example: cell(r, 3),
  })).filter((p) => p.name.length > 0);

  const fields = section(rows, "출력값").map((r) => ({
    name: cell(r, 1),
    description: cell(r, 2),
  })).filter((f) => f.name.length > 0);

  return { code, params, fields };
}

async function main(): Promise<void> {
  const meta = await fetchMeta();
  console.log(`전체 API ${meta.length}개 명세서 수집 중...`);

  const entries: CatalogEntry[] = [];
  for (let i = 0; i < meta.length; i += BATCH_SIZE) {
    const batch = meta.slice(i, i + BATCH_SIZE);
    const parsed = await Promise.all(
      batch.map(async (row): Promise<CatalogEntry> => {
        const infId = String(row.INF_ID ?? "");
        const spec = await downloadSpec(infId);
        const detail = spec ? parseSpec(spec) : { code: null, params: [], fields: [] };
        return {
          infId,
          code: detail.code,
          name: String(row.INF_NM ?? ""),
          category: String(row.CATE_NM ?? ""),
          org: String(row.ORG_NM ?? ""),
          description: String(row.INF_EXP ?? "").trim(),
          params: detail.params,
          fields: detail.fields,
        };
      }),
    );
    entries.push(...parsed);
    process.stdout.write(`\r  ${entries.length}/${meta.length}`);
    await sleep(BATCH_DELAY_MS);
  }
  process.stdout.write("\n");

  const sorted = [...entries].sort((a, b) => a.name.localeCompare(b.name, "ko"));
  const withCode = sorted.filter((e) => e.code !== null).length;

  const header = [
    "/**",
    " * 국회 Open API 카탈로그 (자동 생성 — 직접 수정하지 마세요)",
    " *",
    " * 생성: npx tsx scripts/build-catalog.ts",
    ` * 생성일: ${new Date().toISOString().slice(0, 10)}`,
    ` * 전체 ${sorted.length}개 / 호출 코드 확인 ${withCode}개`,
    " */",
    "",
    'import { type CatalogEntry } from "./catalog.js";',
    "",
    "export const CATALOG_ENTRIES: readonly CatalogEntry[] = ",
  ].join("\n");

  writeFileSync(OUTPUT_PATH, `${header}${JSON.stringify(sorted, null, 1)};\n`, "utf-8");
  console.log(`저장: ${OUTPUT_PATH}`);
  console.log(`전체 ${sorted.length}개, 코드 확인 ${withCode}개, 코드 없음 ${sorted.length - withCode}개`);
  for (const e of sorted.filter((x) => x.code === null)) console.log(`  코드 없음: ${e.name} (${e.infId})`);
}

main().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
