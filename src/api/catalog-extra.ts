/**
 * 카탈로그 보충 항목
 *
 * 열린국회정보의 API 목록(OPENSRVAPI)에는 없지만 실제로 호출되는 API다.
 * 생성 스크립트(scripts/build-catalog.ts)가 찾지 못하므로 손으로 적는다.
 * 인자와 출력 필드는 실제 호출로 확인한 것만 적었다 (확인일: 2026-12-29).
 * 나중에 공식 목록에 올라오면 생성된 항목이 우선한다.
 */

import { type CatalogEntry } from "./catalog.js";

function field(name: string, description: string): { readonly name: string; readonly description: string } {
  return { name, description };
}

const LIFECYCLE_FIELDS = [
  field("JRCMIT_NM", "소관위원회"),
  field("JRCMIT_CMMT_DT", "소관위 회부일"),
  field("JRCMIT_PRSNT_DT", "소관위 상정일"),
  field("JRCMIT_PROC_DT", "소관위 처리일"),
  field("JRCMIT_PROC_RSLT", "소관위 처리결과"),
  field("LAW_CMMT_DT", "법사위 회부일"),
  field("LAW_PRSNT_DT", "법사위 상정일"),
  field("LAW_PROC_DT", "법사위 처리일"),
  field("LAW_PROC_RSLT", "법사위 처리결과"),
  field("RGS_PRSNT_DT", "본회의 상정일"),
  field("RGS_RSLN_DT", "본회의 의결일"),
  field("RGS_CONF_NM", "본회의 회의명"),
  field("RGS_CONF_RSLT", "본회의 결과"),
  field("GVRN_TRSF_DT", "정부이송일"),
  field("PROM_LAW_NM", "공포법률명"),
  field("PROM_DT", "공포일"),
  field("PROM_NO", "공포번호"),
];

export const EXTRA_CATALOG_ENTRIES: readonly CatalogEntry[] = [
  {
    infId: "ALLBILLV2",
    code: "ALLBILLV2",
    name: "의안정보 통합 API (검색)",
    category: "주제별 공개>정책",
    org: "국회사무처",
    description:
      "의원·위원장·정부가 낸 모든 의안을 의안명·제안자 구분·소관위원회로 검색합니다. 행마다 처리 경과(소관위→법사위→본회의→공포)가 들어 있습니다.",
    params: [
      { name: "ERACO", type: "STRING", required: true, description: "대수", example: "ERACO='제22대'" },
      { name: "BILL_NM", type: "STRING", required: false, description: "의안명 (부분 일치)", example: "BILL_NM='인공지능'" },
      { name: "PPSR_KND", type: "STRING", required: false, description: "제안자 구분", example: "PPSR_KND='위원장'  (의원, 위원장, 정부)" },
      { name: "JRCMIT_NM", type: "STRING", required: false, description: "소관위원회", example: "JRCMIT_NM='국방위원회'" },
    ],
    fields: [
      field("ERACO", "대수"),
      field("BILL_ID", "의안ID"),
      field("BILL_NO", "의안번호"),
      field("BILL_KND", "의안종류"),
      field("BILL_NM", "의안명"),
      field("PPSR_KND", "제안자 구분"),
      field("PPSR_NM", "제안자"),
      field("PPSL_SESS", "제안 회기"),
      field("PPSL_DT", "제안일"),
      ...LIFECYCLE_FIELDS,
      field("LINK_URL", "의안 상세 링크"),
      field("PROC_STAGE_CD", "처리 단계"),
      field("PASSGUBN", "처리 구분"),
      field("HWP_URL1", "의안원문 HWP"),
      field("PDF_URL1", "의안원문 PDF"),
    ],
  },
  {
    infId: "BPMBILLSUMMARY",
    code: "BPMBILLSUMMARY",
    name: "의안 제안이유 및 주요내용",
    category: "주제별 공개>정책",
    org: "국회사무처",
    description:
      "의안 1건의 제안이유 및 주요내용을 제공합니다. 조문 전문은 아닙니다. 의안번호(BILL_NO)가 필수이며 의안ID만으로는 조회되지 않습니다.",
    params: [
      { name: "BILL_NO", type: "STRING", required: true, description: "의안번호", example: "BILL_NO='2212749'" },
    ],
    fields: [
      field("BILL_NO", "의안번호"),
      field("BILL_NAME", "의안명"),
      field("BILL_ID", "의안ID"),
      field("SUMMARY", "제안이유 및 주요내용"),
      field("AGE", "대수"),
    ],
  },
];
