/**
 * 국회 Open API 카탈로그 (자동 생성 — 직접 수정하지 마세요)
 *
 * 생성: npx tsx scripts/build-catalog.ts
 * 생성일: 2026-12-29
 * 전체 281개 / 호출 코드 확인 276개
 */

import { type CatalogEntry } from "./catalog.js";

export const CATALOG_ENTRIES: readonly CatalogEntry[] = [
 {
  "infId": "OOWY4R001216HX11454",
  "code": "ENPRESS",
  "name": "(영문)국회 소식 및 보도자료",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "(영문)국회 소식 및 보도자료를 제공합니다.",
  "params": [
   {
    "name": "ARTC_TTL",
    "type": "STRING",
    "required": false,
    "description": "보도자료 제목",
    "example": "ARTC_TTL='보도자료 제목 검색어'  (예시) ARTC_TTL=Spea"
   }
  ],
  "fields": [
   {
    "name": "ARTC_TTL",
    "description": "보도자료 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일자"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11447",
  "code": "ENNAMEMBER",
  "name": "(영문)국회의원 정보",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "(영문)국회의원 정보를 제공합니다.",
  "params": [
   {
    "name": "NAAS_EN_NM",
    "type": "STRING",
    "required": false,
    "description": "국회의원 영문명",
    "example": "NAAS_EN_NM='국회의원 영문명 검색어'  (예시) NAAS_EN_NM=KIM"
   },
   {
    "name": "NAAS_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원 코드",
    "example": "NAAS_CD='국회의원 코드 검색어'  (예시) NAAS_CD=2WQ6"
   }
  ],
  "fields": [
   {
    "name": "NAAS_EN_NM",
    "description": "국회의원 영문명"
   },
   {
    "name": "NTR_DIV",
    "description": "성별"
   },
   {
    "name": "BTH_GBN_NM",
    "description": "생일구분코드"
   },
   {
    "name": "BIRDY_DT",
    "description": "생일일자"
   },
   {
    "name": "PLPT_NM",
    "description": "정당명"
   },
   {
    "name": "ELECD_NM",
    "description": "선거구명"
   },
   {
    "name": "ELECD_DIV_NM",
    "description": "선거구구분명"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "CMIT_DTY_NM",
    "description": "위원회 직책명"
   },
   {
    "name": "BLNG_CMIT_NM",
    "description": "소속위원회명"
   },
   {
    "name": "RLCT_DIV_NM",
    "description": "재선구분명"
   },
   {
    "name": "GTELT_TMS",
    "description": "당선횟수"
   },
   {
    "name": "NAAS_TEL_NO",
    "description": "국회의원전화번호"
   },
   {
    "name": "NAAS_EMAIL_ADDR",
    "description": "국회의원이메일주소"
   },
   {
    "name": "NAAS_HP_URL",
    "description": "국회의원홈페이지URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11445",
  "code": "ENSPEAKERSPEECHES",
  "name": "(영문)국회의장 연설문",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "(영문)국회의장 연설문 정보를 제공합니다.",
  "params": [
   {
    "name": "SPC_TTL",
    "type": "STRING",
    "required": false,
    "description": "연설문 제목",
    "example": "SPC_TTL='연설문 제목 검색어'  (예시) SPC_TTL=Spea"
   }
  ],
  "fields": [
   {
    "name": "SPC_TTL",
    "description": "연설문 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일자"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11444",
  "code": "ENSPEAKERACTIVITI",
  "name": "(영문)국회의장 주요동정",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "(영문)국회의장 주요동정 정보를 제공합니다.",
  "params": [
   {
    "name": "MN_ACTV_TTL",
    "type": "STRING",
    "required": false,
    "description": "주요동정 제목",
    "example": "MN_ACTV_TTL='주요동정 제목 검색어'  (예시) MN_ACTV_TTL=Spea"
   }
  ],
  "fields": [
   {
    "name": "MN_ACTV_TTL",
    "description": "주요동정 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일자"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11451",
  "code": "ENSCHEDULENOTICE",
  "name": "(영문)국회일정",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "(영문)국회일정 정보를 제공합니다.",
  "params": [
   {
    "name": "CONF_SCH_DIV",
    "type": "STRING",
    "required": false,
    "description": "회의일정 구분",
    "example": "CONF_SCH_DIV='회의일정 구분 검색어'  (예시) CONF_SCH_DIV=Comm"
   },
   {
    "name": "SCH_DT",
    "type": "STRING",
    "required": false,
    "description": "일자",
    "example": "SCH_DT='일자 검색어'  (예시) SCH_DT=AUG"
   }
  ],
  "fields": [
   {
    "name": "CONF_SCH_DIV",
    "description": "회의일정 구분"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "SCH_DT",
    "description": "일자"
   },
   {
    "name": "SCH_TM",
    "description": "시간"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11449",
  "code": "ENCMITINFO",
  "name": "(영문)위원회 정보",
  "category": "의정활동별 공개",
  "org": "국회 상임위원회",
  "description": "(영문)위원회 정보를 제공합니다.",
  "params": [
   {
    "name": "CMIT_DIV_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회구분코드",
    "example": "CMIT_DIV_CD='위원회구분코드 검색어'  (예시) CMIT_DIV_CD=Standing"
   },
   {
    "name": "CMIT_NM",
    "type": "STRING",
    "required": false,
    "description": "위원회명",
    "example": "CMIT_NM='위원회명 검색어'  (예시) CMIT_NM=Land"
   }
  ],
  "fields": [
   {
    "name": "CMIT_DIV_CD",
    "description": "위원회구분코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "CRMN_NM",
    "description": "위원장명"
   },
   {
    "name": "CMTM_PSNUM",
    "description": "위원회 의원정수"
   },
   {
    "name": "CMTM_CNT",
    "description": "현위원수"
   },
   {
    "name": "LINK_URL",
    "description": "링크 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11498",
  "code": "ENBCONFBILL",
  "name": "(영문)최신 처리 의안",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "(영문)최신 처리 의안 정보를 조회합니다.",
  "params": [
   {
    "name": "BILL_NM",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NM='의안명 검색어'  (예시) BILL_NM=Spec"
   }
  ],
  "fields": [
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR_KIND_NM",
    "description": "제안자구분명"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일자"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "MSESS_RSLN_DT",
    "description": "본회의의결일자"
   },
   {
    "name": "LINK_URL",
    "description": "링크 URL"
   }
  ]
 },
 {
  "infId": "O04X68000884BE13083",
  "code": "nlhssknfaoxiofyix",
  "name": "8급 공개경쟁 채용현황",
  "category": "주제별 공개>행정>인사",
  "org": "국회사무처",
  "description": "연도별 8급 채용 직류별 채용인원 및 경쟁률 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YR='연도 검색어'  (예시) YR=2019"
   },
   {
    "name": "JBTP_NM",
    "type": "STRING",
    "required": false,
    "description": "직류",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "연도"
   },
   {
    "name": "JBTP_NM",
    "description": "직류"
   },
   {
    "name": "ADPT_NOP",
    "description": "채용인원"
   },
   {
    "name": "CMPT_RT",
    "description": "경쟁률"
   }
  ]
 },
 {
  "infId": "OTUNFG0008834Q19898",
  "code": "ncdawwizazvcivann",
  "name": "9급 공개경쟁 채용현황",
  "category": "주제별 공개>행정>인사",
  "org": "국회사무처",
  "description": "연도별 9급 채용 직류별 채용인원 및 경쟁률 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YR='연도 검색어'  (예시) YR=2018"
   },
   {
    "name": "JBTP_NM",
    "type": "STRING",
    "required": false,
    "description": "직류",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "연도"
   },
   {
    "name": "JBTP_NM",
    "description": "직류"
   },
   {
    "name": "ADPT_NOP",
    "description": "채용인원"
   },
   {
    "name": "CMPT_RT",
    "description": "경쟁률"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11479",
  "code": "BILLCNTRSVT",
  "name": "계류의안 통계",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "계류의안 통계 정보를 제공합니다.",
  "params": [],
  "fields": [
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "CONSTI_RFBIL_CNT",
    "description": "헌법개정안건수"
   },
   {
    "name": "DRFBD_CNT",
    "description": "예산안건수"
   },
   {
    "name": "STL_CNT",
    "description": "결산건수"
   },
   {
    "name": "LGSLB_ASBLM_PRPSR_CNT",
    "description": "법률안의원발의건수"
   },
   {
    "name": "LGSLB_GVRN_PRPSR_CNT",
    "description": "법률안정부발의건수"
   },
   {
    "name": "LGSLB_SUM",
    "description": "법률안합계"
   },
   {
    "name": "AGMB_CNT",
    "description": "동의안건수"
   },
   {
    "name": "RSLNB_CNT",
    "description": "결의안건수"
   },
   {
    "name": "PRPSTB_CNT",
    "description": "건의안건수"
   },
   {
    "name": "RULB_CNT",
    "description": "규칙안 건수"
   },
   {
    "name": "ELCTB_CNT",
    "description": "선출안 건수"
   },
   {
    "name": "IMPT_AGM_CNT",
    "description": "중요동의 건수"
   },
   {
    "name": "CMTM_DSCP_CNT",
    "description": "의원징계 건수"
   },
   {
    "name": "CMTM_QLF_INSC_CNT",
    "description": "의원자격심사 건수"
   },
   {
    "name": "ETC_CNT",
    "description": "기타건수"
   },
   {
    "name": "CMIT_BY_SUM",
    "description": "위원회별합계"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11518",
  "code": "VCONFPHCONFLIST",
  "name": "공청회 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "공청회 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11497",
  "code": "AUDITREPORTRESULT",
  "name": "국정감사 결과보고서",
  "category": "주제별 공개>정책",
  "org": "국회 상임위원회",
  "description": "국정감사결과보고서의 정보를 제공합니다.",
  "params": [
   {
    "name": "RPT_YR",
    "type": "STRING",
    "required": false,
    "description": "보고서 년도",
    "example": "RPT_YR='보고서 년도 검색어'  (예시) RPT_YR=2022"
   },
   {
    "name": "RPT_TTL",
    "type": "STRING",
    "required": false,
    "description": "보고서 제목",
    "example": "RPT_TTL='보고서 제목 검색어'  (예시) RPT_TTL=2022"
   }
  ],
  "fields": [
   {
    "name": "RPT_YR",
    "description": "보고서 년도"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "RPT_TTL",
    "description": "보고서 제목"
   },
   {
    "name": "PDF_DWLD_URL",
    "description": "PDF 다운 URL"
   },
   {
    "name": "HWP_DWLD_URL",
    "description": "HWP 다운 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11507",
  "code": "VCONFAPIGCONFLIST",
  "name": "국정감사 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "국정감사 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11418",
  "code": "INVESTREPORTRESULT",
  "name": "국정조사 결과보고서",
  "category": "주제별 공개>정책",
  "org": "국회 상임위원회",
  "description": "국정조사 결과보고서의 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_NM",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NM='의안명 검색어'  (예시) BILL_NM=용산"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "RGS_PRSNT_DT",
    "description": "본회의 심의 상정일"
   },
   {
    "name": "RGS_RSLN_DT",
    "description": "본회의 심의 의결일"
   },
   {
    "name": "HWP_DWLD_URL",
    "description": "PDF 다운 URL"
   },
   {
    "name": "PDF_DWLD_URL",
    "description": "HWP 다운 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11508",
  "code": "VCONFPIPCONFLIST",
  "name": "국정조사 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "국정조사 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OI75DS001208ZW14781",
  "code": "TBPRESSCONF",
  "name": "국회 기자회견장 사용현황",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회 기자회견장 월별 사용 현황을 공개합니다.",
  "params": [],
  "fields": [
   {
    "name": "USE_START_DT",
    "description": "일시"
   },
   {
    "name": "USER_NM",
    "description": "사용권자"
   },
   {
    "name": "POLY_NM",
    "description": "당명"
   },
   {
    "name": "CONT",
    "description": "내용"
   }
  ]
 },
 {
  "infId": "OC9MRL000922KH15936",
  "code": "ntexdxjbamdpccvnt",
  "name": "국회 및 국회사무처 소관 법인별 보조금 예산",
  "category": "주제별 공개>행정>법무",
  "org": "국회사무처",
  "description": "국회 및 국회사무처 소관 법인별 보조금 예산 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='2020'"
   },
   {
    "name": "INST_NM",
    "type": "STRING",
    "required": false,
    "description": "기관명",
    "example": "INST_NM='기관명 검색어'  (예시) INST_NM=국회국제"
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "BDG_TAMT",
    "description": "예산총액(천원)"
   }
  ]
 },
 {
  "infId": "OCLLF20008904J19487",
  "code": "noahbdisawgzvhooq",
  "name": "국회 보유 자산(건물)",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회 보유 건물에 대한 주소, 면적, 금액 정보를 제공합니다.",
  "params": [
   {
    "name": "DIV_NM",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": ""
   },
   {
    "name": "BLDG_NM",
    "type": "STRING",
    "required": false,
    "description": "건물",
    "example": ""
   },
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='2020'"
   }
  ],
  "fields": [
   {
    "name": "DIV_NM",
    "description": "구분"
   },
   {
    "name": "BLDG_NM",
    "description": "건물"
   },
   {
    "name": "ARE",
    "description": "면적(㎡)"
   },
   {
    "name": "FLSP",
    "description": "면적(평)"
   },
   {
    "name": "AMT",
    "description": "금액"
   },
   {
    "name": "YR",
    "description": "년도"
   }
  ]
 },
 {
  "infId": "OTL4B3000889YI11365",
  "code": "nujvlukkawoxnwvmg",
  "name": "국회 보유 자산(전체)",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회 토지, 건물, 공작물, 입목죽, 무체재산과 관련된 보유 자산 정보를 제공합니다.",
  "params": [
   {
    "name": "DIV_NM",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": ""
   },
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='년도 검색어'  (예시) YR=2020"
   }
  ],
  "fields": [
   {
    "name": "ARE",
    "description": "수량"
   },
   {
    "name": "AMT",
    "description": "금액(원)"
   },
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "DIV_NM",
    "description": "구분"
   }
  ]
 },
 {
  "infId": "OWKPDF000891EB10683",
  "code": "nvkhvcvvavafkjqca",
  "name": "국회 보유 자산(토지)",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회 보유 토지에 대한 주소, 면적, 금액 정보를 제공합니다.",
  "params": [
   {
    "name": "DIV_NM",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": ""
   },
   {
    "name": "ADDR",
    "type": "STRING",
    "required": false,
    "description": "주소",
    "example": "ADDR='주소 검색어'  (예시) ADDR=강원도"
   },
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='2020'"
   }
  ],
  "fields": [
   {
    "name": "DIV_NM",
    "description": "구분"
   },
   {
    "name": "ADDR",
    "description": "주소"
   },
   {
    "name": "ARE",
    "description": "면적(㎡)"
   },
   {
    "name": "FLSP",
    "description": "면적(평)"
   },
   {
    "name": "AMT",
    "description": "금액"
   },
   {
    "name": "YR",
    "description": "년도"
   }
  ]
 },
 {
  "infId": "O8FQ4U000888KF14544",
  "code": "nabhvpvoadjjlckgw",
  "name": "국회 시설물 안내",
  "category": "주제별 공개>국민참여",
  "org": "국회사무처",
  "description": "국회의사당, 의원회관, 국회도서관, 국회의정관, 방문자센터 시설물 정보를 제공합니다.",
  "params": [
   {
    "name": "FCLT_NM",
    "type": "STRING",
    "required": false,
    "description": "시설물명",
    "example": ""
   },
   {
    "name": "COMPLTN_DYS",
    "type": "STRING",
    "required": false,
    "description": "준공년월일",
    "example": "COMPLTN_DYS='준공년월일 검색어'  (예시) COMPLTN_DYS=1975년"
   }
  ],
  "fields": [
   {
    "name": "FCLT_NM",
    "description": "시설물명"
   },
   {
    "name": "YY_ARE",
    "description": "연면적"
   },
   {
    "name": "ARCTC_ARE",
    "description": "건축면적"
   },
   {
    "name": "FLOR_SZ",
    "description": "층수(지상/지하)"
   },
   {
    "name": "COMPLTN_DYS",
    "description": "준공년월일"
   },
   {
    "name": "RMK",
    "description": "비고"
   }
  ]
 },
 {
  "infId": "O610V6000952AV17729",
  "code": "nneiozjtawpqhaidq",
  "name": "국회개방행사 일정",
  "category": "주제별 공개>국민참여",
  "org": "국회사무처",
  "description": "국회에서 주최하는 국회개방행사 관련 정보를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=국민의"
   },
   {
    "name": "CATEGORY_NM",
    "type": "STRING",
    "required": false,
    "description": "구분명",
    "example": "CATEGORY_NM='구분명 검색어'  (예시) CATEGORY_NM=[체험프"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "DT",
    "description": "일시"
   },
   {
    "name": "ETC_CHAR11",
    "description": "장소"
   },
   {
    "name": "ARTICLE_TEXT",
    "description": "내용"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   },
   {
    "name": "ATTACH_URL",
    "description": "첨부파일URL"
   },
   {
    "name": "CATEGORY_NM",
    "description": "구분명"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11538",
  "code": "OPNZLSTNARA",
  "name": "국회기록원 업무추진비 집행현황",
  "category": "주제별 공개>행정>기획·조정",
  "org": "국회기록원",
  "description": "국회기록원 실·국장급 부서장 업무추진비 집행내역 정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='생산년월 검색어'  (예시) PRDC_YM_NM=2021년"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=2011년"
   },
   {
    "name": "INST_NM",
    "type": "STRING",
    "required": false,
    "description": "기관명",
    "example": "INST_NM='기관명 검색어'  (예시) INST_NM=국회도서"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11540",
  "code": "NARAANUREPORT",
  "name": "국회기록원 연차보고서",
  "category": "주제별 공개>행정>기획·조정",
  "org": "국회기록원",
  "description": "국회기록원 연차보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "WRITER",
    "type": "STRING",
    "required": false,
    "description": "작성자",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "WRITER",
    "description": "작성자"
   },
   {
    "name": "REG_DTTM",
    "description": "작성일"
   },
   {
    "name": "DETAIL_URL",
    "description": "상세 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11539",
  "code": "OPNZLST01NARA",
  "name": "국회기록원 정보목록",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회기록원",
  "description": "국회기록원에서 제공하는 정보목록 정보입니다.",
  "params": [],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "첨부파일ID"
   }
  ]
 },
 {
  "infId": "OAUD9V000973QN17203",
  "code": "nkyhxppmamrzejhij",
  "name": "국회뉴스ON_국회는 지금",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"국회는 지금\" 과 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "OU29AR0009890A11079",
  "code": "noxbiocwawvechjkc",
  "name": "국회뉴스ON_국회동향기타",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"국회동향기타\" 와 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "V_BODY",
    "type": "STRING",
    "required": false,
    "description": "기사내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "OOG5NZ000976EC12112",
  "code": "ngwksdbiacfrifqsi",
  "name": "국회뉴스ON_그건 이렇습니다",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"그건 이렇습니다\" 와 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "O01TEW000977U011862",
  "code": "nyazvvwaarapcotdp",
  "name": "국회뉴스ON_발행물 및 보고서",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"발행물 및 보고서\" 와 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "O9KCDC000980U619570",
  "code": "nepfnxudavtvchtlu",
  "name": "국회뉴스ON_보좌진 이야기",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"보좌진 이야기\" 와 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "URL_LINK",
    "type": "STRING",
    "required": false,
    "description": "기사 URL",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "OL39BM000986V214201",
  "code": "ncnyddauatqkofnfe",
  "name": "국회뉴스ON_부의장동향",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"부의장동향\" 과 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "O3VXPE000987AB14703",
  "code": "navxqzpzafxazsobg",
  "name": "국회뉴스ON_사무총장동향",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"사무총장동향\" 과 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "OQ0WH1000975M912523",
  "code": "ngnldmexasfdsgjaa",
  "name": "국회뉴스ON_상임위·본회의",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"상임위·본회의\" 와 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "O4UTN7000934TV19125",
  "code": "nrjoiyzqaxpwfzuut",
  "name": "국회뉴스ON_외부기고",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"외부기고\" 와 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "O5MSQF0009823A15643",
  "code": "ntbzdcigaongnbfxc",
  "name": "국회뉴스ON_의원 입법안",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"의원 입법안\" 과 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "O4BV430009830710440",
  "code": "nkulntiravezskrjd",
  "name": "국회뉴스ON_의원실 행사",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"의원실 행사\" 와 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "O93OTI000979JV17987",
  "code": "nzsmstfjaswvtbzii",
  "name": "국회뉴스ON_의원의 맛과멋",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"의원의 맛과멋\" 과 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "OJUGHY0009848Z17162",
  "code": "nknsekyoahvonwlll",
  "name": "국회뉴스ON_의장동향",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "바르고 공정한 국회소식인 국회뉴스ON의 \"의장동향\" 과 관련된 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "V_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "V_TITLE",
    "description": "제목"
   },
   {
    "name": "URL_LINK",
    "description": "기사 URL"
   },
   {
    "name": "DATE_LASTMODIFIED",
    "description": "최종수정일"
   },
   {
    "name": "DATE_RELEASED",
    "description": "기사작성일"
   },
   {
    "name": "V_BODY",
    "description": "기사내용"
   }
  ]
 },
 {
  "infId": "O7OLVS0011544713501",
  "code": "ncfunqmvaeyhftgsq",
  "name": "국회도서관 기타 행정정보 공표",
  "category": "주제별 공개>국민참여",
  "org": "국회도서관",
  "description": "국회도서관은 「공공기관의 정보공개에 관한 법률」 제7조에 따라 공공기관의 장이 정하는 정보 등에 대하여 국민의 정보공개 청구가 없더라도 사전에 공개 범위, 주기, 시기 및 방법 등 행정정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM='생산년월 검색어'  (예시) PRDC_YM=2021"
   },
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='생산년월 검색어'  (예시) PRDC_YM_NM=2021년"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=1.2018년"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "CTGR_CD",
    "description": "분류항목코드"
   },
   {
    "name": "CTGR_NM",
    "description": "분류항목"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OK160H001152I912731",
  "code": "nqxsurgrayxndzwjf",
  "name": "국회도서관 사업에 관한 행정정보 공표",
  "category": "주제별 공개>국민참여",
  "org": "국회도서관",
  "description": "국회도서관은 「공공기관의 정보공개에 관한 법률」 제7조에 따라 국가의 시책으로 시행하는 공사(工事) 등 대규모 예산이 투입되는 사업에 관한 정보 등에 대하여 국민의 정보공개 청구가 없더라도 사전에 공개 범위, 주기, 시기 및 방법 등 행정정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM='생산년월 검색어'  (예시) PRDC_YM=2021"
   },
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='생산년월 검색어'  (예시) PRDC_YM_NM=2021년"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=1.2018년"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "CTGR_CD",
    "description": "분류항목코드"
   },
   {
    "name": "CTGR_NM",
    "description": "분류항목"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OTA0YC001127RJ11880",
  "code": "ngqoyjbkaxutcpmot",
  "name": "국회도서관 업무추진비 집행현황",
  "category": "주제별 공개>행정>기획·조정",
  "org": "국회도서관",
  "description": "국회도서관 실·국장급 부서장 업무추진비 집행내역 정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM='생산년월 검색어'  (예시) PRDC_YM=2021"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=2011년"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11426",
  "code": "NANETPBLMYEAR",
  "name": "국회도서관 연간보고서",
  "category": "보고서ㆍ발간물",
  "org": "",
  "description": "국회도서관 연간보고서의 정보를 제공합니다.",
  "params": [
   {
    "name": "PBLM_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간물 제목",
    "example": "PBLM_TTL='발간물 제목 검색어'  (예시) PBLM_TTL=국회도서"
   }
  ],
  "fields": [
   {
    "name": "PBLM_TTL",
    "description": "발간물 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "DWLD_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OXN4AR0009078I18280",
  "code": "nbtkkkcoaffclmwoc",
  "name": "국회도서관 정보공개청구 처리현황 목록",
  "category": "주제별 공개>국민참여>정보공개제도",
  "org": "국회사무처",
  "description": "국회도서관 정보공개청구 처리현황 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='년도 검색어'  (예시) YR=null"
   },
   {
    "name": "SN",
    "type": "STRING",
    "required": false,
    "description": "일련번호",
    "example": "SN='도서관비13-1'"
   },
   {
    "name": "DEMD_RSON",
    "type": "STRING",
    "required": false,
    "description": "청구사항>청구내용",
    "example": "DEMD_RSON='청구사항>청구내용 검색어'  (예시) DEMD_RSON=갤럭시파이오니어"
   },
   {
    "name": "OPB_FOM_NM",
    "type": "STRING",
    "required": false,
    "description": "청구사항>공개형태",
    "example": ""
   },
   {
    "name": "CHRG_DEPT_NM",
    "type": "STRING",
    "required": false,
    "description": "결정내용>담당부서",
    "example": ""
   },
   {
    "name": "DCS_DIV",
    "type": "STRING",
    "required": false,
    "description": "결정내용>결정구분",
    "example": "DCS_DIV='null'"
   },
   {
    "name": "OPB_RSON",
    "type": "STRING",
    "required": false,
    "description": "결정내용>공개내용",
    "example": "OPB_RSON='결정내용>공개내용 검색어'  (예시) OPB_RSON=2013"
   },
   {
    "name": "CLSD_RSON",
    "type": "STRING",
    "required": false,
    "description": "결정내용>비공개(부분공개) 내용 및 사유",
    "example": "CLSD_RSON='결정내용>비공개(부분공개) 내용 및 사유 검색어'  (예시) CLSD_RSON=-청구정보내용"
   },
   {
    "name": "OPB_MTH",
    "type": "STRING",
    "required": false,
    "description": "처리사항>공개방법",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "SN",
    "description": "일련번호"
   },
   {
    "name": "DEMD_RSON",
    "description": "청구사항>청구내용"
   },
   {
    "name": "OPB_FOM_NM",
    "description": "청구사항>공개형태"
   },
   {
    "name": "CHRG_DEPT_NM",
    "description": "결정내용>담당부서"
   },
   {
    "name": "DCS_DIV",
    "description": "결정내용>결정구분"
   },
   {
    "name": "OPB_RSON",
    "description": "결정내용>공개내용"
   },
   {
    "name": "CLSD_RSON",
    "description": "결정내용>비공개(부분공개) 내용 및 사유"
   },
   {
    "name": "DCS_NTC_DT",
    "description": "결정내용>결정통지일자"
   },
   {
    "name": "OPB_DT",
    "description": "처리사항>공개일자"
   },
   {
    "name": "OPB_MTH",
    "description": "처리사항>공개방법"
   }
  ]
 },
 {
  "infId": "OVDCJU001123OF14595",
  "code": "nksbnuwbamgztpotg",
  "name": "국회도서관 정보목록",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회도서관",
  "description": "국회도서관이 보유ㆍ관리하는 정보에 대하여 국민이 쉽게 알 수 있도록 단위업무명, 문서제목, 담당자, 보존기간, 공개여부 등 정보목록을 분기별로 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='생산년월 검색어'  (예시) PRDC_YM_NM=2021년"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=2013.1-2015.11"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "첨부파일ID"
   }
  ]
 },
 {
  "infId": "ODI720001121MP14647",
  "code": "nxycgjkkayfqaynjz",
  "name": "국회도서관 정책에 관한 행정정보 공표",
  "category": "주제별 공개>국민참여",
  "org": "국회도서관",
  "description": "국회도서관은 「공공기관의 정보공개에 관한 법률」 제7조에 따라 국민생활에 매우 큰 영향을 미치는 정책에 관한 정보 등에 대하여 국민의 정보공개 청구가 없더라도 사전에 공개 범위, 주기, 시기 및 방법 등 행정정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM='생산년월 검색어'  (예시) PRDC_YM=2021"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=1.2018년"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "CTGR_CD",
    "description": "분류항목코드"
   },
   {
    "name": "CTGR_NM",
    "description": "분류항목"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OD0T6I001156CA16296",
  "code": "nzkdlzgoadvnlcubt",
  "name": "국회도서관 정책연구용역 보고서",
  "category": "보고서ㆍ발간물>국회도서관",
  "org": "국회도서관",
  "description": "국회도서관 정책연구용역 보고서 입니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "SYSATTACH1",
    "description": "파일링크"
   },
   {
    "name": "REG_DATE",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11443",
  "code": "ALLNANETPBLM",
  "name": "국회도서관 제공 자료 통합 API",
  "category": "보고서ㆍ발간물",
  "org": "국회도서관",
  "description": "국회도서관 제공 자료 통합 API 의 정보를 제공합니다.",
  "params": [
   {
    "name": "MTR_DIV",
    "type": "STRING",
    "required": false,
    "description": "발간자료구분",
    "example": "MTR_DIV='발간자료구분 검색어'  (예시) MTR_DIV=최신외국"
   },
   {
    "name": "MTR_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간자료제목",
    "example": "MTR_TTL='발간자료제목 검색어'  (예시) MTR_TTL=법의관"
   }
  ],
  "fields": [
   {
    "name": "MTR_DIV",
    "description": "발간자료구분"
   },
   {
    "name": "MTR_TTL",
    "description": "발간자료제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OJAMPB0011929O11426",
  "code": "nmpmwlsxaavvjbizm",
  "name": "국회도서관 행정감시 행정정보 공표",
  "category": "주제별 공개>국민참여",
  "org": "국회도서관",
  "description": "국회도서관은 「공공기관의 정보공개에 관한 법률」 제7조에 따라 예산집행의 내용과 사업평가 결과 등 행정감시를 위하여 필요한 정보 등에 대하여 국민의 정보공개 청구가 없더라도 사전에 공개 범위, 주기, 시기 및 방법 등 행정정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='생산년월 검색어'  (예시) PRDC_YM_NM=2021년"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=1.2018년"
   },
   {
    "name": "INST_NM",
    "type": "STRING",
    "required": false,
    "description": "기관명",
    "example": "INST_NM='기관명 검색어'  (예시) INST_NM=국회도서"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "CTGR_CD",
    "description": "분류항목코드"
   },
   {
    "name": "CTGR_NM",
    "description": "분류항목"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OZ2W6L0011539T11384",
  "code": "ndauywbhawaofrtlq",
  "name": "국회도서관 행정정보 공표목록",
  "category": "주제별 공개>국민참여",
  "org": "국회도서관",
  "description": "국회도서관은 「공공기관의 정보공개에 관한 법률」 제7조에 따라 국민생활에 큰 영향을 미치는 주요 정책에 관한 정보, 대규모 예산이 투입되는 주요 사업에 관한 정보, 예산집행의 내용과 사업명 등 행정감시를 위하여 필요한 정보, 그 밖에 공공기관의 장이 정보 등에 대하여 국민의 정보공개 청구가 없더라도 사전에 공개 범위, 주기, 시기, 방법 등 행정정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='생산년월 검색어'  (예시) PRDC_YM_NM=2021년"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=1.2018년"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "CTGR_CD",
    "description": "분류항목코드"
   },
   {
    "name": "CTGR_NM",
    "description": "분류항목"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OSKTB0000948E917810",
  "code": "npfoswpxawimahqlt",
  "name": "국회문화극장 공연 일정",
  "category": "주제별 공개>국민참여",
  "org": "국회사무처",
  "description": "국회에서 주최하는 공연 관련 정보를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=국민의"
   },
   {
    "name": "RE_DT",
    "type": "STRING",
    "required": false,
    "description": "관람예약",
    "example": "RE_DT='2020-01-06 (월) ~ 2020-01-15 (수)'"
   },
   {
    "name": "DT",
    "type": "STRING",
    "required": false,
    "description": "일시",
    "example": "DT='2021-12-02(목) 09:00 ~ 2021-12-28(화) 18:00'"
   },
   {
    "name": "ETC_CHAR11",
    "type": "STRING",
    "required": false,
    "description": "장소",
    "example": "ETC_CHAR11='장소 검색어'  (예시) ETC_CHAR11=의원회관"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "RE_DT",
    "description": "관람예약"
   },
   {
    "name": "DT",
    "description": "일시"
   },
   {
    "name": "ETC_CHAR11",
    "description": "장소"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   }
  ]
 },
 {
  "infId": "OCFWMF000949MH18411",
  "code": "nfzxkpetatunooatq",
  "name": "국회문화극장 영화 일정",
  "category": "주제별 공개>국민참여",
  "org": "국회사무처",
  "description": "국회에서 주최하는 영화 상영 관련 정보를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=국민의"
   },
   {
    "name": "RE_DT",
    "type": "STRING",
    "required": false,
    "description": "관람예약",
    "example": "RE_DT='2020-01-06 (월) ~ 2020-01-15 (수)'"
   },
   {
    "name": "DT",
    "type": "STRING",
    "required": false,
    "description": "일시",
    "example": "DT='2021-12-02(목) 09:00 ~ 2021-12-28(화) 18:00'"
   },
   {
    "name": "ETC_CHAR11",
    "type": "STRING",
    "required": false,
    "description": "장소",
    "example": "ETC_CHAR11='장소 검색어'  (예시) ETC_CHAR11=의원회관"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "RE_DT",
    "description": "관람예약"
   },
   {
    "name": "DT",
    "description": "일시"
   },
   {
    "name": "ETC_CHAR11",
    "description": "장소"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   }
  ]
 },
 {
  "infId": "OHN9XR001210S614262",
  "code": "FORUM",
  "name": "국회미래연구원 미래포럼",
  "category": "보고서ㆍ발간물>미래연구원",
  "org": "국회미래연구원",
  "description": "미래연구원이 주관하는 각종 포럼, 세미나, 좌담회 자료를 제공합니다.",
  "params": [],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "PLANNER",
    "description": "기획자"
   },
   {
    "name": "PANAL",
    "description": "패널"
   },
   {
    "name": "REG_DTTM",
    "description": "작성일"
   },
   {
    "name": "OPEN_DTTM",
    "description": "개최일"
   },
   {
    "name": "DIV",
    "description": "구분"
   }
  ]
 },
 {
  "infId": "OPP4KM0012097716578",
  "code": "BRIEF",
  "name": "국회미래연구원 브리프형 심층분석 보고서",
  "category": "보고서ㆍ발간물>미래연구원",
  "org": "국회미래연구원",
  "description": "주요 미래이슈를 분석한 내용을 토대로 국가의 미래전략을 제시합니다.",
  "params": [],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "CHIEF_RESRCH",
    "description": "연구 책임자"
   },
   {
    "name": "REG_DTTM",
    "description": "작성일"
   },
   {
    "name": "DETAIL_URL",
    "description": "상세 URL"
   }
  ]
 },
 {
  "infId": "O6V35E001197UE12021",
  "code": "RESREPORT",
  "name": "국회미래연구원 연구보고서",
  "category": "보고서ㆍ발간물>미래연구원",
  "org": "국회미래연구원",
  "description": "미래 환경 변화의 예측·분석, 국가 중장기 발전전략, 미래 데이터 축적 및 활용 등의 연구결과 정보를 제공합니다.",
  "params": [],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "CHIEF_RESRCH",
    "description": "연구 책임자"
   },
   {
    "name": "REG_DTTM",
    "description": "작성일"
   },
   {
    "name": "DETAIL_URL",
    "description": "상세 URL"
   }
  ]
 },
 {
  "infId": "OX4XHR001211RB17826",
  "code": "ANUREPORT",
  "name": "국회미래연구원 연차보고서",
  "category": "보고서ㆍ발간물>미래연구원",
  "org": "국회미래연구원",
  "description": "국회미래연구원의 연도별 연구사업, 주요활동, 연구사업 방향 등을 제공합니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "WRITER",
    "type": "STRING",
    "required": false,
    "description": "작성자",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "WRITER",
    "description": "작성자"
   },
   {
    "name": "REG_DTTM",
    "description": "작성일"
   },
   {
    "name": "DETAIL_URL",
    "description": "상세 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11450",
  "code": "ALLNAFIPBLM",
  "name": "국회미래연구원 제공 자료 통합 API",
  "category": "보고서ㆍ발간물",
  "org": "국회미래연구원",
  "description": "국회미래연구원 제공 자료 통합 API의 정보를 제공합니다.",
  "params": [
   {
    "name": "MTR_DIV",
    "type": "STRING",
    "required": false,
    "description": "발간자료구분",
    "example": "MTR_DIV='발간자료구분 검색어'  (예시) MTR_DIV=미래생각"
   },
   {
    "name": "MTR_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간자료제목",
    "example": "MTR_TTL='발간자료제목 검색어'  (예시) MTR_TTL=누리호"
   }
  ],
  "fields": [
   {
    "name": "MTR_DIV",
    "description": "발간자료구분"
   },
   {
    "name": "MTR_TTL",
    "description": "발간자료제목"
   },
   {
    "name": "PUBLCO_NM",
    "description": "출판사"
   },
   {
    "name": "PUBLCO_YEAR",
    "description": "출판년도"
   },
   {
    "name": "AUT_NM",
    "description": "담당자"
   },
   {
    "name": "FRUM_PANL_NM",
    "description": "미래포럼 패널"
   },
   {
    "name": "FRUM_OPB_DT",
    "description": "미래포럼 개최일"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11429",
  "code": "EVENTSCHEDULEMUSEUM",
  "name": "국회박물관 행사 일정",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회박물관 행사 일정 정보를 제공합니다.",
  "params": [
   {
    "name": "ARTC_TTL",
    "type": "STRING",
    "required": false,
    "description": "행사제목",
    "example": "ARTC_TTL='행사제목 검색어'  (예시) ARTC_TTL=어린이박"
   }
  ],
  "fields": [
   {
    "name": "ARTC_TTL",
    "description": "행사제목"
   },
   {
    "name": "AVDV_START_DT",
    "description": "행사 시작 일자"
   },
   {
    "name": "AVDV_END_DT",
    "description": "행사 종료 일자"
   },
   {
    "name": "PLC_NM",
    "description": "장소명"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11441",
  "code": "ALLNASPBLM",
  "name": "국회발간물 통합 API",
  "category": "보고서ㆍ발간물",
  "org": "국회사무처",
  "description": "국회발간물 통합 API의 정보를 제공합니다.",
  "params": [
   {
    "name": "MTR_DIV",
    "type": "STRING",
    "required": false,
    "description": "발간자료구분",
    "example": "MTR_DIV='발간자료구분 검색어'  (예시) MTR_DIV=법제기준"
   },
   {
    "name": "MTR_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간자료제목",
    "example": "MTR_TTL='발간자료제목 검색어'  (예시) MTR_TTL=현행"
   }
  ],
  "fields": [
   {
    "name": "MTR_DIV",
    "description": "발간자료구분"
   },
   {
    "name": "MTR_TTL",
    "description": "발간자료제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OCSMEJ000953O916134",
  "code": "noqtcnaiatcpgepvt",
  "name": "국회방송 편성표",
  "category": "주제별 공개>국민참여",
  "org": "국회사무처",
  "description": "국회방송국 방송편성표 정보를제공합니다.",
  "params": [
   {
    "name": "ADD_DISCRIPT",
    "type": "STRING",
    "required": false,
    "description": "부제",
    "example": "ADD_DISCRIPT='부제 검색어'  (예시) ADD_DISCRIPT=\t적도의"
   },
   {
    "name": "PRO_TITLE",
    "type": "STRING",
    "required": false,
    "description": "방송프로그램",
    "example": "PRO_TITLE='방송프로그램 검색어'  (예시) PRO_TITLE=생명사다리"
   },
   {
    "name": "FORMATION_TIME",
    "type": "STRING",
    "required": false,
    "description": "방영시간",
    "example": "FORMATION_TIME='2021-12-05 23:00:00'"
   },
   {
    "name": "FORMATION_DT",
    "type": "STRING",
    "required": true,
    "description": "방영일자",
    "example": "FORMATION_DT='2021-12-05'"
   }
  ],
  "fields": [
   {
    "name": "ADD_DISCRIPT",
    "description": "부제"
   },
   {
    "name": "PRO_TITLE",
    "description": "방송프로그램"
   },
   {
    "name": "LINK_URL",
    "description": "링크"
   },
   {
    "name": "FORMATION_TIME",
    "description": "방영시간"
   },
   {
    "name": "FORMATION_DT",
    "description": "방영일자"
   }
  ]
 },
 {
  "infId": "O2PLAU000882CD18776",
  "code": "nwaglmniarckeuvuh",
  "name": "국회사무처 1억원 이상 계약 현황",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회사무처 1억원 이상 공사·물품 용역 계약현황 정보를 제공합니다.",
  "params": [
   {
    "name": "CTR_NM",
    "type": "STRING",
    "required": false,
    "description": "계약건명",
    "example": ""
   },
   {
    "name": "CTR_OJ_NM",
    "type": "STRING",
    "required": false,
    "description": "계약상대자",
    "example": ""
   },
   {
    "name": "CTR_MTH",
    "type": "STRING",
    "required": false,
    "description": "계약방법",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CTR_RDT",
    "description": "계약일자"
   },
   {
    "name": "CTR_NM",
    "description": "계약건명"
   },
   {
    "name": "CTR_AMT",
    "description": "계약금액(원)"
   },
   {
    "name": "CTR_OJ_NM",
    "description": "계약상대자"
   },
   {
    "name": "CTR_MTH",
    "description": "계약방법"
   }
  ]
 },
 {
  "infId": "OFJHWN000881T019291",
  "code": "niqfwqfuaazozqwrj",
  "name": "국회사무처 2천만원 이상 수의계약 현황",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회사무처 2천만원 이상 수의 계약 현황",
  "params": [
   {
    "name": "CTR_NM",
    "type": "STRING",
    "required": false,
    "description": "계약건명",
    "example": ""
   },
   {
    "name": "CTR_OJ_NM",
    "type": "STRING",
    "required": false,
    "description": "계약상대자",
    "example": ""
   },
   {
    "name": "CTR_MTH",
    "type": "STRING",
    "required": false,
    "description": "계약방법",
    "example": ""
   },
   {
    "name": "PRVCTRT_RSON",
    "type": "STRING",
    "required": false,
    "description": "수의계약사유",
    "example": "PRVCTRT_RSON='수의계약사유 검색어'  (예시) PRVCTRT_RSON=경쟁입찰을"
   }
  ],
  "fields": [
   {
    "name": "CTR_RDT",
    "description": "계약일자"
   },
   {
    "name": "CTR_NM",
    "description": "계약건명"
   },
   {
    "name": "CTR_AMT",
    "description": "계약금액"
   },
   {
    "name": "CTR_OJ_NM",
    "description": "계약상대자"
   },
   {
    "name": "CTR_MTH",
    "description": "계약방법"
   },
   {
    "name": "PRVCTRT_RSON",
    "description": "수의계약사유"
   }
  ]
 },
 {
  "infId": "OU9HJK001126JG15339",
  "code": "nalacaiwauxiynsxt",
  "name": "국회사무처 업무추진비 집행현황",
  "category": "주제별 공개>행정>기획·조정",
  "org": "국회사무처",
  "description": "국회사무처 총·차장 및 실·국장급 부서장 업무추진비 집행내역을 공개합니다.",
  "params": [
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='2021년 11월'"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=2011년"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "O6MZOL000912ZG15427",
  "code": "ngktubbaavswhlnle",
  "name": "국회사무처 정보공개청구 처리현황 목록",
  "category": "주제별 공개>국민참여>정보공개제도",
  "org": "국회사무처",
  "description": "국회사무처의 정보공개 처리현황을 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='2021'"
   },
   {
    "name": "SN",
    "type": "STRING",
    "required": false,
    "description": "일련번호",
    "example": "SN='21-99'"
   },
   {
    "name": "DEMD_RSON",
    "type": "STRING",
    "required": false,
    "description": "청구사항>청구내용",
    "example": "DEMD_RSON='청구사항>청구내용 검색어'  (예시) DEMD_RSON=국회공무원"
   },
   {
    "name": "CHRG_DEPT_NM",
    "type": "STRING",
    "required": false,
    "description": "결정내용>담당부서",
    "example": ""
   },
   {
    "name": "DCS_DIV",
    "type": "STRING",
    "required": false,
    "description": "결정내용>결정구분",
    "example": "DCS_DIV='취하'"
   },
   {
    "name": "OPB_RSON",
    "type": "STRING",
    "required": false,
    "description": "결정내용>공개내용",
    "example": "OPB_RSON='결정내용>공개내용 검색어'  (예시) OPB_RSON=회의참석자"
   },
   {
    "name": "CLSD_RSON",
    "type": "STRING",
    "required": false,
    "description": "결정내용>비공개(부분공개) 내용 및 사유",
    "example": "CLSD_RSON='결정내용>비공개(부분공개) 내용 및 사유 검색어'  (예시) CLSD_RSON=보조금"
   },
   {
    "name": "DCS_NTC_DT",
    "type": "STRING",
    "required": false,
    "description": "결정내용>결정통지일자",
    "example": "DCS_NTC_DT='결정내용>결정통지일자 검색어'  (예시) DCS_NTC_DT=null"
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "SN",
    "description": "일련번호"
   },
   {
    "name": "DEMD_RSON",
    "description": "청구사항>청구내용"
   },
   {
    "name": "OPB_FOM_NM",
    "description": "청구사항>공개형태"
   },
   {
    "name": "CHRG_DEPT_NM",
    "description": "결정내용>담당부서"
   },
   {
    "name": "DCS_DIV",
    "description": "결정내용>결정구분"
   },
   {
    "name": "OPB_RSON",
    "description": "결정내용>공개내용"
   },
   {
    "name": "CLSD_RSON",
    "description": "결정내용>비공개(부분공개) 내용 및 사유"
   },
   {
    "name": "DCS_NTC_DT",
    "description": "결정내용>결정통지일자"
   },
   {
    "name": "OPB_DT",
    "description": "처리사항>공개일자"
   },
   {
    "name": "OPB_MTH",
    "description": "처리사항>공개방법"
   }
  ]
 },
 {
  "infId": "O71AP8001122ZZ10743",
  "code": "ntmgtbxwaqrkrklzn",
  "name": "국회사무처 정보목록",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회사무처",
  "description": "국회사무처가 보유ㆍ관리하는 정보에 대하여 문서제목, 담당자, 보존기간, 공개구분 등이 포함된 정보목록을 파일로 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='생산년월 검색어'  (예시) PRDC_YM_NM=2021년"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=2013.1-2015.11"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "첨부파일ID"
   }
  ]
 },
 {
  "infId": "OLI05G0011283N16926",
  "code": "nknmvzexapgiarqcd",
  "name": "국회예산정책처 업무추진비 집행현황",
  "category": "주제별 공개>행정>기획·조정",
  "org": "국회예산정책처",
  "description": "국회예산정책처 실·국장급 부서장 업무추진비 집행내역 정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM='생산년월 검색어'  (예시) PRDC_YM=2021"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=2011년"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "O0KGG20011857W15853",
  "code": "nkcyfxwnanwqvlysg",
  "name": "국회예산정책처 연차보고서",
  "category": "주제별 공개>행정>기획·조정",
  "org": "국회예산정책처",
  "description": "국회예산정책처 연차보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "ETC_CATE2",
    "description": "분야"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "O8OFB2000905T918825",
  "code": "niykgszzaqxzdejiz",
  "name": "국회예산정책처 정보공개청구 처리현황 목록",
  "category": "주제별 공개>국민참여>정보공개제도",
  "org": "국회사무처",
  "description": "국회예산정책처의 정보공개 처리현황을 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='년도 검색어'  (예시) YR=2021"
   },
   {
    "name": "SN",
    "type": "STRING",
    "required": false,
    "description": "일련번호",
    "example": "SN='21-9'"
   },
   {
    "name": "DEMD_RSON",
    "type": "STRING",
    "required": false,
    "description": "청구사항>청구내용",
    "example": "DEMD_RSON='청구사항>청구내용 검색어'  (예시) DEMD_RSON=1.19대국회"
   },
   {
    "name": "OPB_FOM_NM",
    "type": "STRING",
    "required": false,
    "description": "청구사항>공개형태",
    "example": ""
   },
   {
    "name": "CHRG_DEPT_NM",
    "type": "STRING",
    "required": false,
    "description": "결정내용>담당부서",
    "example": ""
   },
   {
    "name": "DCS_DIV",
    "type": "STRING",
    "required": false,
    "description": "결정내용>결정구분",
    "example": "DCS_DIV='취하'"
   },
   {
    "name": "OPB_RSON",
    "type": "STRING",
    "required": false,
    "description": "결정내용>공개내용",
    "example": "OPB_RSON='결정내용>공개내용 검색어'  (예시) OPB_RSON=국회의원"
   },
   {
    "name": "CLSD_RSON",
    "type": "STRING",
    "required": false,
    "description": "결정내용>비공개(부분공개) 내용 및 사유",
    "example": "CLSD_RSON='결정내용>비공개(부분공개) 내용 및 사유 검색어'  (예시) CLSD_RSON=null"
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "SN",
    "description": "일련번호"
   },
   {
    "name": "DEMD_RSON",
    "description": "청구사항>청구내용"
   },
   {
    "name": "OPB_FOM_NM",
    "description": "청구사항>공개형태"
   },
   {
    "name": "CHRG_DEPT_NM",
    "description": "결정내용>담당부서"
   },
   {
    "name": "DCS_DIV",
    "description": "결정내용>결정구분"
   },
   {
    "name": "OPB_RSON",
    "description": "결정내용>공개내용"
   },
   {
    "name": "CLSD_RSON",
    "description": "결정내용>비공개(부분공개) 내용 및 사유"
   },
   {
    "name": "DCS_NTC_DT",
    "description": "결정내용>결정통지일자"
   },
   {
    "name": "OPB_DT",
    "description": "처리사항>공개일자"
   },
   {
    "name": "OPB_MTH",
    "description": "처리사항>공개방법"
   }
  ]
 },
 {
  "infId": "OH473Z0011245H13792",
  "code": "nzdoatdlaxeaqolvx",
  "name": "국회예산정책처 정보목록",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회예산정책처",
  "description": "국회예산정책처에서 제공하는  정보목록 정보를 제공합니다.",
  "params": [],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "첨부파일ID"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11500",
  "code": "ALLNABOPBLM",
  "name": "국회예산정책처 제공 자료 통합 API",
  "category": "보고서ㆍ발간물",
  "org": "국회예산정책처",
  "description": "국회예산정책처 제공 자료 통합 API의 정보를 조회합니다.",
  "params": [
   {
    "name": "MTR_DIV",
    "type": "STRING",
    "required": false,
    "description": "발간자료구분",
    "example": "MTR_DIV='발간자료구분 검색어'  (예시) MTR_DIV=NABO"
   },
   {
    "name": "MTR_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간자료제목",
    "example": "MTR_TTL='발간자료제목 검색어'  (예시) MTR_TTL=NABO"
   }
  ],
  "fields": [
   {
    "name": "MTR_DIV",
    "description": "발간자료구분"
   },
   {
    "name": "MTR_TTL",
    "description": "발간자료제목"
   },
   {
    "name": "WRT_DEPT",
    "description": "작성부서"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OUSZ4M0011845C16071",
  "code": "nozwevvqatjorgvoc",
  "name": "국회예산정책처 홍보물",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "국회예산정책처 홍보물 입니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=국회예산"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "SUBJECT='제목 검색어'  (예시) SUBJECT=2019"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "제목"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OHAC6C000892WC13765",
  "code": "nahfbzwvatmaxscwq",
  "name": "국회의원 겸직 결정 내역",
  "category": "주제별 공개>행정>감사",
  "org": "국회사무처",
  "description": "국회의원 겸직기관, 직위, 결정 내용 등 겸직 결정 내역 정보를 제공합니다.",
  "params": [
   {
    "name": "ORD_NUM",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ORD_NUM='21대'"
   },
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YR='연도 검색어'  (예시) YR=2021"
   },
   {
    "name": "OPB_DAY",
    "type": "STRING",
    "required": false,
    "description": "공개날짜",
    "example": "OPB_DAY='공개날짜 검색어'  (예시) OPB_DAY=2021"
   },
   {
    "name": "PN",
    "type": "STRING",
    "required": false,
    "description": "성명",
    "example": "PN='성명 검색어'  (예시) PN=강석호"
   },
   {
    "name": "CCOF_INST_NM",
    "type": "STRING",
    "required": false,
    "description": "겸직기관명",
    "example": ""
   },
   {
    "name": "PSIT_NM",
    "type": "STRING",
    "required": false,
    "description": "직위",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "ORD_NUM",
    "description": "대수"
   },
   {
    "name": "YR",
    "description": "연도"
   },
   {
    "name": "OPB_DAY",
    "description": "공개날짜"
   },
   {
    "name": "PN",
    "description": "성명"
   },
   {
    "name": "CCOF_INST_NM",
    "description": "겸직기관명"
   },
   {
    "name": "PSIT_NM",
    "description": "직위"
   },
   {
    "name": "CCOF_PSB_YN_CD",
    "description": "결정 내용"
   }
  ]
 },
 {
  "infId": "OZY6M30010164K11655",
  "code": "npbzvuwvasdqldskm",
  "name": "국회의원 기자회견",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원 기자회견과 관련된 영상자료 정보를 제공합니다.",
  "params": [
   {
    "name": "TAKING_DATE",
    "type": "STRING",
    "required": true,
    "description": "회견일",
    "example": "TAKING_DATE='회견일 검색어'  (예시) TAKING_DATE=2021"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "TITLE='제목 검색어'  (예시) TITLE=\t김이수"
   },
   {
    "name": "PERSON",
    "type": "STRING",
    "required": false,
    "description": "발언자",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "TAKING_DATE",
    "description": "회견일"
   },
   {
    "name": "OPEN_TIME",
    "description": "회견시각"
   },
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "PERSON",
    "description": "발언자"
   },
   {
    "name": "REC_TIME",
    "description": "재생시간"
   },
   {
    "name": "LINK_URL",
    "description": "영상 바로보기"
   }
  ]
 },
 {
  "infId": "OK7XM1000938DS17215",
  "code": "nzmimeepazxkubdpn",
  "name": "국회의원 발의법률안",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원별 대표발의법률안 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1Z0Z3X2L4M0H9A2V6K5R0V7P2H1'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113663'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "법률안명",
    "example": ""
   },
   {
    "name": "COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위원회",
    "example": "COMMITTEE='소관위원회 검색어'  (예시) COMMITTEE=2012년"
   },
   {
    "name": "PROC_RESULT",
    "type": "STRING",
    "required": false,
    "description": "본회의심의결과",
    "example": "PROC_RESULT='대안반영폐기'"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=강경식의원"
   },
   {
    "name": "COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위원회ID",
    "example": "COMMITTEE_ID='9700516'"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NAME",
    "description": "법률안명"
   },
   {
    "name": "COMMITTEE",
    "description": "소관위원회"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "PROC_RESULT",
    "description": "본회의심의결과"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "DETAIL_LINK",
    "description": "상세페이지"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "MEMBER_LIST",
    "description": "제안자목록링크"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위처리일"
   },
   {
    "name": "LAW_PROC_RESULT_CD",
    "description": "법사위처리결과"
   },
   {
    "name": "RST_MONA_CD",
    "description": "대표발의자코드"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위상정일"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위회부일"
   },
   {
    "name": "CMT_PROC_RESULT_CD",
    "description": "소관위처리결과"
   },
   {
    "name": "CMT_PROC_DT",
    "description": "소관위처리일"
   },
   {
    "name": "CMT_PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "소관위회부일"
   },
   {
    "name": "PROC_DT",
    "description": "의결일"
   },
   {
    "name": "COMMITTEE_ID",
    "description": "소관위원회ID"
   },
   {
    "name": "PUBL_MONA_CD",
    "description": "공동발의자코드"
   },
   {
    "name": "RST_PROPOSER",
    "description": "대표발의자"
   },
   {
    "name": "PUBL_PROPOSER",
    "description": "공동발의자"
   }
  ]
 },
 {
  "infId": "O84OO9000939BC16536",
  "code": "nbdlhufiaebnmjfxf",
  "name": "국회의원 보좌직원 채용",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원 보좌직원 채용 정보를 제공합니다.",
  "params": [
   {
    "name": "TITLE_V",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "TITLE_V='제목 검색어'  (예시) TITLE_V=김명연의원실"
   },
   {
    "name": "USE_YN",
    "type": "STRING",
    "required": false,
    "description": "상태",
    "example": "USE_YN='진행중'"
   },
   {
    "name": "REG_DT_D",
    "type": "STRING",
    "required": false,
    "description": "작성일",
    "example": "REG_DT_D='30-NOV-21'"
   },
   {
    "name": "DT",
    "type": "STRING",
    "required": false,
    "description": "기간",
    "example": "DT='완료-- ~ 완료--'"
   },
   {
    "name": "CONTENT_L",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   },
   {
    "name": "DEPT_NM_V",
    "type": "STRING",
    "required": false,
    "description": "의원실",
    "example": "DEPT_NM_V='의원실 검색어'  (예시) DEPT_NM_V=국회의원"
   }
  ],
  "fields": [
   {
    "name": "TITLE_V",
    "description": "제목"
   },
   {
    "name": "USE_YN",
    "description": "상태"
   },
   {
    "name": "REG_DT_D",
    "description": "작성일"
   },
   {
    "name": "DT",
    "description": "기간"
   },
   {
    "name": "CONTENT_L",
    "description": "내용"
   },
   {
    "name": "DEPT_NM_V",
    "description": "의원실"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11415",
  "code": "NAMEMBERLEGISCHEDULE",
  "name": "국회의원 본회의 의사일정",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원 본회의 의사일정 정보를 제공합니다.",
  "params": [
   {
    "name": "NAAS_CD",
    "type": "STRING",
    "required": true,
    "description": "국회의원코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "SCH_KIND",
    "description": "일정종류"
   },
   {
    "name": "SCH_CN",
    "description": "일정내용"
   },
   {
    "name": "SCH_DT",
    "description": "일자"
   },
   {
    "name": "SCH_TM",
    "description": "시간"
   },
   {
    "name": "CONF_DIV",
    "description": "회의구분"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "CONF_SESS",
    "description": "회의회기"
   },
   {
    "name": "CONF_DGR",
    "description": "회의차수"
   }
  ]
 },
 {
  "infId": "OPR1MQ000998LC12535",
  "code": "nojepdqqaweusdfbi",
  "name": "국회의원 본회의 표결정보",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원별 본회의 표결(찬성, 반대, 기권) 정보를 제공합니다.        \r\n\r\n</br>※ 표: 22대 국회 표결 정보 제공\r\n</br>※ 파일,API : 20대 국회 이상  표결 정보 제공",
  "params": [
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "의원",
    "example": "HG_NM='황희'"
   },
   {
    "name": "POLY_NM",
    "type": "STRING",
    "required": false,
    "description": "정당",
    "example": "POLY_NM='친박신당'"
   },
   {
    "name": "MEMBER_NO",
    "type": "STRING",
    "required": false,
    "description": "의원번호",
    "example": "MEMBER_NO='2100000000301'"
   },
   {
    "name": "VOTE_DATE",
    "type": "STRING",
    "required": false,
    "description": "의결일자",
    "example": "VOTE_DATE='11-NOV-21'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113244'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='10·27법난 피해자의 명예회복 등에 관한 법률 일부개정법률안'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": true,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1S0W8P1O8G2A3D1E0V2Q0X2X5J3'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위원회",
    "example": "CURR_COMMITTEE='가습기살균제 사고 진상규명과 피해구제 및 재발방지 대책마련을 위한 국정조사특별위원회'"
   },
   {
    "name": "RESULT_VOTE_MOD",
    "type": "STRING",
    "required": false,
    "description": "표결결과",
    "example": "RESULT_VOTE_MOD='찬성'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='9700529'"
   },
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대",
    "example": "AGE='21'"
   }
  ],
  "fields": [
   {
    "name": "HG_NM",
    "description": "의원"
   },
   {
    "name": "HJ_NM",
    "description": "한자명"
   },
   {
    "name": "POLY_NM",
    "description": "정당"
   },
   {
    "name": "ORIG_NM",
    "description": "선거구"
   },
   {
    "name": "MEMBER_NO",
    "description": "의원번호"
   },
   {
    "name": "POLY_CD",
    "description": "소속정당코드"
   },
   {
    "name": "ORIG_CD",
    "description": "선거구코드"
   },
   {
    "name": "VOTE_DATE",
    "description": "의결일자"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "LAW_TITLE",
    "description": "법률명"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위원회"
   },
   {
    "name": "RESULT_VOTE_MOD",
    "description": "표결결과"
   },
   {
    "name": "DEPT_CD",
    "description": "부서코드(사용안함)"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "DISP_ORDER",
    "description": "표시정렬순서"
   },
   {
    "name": "BILL_URL",
    "description": "의안URL"
   },
   {
    "name": "BILL_NAME_URL",
    "description": "의안링크"
   },
   {
    "name": "SESSION_CD",
    "description": "회기"
   }
  ]
 },
 {
  "infId": "OVW2NU000937WK15521",
  "code": "nuvypcdgahexhvrjt",
  "name": "국회의원 상임위 활동",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원 상임위별 회의 안건 정보를 제공합니다.",
  "params": [
   {
    "name": "DAE_NUM",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "DAE_NUM='21'"
   },
   {
    "name": "SES_NUM",
    "type": "STRING",
    "required": false,
    "description": "회기",
    "example": "SES_NUM='제9회'"
   },
   {
    "name": "DEGREE_NUM",
    "type": "STRING",
    "required": false,
    "description": "차수",
    "example": "DEGREE_NUM='차수 검색어'  (예시) DEGREE_NUM=제9차"
   },
   {
    "name": "COMM_NAME",
    "type": "STRING",
    "required": false,
    "description": "위원회",
    "example": "COMM_NAME='위원회 검색어'  (예시) COMM_NAME=환경소위"
   },
   {
    "name": "CONF_DATE",
    "type": "STRING",
    "required": false,
    "description": "회의일",
    "example": "CONF_DATE='2021-11-29'"
   },
   {
    "name": "CLASS_NAME",
    "type": "STRING",
    "required": false,
    "description": "회의종류",
    "example": "CLASS_NAME='회의종류 검색어'  (예시) CLASS_NAME=특별위원"
   }
  ],
  "fields": [
   {
    "name": "DAE_NUM",
    "description": "대수"
   },
   {
    "name": "SES_NUM",
    "description": "회기"
   },
   {
    "name": "DEGREE_NUM",
    "description": "차수"
   },
   {
    "name": "COMM_NAME",
    "description": "위원회"
   },
   {
    "name": "CONF_DATE",
    "description": "회의일"
   },
   {
    "name": "BILL_URL",
    "description": "안건보기"
   },
   {
    "name": "CLASS_NAME",
    "description": "회의종류"
   }
  ]
 },
 {
  "infId": "O67B1I001080WL10254",
  "code": "nfcoioopazrwmjrgs",
  "name": "국회의원 세미나 일정",
  "category": "주제별 공개>의사일정",
  "org": "국회도서관",
  "description": "국회도서관에서 제공하는 국회 세미나 일정 정보입니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "DESCRIPTION",
    "type": "STRING",
    "required": false,
    "description": "설명",
    "example": ""
   },
   {
    "name": "SDATE",
    "type": "STRING",
    "required": false,
    "description": "개최일",
    "example": "SDATE='2007.01.12'"
   },
   {
    "name": "NAME",
    "type": "STRING",
    "required": false,
    "description": "주최기관",
    "example": "NAME='주최기관 검색어'  (예시) NAME=국회물포럼"
   },
   {
    "name": "LOCATION",
    "type": "STRING",
    "required": false,
    "description": "개최장소",
    "example": "LOCATION='개최장소 검색어'  (예시) LOCATION=국회도서관"
   }
  ],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "LINK",
    "description": "의원실링크"
   },
   {
    "name": "DESCRIPTION",
    "description": "설명"
   },
   {
    "name": "SDATE",
    "description": "개최일"
   },
   {
    "name": "STIME",
    "description": "개최시간"
   },
   {
    "name": "NAME",
    "description": "주최기관"
   },
   {
    "name": "LOCATION",
    "description": "개최장소"
   },
   {
    "name": "IMGLINK",
    "description": "이미지주소"
   },
   {
    "name": "PHONE",
    "description": "문의전화번호"
   }
  ]
 },
 {
  "infId": "O8685D0008489413266",
  "code": "nfvmtaqoaldzhobsw",
  "name": "국회의원 소규모 연구용역 결과보고서",
  "category": "주제별 공개>정책>국회의원 입법 및 정책개발",
  "org": "국회사무처",
  "description": "국회의원 소규모 연구용역 결과보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "YEAR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YEAR='2021'"
   },
   {
    "name": "ASBLM_NM",
    "type": "STRING",
    "required": false,
    "description": "의원명",
    "example": "ASBLM_NM='의원명 검색어'  (예시) ASBLM_NM=황희의원"
   },
   {
    "name": "UNIT_NM",
    "type": "STRING",
    "required": false,
    "description": "대",
    "example": "UNIT_NM='제20대'"
   },
   {
    "name": "RPT_TITLE",
    "type": "STRING",
    "required": false,
    "description": "보고서제목",
    "example": "RPT_TITLE='보고서제목 검색어'  (예시) RPT_TITLE=국정감사"
   },
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "대별코드",
    "example": "UNIT_CD='100021'"
   },
   {
    "name": "QUARTER",
    "type": "STRING",
    "required": false,
    "description": "분기",
    "example": "QUARTER='4분기'"
   },
   {
    "name": "DIV_NM",
    "type": "STRING",
    "required": false,
    "description": "구분명",
    "example": "DIV_NM='정챙역상'"
   }
  ],
  "fields": [
   {
    "name": "RPT_NO",
    "description": "다운로드"
   },
   {
    "name": "YEAR",
    "description": "년도"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   },
   {
    "name": "RPT_TITLE",
    "description": "보고서제목"
   },
   {
    "name": "RG_DE",
    "description": "등록일"
   },
   {
    "name": "UNIT_CD",
    "description": "대별코드"
   },
   {
    "name": "UNIT_NM",
    "description": "대"
   },
   {
    "name": "ASBLM_NM",
    "description": "의원명"
   },
   {
    "name": "QUARTER",
    "description": "분기"
   },
   {
    "name": "DIV_NM",
    "description": "구분명"
   }
  ]
 },
 {
  "infId": "O78HKE0010099W15881",
  "code": "numwhtqhavaqssfle",
  "name": "국회의원 연구단체 등록현황",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원연구단체 분야별 등록 현황 정보를 제공합니다.",
  "params": [
   {
    "name": "REGDAESU",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "REGDAESU='21'"
   },
   {
    "name": "RE_TOPIC_NAME",
    "type": "STRING",
    "required": false,
    "description": "분야별",
    "example": "RE_TOPIC_NAME='분야별 검색어'  (예시) RE_TOPIC_NAME=사회"
   },
   {
    "name": "RE_NAME",
    "type": "STRING",
    "required": false,
    "description": "연구단체",
    "example": "RE_NAME='연구단체 검색어'  (예시) RE_NAME=14대"
   },
   {
    "name": "RE_OBJECTIVE",
    "type": "STRING",
    "required": false,
    "description": "연구목적",
    "example": ""
   },
   {
    "name": "MAIN_MEM",
    "type": "STRING",
    "required": false,
    "description": "대표의원",
    "example": ""
   },
   {
    "name": "RE_MEM",
    "type": "STRING",
    "required": false,
    "description": "연구책임의원",
    "example": ""
   },
   {
    "name": "OBJ_MEM",
    "type": "STRING",
    "required": false,
    "description": "구성의원",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "REGDAESU",
    "description": "대수"
   },
   {
    "name": "RE_TOPIC_NAME",
    "description": "분야별"
   },
   {
    "name": "RE_NAME",
    "description": "연구단체"
   },
   {
    "name": "RE_OBJECTIVE",
    "description": "연구목적"
   },
   {
    "name": "MAIN_MEM",
    "description": "대표의원"
   },
   {
    "name": "RE_MEM",
    "description": "연구책임의원"
   },
   {
    "name": "OBJ_MEM",
    "description": "구성의원"
   },
   {
    "name": "MEMBER_CNT",
    "description": "구성인원"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   }
  ]
 },
 {
  "infId": "O3VTTM0010223D15681",
  "code": "npeslxqbanwkimebr",
  "name": "국회의원 영상회의록(발언영상)",
  "category": "국회의원>국회의원 현황 정보>의정활동",
  "org": "",
  "description": "국회의원별 발언영상 정보를 제공합니다.",
  "params": [
   {
    "name": "CT1",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "CT1='21'"
   },
   {
    "name": "TAKING_DATE",
    "type": "STRING",
    "required": true,
    "description": "회의일자",
    "example": "TAKING_DATE='회의일자 검색어'  (예시) TAKING_DATE=2021"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "회의제목",
    "example": ""
   },
   {
    "name": "ESSENTIAL_PERSON",
    "type": "STRING",
    "required": false,
    "description": "발언자",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CT1",
    "description": "대수"
   },
   {
    "name": "CT2",
    "description": "회"
   },
   {
    "name": "CT3",
    "description": "차"
   },
   {
    "name": "TAKING_DATE",
    "description": "회의일자"
   },
   {
    "name": "TITLE",
    "description": "회의제목"
   },
   {
    "name": "ESSENTIAL_PERSON",
    "description": "발언자"
   },
   {
    "name": "REC_TIME",
    "description": "재생시간"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   }
  ]
 },
 {
  "infId": "ORNDP7000993P115502",
  "code": "nyzrglyvagmrypezq",
  "name": "국회의원 위원회 경력",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원별 위원회 경력 정보를 제공합니다.",
  "params": [
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "의원이름(한글)",
    "example": "HG_NM='의원이름(한글) 검색어'  (예시) HG_NM=황희"
   },
   {
    "name": "PROFILE_SJ",
    "type": "STRING",
    "required": false,
    "description": "위원회 경력",
    "example": "PROFILE_SJ='위원회 경력 검색어'  (예시) PROFILE_SJ=제10대"
   },
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   },
   {
    "name": "PROFILE_UNIT_CD",
    "type": "STRING",
    "required": false,
    "description": "경력대수코드",
    "example": "PROFILE_UNIT_CD='100021'"
   }
  ],
  "fields": [
   {
    "name": "HG_NM",
    "description": "의원이름(한글)"
   },
   {
    "name": "HJ_NM",
    "description": "의원이름(한자)"
   },
   {
    "name": "FRTO_DATE",
    "description": "활동기간"
   },
   {
    "name": "PROFILE_SJ",
    "description": "위원회 경력"
   },
   {
    "name": "MONA_CD",
    "description": "국회의원코드"
   },
   {
    "name": "PROFILE_UNIT_CD",
    "description": "경력대수코드"
   },
   {
    "name": "PROFILE_UNIT_NM",
    "description": "경력대수"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11417",
  "code": "NAMEMBERCMITSCHEDULE",
  "name": "국회의원 위원회 의사일정",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원 위원회 의사일정 정보를 제공합니다.",
  "params": [
   {
    "name": "NAAS_CD",
    "type": "STRING",
    "required": true,
    "description": "국회의원코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "SCH_KIND",
    "description": "일정종류"
   },
   {
    "name": "SCH_CN",
    "description": "일정내용"
   },
   {
    "name": "SCH_DT",
    "description": "일자"
   },
   {
    "name": "SCH_TM",
    "description": "시간"
   },
   {
    "name": "CONF_DIV",
    "description": "회의구분"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "CONF_SESS",
    "description": "회의회기"
   },
   {
    "name": "CONF_DGR",
    "description": "회의차수"
   }
  ]
 },
 {
  "infId": "OAJPOY0010182J19421",
  "code": "nexgtxtmaamffofof",
  "name": "국회의원 의원이력",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원별 국회의원 이력 정보를 제공합니다.",
  "params": [
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "의원이름(한글)",
    "example": "HG_NM='의원이름(한글) 검색어'  (예시) HG_NM=황희"
   },
   {
    "name": "PROFILE_SJ",
    "type": "STRING",
    "required": false,
    "description": "의원이력",
    "example": "PROFILE_SJ='의원이력 검색어'  (예시) PROFILE_SJ=제10대"
   },
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   }
  ],
  "fields": [
   {
    "name": "HG_NM",
    "description": "의원이름(한글)"
   },
   {
    "name": "HJ_NM",
    "description": "의원이름(한자)"
   },
   {
    "name": "FRTO_DATE",
    "description": "활동기간"
   },
   {
    "name": "PROFILE_SJ",
    "description": "의원이력"
   },
   {
    "name": "MONA_CD",
    "description": "국회의원코드"
   },
   {
    "name": "UNIT_CD",
    "description": "대수코드"
   },
   {
    "name": "UNIT_NM",
    "description": "대수"
   }
  ]
 },
 {
  "infId": "O927U9001135M913005",
  "code": "nmfcjtvmajsbhhckf",
  "name": "국회의원 의정보고서",
  "category": "국회의원>국회의원 현황 정보>정책자료보고서",
  "org": "국회도서관",
  "description": "국회도서관에서 제공하는 국회의원 의정보고서 원문 열람 및 파일입니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "PUBLISHER",
    "type": "STRING",
    "required": false,
    "description": "발행처",
    "example": "PUBLISHER='발행처 검색어'  (예시) PUBLISHER=1기"
   },
   {
    "name": "UPDATE_DT",
    "type": "STRING",
    "required": false,
    "description": "수정일",
    "example": "UPDATE_DT='20211130095604'"
   },
   {
    "name": "PUBLISH_DT",
    "type": "STRING",
    "required": false,
    "description": "발행년",
    "example": "PUBLISH_DT='2021.11.02(15:00)'"
   }
  ],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "PUBLISHER",
    "description": "발행처"
   },
   {
    "name": "DETAIL_VIEW_URL",
    "description": "상세보기URL"
   },
   {
    "name": "UPDATE_DT",
    "description": "수정일"
   },
   {
    "name": "PUBLISH_DT",
    "description": "발행년"
   }
  ]
 },
 {
  "infId": "OWSSC6001134T516707",
  "code": "nwvrqwxyaytdsfvhu",
  "name": "국회의원 인적사항",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원별 소속정당, 위원회, 재선여부, 당선대수 등 인적정보를 제공합니다.",
  "params": [
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "이름",
    "example": "HG_NM='이름 검색어'  (예시) HG_NM=황희"
   },
   {
    "name": "POLY_NM",
    "type": "STRING",
    "required": false,
    "description": "정당명",
    "example": "POLY_NM='정당명 검색어'  (예시) POLY_NM=정의당"
   },
   {
    "name": "ORIG_NM",
    "type": "STRING",
    "required": false,
    "description": "선거구",
    "example": "ORIG_NM='선거구 검색어'  (예시) ORIG_NM=충북"
   },
   {
    "name": "CMITS",
    "type": "STRING",
    "required": false,
    "description": "소속 위원회 목록",
    "example": ""
   },
   {
    "name": "SEX_GBN_NM",
    "type": "STRING",
    "required": false,
    "description": "성별",
    "example": ""
   },
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   }
  ],
  "fields": [
   {
    "name": "HG_NM",
    "description": "이름"
   },
   {
    "name": "HJ_NM",
    "description": "한자명"
   },
   {
    "name": "ENG_NM",
    "description": "영문명칭"
   },
   {
    "name": "BTH_GBN_NM",
    "description": "음/양력"
   },
   {
    "name": "BTH_DATE",
    "description": "생년월일"
   },
   {
    "name": "JOB_RES_NM",
    "description": "직책명"
   },
   {
    "name": "POLY_NM",
    "description": "정당명"
   },
   {
    "name": "ORIG_NM",
    "description": "선거구"
   },
   {
    "name": "ELECT_GBN_NM",
    "description": "선거구구분"
   },
   {
    "name": "CMIT_NM",
    "description": "대표 위원회"
   },
   {
    "name": "CMITS",
    "description": "소속 위원회 목록"
   },
   {
    "name": "REELE_GBN_NM",
    "description": "재선"
   },
   {
    "name": "UNITS",
    "description": "당선"
   },
   {
    "name": "SEX_GBN_NM",
    "description": "성별"
   },
   {
    "name": "TEL_NO",
    "description": "전화번호"
   },
   {
    "name": "E_MAIL",
    "description": "이메일"
   },
   {
    "name": "HOMEPAGE",
    "description": "홈페이지"
   },
   {
    "name": "STAFF",
    "description": "보좌관"
   },
   {
    "name": "SECRETARY",
    "description": "선임비서관"
   },
   {
    "name": "SECRETARY2",
    "description": "비서관"
   },
   {
    "name": "MONA_CD",
    "description": "국회의원코드"
   },
   {
    "name": "MEM_TITLE",
    "description": "약력"
   },
   {
    "name": "ASSEM_ADDR",
    "description": "사무실 호실"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11439",
  "code": "ALLNAMEMBER",
  "name": "국회의원 정보 통합 API",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원 정보 통합 API의 정보를 제공합니다.",
  "params": [
   {
    "name": "NAAS_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "NAAS_CD='국회의원코드 검색어'  (예시) NAAS_CD=D2V1"
   },
   {
    "name": "NAAS_NM",
    "type": "STRING",
    "required": false,
    "description": "국회의원명",
    "example": "NAAS_NM='국회의원명 검색어'  (예시) NAAS_NM=갈봉근"
   },
   {
    "name": "PLPT_NM",
    "type": "STRING",
    "required": false,
    "description": "정당명",
    "example": "PLPT_NM='정당명 검색어'  (예시) PLPT_NM=유신정우"
   },
   {
    "name": "BLNG_CMIT_NM",
    "type": "STRING",
    "required": false,
    "description": "소속위원회명",
    "example": "BLNG_CMIT_NM='소속위원회명 검색어'  (예시) BLNG_CMIT_NM=법제사법"
   }
  ],
  "fields": [
   {
    "name": "NAAS_CD",
    "description": "국회의원코드"
   },
   {
    "name": "NAAS_NM",
    "description": "국회의원명"
   },
   {
    "name": "NAAS_CH_NM",
    "description": "국회의원한자명"
   },
   {
    "name": "NAAS_EN_NM",
    "description": "국회의원영문명"
   },
   {
    "name": "BIRDY_DIV_CD",
    "description": "생일구분코드"
   },
   {
    "name": "BIRDY_DT",
    "description": "생일일자"
   },
   {
    "name": "DTY_NM",
    "description": "직책명"
   },
   {
    "name": "PLPT_NM",
    "description": "정당명"
   },
   {
    "name": "ELECD_NM",
    "description": "선거구명"
   },
   {
    "name": "ELECD_DIV_NM",
    "description": "선거구구분명"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "BLNG_CMIT_NM",
    "description": "소속위원회명"
   },
   {
    "name": "RLCT_DIV_NM",
    "description": "재선구분명"
   },
   {
    "name": "GTELT_ERACO",
    "description": "당선대수"
   },
   {
    "name": "NTR_DIV",
    "description": "성별"
   },
   {
    "name": "NAAS_TEL_NO",
    "description": "전화번호"
   },
   {
    "name": "NAAS_EMAIL_ADDR",
    "description": "국회의원이메일주소"
   },
   {
    "name": "NAAS_HP_URL",
    "description": "국회의원홈페이지URL"
   },
   {
    "name": "AIDE_NM",
    "description": "보좌관"
   },
   {
    "name": "CHF_SCRT_NM",
    "description": "비서관"
   },
   {
    "name": "SCRT_NM",
    "description": "비서"
   },
   {
    "name": "BRF_HST",
    "description": "약력"
   },
   {
    "name": "OFFM_RNUM_NO",
    "description": "사무실 호실"
   },
   {
    "name": "NAAS_PIC",
    "description": "국회의원사진"
   }
  ]
 },
 {
  "infId": "OQ0A0T0011366V19103",
  "code": "nbqbmccpamsvwebkn",
  "name": "국회의원 정책 세미나 개최 현황",
  "category": "국회의원>국회의원 현황 정보>정책자료보고서",
  "org": "국회도서관",
  "description": "국회도서관에서 제공하는 국회의원 정책세미나 정보입니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "HOST_DT",
    "type": "STRING",
    "required": true,
    "description": "개최일시",
    "example": "HOST_DT='개최일시 검색어'  (예시) HOST_DT=2021"
   },
   {
    "name": "HOST_INS_NAME",
    "type": "STRING",
    "required": false,
    "description": "주최",
    "example": ""
   },
   {
    "name": "ATTENDANCE_NAME1",
    "type": "STRING",
    "required": false,
    "description": "발제자",
    "example": ""
   },
   {
    "name": "ATTENDANCE_NAME2",
    "type": "STRING",
    "required": false,
    "description": "토론자",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "SEMINAR_DIV_CODE",
    "description": "구분"
   },
   {
    "name": "HOST_DT",
    "description": "개최일시"
   },
   {
    "name": "HOST_PLACE_NAME",
    "description": "장소"
   },
   {
    "name": "HOST_INS_NAME",
    "description": "주최"
   },
   {
    "name": "ATTENDANCE_NAME1",
    "description": "발제자"
   },
   {
    "name": "ATTENDANCE_NAME2",
    "description": "토론자"
   },
   {
    "name": "DETAIL_VIEW_URL",
    "description": "상세보기URL"
   }
  ]
 },
 {
  "infId": "OJ2LTJ001101KO19739",
  "code": "npggiwnfaihlruyso",
  "name": "국회의원 정책자료실",
  "category": "국회의원>국회의원 현황 정보>정책자료보고서",
  "org": "국회도서관",
  "description": "국회도서관에서 제공하는 국회의원 정책자료집 원문 열람 및 파일입니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "PUBLISHER",
    "type": "STRING",
    "required": false,
    "description": "발행처",
    "example": "PUBLISHER='발행처 검색어'  (예시) PUBLISHER=1기"
   },
   {
    "name": "PUBLISH_DT",
    "type": "STRING",
    "required": false,
    "description": "발행년",
    "example": "PUBLISH_DT='2021.11.02(15:00)'"
   }
  ],
  "fields": [
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "PUBLISHER",
    "description": "발행처"
   },
   {
    "name": "DETAIL_VIEW_URL",
    "description": "상세보기URL"
   },
   {
    "name": "UPDATE_DT",
    "description": "수정일"
   },
   {
    "name": "PUBLISH_DT",
    "description": "발행년"
   }
  ]
 },
 {
  "infId": "O87UNV000897E818234",
  "code": "nasnutdbapnfphwyr",
  "name": "국회의원 직무상 국외활동 신고 내역",
  "category": "주제별 공개>의회외교>국회의원 직무상 국외활동",
  "org": "국회사무처",
  "description": "국회의원의 직무상 국외활동신고서 제출 정보를 제공합니다.",
  "params": [
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": false,
    "description": "대별코드",
    "example": "UNIT_CD='100021'"
   },
   {
    "name": "PN",
    "type": "STRING",
    "required": false,
    "description": "성명",
    "example": "PN='성명 검색어'  (예시) PN=김홍걸"
   },
   {
    "name": "SCH_DYS",
    "type": "STRING",
    "required": false,
    "description": "일정",
    "example": "SCH_DYS='2020.11.16~11.20'"
   },
   {
    "name": "DSTN_NM",
    "type": "STRING",
    "required": false,
    "description": "목적지",
    "example": ""
   },
   {
    "name": "UNIT_NM",
    "type": "STRING",
    "required": false,
    "description": "대",
    "example": "UNIT_NM='제21대'"
   }
  ],
  "fields": [
   {
    "name": "UNIT_CD",
    "description": "대별코드"
   },
   {
    "name": "PN",
    "description": "성명"
   },
   {
    "name": "PURP_RSON",
    "description": "목적사유"
   },
   {
    "name": "SCH_DYS",
    "description": "일정"
   },
   {
    "name": "DSTN_NM",
    "description": "목적지"
   },
   {
    "name": "EXPNS_SUPPT_INST_NM",
    "description": "경비지원기관"
   },
   {
    "name": "REPORT_YN",
    "description": "결과보고서"
   },
   {
    "name": "UNIT_NM",
    "description": "대"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11425",
  "code": "NAMEMBERLEGIPTT",
  "name": "국회의원 청원현황",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원 청원현황 정보를 제공합니다.",
  "params": [
   {
    "name": "NAAS_CD",
    "type": "STRING",
    "required": true,
    "description": "국회의원코드",
    "example": "NAAS_CD='GE71932C'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "PTT_NO",
    "description": "청원번호"
   },
   {
    "name": "PTT_TTL",
    "description": "청원제목"
   },
   {
    "name": "PTTR_NM",
    "description": "청원자명"
   },
   {
    "name": "INTD_ASBLM_NM",
    "description": "소개의원명"
   },
   {
    "name": "RCP_DT",
    "description": "접수일자"
   },
   {
    "name": "JRCMIT_CMMT_DT",
    "description": "소관위원회회부일"
   },
   {
    "name": "JRCMIT_NM",
    "description": "소관위원회명"
   },
   {
    "name": "RSLN_DT",
    "description": "의결일자"
   },
   {
    "name": "RSLN_RSLT",
    "description": "의결결과"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OET0D9001078G318850",
  "code": "negnlnyvatsjwocar",
  "name": "국회의원 SNS정보",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "국회의원별 페이스북, 트위터 등 다양한 SNS 정보를 제공합니다.",
  "params": [
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "이름",
    "example": "HG_NM='이름 검색어'  (예시) HG_NM=황희"
   },
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   }
  ],
  "fields": [
   {
    "name": "HG_NM",
    "description": "이름"
   },
   {
    "name": "T_URL",
    "description": "트위터 URL"
   },
   {
    "name": "F_URL",
    "description": "페이스북 URL"
   },
   {
    "name": "Y_URL",
    "description": "유튜브 URL"
   },
   {
    "name": "B_URL",
    "description": "블로그 URL"
   },
   {
    "name": "MONA_CD",
    "description": "국회의원코드"
   }
  ]
 },
 {
  "infId": "OTM7PV000945R113521",
  "code": "nhedurlwawoquyxwn",
  "name": "국회의장 주요일정",
  "category": "주제별 공개",
  "org": "국회사무처",
  "description": "국회의장 주요 일정 정보를 제공합니다.",
  "params": [
   {
    "name": "CONTENTS",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   },
   {
    "name": "SCHEDULEDATE",
    "type": "STRING",
    "required": false,
    "description": "날짜",
    "example": "SCHEDULEDATE='2021-12-02'"
   },
   {
    "name": "SCHEDULETIME",
    "type": "STRING",
    "required": false,
    "description": "시간",
    "example": "SCHEDULETIME='21:00'"
   }
  ],
  "fields": [
   {
    "name": "CONTENTS",
    "description": "내용"
   },
   {
    "name": "SCHEDULEDATE",
    "description": "날짜"
   },
   {
    "name": "SCHEDULETIME",
    "description": "시간"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11437",
  "code": "ALLSCHEDULE",
  "name": "국회일정 통합 API",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회일정 통합 API의 정보를 제공합니다.",
  "params": [
   {
    "name": "SCH_KIND",
    "type": "STRING",
    "required": false,
    "description": "일정종류",
    "example": "SCH_KIND='일정종류 검색어'  (예시) SCH_KIND=국회행사"
   },
   {
    "name": "SCH_DT",
    "type": "STRING",
    "required": false,
    "description": "일자",
    "example": "SCH_DT='일자 검색어'  (예시) SCH_DT=2023"
   }
  ],
  "fields": [
   {
    "name": "SCH_KIND",
    "description": "일정종류"
   },
   {
    "name": "SCH_CN",
    "description": "일정내용"
   },
   {
    "name": "SCH_DT",
    "description": "일자"
   },
   {
    "name": "SCH_TM",
    "description": "시간"
   },
   {
    "name": "CONF_DIV",
    "description": "회의구분"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "CONF_SESS",
    "description": "회의회기"
   },
   {
    "name": "CONF_DGR",
    "description": "회의차수"
   },
   {
    "name": "EV_INST_NM",
    "description": "행사주체자"
   },
   {
    "name": "EV_PLC",
    "description": "행사장소"
   }
  ]
 },
 {
  "infId": "O5C2PY001120OH19574",
  "code": "ngsyzvtlaqffhhthc",
  "name": "국회입법조사처 기타자료",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 출장보고서 등 기타자료 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OEEG26001115LX11448",
  "code": "nyapimeoaczouxzhb",
  "name": "국회입법조사처 세미나·간담회",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 정치행정, 경제산업, 사회문화와 관련된 세미나 및 간담회 보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OXZDRJ0011169E17589",
  "code": "nezimfsfayvtciyvx",
  "name": "국회입법조사처 알림지(국회입법조사처보)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 국회입법조사처보 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "O575RS001118PF15881",
  "code": "ndbehlnaagkjdvmdu",
  "name": "국회입법조사처 알림지(홍보책자)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 홍보책자인 홍보리플릿과, 홍보브로셔를 국문, 영문으로 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "O6JXFI0011292O12073",
  "code": "nlmqzojlayoicbxhw",
  "name": "국회입법조사처 업무추진비 집행현황",
  "category": "주제별 공개>행정>기획·조정",
  "org": "국회입법조사처",
  "description": "국회입법조사처 실·국장급 부서장 업무추진비 집행내역 정보를 제공합니다.",
  "params": [
   {
    "name": "PRDC_YM_NM",
    "type": "STRING",
    "required": false,
    "description": "생산년월",
    "example": "PRDC_YM_NM='생산년월 검색어'  (예시) PRDC_YM_NM=2021년"
   },
   {
    "name": "OPB_FL_NM",
    "type": "STRING",
    "required": false,
    "description": "공개파일명",
    "example": "OPB_FL_NM='공개파일명 검색어'  (예시) OPB_FL_NM=2011년"
   },
   {
    "name": "INST_NM",
    "type": "STRING",
    "required": false,
    "description": "기관명",
    "example": "INST_NM='기관명 검색어'  (예시) INST_NM=국회도서"
   }
  ],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "ORMXPX0011135N18074",
  "code": "nlfmqyizaorhysrgf",
  "name": "국회입법조사처 연구보고서(국정감사관련(보고서))",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 국정감사 관련 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OR0YT0001112TD13067",
  "code": "nhtegpibasggyssce",
  "name": "국회입법조사처 연구보고서(국제통계 동향과 분석)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 국제통계 동향과 분석 관련 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "O5UDG0001111CI11346",
  "code": "ncydhlphalaqvuzph",
  "name": "국회입법조사처 연구보고서(외국입법 동향과 분석)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 외국입법 동향과 분석 관련 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OQEXW00012074114927",
  "code": "NARSBOOKDATA",
  "name": "국회입법조사처 연구보고서(외국입법·정책 분석)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 외국입법·정책 분석 관련 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "DATA_SEQCE_NO",
    "description": "데이터수집번호"
   },
   {
    "name": "DATAID",
    "description": "데이터ID"
   },
   {
    "name": "PDFFILENM",
    "description": "다운로드"
   },
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "DIRECTVIEW",
    "description": "바로보기"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "DIVNM",
    "description": "구분명"
   },
   {
    "name": "DIVCD",
    "description": "구분코드"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OSPS4X001105IL17344",
  "code": "nxlcxbbkapsrjayur",
  "name": "국회입법조사처 연구보고서(이슈와 논점)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 정치행정, 경제산업, 사회문화와 관련된 이슈와 논점 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "O8ZYOF001109VJ11181",
  "code": "njythywqasrxkjxpv",
  "name": "국회입법조사처 연구보고서(입법·정책보고서)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 정치행정, 경제산업, 사회문화와 관련된 입법정책 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OFUAJ6001108BJ11284",
  "code": "nusxjbgeahffxfrzl",
  "name": "국회입법조사처 연구보고서(입법영향분석보고서)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 입법영향분석 관련 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "O6KN2D001106O610167",
  "code": "nduvpkzfatqsoonnc",
  "name": "국회입법조사처 연구보고서(지표로 보는 이슈)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 지표로 보는 이슈 관련 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OJH286001107IK13829",
  "code": "nvkfeqbsacvlzjmea",
  "name": "국회입법조사처 연구보고서(NARS 현안분석)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 정치행정, 경제산업, 사회문화와 관련된 NARS 현안분석 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OVA33G0011172J17084",
  "code": "nbeysefuaxfqkbynf",
  "name": "국회입법조사처 연차보고서",
  "category": "주제별 공개>행정>기획·조정",
  "org": "국회입법조사처",
  "description": "국회입법조사처 연차보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "O0UBVR000906UG11689",
  "code": "nzygztwjapjjxayhe",
  "name": "국회입법조사처 정보공개청구 처리현황 목록",
  "category": "주제별 공개>국민참여>정보공개제도",
  "org": "국회사무처",
  "description": "국회입법조사처의 정보공개 처리현황을 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='2021'"
   },
   {
    "name": "SN",
    "type": "STRING",
    "required": false,
    "description": "일련번호",
    "example": "SN='21-9'"
   },
   {
    "name": "DEMD_RSON",
    "type": "STRING",
    "required": false,
    "description": "청구사항>청구내용",
    "example": "DEMD_RSON='청구사항>청구내용 검색어'  (예시) DEMD_RSON=연구보고서"
   },
   {
    "name": "OPB_FOM_NM",
    "type": "STRING",
    "required": false,
    "description": "청구사항>공개형태",
    "example": ""
   },
   {
    "name": "CHRG_DEPT_NM",
    "type": "STRING",
    "required": false,
    "description": "결정내용>담당부서",
    "example": ""
   },
   {
    "name": "DCS_DIV",
    "type": "STRING",
    "required": false,
    "description": "결정내용>결정구분",
    "example": "DCS_DIV='청구취하'"
   },
   {
    "name": "OPB_RSON",
    "type": "STRING",
    "required": false,
    "description": "결정내용>공개내용",
    "example": "OPB_RSON='결정내용>공개내용 검색어'  (예시) OPB_RSON=해당"
   },
   {
    "name": "CLSD_RSON",
    "type": "STRING",
    "required": false,
    "description": "결정내용>비공개(부분공개) 내용 및 사유",
    "example": "CLSD_RSON='결정내용>비공개(부분공개) 내용 및 사유 검색어'  (예시) CLSD_RSON=청구내용법"
   },
   {
    "name": "DCS_NTC_DT",
    "type": "STRING",
    "required": false,
    "description": "결정내용>결정통지일자",
    "example": "DCS_NTC_DT='결정내용>결정통지일자 검색어'  (예시) DCS_NTC_DT=9.28"
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "SN",
    "description": "일련번호"
   },
   {
    "name": "DEMD_RSON",
    "description": "청구사항>청구내용"
   },
   {
    "name": "OPB_FOM_NM",
    "description": "청구사항>공개형태"
   },
   {
    "name": "CHRG_DEPT_NM",
    "description": "결정내용>담당부서"
   },
   {
    "name": "DCS_DIV",
    "description": "결정내용>결정구분"
   },
   {
    "name": "OPB_RSON",
    "description": "결정내용>공개내용"
   },
   {
    "name": "CLSD_RSON",
    "description": "결정내용>비공개(부분공개) 내용 및 사유"
   },
   {
    "name": "DCS_NTC_DT",
    "description": "결정내용>결정통지일자"
   },
   {
    "name": "OPB_DT",
    "description": "처리사항>공개일자"
   },
   {
    "name": "OPB_MTH",
    "description": "처리사항>공개방법"
   }
  ]
 },
 {
  "infId": "OU749A0011256511253",
  "code": "nyrggptbaislycxyt",
  "name": "국회입법조사처 정보목록",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회입법조사처",
  "description": "국회입법조사처에서 제공하는  정보목록 정보를 제공합니다.",
  "params": [],
  "fields": [
   {
    "name": "PRDC_YM_NM",
    "description": "생산년월"
   },
   {
    "name": "OPB_FL_NM",
    "description": "공개파일명"
   },
   {
    "name": "INST_CD",
    "description": "기관코드"
   },
   {
    "name": "INST_NM",
    "description": "기관명"
   },
   {
    "name": "OPB_FL_PH",
    "description": "공개파일경로"
   },
   {
    "name": "FILE_ID",
    "description": "첨부파일ID"
   }
  ]
 },
 {
  "infId": "OUK015001119KD17086",
  "code": "nijtjlghaowvisahk",
  "name": "국회입법조사처 정책연구용역자료",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 정책연구용역자료 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='등록일자 검색어'  (예시) INSERTDT=2021"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11446",
  "code": "ALLNARSPBLM",
  "name": "국회입법조사처 제공 자료 통합 API",
  "category": "보고서ㆍ발간물",
  "org": "국회입법조사처",
  "description": "국회입법조사처 제공 자료 통합 API의 정보를 제공합니다.",
  "params": [
   {
    "name": "MTR_DIV",
    "type": "STRING",
    "required": false,
    "description": "발간자료구분",
    "example": "MTR_DIV='발간자료구분 검색어'  (예시) MTR_DIV=외국입법"
   },
   {
    "name": "MTR_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간자료제목",
    "example": "MTR_TTL='발간자료제목 검색어'  (예시) MTR_TTL=미국"
   }
  ],
  "fields": [
   {
    "name": "MTR_DIV",
    "description": "발간자료구분"
   },
   {
    "name": "MTR_TTL",
    "description": "발간자료제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크 URL"
   }
  ]
 },
 {
  "infId": "OR95JZ001114RS11521",
  "code": "nakxubpbapfmxdzrc",
  "name": "국회입법조사처 학술지(입법과 정책)",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "국회입법조사처",
  "description": "국회입법조사처 정치행정, 경제산업, 사회문화와 관련된 학술지 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='등록일자 검색어'  (예시) INSERTDT=2021"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "O6PTDW000886NN18676",
  "code": "nwutmjsuayhwupoxc",
  "name": "국회채용_종합현황",
  "category": "주제별 공개>행정>인사",
  "org": "국회사무처",
  "description": "국회 채용과 관련된 년도별, 직급별 채용인원 및 경쟁률 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YR='연도 검색어'  (예시) YR=2019"
   },
   {
    "name": "JGRD_NM",
    "type": "STRING",
    "required": false,
    "description": "직급",
    "example": ""
   },
   {
    "name": "JBTP_NM",
    "type": "STRING",
    "required": false,
    "description": "직류",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "연도"
   },
   {
    "name": "JGRD_NM",
    "description": "직급"
   },
   {
    "name": "JBTP_NM",
    "description": "직류"
   },
   {
    "name": "ADPT_NOP",
    "description": "채용인원(명)"
   },
   {
    "name": "CMPT_RT",
    "description": "경쟁률"
   }
  ]
 },
 {
  "infId": "ORL1S4001007HM19790",
  "code": "nswsyvysaidgdhsch",
  "name": "국회채용정보",
  "category": "주제별 공개>행정>인사",
  "org": "국회사무처",
  "description": "국회 지원기관별 채용공고 정보를 제공합니다.",
  "params": [
   {
    "name": "BLNG_INST_NM",
    "type": "STRING",
    "required": false,
    "description": "소속기관명",
    "example": "BLNG_INST_NM='소속기관명 검색어'  (예시) BLNG_INST_NM=국회도서"
   },
   {
    "name": "BRDI_SJ",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "BRDI_SJ='제목 검색어'  (예시) BRDI_SJ=\n\n2019년도"
   },
   {
    "name": "BRDI_CN",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   },
   {
    "name": "RDT",
    "type": "STRING",
    "required": false,
    "description": "작성일자",
    "example": "RDT='2021-12-01'"
   }
  ],
  "fields": [
   {
    "name": "BLNG_INST_NM",
    "description": "소속기관명"
   },
   {
    "name": "BRDI_SJ",
    "description": "제목"
   },
   {
    "name": "BRDI_CN",
    "description": "내용"
   },
   {
    "name": "RDT",
    "description": "작성일자"
   },
   {
    "name": "HOME_URL",
    "description": "바로가기URL"
   }
  ]
 },
 {
  "infId": "O8U5BW001076JT16522",
  "code": "nqfvrbsdafrmuzixe",
  "name": "날짜별 의정활동",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "날짜별 법률안, 예산안, 결산, 기타 의안에 대한 의정 활동 정보를 제공합니다.",
  "params": [
   {
    "name": "DT",
    "type": "STRING",
    "required": true,
    "description": "일자",
    "example": "DT='2021-12-02'"
   },
   {
    "name": "BILL_KIND",
    "type": "STRING",
    "required": false,
    "description": "의안구분",
    "example": "BILL_KIND='헌법개정'"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='DD10711'"
   },
   {
    "name": "BILL_NM",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NM='의안명 검색어'  (예시) BILL_NM=1973년선박으로부터의오염방지를위한국제협약및1973년선박으로부터의오염방지를위한국제협약에관한1978년의정서가입동의안"
   },
   {
    "name": "STAGE",
    "type": "STRING",
    "required": false,
    "description": "단계",
    "example": "STAGE='공포'"
   },
   {
    "name": "DTL_STAGE",
    "type": "STRING",
    "required": false,
    "description": "세부단계",
    "example": "DTL_STAGE='공포'"
   },
   {
    "name": "COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위원회",
    "example": "COMMITTEE='소관위원회 검색어'  (예시) COMMITTEE=환경노동"
   },
   {
    "name": "ACT_STATUS",
    "type": "STRING",
    "required": false,
    "description": "활동상태",
    "example": "ACT_STATUS='회의'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1Z0Z3X2L4M0H9A2V6K5R0V7P2H1'"
   },
   {
    "name": "COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위원회ID",
    "example": "COMMITTEE_ID='9710100'"
   }
  ],
  "fields": [
   {
    "name": "SEQ",
    "description": "순번"
   },
   {
    "name": "DT",
    "description": "일자"
   },
   {
    "name": "BILL_KIND",
    "description": "의안구분"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "STAGE",
    "description": "단계"
   },
   {
    "name": "DTL_STAGE",
    "description": "세부단계"
   },
   {
    "name": "COMMITTEE",
    "description": "소관위원회"
   },
   {
    "name": "ACT_STATUS",
    "description": "활동상태"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   },
   {
    "name": "COMMITTEE_ID",
    "description": "소관위원회ID"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11513",
  "code": "VCONFSNACONFLIST",
  "name": "대통령시정연설 포함 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "대통령시정연설 포함 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11512",
  "code": "VCONFDNACONFLIST",
  "name": "대통령취임연설 포함 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "대통령취임연설 포함 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11435",
  "code": "NABOPBLMECNGOV",
  "name": "대한민국 경제",
  "category": "보고서ㆍ발간물",
  "org": "국회예산정책처",
  "description": "대한민국 경제의 정보를 제공합니다.",
  "params": [
   {
    "name": "PBLM_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간물 제목",
    "example": "PBLM_TTL='발간물 제목 검색어'  (예시) PBLM_TTL=2023"
   }
  ],
  "fields": [
   {
    "name": "PBLM_TTL",
    "description": "발간물 제목"
   },
   {
    "name": "WRT_DEPT",
    "description": "작성부서"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11433",
  "code": "NABOPBLMTAXGOV",
  "name": "대한민국 조세",
  "category": "보고서ㆍ발간물",
  "org": "국회예산정책처",
  "description": "대한민국 조세의 정보를 제공합니다.",
  "params": [
   {
    "name": "PBLM_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간물 제목",
    "example": "PBLM_TTL='발간물 제목 검색어'  (예시) PBLM_TTL=2021"
   }
  ],
  "fields": [
   {
    "name": "PBLM_TTL",
    "description": "발간물 제목"
   },
   {
    "name": "WRT_DEPT",
    "description": "작성부서"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OB61LZ000981FC12253",
  "code": "nwbqublzajtcqpdae",
  "name": "법률안 심사 및 처리(계류의안)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "법률안 심사 및 처리 결과 중 계류의안 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1Z0Z3X2L4M0H9A2V6K5R0V7P2H1'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113663'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=10·16부마민주항쟁유공자예우"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=강기윤의원"
   },
   {
    "name": "PROPOSER_KIND",
    "type": "STRING",
    "required": false,
    "description": "제안자구분",
    "example": "PROPOSER_KIND='정부'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='9700513'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='소관위 검색어'  (예시) CURR_COMMITTEE=과학기술"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "PROPOSER_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "소관위회부일"
   },
   {
    "name": "LINK_URL",
    "description": "의안상세정보_URL"
   },
   {
    "name": "CMT_PROC_DT",
    "description": "소관위처리일"
   },
   {
    "name": "CMT_PROC_RESULT_CD",
    "description": "소관위처리결과"
   },
   {
    "name": "RST_MONA_CD",
    "description": "대표발의자코드"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위상정일"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위처리일"
   },
   {
    "name": "LAW_PROC_RESULT_CD",
    "description": "법사위처리결과"
   },
   {
    "name": "RST_PROPOSER",
    "description": "대표발의자"
   },
   {
    "name": "CMT_PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위회부일"
   }
  ]
 },
 {
  "infId": "OBV24T000974AX17644",
  "code": "nayjnliqaexiioauy",
  "name": "법률안 심사 및 처리(본회의부의안건)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "법률안 심사 및 처리 결과 중 본회의부의안건 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2K1X0C7S0X7E1C7K1P2M0B5H6C5H2'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113658'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=감염병의"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='9700513'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='소관위 검색어'  (예시) CURR_COMMITTEE=과학기술"
   },
   {
    "name": "COMMITTEE_RESULT",
    "type": "STRING",
    "required": false,
    "description": "소관위처리결과",
    "example": "COMMITTEE_RESULT='소관위처리결과 검색어'  (예시) COMMITTEE_RESULT=원안가결"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "PROC_DT",
    "description": "의결일"
   },
   {
    "name": "COMMITTEE_RESULT",
    "description": "소관위처리결과"
   },
   {
    "name": "LINK_URL",
    "description": "상세정보_URL"
   },
   {
    "name": "COMMITTEE_PROC_DT",
    "description": "소관위처리일"
   },
   {
    "name": "CMT_PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위회부일"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위상정일"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위처리일"
   },
   {
    "name": "LAW_PROC_RESULT_CD",
    "description": "법사위처리결과"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "소관위회부일"
   }
  ]
 },
 {
  "infId": "OG88RA000978S210177",
  "code": "nxtkyptyaolzcbfwl",
  "name": "법률안 심사 및 처리(위원회안, 대안)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "위원회에서 의결하고, 제출하기 전의 법률안 심사 및 처리(위원회안, 대안) 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2C1D1G1Y2J5K1K3Y2U9T4N5G2H5E7'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='DD10693'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=가맹사업거래의"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=교육위원"
   },
   {
    "name": "PROPOSE_DT",
    "type": "STRING",
    "required": false,
    "description": "제안일",
    "example": "PROPOSE_DT='2021-12-01'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='9700513'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='소관위 검색어'  (예시) CURR_COMMITTEE=교육위원"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "PROPOSER_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "소관위회부일"
   },
   {
    "name": "LINK_URL",
    "description": "의안상세정보 URL"
   },
   {
    "name": "COMMITTEE_RESULT",
    "description": "소관위처리결과"
   },
   {
    "name": "COMMITTEE_PROC_DT",
    "description": "소관위처리일"
   },
   {
    "name": "CMT_PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위회부일"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위상정일"
   }
  ]
 },
 {
  "infId": "O4K6HM0012064I15889",
  "code": "TVBPMBILL11",
  "name": "법률안 심사 및 처리(의안검색)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "법률안 심사 및 처리 결과를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1Z0Z3X2L4M0H9A2V6K5R0V7P2H1'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2114286'"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명(한글)",
    "example": "BILL_NAME='의안명(한글) 검색어'  (예시) BILL_NAME=\"80년"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=2012년"
   },
   {
    "name": "PROPOSER_KIND",
    "type": "STRING",
    "required": false,
    "description": "제안자구분",
    "example": "PROPOSER_KIND='정부'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='B002368'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='소관위 검색어'  (예시) CURR_COMMITTEE=2002"
   },
   {
    "name": "PROC_DT",
    "type": "STRING",
    "required": false,
    "description": "의결일",
    "example": "PROC_DT='2021-12-31'"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "본회의심의결과",
    "example": "PROC_RESULT_CD='회기불계속폐기'"
   },
   {
    "name": "BILL_ID_REF",
    "type": "STRING",
    "required": false,
    "description": "참조의안코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "AGE",
    "description": "대"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명(한글)"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "PROPOSER_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "소관위회부일"
   },
   {
    "name": "COMMITTEE_PROC_DT",
    "description": "위원회심사_처리일"
   },
   {
    "name": "LINK_URL",
    "description": "의안상세정보_URL"
   },
   {
    "name": "RST_PROPOSER",
    "description": "대표발의자"
   },
   {
    "name": "LAW_PROC_RESULT_CD",
    "description": "법사위처리결과"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위처리일"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위상정일"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위회부일"
   },
   {
    "name": "CMT_PROC_RESULT_CD",
    "description": "소관위처리결과"
   },
   {
    "name": "CMT_PROC_DT",
    "description": "소관위처리일"
   },
   {
    "name": "CMT_PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "PROC_DT",
    "description": "의결일"
   }
  ]
 },
 {
  "infId": "OM5S9O0009857U12121",
  "code": "nzpltgfqabtcpsmai",
  "name": "법률안 심사 및 처리(처리의안)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "법률안 심사 및 처리 결과 중 처리의안 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1S0W8P1O8G2A3D1E0V2Q0X2X5J3'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='CC0215'"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=80년대"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=2012년"
   },
   {
    "name": "PROPOSER_KIND",
    "type": "STRING",
    "required": false,
    "description": "제안자구분",
    "example": "PROPOSER_KIND='정부'"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "본회의심의결과",
    "example": "PROC_RESULT_CD='본회의심의결과 검색어'  (예시) PROC_RESULT_CD=원안가결"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='B002368'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='소관위 검색어'  (예시) CURR_COMMITTEE=2002"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "PROPOSER_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "본회의심의결과"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "소관위회부일"
   },
   {
    "name": "PROC_DT",
    "description": "의결일"
   },
   {
    "name": "LINK_URL",
    "description": "의안상세정보_URL"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위회부일"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위상정일"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위처리일"
   },
   {
    "name": "CMT_PROC_RESULT_CD",
    "description": "소관위처리결과"
   },
   {
    "name": "LAW_PROC_RESULT_CD",
    "description": "법사위처리결과"
   },
   {
    "name": "CMT_PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "CMT_PROC_DT",
    "description": "소관위처리일"
   }
  ]
 },
 {
  "infId": "OS18DL000970OU13480",
  "code": "nxjuyqnxadtotdrbw",
  "name": "법률안 심사 및 처리(최근 본회의처리 의안)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "법률안 심사 및 처리 결과 중 최근 본회의처리 의안 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1S0W8P1O8G2A3D1E0V2Q0X2X5J3'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='CC0215'"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=10.27법난"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=2012년"
   },
   {
    "name": "PROPOSER_KIND",
    "type": "STRING",
    "required": false,
    "description": "제안자구분",
    "example": "PROPOSER_KIND='제안자구분 검색어'  (예시) PROPOSER_KIND=정부"
   },
   {
    "name": "PROPOSE_DT",
    "type": "STRING",
    "required": false,
    "description": "제안일",
    "example": "PROPOSE_DT='2021-11-10'"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "본회의심의결과",
    "example": "PROC_RESULT_CD='본회의심의결과 검색어'  (예시) PROC_RESULT_CD=원안가결"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='B002368'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='소관위 검색어'  (예시) CURR_COMMITTEE=2002"
   },
   {
    "name": "COMMITTEE_DT",
    "type": "STRING",
    "required": false,
    "description": "소관위회부일",
    "example": "COMMITTEE_DT='2021-07-27'"
   },
   {
    "name": "PROC_DT",
    "type": "STRING",
    "required": false,
    "description": "의결일",
    "example": "PROC_DT='의결일 검색어'  (예시) PROC_DT=2021"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "PROPOSER_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "본회의심의결과"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "소관위회부일"
   },
   {
    "name": "PROC_DT",
    "description": "의결일"
   },
   {
    "name": "LINK_URL",
    "description": "의안상세정보 URL"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위회부일"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위상정일"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위처리일"
   },
   {
    "name": "CMT_PROC_RESULT_CD",
    "description": "소관위처리결과"
   },
   {
    "name": "LAW_PROC_RESULT_CD",
    "description": "법사위처리결과"
   },
   {
    "name": "CMT_PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "CMT_PROC_DT",
    "description": "소관위처리일"
   }
  ]
 },
 {
  "infId": "OS46YD0012559515463",
  "code": null,
  "name": "법률안 제안이유 및 주요내용",
  "category": "의정활동별 공개>법률안 심사",
  "org": "국회사무처",
  "description": "법률안 주요내용",
  "params": [],
  "fields": []
 },
 {
  "infId": "O8XZ8U001160SW12010",
  "code": "nljgwkpgacamiyjod",
  "name": "법제사례 연구발표",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "국회사무처 법제실에서 실시한 법제사례 연구발표 자료를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=법제실"
   },
   {
    "name": "WRITER_NM",
    "type": "STRING",
    "required": false,
    "description": "작성자",
    "example": "WRITER_NM='작성자 검색어'  (예시) WRITER_NM=황현희"
   },
   {
    "name": "CREATE_DT",
    "type": "STRING",
    "required": false,
    "description": "등록일",
    "example": "CREATE_DT='05-NOV-21'"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "WRITER_NM",
    "description": "작성자"
   },
   {
    "name": "CATEGORY_ID",
    "description": "분류번호"
   },
   {
    "name": "CATEGORY_NM",
    "description": "구분"
   },
   {
    "name": "CREATE_DT",
    "description": "등록일"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기URL"
   }
  ]
 },
 {
  "infId": "O6HDE2001161LX18191",
  "code": "npvzeftnakulkqsfg",
  "name": "법제실 발간자료",
  "category": "보고서ㆍ발간물>국회사무처",
  "org": "국회사무처",
  "description": "국회사무처에서 발간한 법제기준 및 법제현안 자료, 헌법재판소 결정에 대한 법제적 분석자료 등 법제정보를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=법제실"
   },
   {
    "name": "CATEGORY_ID",
    "type": "STRING",
    "required": false,
    "description": "분류번호",
    "example": "CATEGORY_ID='49'"
   },
   {
    "name": "CATEGORY_NM",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "CATEGORY_NM='구분 검색어'  (예시) CATEGORY_NM=행정입법"
   },
   {
    "name": "CREATE_DT",
    "type": "STRING",
    "required": false,
    "description": "등록일",
    "example": "CREATE_DT='05-NOV-21'"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "WRITER_NM",
    "description": "작성자"
   },
   {
    "name": "CATEGORY_ID",
    "description": "분류번호"
   },
   {
    "name": "CATEGORY_NM",
    "description": "구분"
   },
   {
    "name": "CREATE_DT",
    "description": "등록일"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기URL"
   }
  ]
 },
 {
  "infId": "OBX2DO001030E516625",
  "code": "ninnagrlaelvtzfnt",
  "name": "보도자료",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회의장, 국회소속기관, 위원회 등 국회 모든 보도자료 정보를 제공합니다.",
  "params": [
   {
    "name": "NUM",
    "type": "STRING",
    "required": false,
    "description": "게시물번호",
    "example": "NUM='8530'"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "TITLE='제목 검색어'  (예시) TITLE=2015"
   },
   {
    "name": "WRITE_DATE",
    "type": "STRING",
    "required": false,
    "description": "작성일",
    "example": "WRITE_DATE='2021-12-01'"
   },
   {
    "name": "CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   },
   {
    "name": "BBS_TITLE",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "BBS_TITLE='구분 검색어'  (예시) BBS_TITLE=국회도서"
   }
  ],
  "fields": [
   {
    "name": "NUM",
    "description": "게시물번호"
   },
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "WRITE_DATE",
    "description": "작성일"
   },
   {
    "name": "CONTENT",
    "description": "내용"
   },
   {
    "name": "CONTENT_URL",
    "description": "상세내용URL"
   },
   {
    "name": "BBS_TITLE",
    "description": "구분"
   }
  ]
 },
 {
  "infId": "ORDPSW001070QH19059",
  "code": "nekcaiymatialqlxr",
  "name": "본회의 일정",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "국회 본회의 의사일정 정보를 제공합니다.",
  "params": [
   {
    "name": "MEETINGSESSION",
    "type": "STRING",
    "required": false,
    "description": "회기",
    "example": "MEETINGSESSION='회기 검색어'  (예시) MEETINGSESSION=제391"
   },
   {
    "name": "CHA",
    "type": "STRING",
    "required": false,
    "description": "차수",
    "example": "CHA='차수 검색어'  (예시) CHA=제8차"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "MEETTING_DATE",
    "type": "STRING",
    "required": false,
    "description": "일자",
    "example": "MEETTING_DATE='2021-11-11'"
   },
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "UNIT_CD='100021'"
   }
  ],
  "fields": [
   {
    "name": "MEETINGSESSION",
    "description": "회기"
   },
   {
    "name": "CHA",
    "description": "차수"
   },
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "MEETTING_DATE",
    "description": "일자"
   },
   {
    "name": "MEETTING_TIME",
    "description": "일시"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   },
   {
    "name": "UNIT_CD",
    "description": "대수"
   },
   {
    "name": "UNIT_NM",
    "description": "대수"
   },
   {
    "name": "CONTS",
    "description": "안건정보"
   }
  ]
 },
 {
  "infId": "OW1R4X0010744X17495",
  "code": "nkalemivaqmoibxro",
  "name": "본회의 처리안건_결산",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "본회의 안건처리 결과 중 기타 결산에 대한 처리 결과 정보를 제공합니다.",
  "params": [
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2111299'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=1963년도세입세출결산"
   },
   {
    "name": "BILL_KIND",
    "type": "STRING",
    "required": false,
    "description": "의안활동구분",
    "example": "BILL_KIND='예산안'"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "의결결과",
    "example": "PROC_RESULT_CD='원안가결'"
   },
   {
    "name": "PROPOSE_DT",
    "type": "STRING",
    "required": false,
    "description": "제안일",
    "example": "PROPOSE_DT='2021-07-02'"
   },
   {
    "name": "RGS_PROC_DT",
    "type": "STRING",
    "required": false,
    "description": "본회의심의_의결일",
    "example": "RGS_PROC_DT='2021-07-24'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2W0U0X9M1R1G0K9I1T1V1P5L9W5N4'"
   }
  ],
  "fields": [
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "BILL_KIND",
    "description": "의안활동구분"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "의결결과"
   },
   {
    "name": "VOTE_TCNT",
    "description": "총투표수"
   },
   {
    "name": "YES_TCNT",
    "description": "찬성표수"
   },
   {
    "name": "NO_TCNT",
    "description": "반대수"
   },
   {
    "name": "BLANK_TCNT",
    "description": "기권수"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "BDG_SUBMIT_DT",
    "description": "예결위심사_회부일"
   },
   {
    "name": "BDG_PRESENT_DT",
    "description": "예결위심사_상정일"
   },
   {
    "name": "BDG_PROC_DT",
    "description": "예결위심사_의결일"
   },
   {
    "name": "RGS_PRESENT_DT",
    "description": "본회의심의_상정일"
   },
   {
    "name": "RGS_PROC_DT",
    "description": "본회의심의_의결일"
   },
   {
    "name": "CURR_TRANS_DT",
    "description": "정부이송일"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위원회ID"
   },
   {
    "name": "COMMITTEE_NM",
    "description": "소관위원회"
   }
  ]
 },
 {
  "infId": "ODFFIG001072OX10139",
  "code": "nbslryaradshbpbpm",
  "name": "본회의 처리안건_기타",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "본회의 안건처리 결과 중 기타 의안에 대한 처리 결과 정보를 제공합니다.",
  "params": [
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113489'"
   },
   {
    "name": "BILL_NM",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NM='의안명 검색어'  (예시) BILL_NM=1973년선박으로부터의오염방지를위한국제협약및1973년선박으로부터의오염방지를위한국제협약에관한1978년의정서가입동의안"
   },
   {
    "name": "PROPOSER_KIND_CD",
    "type": "STRING",
    "required": false,
    "description": "제안자구분",
    "example": "PROPOSER_KIND_CD='정부'"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=국회운영"
   },
   {
    "name": "COMMITTEE_NM",
    "type": "STRING",
    "required": false,
    "description": "소관위원회",
    "example": "COMMITTEE_NM='소관위원회 검색어'  (예시) COMMITTEE_NM=국회운영"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "의결결과",
    "example": "PROC_RESULT_CD='원안가결'"
   },
   {
    "name": "PROPOSE_DT",
    "type": "STRING",
    "required": false,
    "description": "제안일",
    "example": "PROPOSE_DT='2021-11-23'"
   },
   {
    "name": "RGS_PROC_DT",
    "type": "STRING",
    "required": false,
    "description": "본회의심의_의결일",
    "example": "RGS_PROC_DT='2021-12-01'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1S0W8P1O8G2A3D1E0V2Q0X2X5J3'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위원회ID",
    "example": "CURR_COMMITTEE_ID='9700543'"
   }
  ],
  "fields": [
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "BILL_KIND",
    "description": "의안활동구분"
   },
   {
    "name": "PROPOSER_KIND_CD",
    "description": "제안자구분"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "COMMITTEE_NM",
    "description": "소관위원회"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "의결결과"
   },
   {
    "name": "VOTE_TCNT",
    "description": "총투표수"
   },
   {
    "name": "YES_TCNT",
    "description": "찬성"
   },
   {
    "name": "NO_TCNT",
    "description": "반대"
   },
   {
    "name": "BLANK_TCNT",
    "description": "기권"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "COMMITTEE_SUBMIT_DT",
    "description": "위원회심사_회부일"
   },
   {
    "name": "COMMITTEE_PRESENT_DT",
    "description": "위원회심사_상정일"
   },
   {
    "name": "COMMITTEE_PROC_DT",
    "description": "위원회심사_의결일"
   },
   {
    "name": "RGS_PRESENT_DT",
    "description": "본회의심의_상정일"
   },
   {
    "name": "RGS_PROC_DT",
    "description": "본회의심의_의결일"
   },
   {
    "name": "CURR_TRANS_DT",
    "description": "정부이송일"
   },
   {
    "name": "ANNOUNCE_DT",
    "description": "공포일"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   }
  ]
 },
 {
  "infId": "OQ68B8001071ZB13418",
  "code": "nwbpacrgavhjryiph",
  "name": "본회의 처리안건_법률안",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "본회의 안건처리 결과 중 기타 법률안에 대한 처리 결과 정보를 제공합니다.",
  "params": [
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113489'"
   },
   {
    "name": "BILL_NM",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NM='의안명 검색어'  (예시) BILL_NM=1973년선박으로부터의오염방지를위한국제협약및1973년선박으로부터의오염방지를위한국제협약에관한1978년의정서가입동의안"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=국회운영"
   },
   {
    "name": "COMMITTEE_NM",
    "type": "STRING",
    "required": false,
    "description": "소관위원회",
    "example": "COMMITTEE_NM='소관위원회 검색어'  (예시) COMMITTEE_NM=국회운영"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "의결결과",
    "example": "PROC_RESULT_CD='원안가결'"
   },
   {
    "name": "PROPOSE_DT",
    "type": "STRING",
    "required": false,
    "description": "제안일",
    "example": "PROPOSE_DT='2021-11-23'"
   },
   {
    "name": "RGS_PROC_DT",
    "type": "STRING",
    "required": false,
    "description": "본회의심의_의결일",
    "example": "RGS_PROC_DT='2021-12-01'"
   },
   {
    "name": "CURR_TRANS_DT",
    "type": "STRING",
    "required": false,
    "description": "정부이송일",
    "example": "CURR_TRANS_DT='2021-11-26'"
   },
   {
    "name": "ANNOUNCE_DT",
    "type": "STRING",
    "required": false,
    "description": "공포일",
    "example": "ANNOUNCE_DT='2021-10-19'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1S0W8P1O8G2A3D1E0V2Q0X2X5J3'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위원회ID",
    "example": "CURR_COMMITTEE_ID='9700543'"
   }
  ],
  "fields": [
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "BILL_KIND",
    "description": "의안활동구분"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "COMMITTEE_NM",
    "description": "소관위원회"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "의결결과"
   },
   {
    "name": "VOTE_TCNT",
    "description": "총투표수"
   },
   {
    "name": "YES_TCNT",
    "description": "찬성"
   },
   {
    "name": "NO_TCNT",
    "description": "반대"
   },
   {
    "name": "BLANK_TCNT",
    "description": "기권"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "COMMITTEE_SUBMIT_DT",
    "description": "위원회심사_회부일"
   },
   {
    "name": "COMMITTEE_PRESENT_DT",
    "description": "위원회심사_상정일"
   },
   {
    "name": "COMMITTEE_PROC_DT",
    "description": "위원회심사_의결일"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위체계자구심사_회부일"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위체계자구심사_상정일"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위체계자구심사_의결일"
   },
   {
    "name": "RGS_PRESENT_DT",
    "description": "본회의심의_상정일"
   },
   {
    "name": "RGS_PROC_DT",
    "description": "본회의심의_의결일"
   }
  ]
 },
 {
  "infId": "O32948001073L213726",
  "code": "nzgjnvnraowulzqwl",
  "name": "본회의 처리안건_예산안",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "본회의 안건처리 결과 중 기타 예산안에 대한 처리 결과 정보를 제공합니다.",
  "params": [
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2111299'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=1963년도세입세출결산"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "의결결과",
    "example": "PROC_RESULT_CD='의결결과 검색어'  (예시) PROC_RESULT_CD=원안가결"
   },
   {
    "name": "PROPOSE_DT",
    "type": "STRING",
    "required": false,
    "description": "제안일",
    "example": "PROPOSE_DT='2021-07-02'"
   },
   {
    "name": "RGS_PROC_DT",
    "type": "STRING",
    "required": false,
    "description": "본회의심의_의결일",
    "example": "RGS_PROC_DT='2021-07-24'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2W0U0X9M1R1G0K9I1T1V1P5L9W5N4'"
   }
  ],
  "fields": [
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "BILL_KIND",
    "description": "의안활동구분"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "의결결과"
   },
   {
    "name": "VOTE_TCNT",
    "description": "총투표수"
   },
   {
    "name": "YES_TCNT",
    "description": "찬성표수"
   },
   {
    "name": "NO_TCNT",
    "description": "반대수"
   },
   {
    "name": "BLANK_TCNT",
    "description": "기권수"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "BDG_SUBMIT_DT",
    "description": "예결위심사_회부일"
   },
   {
    "name": "BDG_PRESENT_DT",
    "description": "예결위심사_상정일"
   },
   {
    "name": "BDG_PROC_DT",
    "description": "예결위심사_의결일"
   },
   {
    "name": "RGS_PRESENT_DT",
    "description": "본회의심의_상정일"
   },
   {
    "name": "RGS_PROC_DT",
    "description": "본회의심의_의결일"
   },
   {
    "name": "CURR_TRANS_DT",
    "description": "정부이송일"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위원회ID"
   },
   {
    "name": "COMMITTEE_NM",
    "description": "소관위원회"
   }
  ]
 },
 {
  "infId": "OO1X9P001017YF13038",
  "code": "nzbyfwhwaoanttzje",
  "name": "본회의 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "본회의 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "회의명",
    "example": "TITLE='회의명 검색어'  (예시) TITLE=제10대국회"
   },
   {
    "name": "CLASS_NAME",
    "type": "STRING",
    "required": false,
    "description": "회의종류명",
    "example": "CLASS_NAME='회의종류명 검색어'  (예시) CLASS_NAME=특별위원"
   },
   {
    "name": "DAE_NUM",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "DAE_NUM='21'"
   },
   {
    "name": "CONF_DATE",
    "type": "STRING",
    "required": true,
    "description": "회의날짜",
    "example": "CONF_DATE='회의날짜 검색어'  (예시) CONF_DATE=2021"
   },
   {
    "name": "SUB_NUM",
    "type": "STRING",
    "required": false,
    "description": "안건번호",
    "example": "SUB_NUM='478'"
   },
   {
    "name": "SUB_NAME",
    "type": "STRING",
    "required": false,
    "description": "안건명",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONFER_NUM",
    "description": "회의번호"
   },
   {
    "name": "TITLE",
    "description": "회의명"
   },
   {
    "name": "CLASS_NAME",
    "description": "회의종류명"
   },
   {
    "name": "DAE_NUM",
    "description": "대수"
   },
   {
    "name": "CONF_DATE",
    "description": "회의날짜"
   },
   {
    "name": "SUB_NAME",
    "description": "안건명"
   },
   {
    "name": "VOD_LINK_URL",
    "description": "영상회의록 링크"
   },
   {
    "name": "CONF_LINK_URL",
    "description": "요약정보 팝업"
   },
   {
    "name": "PDF_LINK_URL",
    "description": "PDF파일 링크"
   },
   {
    "name": "CONF_ID",
    "description": "회의ID"
   }
  ]
 },
 {
  "infId": "ORPY580008959U11813",
  "code": "nztwkhgzakucszgls",
  "name": "사업별 예산 편성 규모",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회 사업별 예산 편성 현황 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='2019'"
   },
   {
    "name": "BZ_NM",
    "type": "STRING",
    "required": false,
    "description": "사업명",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "BZ_NM",
    "description": "사업명"
   },
   {
    "name": "BDG_TAMT",
    "description": "예산총액(원)"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11517",
  "code": "VCONFATTQNALIST",
  "name": "서면질의답변서 목록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "서면질의답변서 목록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CONF_ID",
    "type": "STRING",
    "required": false,
    "description": "회의ID",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "FILE_KND",
    "description": "파일종류"
   },
   {
    "name": "FILE_CN",
    "description": "파일설명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11542",
  "code": "TVBPMCONFINFO",
  "name": "소위 심사정보(법률안)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "소위 심사정보(법률안) 정보를 제공합니다.",
  "params": [
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='22'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2206067'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_E2D4E1L1M2K0J1J1H2I5Q4R5P4N7O9'"
   },
   {
    "name": "ENROLL_TYPE",
    "type": "STRING",
    "required": false,
    "description": "소위직접회부여부",
    "example": "ENROLL_TYPE='Y'"
   }
  ],
  "fields": [
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "COMMITTEE_ID",
    "description": "위원회ID"
   },
   {
    "name": "COMMITTEE_NAME",
    "description": "소관위명"
   },
   {
    "name": "SUB_COMMITTEE_NAME",
    "description": "소위원회명"
   },
   {
    "name": "PRESENT_SESSION",
    "description": "상정회기"
   },
   {
    "name": "PRESENT_CHA",
    "description": "상정차수"
   },
   {
    "name": "PROC_SESSION",
    "description": "의결회기"
   },
   {
    "name": "PROC_CHA",
    "description": "의결차수"
   },
   {
    "name": "SUBMIT_DT",
    "description": "회부일"
   },
   {
    "name": "PRESENT_DT",
    "description": "상정일"
   },
   {
    "name": "PROC_DT",
    "description": "처리일"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "의안심의결과"
   },
   {
    "name": "ENROLL_TYPE",
    "description": "소위직접회부여부"
   },
   {
    "name": "CONF_BIGO",
    "description": "소위회부정보"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11519",
  "code": "VCONFSUBCCONFLIST",
  "name": "소위원회 회의록",
  "category": "의정활동별 공개",
  "org": "국회 상임위원회",
  "description": "소위원회 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "SB_CMIT_CD",
    "description": "소위원회코드"
   },
   {
    "name": "SB_CMIT_NM",
    "description": "소위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "O6DY4U000931SN17960",
  "code": "ndaabdwcatyjpopzn",
  "name": "수입징수현황(수입목별)",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회 수입목별 수입징수 현황 정보를 제공합니다. (13월: 연이월액 등 포함)",
  "params": [
   {
    "name": "FSCL_YY",
    "type": "STRING",
    "required": false,
    "description": "회계년도",
    "example": "FSCL_YY='2021'"
   },
   {
    "name": "EXE_M",
    "type": "STRING",
    "required": false,
    "description": "회계월",
    "example": "EXE_M='13'"
   },
   {
    "name": "FSCL_NM",
    "type": "STRING",
    "required": false,
    "description": "회계명",
    "example": "FSCL_NM='회계명 검색어'  (예시) FSCL_NM=일반회계"
   },
   {
    "name": "IKWAN_NM",
    "type": "STRING",
    "required": false,
    "description": "수입관명",
    "example": "IKWAN_NM='수입관명 검색어'  (예시) IKWAN_NM=경상이전"
   },
   {
    "name": "IHANG_NM",
    "type": "STRING",
    "required": false,
    "description": "수입항명",
    "example": "IHANG_NM='수입항명 검색어'  (예시) IHANG_NM=가산금"
   },
   {
    "name": "IMOK_NM",
    "type": "STRING",
    "required": false,
    "description": "수입목명",
    "example": "IMOK_NM='수입목명 검색어'  (예시) IMOK_NM=가산금"
   }
  ],
  "fields": [
   {
    "name": "FSCL_YY",
    "description": "회계년도"
   },
   {
    "name": "EXE_M",
    "description": "회계월"
   },
   {
    "name": "FSCL_NM",
    "description": "회계명"
   },
   {
    "name": "IKWAN_NM",
    "description": "수입관명"
   },
   {
    "name": "IHANG_NM",
    "description": "수입항명"
   },
   {
    "name": "IMOK_NM",
    "description": "수입목명"
   },
   {
    "name": "BDG_CAMT",
    "description": "예산"
   },
   {
    "name": "RC_AMT",
    "description": "수납본월금액"
   },
   {
    "name": "RC_AGGR_AMT",
    "description": "수납누계금액"
   }
  ]
 },
 {
  "infId": "OT9767000930ZL12696",
  "code": "nryvgajaaeerxmdyb",
  "name": "수입징수현황(수입항별)",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회 수입항별 수입징수 현황 정보를 제공합니다. (13월: 연이월액 등 포함)",
  "params": [
   {
    "name": "FSCL_YY",
    "type": "STRING",
    "required": false,
    "description": "회계년도",
    "example": "FSCL_YY='2019'"
   },
   {
    "name": "EXE_M",
    "type": "STRING",
    "required": false,
    "description": "회계월",
    "example": "EXE_M='12'"
   },
   {
    "name": "FSCL_NM",
    "type": "STRING",
    "required": false,
    "description": "회계명",
    "example": "FSCL_NM='회계명 검색어'  (예시) FSCL_NM=일반회계"
   },
   {
    "name": "IKWAN_NM",
    "type": "STRING",
    "required": false,
    "description": "수입관명",
    "example": "IKWAN_NM='수입관명 검색어'  (예시) IKWAN_NM=경상이전"
   },
   {
    "name": "IHANG_NM",
    "type": "STRING",
    "required": false,
    "description": "수입항명",
    "example": "IHANG_NM='수입항명 검색어'  (예시) IHANG_NM=고정자산"
   }
  ],
  "fields": [
   {
    "name": "FSCL_YY",
    "description": "회계년도"
   },
   {
    "name": "EXE_M",
    "description": "회계월"
   },
   {
    "name": "FSCL_NM",
    "description": "회계명"
   },
   {
    "name": "IKWAN_NM",
    "description": "수입관명"
   },
   {
    "name": "IHANG_NM",
    "description": "수입항명"
   },
   {
    "name": "BDG_AMT",
    "description": "예산금액"
   },
   {
    "name": "RC_AGGR_AMT",
    "description": "수납누계금액"
   },
   {
    "name": "RC_AMT",
    "description": "당월수납금액"
   }
  ]
 },
 {
  "infId": "OA8HOU000969OM19602",
  "code": "nmykqpjxamciskklk",
  "name": "시민의정연수",
  "category": "주제별 공개",
  "org": "국회사무처",
  "description": "시민의정연수 월별 교육일정 정보를 제공합니다.",
  "params": [
   {
    "name": "EDU_TITLE_NM",
    "type": "STRING",
    "required": false,
    "description": "연수명",
    "example": "EDU_TITLE_NM='연수명 검색어'  (예시) EDU_TITLE_NM=2015년도"
   },
   {
    "name": "EDU_OJR",
    "type": "STRING",
    "required": false,
    "description": "대상자",
    "example": "EDU_OJR='대상자 검색어'  (예시) EDU_OJR=19세"
   },
   {
    "name": "EDU_PLC_NM",
    "type": "STRING",
    "required": false,
    "description": "장소",
    "example": "EDU_PLC_NM='장소 검색어'  (예시) EDU_PLC_NM=국회"
   },
   {
    "name": "EDU_GUBUN_NM",
    "type": "STRING",
    "required": false,
    "description": "대상구분명",
    "example": "EDU_GUBUN_NM='대상구분명 검색어'  (예시) EDU_GUBUN_NM=시민의정"
   },
   {
    "name": "EDU_DT",
    "type": "STRING",
    "required": false,
    "description": "연수기간",
    "example": "EDU_DT='2021.12.09.~2021.12.09.'"
   }
  ],
  "fields": [
   {
    "name": "EDU_TITLE_NM",
    "description": "연수명"
   },
   {
    "name": "EDU_OJR",
    "description": "대상자"
   },
   {
    "name": "EDU_PLC_NM",
    "description": "장소"
   },
   {
    "name": "EDU_GUBUN_CD",
    "description": "교육_대상자_구분코드"
   },
   {
    "name": "EDU_GUBUN_NM",
    "description": "대상구분명"
   },
   {
    "name": "EDU_FXDNOPPL",
    "description": "정원"
   },
   {
    "name": "CRT_DT",
    "description": "작성일"
   },
   {
    "name": "EDU_DT",
    "description": "연수기간"
   },
   {
    "name": "EDU_APL_DT",
    "description": "신청기간"
   },
   {
    "name": "EDU_APL_CNC_DT",
    "description": "취소가능기간"
   },
   {
    "name": "EDU_INQ_CNT",
    "description": "조회수"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11416",
  "code": "AUDITREPORTVISIBILITY",
  "name": "시정 및 처리 요구사항에 대한 결과보고서",
  "category": "주제별 공개>정책",
  "org": "국회 상임위원회",
  "description": "시정 및 처리 요구사항에 대한 결과보고서의 정보를 제공합니다.",
  "params": [
   {
    "name": "RPT_YR",
    "type": "STRING",
    "required": false,
    "description": "보고서 년도",
    "example": ""
   },
   {
    "name": "RPT_TTL",
    "type": "STRING",
    "required": false,
    "description": "보고서 제목",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "RPT_YR",
    "description": "보고서 년도"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "RPT_TTL",
    "description": "보고서 제목"
   },
   {
    "name": "PDF_DWLD_URL",
    "description": "PDF 다운 URL"
   },
   {
    "name": "HWP_DWLD_URL",
    "description": "HWP 다운 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11523",
  "code": "VCONFATTATBLIST",
  "name": "시정조치 결과보고서 목록",
  "category": "의정활동별 공개",
  "org": "국회 상임위원회",
  "description": "시정조치 결과보고서 목록 정보를 제공합니다.",
  "params": [
   {
    "name": "CONF_ID",
    "type": "STRING",
    "required": false,
    "description": "회의ID",
    "example": ""
   },
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "FILE_CN",
    "description": "파일설명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11521",
  "code": "VCONFATTACRCLIST",
  "name": "시청각자료 목록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "시청각자료 목록 정보를 제공합니다.",
  "params": [
   {
    "name": "CONF_ID",
    "type": "STRING",
    "required": false,
    "description": "회의ID",
    "example": ""
   },
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "FILE_CN",
    "description": "파일설명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11423",
  "code": "WEBCASTREALTIEM",
  "name": "실시간 의사중계 현황",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "실시간 의사중계 현황의 정보를 제공합니다.",
  "params": [],
  "fields": [
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "CONF_NM",
    "description": "회의명"
   },
   {
    "name": "LBRD_STAT",
    "description": "생중계상태"
   }
  ]
 },
 {
  "infId": "O70WYZ000950T211169",
  "code": "nptukpvcaxiaaaffa",
  "name": "아트갤러리 전시 일정",
  "category": "주제별 공개>국민참여",
  "org": "국회사무처",
  "description": "국회에서 주최하는 전시 관련 정보를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=국민의"
   },
   {
    "name": "DT",
    "type": "STRING",
    "required": false,
    "description": "일시",
    "example": "DT='2021-12-02(목) 09:00 ~ 2021-12-28(화) 18:00'"
   },
   {
    "name": "ETC_CHAR11",
    "type": "STRING",
    "required": false,
    "description": "장소",
    "example": "ETC_CHAR11='장소 검색어'  (예시) ETC_CHAR11=의원회관"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "DT",
    "description": "일시"
   },
   {
    "name": "ETC_CHAR11",
    "description": "장소"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11419",
  "code": "CHILDRENOPENRESULT",
  "name": "어린이국회 개최 결과",
  "category": "주제별 공개>국민참여",
  "org": "국회사무처",
  "description": "어린이국회 개최 결과의 정보를 제공합니다.",
  "params": [
   {
    "name": "BRDI_TTL",
    "type": "STRING",
    "required": false,
    "description": "행사개최결과 제목",
    "example": "BRDI_TTL='행사개최결과 제목 검색어'  (예시) BRDI_TTL=제19회"
   }
  ],
  "fields": [
   {
    "name": "BRDI_TTL",
    "description": "행사개최결과 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11420",
  "code": "CHILDRENGREATBILL",
  "name": "어린이국회 우수법률안 소개",
  "category": "주제별 공개>국민참여",
  "org": "국회사무처",
  "description": "어린이국회 우수법률안 소개의 정보를 제공합니다.",
  "params": [
   {
    "name": "BRDI_TTL",
    "type": "STRING",
    "required": false,
    "description": "게시물 제목",
    "example": "BRDI_TTL='게시물 제목 검색어'  (예시) BRDI_TTL=법률안"
   }
  ],
  "fields": [
   {
    "name": "BRDI_TTL",
    "description": "게시물 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크 URL"
   }
  ]
 },
 {
  "infId": "OLFZV7001148O518934",
  "code": "nokivirranikoinnk",
  "name": "역대 국회 선거일, 의원정수, 임기정보",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 국회의 선거일, 의원정수, 임기 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제9대'"
   },
   {
    "name": "GCL_ELEC_DIV",
    "type": "STRING",
    "required": false,
    "description": "대별선거구분",
    "example": "GCL_ELEC_DIV='통일주체 국민회의'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "GCL_ELEC_DIV",
    "description": "대별선거구분"
   },
   {
    "name": "ELEC_DE",
    "description": "선거일"
   },
   {
    "name": "ASBLM_PSNUM",
    "description": "의원정수"
   },
   {
    "name": "TERM_BG",
    "description": "임기시작"
   },
   {
    "name": "TERM_ED",
    "description": "임기종료"
   },
   {
    "name": "PROD",
    "description": "기간"
   },
   {
    "name": "RMK",
    "description": "비고"
   }
  ]
 },
 {
  "infId": "O0MH4O001149BH11948",
  "code": "nvarpwrqaklzxcmmp",
  "name": "역대 국회 정당별 국회의원 지역분포",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 국회의 선거당시 정당별, 지역별 국회의원 수 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제10대'"
   },
   {
    "name": "PLPT_NM",
    "type": "STRING",
    "required": false,
    "description": "정당명",
    "example": "PLPT_NM='계'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "PLPT_NM",
    "description": "정당명"
   },
   {
    "name": "SEOUL",
    "description": "서울"
   },
   {
    "name": "BUSAN",
    "description": "부산"
   },
   {
    "name": "DEAGU",
    "description": "대구"
   },
   {
    "name": "INCHUN",
    "description": "인천"
   },
   {
    "name": "GWANGJU",
    "description": "광주"
   },
   {
    "name": "DEAJUN",
    "description": "대전"
   },
   {
    "name": "ULSAN",
    "description": "울산"
   },
   {
    "name": "SEJONG",
    "description": "세종"
   },
   {
    "name": "GYUNGGI",
    "description": "경기"
   },
   {
    "name": "GANGWON",
    "description": "강원"
   },
   {
    "name": "CHUNGBUK",
    "description": "충북"
   },
   {
    "name": "CHUNGNAM",
    "description": "충남"
   },
   {
    "name": "JUNBUK",
    "description": "전북"
   },
   {
    "name": "JUNNAM",
    "description": "전남"
   },
   {
    "name": "KYUNGBUK",
    "description": "경북"
   },
   {
    "name": "KYUNGNAM",
    "description": "경남"
   },
   {
    "name": "JEJU",
    "description": "제주"
   },
   {
    "name": "TNCFUCT",
    "description": "통일주체국민회의"
   },
   {
    "name": "PRPR",
    "description": "비례"
   },
   {
    "name": "SUM",
    "description": "합계"
   },
   {
    "name": "RMK",
    "description": "비고"
   }
  ]
 },
 {
  "infId": "OXJNQM001195IT17281",
  "code": "nqbeopthavwwfbekw",
  "name": "역대 국회의원 위원회 경력",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 국회의원별 위원회 경력 정보를 제공합니다.",
  "params": [
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "의원이름(한글)",
    "example": "HG_NM='의원이름(한글) 검색어'  (예시) HG_NM=황희"
   },
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   },
   {
    "name": "PROFILE_UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "경력대수코드",
    "example": "PROFILE_UNIT_CD='100021'"
   }
  ],
  "fields": [
   {
    "name": "PROFILE_CD",
    "description": "구분코드"
   },
   {
    "name": "PROFILE_NM",
    "description": "구분"
   },
   {
    "name": "HG_NM",
    "description": "의원이름(한글)"
   },
   {
    "name": "HJ_NM",
    "description": "의원이름(한자)"
   },
   {
    "name": "FRTO_DATE",
    "description": "활동기간"
   },
   {
    "name": "PROFILE_SJ",
    "description": "위원회 경력"
   },
   {
    "name": "MONA_CD",
    "description": "국회의원코드"
   },
   {
    "name": "PROFILE_UNIT_CD",
    "description": "경력대수코드"
   },
   {
    "name": "PROFILE_UNIT_NM",
    "description": "경력대수"
   }
  ]
 },
 {
  "infId": "OD21030011944P19666",
  "code": "nfzegpkvaclgtscxt",
  "name": "역대 국회의원 의원이력",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 국회의원별 국회의원 이력 정보를 제공합니다.(재직자 미포함)",
  "params": [
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "의원이름(한글)",
    "example": "HG_NM='의원이름(한글) 검색어'  (예시) HG_NM=황희"
   },
   {
    "name": "PROFILE_SJ",
    "type": "STRING",
    "required": false,
    "description": "의원이력",
    "example": "PROFILE_SJ='의원이력 검색어'  (예시) PROFILE_SJ=제10대"
   },
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   },
   {
    "name": "PROFILE_UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "경력대수코드",
    "example": "PROFILE_UNIT_CD='100021'"
   }
  ],
  "fields": [
   {
    "name": "HG_NM",
    "description": "의원이름(한글)"
   },
   {
    "name": "HJ_NM",
    "description": "의원이름(한자)"
   },
   {
    "name": "FRTO_DATE",
    "description": "활동기간"
   },
   {
    "name": "PROFILE_SJ",
    "description": "의원이력"
   },
   {
    "name": "MONA_CD",
    "description": "국회의원코드"
   },
   {
    "name": "PROFILE_UNIT_CD",
    "description": "경력대수코드"
   },
   {
    "name": "PROFILE_UNIT_NM",
    "description": "경력대수"
   }
  ]
 },
 {
  "infId": "OBL7NF0011935G18076",
  "code": "npffdutiapkzbfyvr",
  "name": "역대 국회의원 인적사항",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 국회의원별 소속정당, 위원회, 재선여부, 당선대수 등 인적정보를 제공합니다.",
  "params": [
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   },
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "이름",
    "example": "HG_NM='황희'"
   },
   {
    "name": "SEX_GBN_NM",
    "type": "STRING",
    "required": false,
    "description": "성별",
    "example": ""
   },
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "대별코드",
    "example": "UNIT_CD='100021'"
   },
   {
    "name": "POLY_NM",
    "type": "STRING",
    "required": false,
    "description": "정당명",
    "example": "POLY_NM='정당명 검색어'  (예시) POLY_NM=민주"
   },
   {
    "name": "ORIG_NM",
    "type": "STRING",
    "required": false,
    "description": "선거구",
    "example": "ORIG_NM='선거구 검색어'  (예시) ORIG_NM=서울"
   }
  ],
  "fields": [
   {
    "name": "MONA_CD",
    "description": "국회의원코드"
   },
   {
    "name": "HG_NM",
    "description": "이름"
   },
   {
    "name": "HJ_NM",
    "description": "한자명"
   },
   {
    "name": "ENG_NM",
    "description": "영문명칭"
   },
   {
    "name": "BTH_GBN_NM",
    "description": "음/양력"
   },
   {
    "name": "BTH_DATE",
    "description": "생년월일"
   },
   {
    "name": "SEX_GBN_NM",
    "description": "성별"
   },
   {
    "name": "REELE_GBN_NM",
    "description": "재선"
   },
   {
    "name": "UNITS",
    "description": "당선"
   },
   {
    "name": "UNIT_CD",
    "description": "대별코드"
   },
   {
    "name": "UNIT_NM",
    "description": "대"
   },
   {
    "name": "POLY_NM",
    "description": "정당명"
   },
   {
    "name": "ORIG_NM",
    "description": "선거구"
   },
   {
    "name": "ELECT_GBN_NM",
    "description": "선거구구분"
   }
  ]
 },
 {
  "infId": "OKDE3A001150P113085",
  "code": "ngdeoqgoablceakpp",
  "name": "역대 국회의원 재선 현황",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 국회의 국회의원별 당선횟수와 비율 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제10대'"
   },
   {
    "name": "DIV",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "DIV='민의원_비율 % '"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "DIV",
    "description": "구분"
   },
   {
    "name": "NEWELCT",
    "description": "초선"
   },
   {
    "name": "TWOTERM",
    "description": "2선"
   },
   {
    "name": "THRTERM",
    "description": "3선"
   },
   {
    "name": "FOURTERM",
    "description": "4선"
   },
   {
    "name": "FIVTERM",
    "description": "5선"
   },
   {
    "name": "SIXTERM",
    "description": "6선"
   },
   {
    "name": "SEVTERM",
    "description": "7선"
   },
   {
    "name": "EIGTERM",
    "description": "8선"
   },
   {
    "name": "NINTERM",
    "description": "9선"
   },
   {
    "name": "YEARPECT",
    "description": "연인원수"
   }
  ]
 },
 {
  "infId": "OQG5IZ0011449610187",
  "code": "nprlapfmaufmqytet",
  "name": "역대 국회의원 현황",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "헌정회에서 제공하는 역대 국회의원 목록과 학력/경력, 소속정당 정보 등을 제공합니다.",
  "params": [
   {
    "name": "DAESU",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "DAESU='21'"
   },
   {
    "name": "DAE",
    "type": "STRING",
    "required": false,
    "description": "대별 및 소속정당(단체)",
    "example": "DAE='17대 국회의원 인천 남갑 통합민주당'"
   },
   {
    "name": "DAE_NM",
    "type": "STRING",
    "required": false,
    "description": "대별",
    "example": "DAE_NM='참의원'"
   },
   {
    "name": "NAME",
    "type": "STRING",
    "required": false,
    "description": "이름",
    "example": "NAME='이름 검색어'  (예시) NAME=김영광"
   },
   {
    "name": "BIRTH",
    "type": "STRING",
    "required": false,
    "description": "생년월일",
    "example": "BIRTH='생년월일 검색어'  (예시) BIRTH=1992년"
   }
  ],
  "fields": [
   {
    "name": "DAESU",
    "description": "대수"
   },
   {
    "name": "DAE",
    "description": "대별 및 소속정당(단체)"
   },
   {
    "name": "DAE_NM",
    "description": "대별"
   },
   {
    "name": "NAME",
    "description": "이름"
   },
   {
    "name": "NAME_HAN",
    "description": "이름(한자)"
   },
   {
    "name": "JA",
    "description": "자"
   },
   {
    "name": "HO",
    "description": "호"
   },
   {
    "name": "BIRTH",
    "description": "생년월일"
   },
   {
    "name": "HAK",
    "description": "학력 및 경력"
   }
  ]
 },
 {
  "infId": "O6P4Y5001146KI12348",
  "code": "nubbgpxmawmzkclkc",
  "name": "역대 국회의장단 정보",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 국회의장단 정보 입니다",
  "params": [
   {
    "name": "DIV",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "DIV='부의장'"
   },
   {
    "name": "CHM_PN",
    "type": "STRING",
    "required": false,
    "description": "성명",
    "example": "CHM_PN='성명 검색어'  (예시) CHM_PN=강창희"
   },
   {
    "name": "CHM_APTM_YS",
    "type": "STRING",
    "required": false,
    "description": "재임기간",
    "example": "CHM_APTM_YS='재임기간 검색어'  (예시) CHM_APTM_YS=2018"
   },
   {
    "name": "UNIT_NM",
    "type": "STRING",
    "required": false,
    "description": "대",
    "example": "UNIT_NM='제10대'"
   }
  ],
  "fields": [
   {
    "name": "DIV",
    "description": "구분"
   },
   {
    "name": "CHM_PN",
    "description": "성명"
   },
   {
    "name": "CHM_APTM_YS",
    "description": "재임기간"
   },
   {
    "name": "CHM_RMK",
    "description": "비고"
   },
   {
    "name": "UNIT_NM",
    "description": "대"
   }
  ]
 },
 {
  "infId": "O9RY2V0011518716129",
  "code": "nmkjkjpwaxfhwdnjl",
  "name": "역대 여성 국회의원 현황",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 국회의 여성 국회의원의 지역구, 전국구 당선 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제10대'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "LCST_FMLAWMKCT",
    "description": "지역구여성의원수"
   },
   {
    "name": "LCST_FMLAWMKNM",
    "description": "지역구여성의원명"
   },
   {
    "name": "NATION_FMLAWMKCT",
    "description": "전국구여성의원수"
   },
   {
    "name": "NATION_FMLAWMKNM",
    "description": "전국구여성의원명"
   },
   {
    "name": "SUM",
    "description": "합계"
   },
   {
    "name": "RMK",
    "description": "비고"
   }
  ]
 },
 {
  "infId": "OKAPKX000929X915616",
  "code": "nzivskufaliivfhpb",
  "name": "역대 의안 통계",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "제헌국회부터 현재까지 역대 국회 의안 관련 통계 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='대수 검색어'  (예시) ERACO=10대"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SBM",
    "description": "제출(건)"
   },
   {
    "name": "DEAL_CN_PSSG",
    "description": "가결(건)"
   },
   {
    "name": "DEAL_CN_RJCTN",
    "description": "부결(건)"
   },
   {
    "name": "DEAL_CN_DSU",
    "description": "폐기(건)"
   },
   {
    "name": "DEAL_CN_WTHD",
    "description": "철회(건)"
   },
   {
    "name": "DEAL_CN_GVB",
    "description": "반려(건)"
   },
   {
    "name": "DEAL_CN_RSVT",
    "description": "보류(건)"
   },
   {
    "name": "TERM_EXPR_DSU",
    "description": "임기만료폐기(건)"
   }
  ]
 },
 {
  "infId": "O7FHUO000928X018370",
  "code": "nedjqrnlavrvcycue",
  "name": "역대 정당별 국회의원 선거결과",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "역대 정당별 득표율, 의석수, 비례대표수 정보를 제공합니다.",
  "params": [
   {
    "name": "ORD_NO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ORD_NO='제10대'"
   },
   {
    "name": "PLPT_NM",
    "type": "STRING",
    "required": false,
    "description": "정당 / 단체",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "ORD_NO",
    "description": "대수"
   },
   {
    "name": "PLPT_NM",
    "description": "정당 / 단체"
   },
   {
    "name": "NFVP_RT",
    "description": "득표율"
   },
   {
    "name": "PLMST_PSNCNT",
    "description": "의석수"
   },
   {
    "name": "PRPRR_PSNCNT",
    "description": "비례대표수"
   }
  ]
 },
 {
  "infId": "OEQ77R000942NL11530",
  "code": "ncrwiahparxrpodcv",
  "name": "연구단체 연구활동 보고서",
  "category": "주제별 공개>정책>국회의원 연구단체",
  "org": "국회사무처",
  "description": "국회의원 연구단체 연구활동 보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "REGDAESU",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "REGDAESU='21'"
   },
   {
    "name": "REPORT_TITLE",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "REPORT_TITLE='보고서명 검색어'  (예시) REPORT_TITLE=현행"
   },
   {
    "name": "YEAR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YEAR='2021'"
   },
   {
    "name": "RE_NAME",
    "type": "STRING",
    "required": false,
    "description": "연구단체명",
    "example": "RE_NAME='연구단체명 검색어'  (예시) RE_NAME=15대"
   }
  ],
  "fields": [
   {
    "name": "REGDAESU",
    "description": "대수"
   },
   {
    "name": "REPORT_TITLE",
    "description": "보고서명"
   },
   {
    "name": "YEAR",
    "description": "연도"
   },
   {
    "name": "RE_NAME",
    "description": "연구단체명"
   },
   {
    "name": "PDF_DOWN_URL",
    "description": "PDF_DOWN_URL"
   },
   {
    "name": "REPORT_CLASSIFICATION_NM",
    "description": "보고서분류"
   }
  ]
 },
 {
  "infId": "O5VQRK0008587911609",
  "code": "nipnblofawwyxdhmx",
  "name": "연구단체 연구활동비 집행현황",
  "category": "주제별 공개>정책>국회의원 연구단체",
  "org": "국회사무처",
  "description": "국회의원 연구단체 연구활동비 집행 현황 정보를 제공합니다.",
  "params": [
   {
    "name": "YEAR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YEAR='연도 검색어'  (예시) YEAR=2018"
   },
   {
    "name": "MAJR",
    "type": "STRING",
    "required": false,
    "description": "분야",
    "example": "MAJR='분야 검색어'  (예시) MAJR=경제·산"
   },
   {
    "name": "ORG_NM",
    "type": "STRING",
    "required": false,
    "description": "단체",
    "example": "ORG_NM='단체 검색어'  (예시) ORG_NM=Agen"
   }
  ],
  "fields": [
   {
    "name": "YEAR",
    "description": "연도"
   },
   {
    "name": "MAJR",
    "description": "분야"
   },
   {
    "name": "ORG_NM",
    "description": "단체"
   },
   {
    "name": "NOR_ENTERATM",
    "description": "일반수용비(원)"
   },
   {
    "name": "BUS_GOATM",
    "description": "사업추진비(원)"
   },
   {
    "name": "SPE_WORKATM",
    "description": "특정업무경비(원)"
   },
   {
    "name": "POLICY_RESRCH_ATM",
    "description": "정책연구비(원)"
   }
  ]
 },
 {
  "infId": "ON9NSL000857D116126",
  "code": "nnzoijvcaiexypqaf",
  "name": "연구단체 활동실적",
  "category": "주제별 공개>정책>국회의원 연구단체",
  "org": "국회사무처",
  "description": "대별, 연도별 연구단체 연구 활동 실적 정보를 제공합니다.",
  "params": [
   {
    "name": "DIV",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "DIV='구분 검색어'  (예시) DIV=제14대"
   },
   {
    "name": "POL_RSC_RPT",
    "type": "STRING",
    "required": false,
    "description": "정책연구보고서",
    "example": "POL_RSC_RPT='정책연구보고서 검색어'  (예시) POL_RSC_RPT=103건"
   },
   {
    "name": "DIV2",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "DIV2='연도 검색어'  (예시) DIV2=`20년"
   }
  ],
  "fields": [
   {
    "name": "DIV",
    "description": "구분"
   },
   {
    "name": "POL_RSC_RPT",
    "description": "정책연구보고서"
   },
   {
    "name": "LEG_INIT",
    "description": "법안제개정 등 발의"
   },
   {
    "name": "SEMINAR",
    "description": "세미나 공청회등(전시회 포함)"
   },
   {
    "name": "CONF",
    "description": "간담회 등(언론보도 포함)"
   },
   {
    "name": "RESC",
    "description": "각종조사활동 등"
   },
   {
    "name": "DIV2",
    "description": "연도"
   }
  ]
 },
 {
  "infId": "OC0RRQ000852J210654",
  "code": "nhllwdafacadantme",
  "name": "연도별 연구단체 건수",
  "category": "주제별 공개>정책>국회의원 연구단체",
  "org": "국회사무처",
  "description": "대별, 연도별 연구단체수 현황 정보를 제공합니다.",
  "params": [
   {
    "name": "GUBUN",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "GUBUN='구분 검색어'  (예시) GUBUN=14대"
   },
   {
    "name": "YEAR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YEAR='연도 검색어'  (예시) YEAR=00년"
   }
  ],
  "fields": [
   {
    "name": "GUBUN",
    "description": "구분"
   },
   {
    "name": "YEAR",
    "description": "연도"
   },
   {
    "name": "GROUP_CNT",
    "description": "단체수(개)"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11511",
  "code": "VCONFJMCONFLIST",
  "name": "연석회의 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "연석회의 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11491",
  "code": "BILLREPORT",
  "name": "연차보고서",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "연차보고서의 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제21대'"
   },
   {
    "name": "CMIT_NM",
    "type": "STRING",
    "required": false,
    "description": "위원회명",
    "example": "CMIT_NM='위원회명 검색어'  (예시) CMIT_NM=외교통일"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "RPT_TTL",
    "description": "보고서제목명"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "SBM_INST_NM",
    "description": "제출기관명"
   },
   {
    "name": "RCP_DT",
    "description": "접수일"
   },
   {
    "name": "TRSF_DT",
    "description": "이송일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11424",
  "code": "WEBCASTVCONF",
  "name": "영상회의록 목록",
  "category": "주제별 공개>정책",
  "org": "국회 상임위원회",
  "description": "영상회의록 목록의 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='대수 검색어'  (예시) ERACO=제21대"
   },
   {
    "name": "CONF_DT",
    "type": "STRING",
    "required": false,
    "description": "회의일자",
    "example": "CONF_DT='회의일자 검색어'  (예시) CONF_DT=2023"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_PTM",
    "description": "회의시간"
   },
   {
    "name": "CONF_NM",
    "description": "회의명"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11543",
  "code": "SPEAKLISTALL",
  "name": "영상회의록(발언영상)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "영상회의록 발언영상 정보를 제공합니다.",
  "params": [
   {
    "name": "CT1",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "TAKING_DATE",
    "type": "STRING",
    "required": true,
    "description": "회의일자",
    "example": ""
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "회의제목",
    "example": ""
   },
   {
    "name": "ESSENTIAL_PERSON",
    "type": "STRING",
    "required": false,
    "description": "발언자",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CT1",
    "description": "대수"
   },
   {
    "name": "CT2",
    "description": "회"
   },
   {
    "name": "CT3",
    "description": "차"
   },
   {
    "name": "TAKING_DATE",
    "description": "회의일자"
   },
   {
    "name": "TITLE",
    "description": "회의제목"
   },
   {
    "name": "ESSENTIAL_PERSON",
    "description": "발언자"
   },
   {
    "name": "REC_TIME",
    "description": "재생시간"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11468",
  "code": "BUDGETJUDGE",
  "name": "예결산 심사정보",
  "category": "주제별 공개>정책",
  "org": "국회 특별위원회",
  "description": "예결산 심사정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제16대'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "BDG_CMIT_NM",
    "description": "예결위심사 위원회명"
   },
   {
    "name": "BDG_CMMT_DT",
    "description": "예결위심사 회부일"
   },
   {
    "name": "BDG_PRSNT_DT",
    "description": "예결위심사 상정일"
   },
   {
    "name": "BDG_RSLN_DT",
    "description": "예결위심사 의결일"
   },
   {
    "name": "BDG_PROC_RSLT",
    "description": "예결위심사 처리결과"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   },
   {
    "name": "HWP_URL",
    "description": "문서URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11494",
  "code": "BUDGETADJUDGE",
  "name": "예결산 예비심사 정보 조회",
  "category": "주제별 공개>정책",
  "org": "국회 특별위원회",
  "description": "예결산 예비심사 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": true,
    "description": "의안ID",
    "example": "BILL_ID='PRC_G2K2T0X9E0N2G1S4H4E3Q3H9L0U8R9'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "ADCMIT_NM",
    "description": "예비심사 위원회명"
   },
   {
    "name": "ADCMIT_CMMT_DT",
    "description": "예비심사 회부일"
   },
   {
    "name": "ADCMIT_PRSNT_DT",
    "description": "예비심사 상정일"
   },
   {
    "name": "ADCMIT_PROC_DT",
    "description": "예비심사 의결일"
   },
   {
    "name": "ADCMIT_PROC_RSLT",
    "description": "예비심사 결과"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   },
   {
    "name": "HWPURL1",
    "description": "예비심사검토보고서"
   },
   {
    "name": "HWPURL2",
    "description": "예비심사보고서"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11495",
  "code": "BUDGETJUDGECONF",
  "name": "예결산 종합심사 회의정보 조회",
  "category": "주제별 공개>정책",
  "org": "국회 특별위원회",
  "description": "예결산 종합심사 회의정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": true,
    "description": "의안ID",
    "example": "BILL_ID='PRC_G2K2T0X9E0N2G1S4H4E3Q3H9L0U8R9'"
   }
  ],
  "fields": [
   {
    "name": "BDG_CONF_RSLT",
    "description": "종합심사 회의결과"
   },
   {
    "name": "BDG_CONF_DT",
    "description": "종합심사 회의일"
   },
   {
    "name": "BDG_CONF_NM",
    "description": "종합심사 회의명"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "PPSR",
    "description": "제안자"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11505",
  "code": "VCONFBUDGETCONFLIST",
  "name": "예결산특별위원회 회의록",
  "category": "의정활동별 공개",
  "org": "국회 특별위원회",
  "description": "예결산특별위원회 회의록을 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OCROAA001181NA17461",
  "code": "nrbcmchtaaqktsbjf",
  "name": "예산정책연구",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 예산정책연구 는 예산 · 결산 · 기금 분석, 경제 및 조세 · 재정정책 분석, 주요 재정사업 평가 등과 관련한 이론 및 정책 논문을 발굴 · 게재하고 있으며, 2018년 10월 한국연구재단 등재학술지로 선정되었습니다.",
  "params": [
   {
    "name": "REG_DATE",
    "type": "STRING",
    "required": false,
    "description": "발간일",
    "example": "REG_DATE='2021-11-29 15:48:07'"
   },
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OMGXFT001182IV12099",
  "code": "nbxjdyrjaommhkiza",
  "name": "예산춘추",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "2005년부터 분기별로 예산춘추를 발간물을 발행하고 있으며, NABO 칼럼, NABO Work & report, NABO Life 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "REG_DATE",
    "type": "STRING",
    "required": false,
    "description": "발간일",
    "example": "REG_DATE='2021-11-29 15:48:07'"
   },
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11514",
  "code": "VCONFFDCONFLIST",
  "name": "외빈연설 포함 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "외빈연설 포함 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OCXHYA000859TX17626",
  "code": "nvbqusufapyxesqek",
  "name": "우수연구단체 현황",
  "category": "주제별 공개>정책>국회의원 연구단체",
  "org": "국회사무처",
  "description": "연도별 국회의원 우수연구단체 현황 정보를 제공합니다.",
  "params": [
   {
    "name": "YEAR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YEAR='2017년'"
   },
   {
    "name": "DIV",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "DIV='「대한민국 국회 의정대상」 수상'"
   },
   {
    "name": "FLD",
    "type": "STRING",
    "required": false,
    "description": "분야",
    "example": "FLD='분야 검색어'  (예시) FLD=경제산업"
   },
   {
    "name": "GRP",
    "type": "STRING",
    "required": false,
    "description": "단체",
    "example": "GRP='단체 검색어'  (예시) GRP=경제민주화정책포럼"
   },
   {
    "name": "LAWMAKER",
    "type": "STRING",
    "required": false,
    "description": "대표의원",
    "example": "LAWMAKER='대표의원 검색어'  (예시) LAWMAKER=강창일"
   }
  ],
  "fields": [
   {
    "name": "YEAR",
    "description": "연도"
   },
   {
    "name": "DIV",
    "description": "구분"
   },
   {
    "name": "FLD",
    "description": "분야"
   },
   {
    "name": "GRP",
    "description": "단체"
   },
   {
    "name": "LAWMAKER",
    "description": "대표의원"
   },
   {
    "name": "PRZ_MONEY",
    "description": "상금액"
   }
  ]
 },
 {
  "infId": "OY18U4001075AG16626",
  "code": "ndiwuqmpambgvnfsj",
  "name": "위원회 계류법률안",
  "category": "의정활동별 공개",
  "org": "국회 상임위원회",
  "description": "위원회별 계류 의안 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1Z0Z3X2L4M0H9A2V6K5R0V7P2H1'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113658'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명(한글)",
    "example": "BILL_NAME='의안명(한글) 검색어'  (예시) BILL_NAME=10·16부마민주항쟁유공자예우"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=강기윤의원"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": true,
    "description": "소관위",
    "example": "CURR_COMMITTEE='소관위 검색어'  (예시) CURR_COMMITTEE=과학기술"
   },
   {
    "name": "PROPOSE_DT",
    "type": "STRING",
    "required": false,
    "description": "제안일",
    "example": "PROPOSE_DT='2021-12-01'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='9700513'"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명(한글)"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "URL",
    "description": "링크주소"
   },
   {
    "name": "LAW_PRESENT_DT",
    "description": "법사위상정일"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위처리일"
   },
   {
    "name": "LAW_PROC_RESULT_CD",
    "description": "법사위처리결과"
   },
   {
    "name": "RST_PROPOSER",
    "description": "대표발의자"
   },
   {
    "name": "LAW_SUBMIT_DT",
    "description": "법사위회부일"
   },
   {
    "name": "CMT_PROC_RESULT_CD",
    "description": "소관위처리결과"
   },
   {
    "name": "CMT_PROC_DT",
    "description": "소관위처리일"
   },
   {
    "name": "CMT_PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "RST_MONA_CD",
    "description": "대표발의자코드"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "AGE",
    "description": "대(현)"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "소관위회부일"
   }
  ]
 },
 {
  "infId": "OCAJQ4001000LI18751",
  "code": "nktulghcadyhmiqxi",
  "name": "위원회 위원 명단",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "국회상임위원회 및 특별위원회 위원 명단 및 연락처 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": "DEPT_CD='9700546'"
   },
   {
    "name": "DEPT_NM",
    "type": "STRING",
    "required": false,
    "description": "위원회명",
    "example": "DEPT_NM='위원회명 검색어'  (예시) DEPT_NM=감사원장"
   },
   {
    "name": "JOB_RES_NM",
    "type": "STRING",
    "required": false,
    "description": "구성",
    "example": "JOB_RES_NM='위원장'"
   },
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "위원명",
    "example": "HG_NM='황희'"
   },
   {
    "name": "ORIG_NM",
    "type": "STRING",
    "required": false,
    "description": "선거구",
    "example": "ORIG_NM='선거구 검색어'  (예시) ORIG_NM=충북"
   },
   {
    "name": "POLY_NM",
    "type": "STRING",
    "required": false,
    "description": "정당",
    "example": "POLY_NM='정당 검색어'  (예시) POLY_NM=정의당"
   },
   {
    "name": "ASSEM_TEL",
    "type": "STRING",
    "required": false,
    "description": "전화번호",
    "example": "ASSEM_TEL='국회) 784-6396 광명) 2682-0415'"
   },
   {
    "name": "ASSEM_EMAIL",
    "type": "STRING",
    "required": false,
    "description": "이메일",
    "example": "ASSEM_EMAIL='yyd0415v@naver.com'"
   },
   {
    "name": "MONA_CD",
    "type": "STRING",
    "required": false,
    "description": "국회의원코드",
    "example": "MONA_CD='ZYP7962W'"
   }
  ],
  "fields": [
   {
    "name": "DEPT_CD",
    "description": "위원회코드"
   },
   {
    "name": "DEPT_NM",
    "description": "위원회명"
   },
   {
    "name": "JOB_RES_NM",
    "description": "구성"
   },
   {
    "name": "HG_NM",
    "description": "위원명"
   },
   {
    "name": "ORIG_NM",
    "description": "선거구"
   },
   {
    "name": "POLY_NM",
    "description": "정당"
   },
   {
    "name": "ASSEM_TEL",
    "description": "전화번호"
   },
   {
    "name": "ASSEM_EMAIL",
    "description": "이메일"
   },
   {
    "name": "HJ_NM",
    "description": "위원명(한자)"
   },
   {
    "name": "ROOM_NO",
    "description": "호실"
   },
   {
    "name": "STAFF",
    "description": "보좌관"
   },
   {
    "name": "SECRETARY",
    "description": "비서관"
   },
   {
    "name": "SECRETARY2",
    "description": "비서"
   },
   {
    "name": "MONA_CD",
    "description": "국회의원코드"
   }
  ]
 },
 {
  "infId": "OAFHCY001008NN11647",
  "code": "nbiwfpqbaipwgkhfr",
  "name": "위원회 자료실",
  "category": "의정활동별 공개",
  "org": "국회 상임위원회",
  "description": "국회상임위원회 및 특별위원회에서 제공하는 각종 자료 정보를 제공합니다.",
  "params": [
   {
    "name": "WRITER_NM",
    "type": "STRING",
    "required": false,
    "description": "위원회명",
    "example": "WRITER_NM='위원회명 검색어'  (예시) WRITER_NM=환경노동"
   },
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=2018년도"
   },
   {
    "name": "DEPT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": "DEPT_CD='9700513'"
   }
  ],
  "fields": [
   {
    "name": "WRITER_NM",
    "description": "위원회명"
   },
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "CREATE_DT",
    "description": "작성일"
   },
   {
    "name": "DEPT_CD",
    "description": "위원회코드"
   }
  ]
 },
 {
  "infId": "O2Q4ZT001004PV11014",
  "code": "nxrvzonlafugpqjuh",
  "name": "위원회 현황 정보",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "위원회별 위원장, 간사, 위원정수, 현원, 정당별 위원수 정보를 제공합니다.",
  "params": [
   {
    "name": "CMT_DIV_NM",
    "type": "STRING",
    "required": false,
    "description": "위원회구분",
    "example": "CMT_DIV_NM='위원회구분 검색어'  (예시) CMT_DIV_NM=특별위원"
   },
   {
    "name": "HR_DEPT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": "HR_DEPT_CD='9700546'"
   },
   {
    "name": "COMMITTEE_NAME",
    "type": "STRING",
    "required": false,
    "description": "위원회",
    "example": "COMMITTEE_NAME='위원회 검색어'  (예시) COMMITTEE_NAME=과학기술"
   },
   {
    "name": "HG_NM",
    "type": "STRING",
    "required": false,
    "description": "위원장",
    "example": "HG_NM='위원장 검색어'  (예시) HG_NM=홍익표"
   },
   {
    "name": "HG_NM_LIST",
    "type": "STRING",
    "required": false,
    "description": "간사",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CMT_DIV_CD",
    "description": "위원회구분코드"
   },
   {
    "name": "CMT_DIV_NM",
    "description": "위원회구분"
   },
   {
    "name": "HR_DEPT_CD",
    "description": "위원회코드"
   },
   {
    "name": "COMMITTEE_NAME",
    "description": "위원회"
   },
   {
    "name": "HG_NM",
    "description": "위원장"
   },
   {
    "name": "HG_NM_LIST",
    "description": "간사"
   },
   {
    "name": "LIMIT_CNT",
    "description": "위원정수"
   },
   {
    "name": "CURR_CNT",
    "description": "현원"
   },
   {
    "name": "POLY99_CNT",
    "description": "비교섭단체위원수"
   },
   {
    "name": "POLY_CNT",
    "description": "교섭단체위원수"
   }
  ]
 },
 {
  "infId": "OR137O001023MZ19321",
  "code": "ncwgseseafwbuheph",
  "name": "위원회 회의록",
  "category": "의정활동별 공개>위원회 정보",
  "org": "국회사무처",
  "description": "국회상임위원회 및 특별위원회별 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "회의명",
    "example": "TITLE='제10대국회 제101회 0차 국회본회의  1979년 03월 19일 '"
   },
   {
    "name": "CLASS_NAME",
    "type": "STRING",
    "required": false,
    "description": "회의종류명",
    "example": "CLASS_NAME='회의종류명 검색어'  (예시) CLASS_NAME=특별위원"
   },
   {
    "name": "DAE_NUM",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "DAE_NUM='21'"
   },
   {
    "name": "COMM_NAME",
    "type": "STRING",
    "required": false,
    "description": "위원회명",
    "example": "COMM_NAME='위원회명 검색어'  (예시) COMM_NAME=2002"
   },
   {
    "name": "CONF_DATE",
    "type": "STRING",
    "required": true,
    "description": "회의날짜",
    "example": "CONF_DATE='회의날짜 검색어'  (예시) CONF_DATE=2021"
   },
   {
    "name": "SUB_NAME",
    "type": "STRING",
    "required": false,
    "description": "안건명",
    "example": ""
   },
   {
    "name": "DEPT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": "DEPT_CD='B002407'"
   }
  ],
  "fields": [
   {
    "name": "CONFER_NUM",
    "description": "회의번호"
   },
   {
    "name": "TITLE",
    "description": "회의명"
   },
   {
    "name": "CLASS_NAME",
    "description": "회의종류명"
   },
   {
    "name": "DAE_NUM",
    "description": "대수"
   },
   {
    "name": "COMM_NAME",
    "description": "위원회명"
   },
   {
    "name": "VODCOMM_CODE",
    "description": "영상회의록"
   },
   {
    "name": "CONF_DATE",
    "description": "회의날짜"
   },
   {
    "name": "SUB_NAME",
    "description": "안건명"
   },
   {
    "name": "VOD_LINK_URL",
    "description": "영상회의록 링크"
   },
   {
    "name": "CONF_LINK_URL",
    "description": "요약정보 팝업"
   },
   {
    "name": "PDF_LINK_URL",
    "description": "PDF파일 링크"
   },
   {
    "name": "PDF_FILE_ID",
    "description": "회의록"
   },
   {
    "name": "DEPT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CONF_ID",
    "description": "회의ID"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11421",
  "code": "CLAWSTATE",
  "name": "위원회별 개정대상 법률 현황",
  "category": "주제별 공개>정책",
  "org": "국회 상임위원회",
  "description": "위원회별 개정대상 법률 현황의 정보를 제공합니다.",
  "params": [],
  "fields": [
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "UNCS_CNT",
    "description": "위헌 개수"
   },
   {
    "name": "CLAW_MIS_CNT",
    "description": "헌법 불일치 개수"
   },
   {
    "name": "OVER_CLAW_MIS_CNT",
    "description": "헌법 불일치 개정시한 경과 개수"
   }
  ]
 },
 {
  "infId": "OKBFLN000963SS13091",
  "code": "napvpafracrdkxmoq",
  "name": "위원회별 공청회 일정",
  "category": "주제별 공개",
  "org": "국회 상임위원회",
  "description": "위원회별 공청회 일정 정보를 제공합니다.",
  "params": [
   {
    "name": "MEETING_DATE",
    "type": "STRING",
    "required": false,
    "description": "회의일자",
    "example": "MEETING_DATE='2021-12-06'"
   },
   {
    "name": "MEETING_TIME",
    "type": "STRING",
    "required": false,
    "description": "시간",
    "example": "MEETING_TIME='회의시간 미정'"
   },
   {
    "name": "SESS",
    "type": "STRING",
    "required": false,
    "description": "회기",
    "example": "SESS='회기 검색어'  (예시) SESS=제391"
   },
   {
    "name": "DEGREE",
    "type": "STRING",
    "required": false,
    "description": "차수",
    "example": "DEGREE='차수 검색어'  (예시) DEGREE=제9차"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "TITLE='구분 검색어'  (예시) TITLE=공공의료"
   },
   {
    "name": "COMMITTEE_NAME",
    "type": "STRING",
    "required": false,
    "description": "위원회 명",
    "example": "COMMITTEE_NAME='위원회 명 검색어'  (예시) COMMITTEE_NAME=2014"
   },
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "UNIT_CD='100021'"
   },
   {
    "name": "HR_DEPT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": "HR_DEPT_CD='9700513'"
   }
  ],
  "fields": [
   {
    "name": "MEETING_DATE",
    "description": "회의일자"
   },
   {
    "name": "MEETING_TIME",
    "description": "시간"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DEGREE",
    "description": "차수"
   },
   {
    "name": "TITLE",
    "description": "구분"
   },
   {
    "name": "COMMITTEE_NAME",
    "description": "위원회 명"
   },
   {
    "name": "LINK_URL2",
    "description": "상세_URL"
   },
   {
    "name": "UNIT_CD",
    "description": "대수"
   },
   {
    "name": "UNIT_NM",
    "description": "대수"
   },
   {
    "name": "HR_DEPT_CD",
    "description": "위원회코드"
   },
   {
    "name": "ANGUN",
    "description": "안건"
   }
  ]
 },
 {
  "infId": "O4UN9N000961PS11812",
  "code": "nrkqqbvfanfybishu",
  "name": "위원회별 소위원회 일정",
  "category": "주제별 공개",
  "org": "국회 상임위원회",
  "description": "위원회별 소위원회  일정 정보를 제공합니다.",
  "params": [
   {
    "name": "MEETING_DATE",
    "type": "STRING",
    "required": false,
    "description": "회의일자",
    "example": "MEETING_DATE='2021-12-06'"
   },
   {
    "name": "MEETING_TIME",
    "type": "STRING",
    "required": false,
    "description": "시간",
    "example": "MEETING_TIME='회의시간 미정'"
   },
   {
    "name": "SESS",
    "type": "STRING",
    "required": false,
    "description": "회기",
    "example": "SESS='회기 검색어'  (예시) SESS=제391"
   },
   {
    "name": "DEGREE",
    "type": "STRING",
    "required": false,
    "description": "차수",
    "example": "DEGREE='차수 검색어'  (예시) DEGREE=제9차"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "TITLE='구분 검색어'  (예시) TITLE=공공의료"
   },
   {
    "name": "COMMITTEE_NAME",
    "type": "STRING",
    "required": false,
    "description": "위원회 명",
    "example": "COMMITTEE_NAME='위원회 명 검색어'  (예시) COMMITTEE_NAME=2014"
   },
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "UNIT_CD='100021'"
   },
   {
    "name": "HR_DEPT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": "HR_DEPT_CD='9700513'"
   }
  ],
  "fields": [
   {
    "name": "MEETING_DATE",
    "description": "회의일자"
   },
   {
    "name": "MEETING_TIME",
    "description": "시간"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DEGREE",
    "description": "차수"
   },
   {
    "name": "TITLE",
    "description": "구분"
   },
   {
    "name": "COMMITTEE_NAME",
    "description": "위원회 명"
   },
   {
    "name": "LINK_URL2",
    "description": "상세_URL"
   },
   {
    "name": "UNIT_CD",
    "description": "대수"
   },
   {
    "name": "UNIT_NM",
    "description": "대수"
   },
   {
    "name": "HR_DEPT_CD",
    "description": "위원회코드"
   },
   {
    "name": "ANGUN",
    "description": "안건"
   }
  ]
 },
 {
  "infId": "OHXILX000958DD14523",
  "code": "nrsldhjpaemrmolla",
  "name": "위원회별 일정",
  "category": "주제별 공개",
  "org": "국회 상임위원회",
  "description": "국회상임위원회 및 특별위원회별 일정 정보를 제공합니다.",
  "params": [
   {
    "name": "MEETING_DATE",
    "type": "STRING",
    "required": false,
    "description": "회의일자",
    "example": "MEETING_DATE='회의일자 검색어'  (예시) MEETING_DATE=2021"
   },
   {
    "name": "MEETING_TIME",
    "type": "STRING",
    "required": false,
    "description": "시간",
    "example": "MEETING_TIME='회의시간 미정'"
   },
   {
    "name": "SESS",
    "type": "STRING",
    "required": false,
    "description": "회기",
    "example": "SESS='제391회국회(정기회)'"
   },
   {
    "name": "DEGREE",
    "type": "STRING",
    "required": false,
    "description": "차수",
    "example": "DEGREE='제9차'"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "TITLE='공공의료기관실태파악소위'"
   },
   {
    "name": "COMMITTEE_NAME",
    "type": "STRING",
    "required": false,
    "description": "위원회 명",
    "example": "COMMITTEE_NAME='위원회 명 검색어'  (예시) COMMITTEE_NAME=2014"
   },
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "UNIT_CD='100021'"
   },
   {
    "name": "HR_DEPT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": "HR_DEPT_CD='9700513'"
   }
  ],
  "fields": [
   {
    "name": "MEETING_DATE",
    "description": "회의일자"
   },
   {
    "name": "MEETING_TIME",
    "description": "시간"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DEGREE",
    "description": "차수"
   },
   {
    "name": "TITLE",
    "description": "구분"
   },
   {
    "name": "COMMITTEE_NAME",
    "description": "위원회 명"
   },
   {
    "name": "LINK_URL2",
    "description": "상세_URL"
   },
   {
    "name": "UNIT_CD",
    "description": "대수"
   },
   {
    "name": "UNIT_NM",
    "description": "대수"
   },
   {
    "name": "HR_DEPT_CD",
    "description": "위원회코드"
   },
   {
    "name": "ANGUN",
    "description": "안건"
   }
  ]
 },
 {
  "infId": "O27DU0000960M511942",
  "code": "nttmdfdcaakvibdar",
  "name": "위원회별 전체회의 일정",
  "category": "주제별 공개",
  "org": "국회 상임위원회",
  "description": "위원회별 전체회의  일정 정보를 제공합니다.",
  "params": [
   {
    "name": "MEETING_DATE",
    "type": "STRING",
    "required": false,
    "description": "회의일자",
    "example": "MEETING_DATE='회의일자 검색어'  (예시) MEETING_DATE=2021"
   },
   {
    "name": "MEETING_TIME",
    "type": "STRING",
    "required": false,
    "description": "시간",
    "example": "MEETING_TIME='회의시간 미정'"
   },
   {
    "name": "SESS",
    "type": "STRING",
    "required": false,
    "description": "회기",
    "example": "SESS='회기 검색어'  (예시) SESS=제391"
   },
   {
    "name": "DEGREE",
    "type": "STRING",
    "required": false,
    "description": "차수",
    "example": "DEGREE='차수 검색어'  (예시) DEGREE=제9차"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "TITLE='구분 검색어'  (예시) TITLE=공공의료"
   },
   {
    "name": "COMMITTEE_NAME",
    "type": "STRING",
    "required": false,
    "description": "위원회 명",
    "example": "COMMITTEE_NAME='위원회 명 검색어'  (예시) COMMITTEE_NAME=2014"
   },
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "UNIT_CD='100021'"
   },
   {
    "name": "HR_DEPT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": "HR_DEPT_CD='9700513'"
   }
  ],
  "fields": [
   {
    "name": "MEETING_DATE",
    "description": "회의일자"
   },
   {
    "name": "MEETING_TIME",
    "description": "시간"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DEGREE",
    "description": "차수"
   },
   {
    "name": "TITLE",
    "description": "구분"
   },
   {
    "name": "COMMITTEE_NAME",
    "description": "위원회 명"
   },
   {
    "name": "LINK_URL2",
    "description": "상세_URL"
   },
   {
    "name": "UNIT_CD",
    "description": "대수"
   },
   {
    "name": "UNIT_NM",
    "description": "대수"
   },
   {
    "name": "HR_DEPT_CD",
    "description": "위원회코드"
   },
   {
    "name": "ANGUN",
    "description": "안건"
   }
  ]
 },
 {
  "infId": "OAB4WY0009432M10546",
  "code": "njlyptmbatwuwjtxf",
  "name": "의사일정공지",
  "category": "주제별 공개",
  "org": "국회사무처",
  "description": "국회의 의사일정 공지 정보를 제공합니다.",
  "params": [
   {
    "name": "NOTICE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "NOTICE_TITLE='제목 검색어'  (예시) NOTICE_TITLE=제391회국회"
   },
   {
    "name": "DEPT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPT_NAME='부서명 검색어'  (예시) DEPT_NAME=의사국"
   },
   {
    "name": "WRITE_DATE",
    "type": "STRING",
    "required": false,
    "description": "작성일",
    "example": "WRITE_DATE='2021-11-10'"
   },
   {
    "name": "CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "NOTICE_TITLE",
    "description": "제목"
   },
   {
    "name": "DEPT_NAME",
    "description": "부서명"
   },
   {
    "name": "WRITE_DATE",
    "description": "작성일"
   },
   {
    "name": "CONTENT",
    "description": "내용"
   },
   {
    "name": "PDF_FILE_URL",
    "description": "PDF_FILE_URL"
   },
   {
    "name": "ATTACH_FILE_URL",
    "description": "첨부파일경로"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11493",
  "code": "BILLLWJUDGECONF",
  "name": "의안 법사위 회의정보 조회",
  "category": "주제별 공개>정책",
  "org": "국회 상임위원회",
  "description": "의안 법사위 회의정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": true,
    "description": "의안ID",
    "example": "BILL_ID='PRC_B2N3O0T7F1Q2Z1G3P5Q8D1C1X3O5H4'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR",
    "description": "제안자"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "LWCMIT_CONF_NM",
    "description": "법사위 회의명"
   },
   {
    "name": "LWCMIT_CONF_DT",
    "description": "법사위 회의일"
   },
   {
    "name": "LWCMIT_CONF_RSLT",
    "description": "법사위 회의결과"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11461",
  "code": "BILLINFODETAIL",
  "name": "의안 상세정보",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안 상세정보를 제공합니다,.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": true,
    "description": "의안ID",
    "example": "BILL_ID='13987'"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PPSR",
    "description": "제안자"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "PPSL_SESS",
    "description": "제안회기"
   },
   {
    "name": "JRCMIT_NM",
    "description": "소관위원회명"
   },
   {
    "name": "JRCMIT_CMMT_DT",
    "description": "소관위원회 회부일"
   },
   {
    "name": "JRCMIT_PRSNT_DT",
    "description": "소관위원회 상정일"
   },
   {
    "name": "JRCMIT_PROC_DT",
    "description": "소관위원회 처리일"
   },
   {
    "name": "JRCMIT_PROC_RSLT",
    "description": "소관위원회 처리결과"
   },
   {
    "name": "LAW_CMMT_DT",
    "description": "법사위 체계자구심사 회부일"
   },
   {
    "name": "LAW_PRSNT_DT",
    "description": "법사위 체계자구심사 상정일"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위 체계자구심사 처리일"
   },
   {
    "name": "LAW_PROC_RSLT",
    "description": "법사위 체계자구심사 처리결과"
   },
   {
    "name": "RGS_PRSNT_DT",
    "description": "본회의 심의 상정일"
   },
   {
    "name": "RGS_RSLN_DT",
    "description": "본회의 심의 의결일"
   },
   {
    "name": "RGS_CONF_NM",
    "description": "본회의 심의 회의명"
   },
   {
    "name": "RGS_CONF_RSLT",
    "description": "본회의 심의결과"
   },
   {
    "name": "GVRN_TRSF_DT",
    "description": "정부 이송일"
   },
   {
    "name": "PROM_LAW_NM",
    "description": "공포 법률명"
   },
   {
    "name": "PROM_DT",
    "description": "공포일"
   },
   {
    "name": "PROM_NO",
    "description": "공포번호"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11462",
  "code": "BILLJUDGE",
  "name": "의안 심사정보(예ㆍ결산 제외)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안 심사정보(예ㆍ결산 제외) 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제18대'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "JRCMIT_NM",
    "description": "소관위원회명"
   },
   {
    "name": "BDG_CMMT_DT",
    "description": "소관위원회 회부일"
   },
   {
    "name": "JRCMIT_PRSNT_DT",
    "description": "소관위원회 상정일"
   },
   {
    "name": "JRCMIT_PROC_DT",
    "description": "소관위원회 처리일"
   },
   {
    "name": "JRCMIT_PROC_RSLT",
    "description": "소관위원회 처리결과"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11492",
  "code": "BILLJUDGECONF",
  "name": "의안 위원회심사 회의정보 조회",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안 위원회심사 회의정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": true,
    "description": "의안ID",
    "example": "BILL_ID='PRC_J2U3K0T8M0N1D1Q7E5T9P4L3G2S1C1'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR",
    "description": "제안자"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "JRCMIT_CONF_NM",
    "description": "소관위원회 심사 회의명"
   },
   {
    "name": "JRCMIT_CONF_DT",
    "description": "소관위원회 심사 회의일"
   },
   {
    "name": "JRCMIT_CONF_RSLT",
    "description": "소관위원회 심사 회의결과"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11537",
  "code": null,
  "name": "의안 접수목록",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안 접수목록 정보를 제공합니다.",
  "params": [],
  "fields": []
 },
 {
  "infId": "OOWY4R001216HX11458",
  "code": "BILLRCP",
  "name": "의안 접수목록",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안 접수목록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제15대'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_KIND",
    "description": "의안 종류"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR_KIND",
    "description": "제안자 구분"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "PROC_RSLT",
    "description": "처리결과"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11460",
  "code": "BILLINFOPPSR",
  "name": "의안 제안자정보",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안 제안자 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": true,
    "description": "의안ID",
    "example": "BILL_ID='PRC_U2O3L0J7N2P7I1M4U0D6M5Y6H2Y3P1'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "PPSR_KIND",
    "description": "제안자구분"
   },
   {
    "name": "PPSR_CN",
    "description": "제안자설명"
   },
   {
    "name": "PPSR_POLY_NM",
    "description": "제안자정당명"
   },
   {
    "name": "PPSR_NM",
    "description": "제안자명"
   },
   {
    "name": "PPSR_CH_NM",
    "description": "제안자한자명"
   },
   {
    "name": "REP_DIV",
    "description": "대표발의 구분"
   },
   {
    "name": "PPSR_ROLE",
    "description": "역할"
   },
   {
    "name": "NASS_CD",
    "description": "국회의원코드"
   }
  ]
 },
 {
  "infId": "OND1KZ0009677M13515",
  "code": "ncocpgfiaoituanbr",
  "name": "의안별 표결현황",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안별 표결 현황 정보를 제공합니다.  ※ 표결정보는 20대 부터 검색이 가능합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Z1S0W8P1O8G2A3D1E0V2Q0X2X5J3'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113244'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=10·27법난"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='가습기살균제 사고 진상규명과 피해구제 및 재발방지 대책마련을 위한 국정조사특별위원회'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='9700529'"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "표결결과",
    "example": "PROC_RESULT_CD='표결결과 검색어'  (예시) PROC_RESULT_CD=원안가결"
   },
   {
    "name": "BILL_KIND_CD",
    "type": "STRING",
    "required": false,
    "description": "의안종류",
    "example": "BILL_KIND_CD='의안종류 검색어'  (예시) BILL_KIND_CD=청원"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "AGE='21'"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "PROC_DT",
    "description": "처리일"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "표결결과"
   },
   {
    "name": "BILL_KIND_CD",
    "description": "의안종류"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "MEMBER_TCNT",
    "description": "재적의원"
   },
   {
    "name": "VOTE_TCNT",
    "description": "총투표수"
   },
   {
    "name": "YES_TCNT",
    "description": "찬성"
   },
   {
    "name": "NO_TCNT",
    "description": "반대"
   },
   {
    "name": "BLANK_TCNT",
    "description": "기권"
   },
   {
    "name": "LINK_URL",
    "description": "의안상세정보 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11526",
  "code": "VCONFBILLCONFLIST",
  "name": "의안별 회의록 목록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "의안별 회의록 목록 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": true,
    "description": "의안 ID",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안 ID"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "CONF_KND",
    "description": "회의 종류"
   },
   {
    "name": "CONF_ID",
    "description": "회의 ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "DOWN_URL",
    "description": "다운URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11536",
  "code": null,
  "name": "의안정보 통합 API",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안정보 통합 API의 정보를 제공합니다.",
  "params": [],
  "fields": []
 },
 {
  "infId": "OOWY4R001216HX11440",
  "code": "ALLBILL",
  "name": "의안정보 통합 API",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "의안정보 통합 API의 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_L2J3K0I5Q1R1P0P9O4P2N1N6V1W8U9'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": true,
    "description": "의안번호",
    "example": "BILL_NO='2123836'"
   },
   {
    "name": "BILL_KND",
    "type": "STRING",
    "required": false,
    "description": "의안종류",
    "example": "BILL_KND='의안종류 검색어'  (예시) BILL_KND=법률안"
   },
   {
    "name": "BILL_NM",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NM='의안명 검색어'  (예시) BILL_NM=환경친화"
   },
   {
    "name": "PPSR_KND",
    "type": "STRING",
    "required": false,
    "description": "제안자구분",
    "example": "PPSR_KND='제안자구분 검색어'  (예시) PPSR_KND=의원"
   },
   {
    "name": "PPSL_DT",
    "type": "STRING",
    "required": false,
    "description": "제안일",
    "example": "PPSL_DT='제안일 검색어'  (예시) PPSL_DT=2023"
   },
   {
    "name": "JRCMIT_NM",
    "type": "STRING",
    "required": false,
    "description": "소관위원회명",
    "example": "JRCMIT_NM='소관위원회명 검색어'  (예시) JRCMIT_NM=교육위원"
   },
   {
    "name": "RGS_CONF_RSLT",
    "type": "STRING",
    "required": false,
    "description": "본회의 심의결과",
    "example": "RGS_CONF_RSLT='본회의 심의결과 검색어'  (예시) RGS_CONF_RSLT=원안가결"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_KND",
    "description": "의안종류"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "PPSR_KND",
    "description": "제안자구분"
   },
   {
    "name": "PPSR_NM",
    "description": "제안자명"
   },
   {
    "name": "PPSL_SESS",
    "description": "제안회기"
   },
   {
    "name": "PPSL_DT",
    "description": "제안일"
   },
   {
    "name": "JRCMIT_NM",
    "description": "소관위원회명"
   },
   {
    "name": "JRCMIT_CMMT_DT",
    "description": "소관위원회 회부일"
   },
   {
    "name": "JRCMIT_PRSNT_DT",
    "description": "소관위원회 상정일"
   },
   {
    "name": "JRCMIT_PROC_DT",
    "description": "소관위원회 처리일"
   },
   {
    "name": "JRCMIT_PROC_RSLT",
    "description": "소관위원회 처리결과"
   },
   {
    "name": "LAW_CMMT_DT",
    "description": "법사위 체계자구심사 회부일"
   },
   {
    "name": "LAW_PRSNT_DT",
    "description": "법사위 체계자구심사 상정일"
   },
   {
    "name": "LAW_PROC_DT",
    "description": "법사위 체계자구심사 처리일"
   },
   {
    "name": "LAW_PROC_RSLT",
    "description": "법사위 체계자구심사 처리결과"
   },
   {
    "name": "RGS_PRSNT_DT",
    "description": "본회의 심의 상정일"
   },
   {
    "name": "RGS_RSLN_DT",
    "description": "본회의 심의 의결일"
   },
   {
    "name": "RGS_CONF_NM",
    "description": "본회의 심의 회의명"
   },
   {
    "name": "RGS_CONF_RSLT",
    "description": "본회의 심의결과"
   },
   {
    "name": "GVRN_TRSF_DT",
    "description": "정부 이송일"
   },
   {
    "name": "PROM_LAW_NM",
    "description": "공포 법률명"
   }
  ]
 },
 {
  "infId": "O1OS9V000880XH10851",
  "code": "naqngwqyayereswlo",
  "name": "의원실 지원경비 현황",
  "category": "주제별 공개>재정>국회의원 수당 및 지원예산",
  "org": "국회사무처",
  "description": "의원실 입법 및 정책개발지원, 사무실 운영지원 등 지원경비 현황 및 지원 근거 규정 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YR='연도 검색어'  (예시) YR=2020"
   },
   {
    "name": "FST_DIV_ETC",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "FST_DIV_ETC='공무출장 등 교통지원'"
   },
   {
    "name": "SND_DIV_ETC",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "SND_DIV_ETC='공공요금\n 전화·우편 등 '"
   },
   {
    "name": "TRD_DIV_ETC",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "TRD_DIV_ETC='공공요금\n 전화·우편 등 '"
   },
   {
    "name": "PYM_MTH",
    "type": "STRING",
    "required": false,
    "description": "지급방법",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "연도"
   },
   {
    "name": "FST_DIV_ETC",
    "description": "구분"
   },
   {
    "name": "SND_DIV_ETC",
    "description": "구분"
   },
   {
    "name": "TRD_DIV_ETC",
    "description": "구분"
   },
   {
    "name": "PYM_EXEAMT",
    "description": "지급액"
   },
   {
    "name": "PYM_MTH",
    "description": "지급방법"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11501",
  "code": "NAMEMBEREVENT",
  "name": "의원실 행사 정보",
  "category": "국회의원>국회의원 현황 정보",
  "org": "국회사무처",
  "description": "의원실 행사 정보를 조회합니다.",
  "params": [],
  "fields": [
   {
    "name": "NAAS_NM",
    "description": "국회의원명"
   },
   {
    "name": "EV_TTL",
    "description": "행사 제목"
   },
   {
    "name": "EV_DTM",
    "description": "행사 일시"
   },
   {
    "name": "EV_PLC",
    "description": "행사 장소"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "ONVQB00009257H12418",
  "code": null,
  "name": "의원연맹별 보조금 예산",
  "category": "주제별 공개>의회외교",
  "org": "국회사무처",
  "description": "의원연맹별 보조금 예산 정보를 제공합니다.",
  "params": [],
  "fields": []
 },
 {
  "infId": "O5IUE30009237O13905",
  "code": "nxcxrdmpaonzzbkic",
  "name": "의원외교협의회 명단",
  "category": "주제별 공개>의회외교",
  "org": "국회사무처",
  "description": "의원외교협의회 임원,회원 명단 정보를 제공합니다.",
  "params": [
   {
    "name": "RPT_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "RPT_TITLE='제목 검색어'  (예시) RPT_TITLE=제"
   },
   {
    "name": "STND_DT",
    "type": "STRING",
    "required": false,
    "description": "기준일자",
    "example": "STND_DT='2019-07-11'"
   },
   {
    "name": "WRT_NM",
    "type": "STRING",
    "required": false,
    "description": "작성자",
    "example": "WRT_NM='국제국'"
   },
   {
    "name": "UNIT_NM",
    "type": "STRING",
    "required": false,
    "description": "대",
    "example": "UNIT_NM='대 검색어'  (예시) UNIT_NM=제20대"
   }
  ],
  "fields": [
   {
    "name": "RPT_NO",
    "description": "다운로드"
   },
   {
    "name": "RPT_TITLE",
    "description": "제목"
   },
   {
    "name": "STND_DT",
    "description": "기준일자"
   },
   {
    "name": "WRT_NM",
    "description": "작성자"
   },
   {
    "name": "UNIT_CD",
    "description": "대별코드"
   },
   {
    "name": "UNIT_NM",
    "description": "대"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OVUY5B0009241I13320",
  "code": "nbicgazsalnfamoyp",
  "name": "의원친선협회 임·회원 명단",
  "category": "주제별 공개>의회외교",
  "org": "국회사무처",
  "description": "국회의원친 협회 임원,회원 명단 정보를 제공합니다.",
  "params": [
   {
    "name": "RPT_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "RPT_TITLE='제목 검색어'  (예시) RPT_TITLE=제20대"
   },
   {
    "name": "STND_DT",
    "type": "STRING",
    "required": false,
    "description": "기준일자",
    "example": "STND_DT='기준일자 검색어'  (예시) STND_DT=2019"
   },
   {
    "name": "WRT_NM",
    "type": "STRING",
    "required": false,
    "description": "작성자",
    "example": "WRT_NM='국제국'"
   },
   {
    "name": "UNIT_NM",
    "type": "STRING",
    "required": false,
    "description": "대",
    "example": "UNIT_NM='대 검색어'  (예시) UNIT_NM=제20대"
   }
  ],
  "fields": [
   {
    "name": "RPT_NO",
    "description": "다운로드"
   },
   {
    "name": "RPT_TITLE",
    "description": "제목"
   },
   {
    "name": "STND_DT",
    "description": "기준일자"
   },
   {
    "name": "WRT_NM",
    "description": "작성자"
   },
   {
    "name": "UNIT_CD",
    "description": "대별코드"
   },
   {
    "name": "UNIT_NM",
    "description": "대"
   },
   {
    "name": "FILE_ID",
    "description": "파일ID"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11434",
  "code": "SPGRPPRESS",
  "name": "의장단 보도자료",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "의장단 보도자료 정보를 제공합니다.",
  "params": [
   {
    "name": "CHM_DIV",
    "type": "STRING",
    "required": false,
    "description": "의장단구분 (의장, 부의장 구분)",
    "example": "CHM_DIV='국회의장'"
   },
   {
    "name": "ARTC_TTL",
    "type": "STRING",
    "required": false,
    "description": "보도자료 제목",
    "example": "ARTC_TTL='보도자료 제목 검색어'  (예시) ARTC_TTL=김진표"
   }
  ],
  "fields": [
   {
    "name": "CHM_DIV",
    "description": "의장단구분 (의장, 부의장 구분)"
   },
   {
    "name": "ARTC_TTL",
    "description": "보도자료 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일자"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11431",
  "code": "SPGRPSCHEDULE",
  "name": "의장단 주요일정",
  "category": "국회의원>역대 국회 정보",
  "org": "국회사무처",
  "description": "의장단 주요일정 정보를 제공합니다.",
  "params": [
   {
    "name": "SCH_DT",
    "type": "STRING",
    "required": false,
    "description": "일자",
    "example": "SCH_DT='20230817'"
   },
   {
    "name": "CHM_DIV",
    "type": "STRING",
    "required": false,
    "description": "의장단구분(의장, 부의장 구분)",
    "example": "CHM_DIV='의장'"
   }
  ],
  "fields": [
   {
    "name": "SCH_DT",
    "description": "일자"
   },
   {
    "name": "SCH_TM",
    "description": "시간"
   },
   {
    "name": "CHM_DIV",
    "description": "의장단구분(의장, 부의장 구분)"
   },
   {
    "name": "SCH_CN",
    "description": "일정내용"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11438",
  "code": "DIPLOMACYTREND",
  "name": "의회외교 동향",
  "category": "주제별 공개>의회외교",
  "org": "국회사무처",
  "description": "의회외교 동향 정보를 제공합니다.",
  "params": [
   {
    "name": "DPLM_TRD_TTL",
    "type": "STRING",
    "required": false,
    "description": "의회외교 동향 제목",
    "example": "DPLM_TRD_TTL='의회외교 동향 제목 검색어'  (예시) DPLM_TRD_TTL=미국"
   }
  ],
  "fields": [
   {
    "name": "DPLM_TRD_TTL",
    "description": "의회외교 동향 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일자"
   },
   {
    "name": "LINK_URL",
    "description": "링크 URL"
   }
  ]
 },
 {
  "infId": "O8YX0U001110EM14308",
  "code": "nlpoxcnfacjeiankg",
  "name": "의회외교 동향과 분석",
  "category": "보고서ㆍ발간물>국회입법조사처",
  "org": "",
  "description": "국회입법조사처 의회외교 동향과 분석 관련 연구보고서 정보를 제공합니다.",
  "params": [
   {
    "name": "BOOKNM",
    "type": "STRING",
    "required": false,
    "description": "자료명",
    "example": ""
   },
   {
    "name": "INSERTDT",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "INSERTDT='2021-11-30'"
   }
  ],
  "fields": [
   {
    "name": "PDFFILEURL",
    "description": "PDF파일URL"
   },
   {
    "name": "VIEWERURL",
    "description": "뷰어URL"
   },
   {
    "name": "BOOKNM",
    "description": "자료명"
   },
   {
    "name": "INSERTDT",
    "description": "등록일자"
   }
  ]
 },
 {
  "infId": "OZHI8N000955DZ17739",
  "code": "nzhjpcyhahczgglqc",
  "name": "의회외교 실시내역",
  "category": "주제별 공개>의회외교",
  "org": "국회사무처",
  "description": "초청, 방문외교, 국제회의에 대한 실시 정보를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=한-폴란드/슬로바키아"
   },
   {
    "name": "WRITER_NM",
    "type": "STRING",
    "required": false,
    "description": "작성자",
    "example": "WRITER_NM='작성자 검색어'  (예시) WRITER_NM=한일의원"
   },
   {
    "name": "UPDATE_DT",
    "type": "STRING",
    "required": false,
    "description": "작성일",
    "example": "UPDATE_DT='작성일 검색어'  (예시) UPDATE_DT=01-D"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "WRITER_NM",
    "description": "작성자"
   },
   {
    "name": "CATEGORY_NM",
    "description": "구분2"
   },
   {
    "name": "UPDATE_DT",
    "description": "작성일"
   },
   {
    "name": "MASTER_NM",
    "description": "구분1"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11436",
  "code": "DIPLOMACYWORD",
  "name": "의회외교 영문의회용어검색",
  "category": "주제별 공개>의회외교",
  "org": "국회사무처",
  "description": "의회외교 영문의회용어 정보를 제공합니다.",
  "params": [
   {
    "name": "DPLM_WORD",
    "type": "STRING",
    "required": false,
    "description": "의회외교 단어",
    "example": "DPLM_WORD='의회외교 단어 검색어'  (예시) DPLM_WORD=1회비자"
   }
  ],
  "fields": [
   {
    "name": "DPLM_WORD",
    "description": "의회외교 단어"
   },
   {
    "name": "DPLM_WORD_EN",
    "description": "의회외교 영문단어"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11442",
  "code": "DIPLOMACYREVLAW",
  "name": "의회외교 해외주요법률 제개정",
  "category": "주제별 공개>의회외교",
  "org": "국회사무처",
  "description": "의회외교 해외주요법률 제개정 정보를 제공합니다.",
  "params": [
   {
    "name": "FR_LAW_REV_TTL",
    "type": "STRING",
    "required": false,
    "description": "해외주요법률 제개정 제목",
    "example": "FR_LAW_REV_TTL='해외주요법률 제개정 제목 검색어'  (예시) FR_LAW_REV_TTL=예산법"
   }
  ],
  "fields": [
   {
    "name": "FR_LAW_REV_TTL",
    "description": "해외주요법률 제개정 제목"
   },
   {
    "name": "WRT_NM",
    "description": "작성자"
   },
   {
    "name": "WRT_DT",
    "description": "작성일자"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OY3EE5000956Q913543",
  "code": "nlcqadrmachptelsf",
  "name": "의회외교포럼 활동보고",
  "category": "주제별 공개>의회외교",
  "org": "국회사무처",
  "description": "의회외교와 관련된 간담회, 방문, 만찬 등 포럼 활동 정보를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=한-폴란드/슬로바키아"
   },
   {
    "name": "WRITER_NM",
    "type": "STRING",
    "required": false,
    "description": "작성자",
    "example": "WRITER_NM='작성자 검색어'  (예시) WRITER_NM=한일의원"
   },
   {
    "name": "UPDATE_DT",
    "type": "STRING",
    "required": false,
    "description": "작성일",
    "example": "UPDATE_DT='작성일 검색어'  (예시) UPDATE_DT=01-D"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "WRITER_NM",
    "description": "작성자"
   },
   {
    "name": "UPDATE_DT",
    "description": "작성일"
   }
  ]
 },
 {
  "infId": "O4W19G001189TV11044",
  "code": "nrvsawtaauyihadij",
  "name": "인사청문회",
  "category": "의정활동별 공개>인사청문회",
  "org": "국회사무처",
  "description": "인사청문회 입니다.",
  "params": [
   {
    "name": "APPOINT_GRADE",
    "type": "STRING",
    "required": false,
    "description": "직위정보",
    "example": "APPOINT_GRADE='직위정보 검색어'  (예시) APPOINT_GRADE=경찰청장"
   },
   {
    "name": "APPOINT_NAME",
    "type": "STRING",
    "required": false,
    "description": "후보자명",
    "example": "APPOINT_NAME='후보자명 검색어'  (예시) APPOINT_NAME=권덕철"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "의안명",
    "example": "BILL_NAME='의안명 검색어'  (예시) BILL_NAME=경찰청장후보자"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='ZZ23952'"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "AGE='21'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위원회ID",
    "example": "CURR_COMMITTEE_ID='9700524'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_V2T1P0P4J2I1L1M8F5K5C4R2A1S8M8'"
   }
  ],
  "fields": [
   {
    "name": "APPOINT_GRADE",
    "description": "직위정보"
   },
   {
    "name": "APPOINT_NAME",
    "description": "후보자명"
   },
   {
    "name": "BILL_NAME",
    "description": "의안명"
   },
   {
    "name": "PROPOSE_DT",
    "description": "제안일"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위원회"
   },
   {
    "name": "SUBMIT_DT",
    "description": "소관위 회부일"
   },
   {
    "name": "PRESENT_DT",
    "description": "소관위상정일"
   },
   {
    "name": "PROC_DT",
    "description": "소관위처리일"
   },
   {
    "name": "PROC_RESULT",
    "description": "처리결과"
   },
   {
    "name": "LINK_URL",
    "description": "바로가기URL"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위원회ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "AGE",
    "description": "대수"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11509",
  "code": "VCONFCFRMCONFLIST",
  "name": "인사청문회 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "인사청문회 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OAIEX00008855613861",
  "code": "nujtkaefaqkaqvsdm",
  "name": "입법고시(5급) 채용현황",
  "category": "주제별 공개>행정>인사",
  "org": "국회사무처",
  "description": "연도별 입법고시(5급) 채용 직류별 채용인원 및 경쟁률 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YR='연도 검색어'  (예시) YR=2019"
   },
   {
    "name": "JBTP_NM",
    "type": "STRING",
    "required": false,
    "description": "직류",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "연도"
   },
   {
    "name": "JBTP_NM",
    "description": "직류"
   },
   {
    "name": "ADPT_NOP",
    "description": "채용인원"
   },
   {
    "name": "CMPT_RT",
    "description": "경쟁률"
   }
  ]
 },
 {
  "infId": "OEUJQB0012145514537",
  "code": "nomxleneanjcruaez",
  "name": "전원위원회 일정",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "국회 전원위원회 의사일정 정보를 제공합니다.",
  "params": [
   {
    "name": "UNIT_CD",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "UNIT_CD='100021'"
   },
   {
    "name": "MEETINGSESSION",
    "type": "STRING",
    "required": false,
    "description": "회기",
    "example": "MEETINGSESSION='회기 검색어'  (예시) MEETINGSESSION=제391"
   },
   {
    "name": "CHA",
    "type": "STRING",
    "required": false,
    "description": "차수",
    "example": "CHA='차수 검색어'  (예시) CHA=제8차"
   },
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": ""
   },
   {
    "name": "MEETTING_DATE",
    "type": "STRING",
    "required": false,
    "description": "일자",
    "example": "MEETTING_DATE='일자 검색어'  (예시) MEETTING_DATE=2021"
   }
  ],
  "fields": [
   {
    "name": "UNIT_CD",
    "description": "대수"
   },
   {
    "name": "UNIT_NM",
    "description": "대수"
   },
   {
    "name": "MEETINGSESSION",
    "description": "회기"
   },
   {
    "name": "CHA",
    "description": "차수"
   },
   {
    "name": "TITLE",
    "description": "제목"
   },
   {
    "name": "MEETTING_DATE",
    "description": "일자"
   },
   {
    "name": "MEETTING_TIME",
    "description": "일시"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   }
  ]
 },
 {
  "infId": "O8WI650012155G10023",
  "code": "ngytonzwavydlbbha",
  "name": "전원위원회 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "전원위원회 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "TITLE",
    "type": "STRING",
    "required": false,
    "description": "회의명",
    "example": "TITLE='회의명 검색어'  (예시) TITLE=제10대국회"
   },
   {
    "name": "CLASS_NAME",
    "type": "STRING",
    "required": false,
    "description": "회의종류명",
    "example": "CLASS_NAME='회의종류명 검색어'  (예시) CLASS_NAME=특별위원"
   },
   {
    "name": "DAE_NUM",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "DAE_NUM='21'"
   },
   {
    "name": "CONF_DATE",
    "type": "STRING",
    "required": true,
    "description": "회의날짜",
    "example": "CONF_DATE='회의날짜 검색어'  (예시) CONF_DATE=2021"
   },
   {
    "name": "SUB_NUM",
    "type": "STRING",
    "required": false,
    "description": "안건번호",
    "example": "SUB_NUM='478'"
   },
   {
    "name": "SUB_NAME",
    "type": "STRING",
    "required": false,
    "description": "안건명",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONFER_NUM",
    "description": "회의번호"
   },
   {
    "name": "TITLE",
    "description": "회의명"
   },
   {
    "name": "CLASS_NAME",
    "description": "회의종류명"
   },
   {
    "name": "DAE_NUM",
    "description": "대수"
   },
   {
    "name": "CONF_DATE",
    "description": "회의날짜"
   },
   {
    "name": "SUB_NAME",
    "description": "안건명"
   },
   {
    "name": "VOD_LINK_URL",
    "description": "영상회의록 링크"
   },
   {
    "name": "CONF_LINK_URL",
    "description": "요약정보 팝업"
   },
   {
    "name": "PDF_LINK_URL",
    "description": "PDF파일 링크"
   },
   {
    "name": "CONF_ID",
    "description": "회의ID"
   }
  ]
 },
 {
  "infId": "OJ24FX001003FD16907",
  "code": "nepjpxkkabqiqpbvk",
  "name": "정당 및 교섭단체 의석수 현황",
  "category": "국회의원",
  "org": "국회사무처",
  "description": "정당 및 교섭단체 의석수 현황 정보를 제공합니다.",
  "params": [
   {
    "name": "POLY_GROUP_NM",
    "type": "STRING",
    "required": false,
    "description": "교섭단체",
    "example": "POLY_GROUP_NM='교섭단체 검색어'  (예시) POLY_GROUP_NM=합계"
   },
   {
    "name": "POLY_NM",
    "type": "STRING",
    "required": false,
    "description": "정당명",
    "example": "POLY_NM='정당명 검색어'  (예시) POLY_NM=합계"
   }
  ],
  "fields": [
   {
    "name": "POLY_GROUP_NM",
    "description": "교섭단체"
   },
   {
    "name": "POLY_NM",
    "description": "정당명"
   },
   {
    "name": "N1",
    "description": "지역구"
   },
   {
    "name": "N2",
    "description": "비례대표"
   },
   {
    "name": "N3",
    "description": "계"
   },
   {
    "name": "N4",
    "description": "비고(%)"
   }
  ]
 },
 {
  "infId": "OVDKBQ000915NE11865",
  "code": "nfwzyvuxacqtkttvr",
  "name": "정보공개청구 이의신청 처리현황",
  "category": "주제별 공개>국민참여>정보공개제도",
  "org": "국회사무처",
  "description": "정보 비공개 결정에 대한 이의신청 처리현황을 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='년도 검색어'  (예시) YR=2020"
   },
   {
    "name": "INST_CD",
    "type": "STRING",
    "required": false,
    "description": "기관",
    "example": "INST_CD='기관 검색어'  (예시) INST_CD=국회입법"
   },
   {
    "name": "SN",
    "type": "STRING",
    "required": false,
    "description": "일련번호",
    "example": "SN='20-7'"
   },
   {
    "name": "IND_NM",
    "type": "STRING",
    "required": false,
    "description": "사건명",
    "example": ""
   },
   {
    "name": "ORDG_RSON",
    "type": "STRING",
    "required": false,
    "description": "주문내용",
    "example": "ORDG_RSON='주문내용 검색어'  (예시) ORDG_RSON=각하"
   },
   {
    "name": "APL_MEAN",
    "type": "STRING",
    "required": false,
    "description": "신청취지",
    "example": ""
   },
   {
    "name": "DEAL_RSLT_MTH",
    "type": "STRING",
    "required": false,
    "description": "이유(처리결과요지)",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "INST_CD",
    "description": "기관"
   },
   {
    "name": "SN",
    "description": "일련번호"
   },
   {
    "name": "IND_NM",
    "description": "사건명"
   },
   {
    "name": "APL_DT",
    "description": "신청일"
   },
   {
    "name": "ORDG_RSON",
    "description": "주문내용"
   },
   {
    "name": "APL_MEAN",
    "description": "신청취지"
   },
   {
    "name": "DEAL_RSLT_MTH",
    "description": "이유(처리결과요지)"
   }
  ]
 },
 {
  "infId": "OVRSWG000917L610310",
  "code": "nasphyhkaiaivedef",
  "name": "정보공개청구 행정소송 판결현황",
  "category": "주제별 공개>국민참여>정보공개제도",
  "org": "국회사무처",
  "description": "국회 정보공개 관련 행정소송 제기현황 및 판결결과를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='2020'"
   },
   {
    "name": "INST_CD",
    "type": "STRING",
    "required": false,
    "description": "기관",
    "example": "INST_CD='기관 검색어'  (예시) INST_CD=국회사무"
   },
   {
    "name": "SN",
    "type": "STRING",
    "required": false,
    "description": "일련번호",
    "example": "SN='18-4'"
   },
   {
    "name": "IND_NM",
    "type": "STRING",
    "required": false,
    "description": "사건명",
    "example": ""
   },
   {
    "name": "RSLT_DT",
    "type": "STRING",
    "required": false,
    "description": "판결일",
    "example": "RSLT_DT='판결일 검색어'  (예시) RSLT_DT=계류중"
   },
   {
    "name": "OJ_PN",
    "type": "STRING",
    "required": false,
    "description": "피고",
    "example": "OJ_PN='피고 검색어'  (예시) OJ_PN=국회사무"
   },
   {
    "name": "ORDG_RSON",
    "type": "STRING",
    "required": false,
    "description": "주문내용",
    "example": "ORDG_RSON='일부인용'"
   },
   {
    "name": "DEMD_MEAN",
    "type": "STRING",
    "required": false,
    "description": "청구취지",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "INST_CD",
    "description": "기관"
   },
   {
    "name": "SN",
    "description": "일련번호"
   },
   {
    "name": "IND_NM",
    "description": "사건명"
   },
   {
    "name": "RSLT_DT",
    "description": "판결일"
   },
   {
    "name": "OJ_PN",
    "description": "피고"
   },
   {
    "name": "ORDG_RSON",
    "description": "주문내용"
   },
   {
    "name": "DEMD_MEAN",
    "description": "청구취지"
   },
   {
    "name": "RSLT_MTH",
    "description": "이유(판결요지)"
   }
  ]
 },
 {
  "infId": "ORRHLL000916DN12489",
  "code": "npryvxppapmxgwpxw",
  "name": "정보공개청구 행정심판 결과현황",
  "category": "주제별 공개>국민참여>정보공개제도",
  "org": "국회사무처",
  "description": "국회 정보공개 관련 행정심판 청구현황 및 심판결과를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "년도",
    "example": "YR='2020'"
   },
   {
    "name": "INST_CD",
    "type": "STRING",
    "required": false,
    "description": "기관",
    "example": "INST_CD='기관 검색어'  (예시) INST_CD=국회입법"
   },
   {
    "name": "SN",
    "type": "STRING",
    "required": false,
    "description": "일련번호",
    "example": ""
   },
   {
    "name": "IND_NM",
    "type": "STRING",
    "required": false,
    "description": "사건명",
    "example": ""
   },
   {
    "name": "RSLN_DT",
    "type": "STRING",
    "required": false,
    "description": "의결(재결)일",
    "example": "RSLN_DT='의결(재결)일 검색어'  (예시) RSLN_DT=계류중"
   },
   {
    "name": "OJ_DEMD_PN",
    "type": "STRING",
    "required": false,
    "description": "피청구인",
    "example": "OJ_DEMD_PN='피청구인 검색어'  (예시) OJ_DEMD_PN=국회도서"
   },
   {
    "name": "ORDG_RSON",
    "type": "STRING",
    "required": false,
    "description": "주문내용",
    "example": "ORDG_RSON='주문내용 검색어'  (예시) ORDG_RSON=취지"
   },
   {
    "name": "DEMD_MEAN",
    "type": "STRING",
    "required": false,
    "description": "청구취지",
    "example": ""
   },
   {
    "name": "JUD_RSLT_MTH",
    "type": "STRING",
    "required": false,
    "description": "이유(심판결과요지)",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "년도"
   },
   {
    "name": "INST_CD",
    "description": "기관"
   },
   {
    "name": "SN",
    "description": "일련번호"
   },
   {
    "name": "IND_NM",
    "description": "사건명"
   },
   {
    "name": "RSLN_DT",
    "description": "의결(재결)일"
   },
   {
    "name": "OJ_DEMD_PN",
    "description": "피청구인"
   },
   {
    "name": "ORDG_RSON",
    "description": "주문내용"
   },
   {
    "name": "DEMD_MEAN",
    "description": "청구취지"
   },
   {
    "name": "JUD_RSLT_MTH",
    "description": "이유(심판결과요지)"
   }
  ]
 },
 {
  "infId": "O7RUVD001183U610140",
  "code": "nakxneqwaouwyagim",
  "name": "정책연구용역",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "국회예산정책처 정책연구용역 입니다.",
  "params": [
   {
    "name": "REG_DATE",
    "type": "STRING",
    "required": false,
    "description": "발간일",
    "example": "REG_DATE='2021-11-29 15:48:07'"
   },
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11522",
  "code": "VCONFATTEXPLANLIST",
  "name": "제안설명서 목록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "제안설명서 목록 정보를 제공합니다.",
  "params": [
   {
    "name": "CONF_ID",
    "type": "STRING",
    "required": false,
    "description": "회의ID",
    "example": ""
   },
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "FILE_CN",
    "description": "파일설명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운URL"
   }
  ]
 },
 {
  "infId": "OF8AJV000972OP11430",
  "code": "nohgwtzsamojdozky",
  "name": "종료된 입법예고",
  "category": "주제별 공개>정책",
  "org": "국회 상임위원회",
  "description": "위원회에 회부된 법률안을 심사하기 전에 위원장이 법률안의 입법취지와 주요 내용과 관련된 종료된 입법예고 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안 ID",
    "example": "BILL_ID='PRC_Z2Z1Z0Z3X2L4M0H9A2V6K5R0V7P2H1'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113452'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "법률안명",
    "example": "BILL_NAME='법률안명 검색어'  (예시) BILL_NAME=10·16부마민주항쟁유공자예우"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대",
    "example": "AGE='21'"
   },
   {
    "name": "PROPOSER_KIND_CD",
    "type": "STRING",
    "required": false,
    "description": "제안자구분",
    "example": "PROPOSER_KIND_CD='정부'"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=강기윤의원"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위원회",
    "example": "CURR_COMMITTEE='소관위원회 검색어'  (예시) CURR_COMMITTEE=공무원연금개혁"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위ID",
    "example": "CURR_COMMITTEE_ID='9700514'"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안 ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NAME",
    "description": "법률안명"
   },
   {
    "name": "AGE",
    "description": "대"
   },
   {
    "name": "PROPOSER_KIND_CD",
    "description": "제안자구분"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위원회"
   },
   {
    "name": "NOTI_ED_DT",
    "description": "게시종료일"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위ID"
   }
  ]
 },
 {
  "infId": "OP7W8M000944IF15092",
  "code": "nkhynxdkagqtlgsqg",
  "name": "주요정치일정",
  "category": "주제별 공개",
  "org": "국회사무처",
  "description": "국회 주요정치일정 정보를 매일 제공합니다.",
  "params": [
   {
    "name": "NOTICE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "NOTICE_TITLE='제목 검색어'  (예시) NOTICE_TITLE=10월"
   },
   {
    "name": "DEPT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPT_NAME='부서명 검색어'  (예시) DEPT_NAME=공보기획관"
   },
   {
    "name": "WRITE_DATE",
    "type": "STRING",
    "required": false,
    "description": "작성일",
    "example": "WRITE_DATE='2021-12-01'"
   },
   {
    "name": "CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "NOTICE_TITLE",
    "description": "제목"
   },
   {
    "name": "DEPT_NAME",
    "description": "부서명"
   },
   {
    "name": "WRITE_DATE",
    "description": "작성일"
   },
   {
    "name": "NOTICE_NM",
    "description": "구분명"
   },
   {
    "name": "CONTENT",
    "description": "내용"
   },
   {
    "name": "PDF_FILE_URL",
    "description": "PDF첨부파일경로"
   },
   {
    "name": "ATTACH_FILE_URL",
    "description": "첨부파일경로"
   }
  ]
 },
 {
  "infId": "OITFOE000968XH15981",
  "code": "nmkoorezaqwzfsixy",
  "name": "지방의회 연수 교육일정",
  "category": "주제별 공개",
  "org": "국회사무처",
  "description": "지방의회연수 월별 교육일정 정보를 제공합니다.",
  "params": [
   {
    "name": "EDU_TITLE_NM",
    "type": "STRING",
    "required": false,
    "description": "연수명",
    "example": "EDU_TITLE_NM='연수명 검색어'  (예시) EDU_TITLE_NM=2015년도"
   },
   {
    "name": "EDU_OJR",
    "type": "STRING",
    "required": false,
    "description": "대상자",
    "example": "EDU_OJR='대상자 검색어'  (예시) EDU_OJR=19세"
   },
   {
    "name": "EDU_PLC_NM",
    "type": "STRING",
    "required": false,
    "description": "장소",
    "example": "EDU_PLC_NM='장소 검색어'  (예시) EDU_PLC_NM=국회"
   },
   {
    "name": "EDU_GUBUN_NM",
    "type": "STRING",
    "required": false,
    "description": "대상구분명",
    "example": "EDU_GUBUN_NM='대상구분명 검색어'  (예시) EDU_GUBUN_NM=시민의정"
   },
   {
    "name": "EDU_DT",
    "type": "STRING",
    "required": false,
    "description": "연수기간",
    "example": "EDU_DT='2021.12.09.~2021.12.09.'"
   }
  ],
  "fields": [
   {
    "name": "EDU_TITLE_NM",
    "description": "연수명"
   },
   {
    "name": "EDU_OJR",
    "description": "대상자"
   },
   {
    "name": "EDU_PLC_NM",
    "description": "장소"
   },
   {
    "name": "EDU_GUBUN_CD",
    "description": "교육_대상자_구분코드"
   },
   {
    "name": "EDU_GUBUN_NM",
    "description": "대상구분명"
   },
   {
    "name": "EDU_FXDNOPPL",
    "description": "정원"
   },
   {
    "name": "CRT_DT",
    "description": "작성일"
   },
   {
    "name": "EDU_DPSTG_EXPENSE",
    "description": "연수비"
   },
   {
    "name": "EDU_DT",
    "description": "연수기간"
   },
   {
    "name": "EDU_APL_DT",
    "description": "신청기간"
   },
   {
    "name": "EDU_APL_CNC_DT",
    "description": "취소가능기간"
   }
  ]
 },
 {
  "infId": "OAUJIX001138TP16525",
  "code": "nyioaasianxlkcqxs",
  "name": "지역현안 입법지원 토론회 개최 내역",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "국회의원과 국회사무처 법제실이 지역현장에서 공동으로 개최하는 지역현안 입법지원토론회 정보를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=경인아라뱃길을"
   },
   {
    "name": "CATEGORY_NM",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "CATEGORY_NM='대수 검색어'  (예시) CATEGORY_NM=20대"
   },
   {
    "name": "ETC_CHAR7",
    "type": "STRING",
    "required": false,
    "description": "국회의원",
    "example": "ETC_CHAR7='국회의원 검색어'  (예시) ETC_CHAR7=황주홍"
   },
   {
    "name": "ETC_CHAR12",
    "type": "STRING",
    "required": false,
    "description": "개최장소",
    "example": "ETC_CHAR12='개최장소 검색어'  (예시) ETC_CHAR12=강서구"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "CATEGORY_NM",
    "description": "대수"
   },
   {
    "name": "ETC_CHAR7",
    "description": "국회의원"
   },
   {
    "name": "ETC_CHAR12",
    "description": "개최장소"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기URL"
   },
   {
    "name": "ETC_CHAR1",
    "description": "개최일"
   },
   {
    "name": "ETC_CHAR2",
    "description": "개최시"
   }
  ]
 },
 {
  "infId": "O1O34T000932VG10613",
  "code": "nqflguqiachajqpaq",
  "name": "지출집행현황(단위사업별)",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회 단위사업별 지출집행 현황 정보를 제공합니다. (13월: 연이월액 등 포함)",
  "params": [
   {
    "name": "FSCL_YY",
    "type": "STRING",
    "required": false,
    "description": "회계년도",
    "example": "FSCL_YY='2021'"
   },
   {
    "name": "EXE_M",
    "type": "STRING",
    "required": false,
    "description": "집행월",
    "example": "EXE_M='13'"
   },
   {
    "name": "FSCL_NM",
    "type": "STRING",
    "required": false,
    "description": "회계명",
    "example": "FSCL_NM='회계명 검색어'  (예시) FSCL_NM=일반회계"
   },
   {
    "name": "FLD_NM",
    "type": "STRING",
    "required": false,
    "description": "분야명",
    "example": "FLD_NM='분야명 검색어'  (예시) FLD_NM=일반·지"
   },
   {
    "name": "SECT_NM",
    "type": "STRING",
    "required": false,
    "description": "부문명",
    "example": "SECT_NM='부문명 검색어'  (예시) SECT_NM=입법및선"
   },
   {
    "name": "PGM_NM",
    "type": "STRING",
    "required": false,
    "description": "프로그램명",
    "example": "PGM_NM='국회도서관운영'"
   },
   {
    "name": "ACTV_NM",
    "type": "STRING",
    "required": false,
    "description": "단위사업명",
    "example": "ACTV_NM='단위사업명 검색어'  (예시) ACTV_NM=국가재정"
   }
  ],
  "fields": [
   {
    "name": "FSCL_YY",
    "description": "회계년도"
   },
   {
    "name": "EXE_M",
    "description": "집행월"
   },
   {
    "name": "FSCL_NM",
    "description": "회계명"
   },
   {
    "name": "FLD_NM",
    "description": "분야명"
   },
   {
    "name": "SECT_NM",
    "description": "부문명"
   },
   {
    "name": "PGM_NM",
    "description": "프로그램명"
   },
   {
    "name": "ACTV_NM",
    "description": "단위사업명"
   },
   {
    "name": "ANEXP_BDG_CAMT",
    "description": "예산"
   },
   {
    "name": "EP_AMT",
    "description": "당월집행액"
   },
   {
    "name": "THISM_AGGR_EP_AMT",
    "description": "누계집행액"
   }
  ]
 },
 {
  "infId": "O8D9RF000933S512258",
  "code": "njzofberazvhjncha",
  "name": "지출집행현황(세부사업별)",
  "category": "주제별 공개>재정>국회 예산현황",
  "org": "국회사무처",
  "description": "국회 세부사업별 지출집행 현황 정보를 제공합니다. (13월: 연이월액 등 포함)",
  "params": [
   {
    "name": "FSCL_YY",
    "type": "STRING",
    "required": true,
    "description": "회계년도",
    "example": "FSCL_YY='2021'"
   },
   {
    "name": "EXE_DATE",
    "type": "STRING",
    "required": false,
    "description": "집행일",
    "example": "EXE_DATE='20211129'"
   },
   {
    "name": "FSCL_NM",
    "type": "STRING",
    "required": false,
    "description": "회계명",
    "example": "FSCL_NM='일반회계'"
   },
   {
    "name": "FLD_NM",
    "type": "STRING",
    "required": false,
    "description": "분야명",
    "example": "FLD_NM='일반·지방행정'"
   },
   {
    "name": "SECT_NM",
    "type": "STRING",
    "required": false,
    "description": "부문명",
    "example": "SECT_NM='입법및선거관리'"
   },
   {
    "name": "PGM_NM",
    "type": "STRING",
    "required": false,
    "description": "프로그램명",
    "example": "PGM_NM='프로그램명 검색어'  (예시) PGM_NM=국회도서"
   },
   {
    "name": "ACTV_NM",
    "type": "STRING",
    "required": false,
    "description": "단위사업명",
    "example": "ACTV_NM='단위사업명 검색어'  (예시) ACTV_NM=국가재정"
   }
  ],
  "fields": [
   {
    "name": "FSCL_YY",
    "description": "회계년도"
   },
   {
    "name": "EXE_DATE",
    "description": "집행일"
   },
   {
    "name": "FSCL_NM",
    "description": "회계명"
   },
   {
    "name": "FLD_NM",
    "description": "분야명"
   },
   {
    "name": "SECT_NM",
    "description": "부문명"
   },
   {
    "name": "PGM_NM",
    "description": "프로그램명"
   },
   {
    "name": "ACTV_NM",
    "description": "단위사업명"
   },
   {
    "name": "SACTV_NM",
    "description": "세부사업명"
   },
   {
    "name": "ANEXP_BDGAMT",
    "description": "세출예산액"
   },
   {
    "name": "ANEXP_BDG_CAMT",
    "description": "세출예산현액"
   },
   {
    "name": "EP_AMT",
    "description": "지출금액"
   },
   {
    "name": "THISM_AGGR_EP_AMT",
    "description": "연간누계지출금액"
   },
   {
    "name": "THISM_AGGR_EP_NAMT",
    "description": "당월누계지출순계금액"
   }
  ]
 },
 {
  "infId": "OXJ0OE001002XA11874",
  "code": "nknalejkafmvgzmpt",
  "name": "진행중 입법예고",
  "category": "주제별 공개>정책",
  "org": "국회 상임위원회",
  "description": "위원회에 회부된 법률안을 심사하기 전에 위원장이 법률안의 입법취지와 주요 내용과 관련된 진행중 입법예고 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안 ID",
    "example": "BILL_ID='PRC_Z2W1Z0P2K0W2A1Z3Z2W7D1Y3G4V5P5'"
   },
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "의안번호",
    "example": "BILL_NO='2113608'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "법률안명",
    "example": "BILL_NAME='법률안명 검색어'  (예시) BILL_NAME=개발제한구역의"
   },
   {
    "name": "PROPOSER_KIND_CD",
    "type": "STRING",
    "required": false,
    "description": "제안자구분",
    "example": "PROPOSER_KIND_CD='정부'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위원회",
    "example": "CURR_COMMITTEE='소관위원회 검색어'  (예시) CURR_COMMITTEE=과학기술"
   },
   {
    "name": "NOTI_ED_DT",
    "type": "STRING",
    "required": false,
    "description": "게시종료일",
    "example": "NOTI_ED_DT='2021-12-15'"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "제안자",
    "example": "PROPOSER='제안자 검색어'  (예시) PROPOSER=강득구의원"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위ID",
    "example": "CURR_COMMITTEE_ID='9700513'"
   }
  ],
  "fields": [
   {
    "name": "BILL_ID",
    "description": "의안 ID"
   },
   {
    "name": "BILL_NO",
    "description": "의안번호"
   },
   {
    "name": "BILL_NAME",
    "description": "법률안명"
   },
   {
    "name": "AGE",
    "description": "대"
   },
   {
    "name": "PROPOSER_KIND_CD",
    "description": "제안자구분"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위원회"
   },
   {
    "name": "NOTI_ED_DT",
    "description": "게시종료일"
   },
   {
    "name": "LINK_URL",
    "description": "링크주소"
   },
   {
    "name": "PROPOSER",
    "description": "제안자"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위ID"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11477",
  "code": "BILLCNTPRPSR",
  "name": "처리 의안통계(발의주체별 법률안)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "처리 의안통계(발의주체별 법률안) 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "ERACO='제21대'"
   }
  ],
  "fields": [
   {
    "name": "PRPSR_DIV_NM",
    "description": "발의자구분명"
   },
   {
    "name": "RCP_CNT",
    "description": "접수건수"
   },
   {
    "name": "PROC_CNT",
    "description": "처리건수"
   },
   {
    "name": "REFT_SUBT",
    "description": "반영소계"
   },
   {
    "name": "OBIL_PSSG_CNT",
    "description": "원안가결건수"
   },
   {
    "name": "AMND_PSSG_CNT",
    "description": "수정안가결건수"
   },
   {
    "name": "ALTPL_REFT_CNT",
    "description": "대안반영건수"
   },
   {
    "name": "AMND_REFT_CNT",
    "description": "수정안반영건수"
   },
   {
    "name": "UN_REFT_SUBT",
    "description": "미반영소계"
   },
   {
    "name": "RJCTN_CNT",
    "description": "부결건수"
   },
   {
    "name": "DSU_CNT",
    "description": "폐기건수"
   },
   {
    "name": "WTHD_CNT",
    "description": "철회건수"
   },
   {
    "name": "GVB_CNT",
    "description": "반려건수"
   },
   {
    "name": "ETC_CNT",
    "description": "기타건수"
   },
   {
    "name": "RSVT_CNT",
    "description": "보류건수"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11475",
  "code": "BILLCNTLAWCMIT",
  "name": "처리 의안통계(위원회별 법률안)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "처리 의안통계(위원회별 법률안) 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "ERACO='제21대'"
   }
  ],
  "fields": [
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "RCP_CNT",
    "description": "헌법개정안건수"
   },
   {
    "name": "PROC_CNT",
    "description": "예산안건수"
   },
   {
    "name": "REFT_SUBT",
    "description": "동의안건수"
   },
   {
    "name": "OBIL_PSSG_CNT",
    "description": "결산건수"
   },
   {
    "name": "AMND_PSSG_CNT",
    "description": "법률안의원발의건수"
   },
   {
    "name": "ALTPL_REFT_CNT",
    "description": "법률안정부발의건수"
   },
   {
    "name": "AMND_REFT_CNT",
    "description": "법률안합계"
   },
   {
    "name": "UN_REFT_SUBT",
    "description": "의원징계건수"
   },
   {
    "name": "RJCTN_CNT",
    "description": "결의안건수"
   },
   {
    "name": "DSU_CNT",
    "description": "건의안건수"
   },
   {
    "name": "WTHD_CNT",
    "description": "규칙안건수"
   },
   {
    "name": "GVB_CNT",
    "description": "선출안건수"
   },
   {
    "name": "ETC_CNT",
    "description": "중요동의건수"
   },
   {
    "name": "RSVT_CNT",
    "description": "의원자격심사건수"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11472",
  "code": "BILLCNTCMIT",
  "name": "처리 의안통계(위원회별)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "처리 의안통계(위원회별) 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "ERACO='제21대'"
   }
  ],
  "fields": [
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "RCP_CNT",
    "description": "접수건수"
   },
   {
    "name": "PROC_CNT",
    "description": "처리건수"
   },
   {
    "name": "RSVT_CNT",
    "description": "보류건수"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11473",
  "code": "BILLCNTLAWDIV",
  "name": "처리 의안통계(의안종류별ㆍ위원회별)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "처리 의안통계(의안종류별ㆍ위원회별) 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "ERACO='제21대'"
   }
  ],
  "fields": [
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DRFBD_CNT",
    "description": "예산안건수"
   },
   {
    "name": "STL_CNT",
    "description": "결산건수"
   },
   {
    "name": "LGSLB_ASBLM_PRPSR_CNT",
    "description": "법률안의원발의건수"
   },
   {
    "name": "LGSLB_GVRN_PRPSR_CNT",
    "description": "법률안정부발의건수"
   },
   {
    "name": "LGSLB_SUM",
    "description": "법률안합계"
   },
   {
    "name": "AGMB_CNT",
    "description": "동의안건수"
   },
   {
    "name": "RSLNB_GN_CNT",
    "description": "결의안 일반 건수"
   },
   {
    "name": "RSLNB_ADIT_REQ_CNT",
    "description": "결의안 감사요구 건수"
   },
   {
    "name": "RSLNB_SUBT",
    "description": "결의안 소계"
   },
   {
    "name": "PRPSTB_CNT",
    "description": "건의안건수"
   },
   {
    "name": "RULB_CNT",
    "description": "규칙안 건수"
   },
   {
    "name": "ELCTB_CNT",
    "description": "선출안 건수"
   },
   {
    "name": "IMPT_AGM_CNT",
    "description": "중요동의 건수"
   },
   {
    "name": "CMTM_DSCP_CNT",
    "description": "의원징계 건수"
   },
   {
    "name": "CMTM_QLF_INSC_CNT",
    "description": "의원자격심사 건수"
   },
   {
    "name": "CMIT_BY_SUM",
    "description": "위원회별합계"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11471",
  "code": "BILLCNTMAIN",
  "name": "처리 의안통계(총괄)",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "처리 의안통계(총괄) 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "ERACO='제21대'"
   }
  ],
  "fields": [
   {
    "name": "BIL_DIV_NM",
    "description": "의안구분명"
   },
   {
    "name": "BIL_DIV_NM2",
    "description": "의안구분명"
   },
   {
    "name": "RCP_CNT",
    "description": "접수건수"
   },
   {
    "name": "PROC_CNT",
    "description": "처리건수"
   },
   {
    "name": "RSVT_CNT",
    "description": "보류건수"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11510",
  "code": "VCONFCHCONFLIST",
  "name": "청문회 회의록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "청문회 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OTICJI000959B917394",
  "code": "nvqbafvaajdiqhehi",
  "name": "청원 계류현황",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회사무처",
  "description": "의원소개청원과 국민동의청원의 계류현황 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "청원번호",
    "example": "BILL_NO='2100069'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Q1G0R6R1R4F1Y6J4B3K5E8F5Z9H7'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "청원명",
    "example": "BILL_NAME='청원명 검색어'  (예시) BILL_NAME=국민학교"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "청원인",
    "example": "PROPOSER='청원인 검색어'  (예시) PROPOSER=그린스케일"
   },
   {
    "name": "APPROVER",
    "type": "STRING",
    "required": false,
    "description": "소개의원",
    "example": "APPROVER='소개의원 검색어'  (예시) APPROVER=강금식"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='9700513'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='소관위 검색어'  (예시) CURR_COMMITTEE=건설교통"
   },
   {
    "name": "PASS_GUBUN",
    "type": "STRING",
    "required": false,
    "description": "의안구분",
    "example": "PASS_GUBUN='처리의안'"
   }
  ],
  "fields": [
   {
    "name": "BILL_NO",
    "description": "청원번호"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "AGE",
    "description": "대"
   },
   {
    "name": "BILL_NAME",
    "description": "청원명"
   },
   {
    "name": "PROPOSER",
    "description": "청원인"
   },
   {
    "name": "APPROVER",
    "description": "소개의원"
   },
   {
    "name": "PROPOSE_DT",
    "description": "접수일자"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "위원회회부일"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11489",
  "code": "PTTINFODETAIL",
  "name": "청원 상세정보",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회사무처",
  "description": "청원 상세정보를 제공합니다.",
  "params": [
   {
    "name": "PTT_ID",
    "type": "STRING",
    "required": true,
    "description": "청원ID",
    "example": "PTT_ID='PRC_N2H3F0O8Z1A1G1X3W0N0A5J0F1M9Z1'"
   }
  ],
  "fields": [
   {
    "name": "PTT_ID",
    "description": "청원ID"
   },
   {
    "name": "PTT_NO",
    "description": "청원번호"
   },
   {
    "name": "PTT_NM",
    "description": "청원명"
   },
   {
    "name": "PTT_KIND",
    "description": "청원종류"
   },
   {
    "name": "PTTR_NM",
    "description": "청원자명"
   },
   {
    "name": "INTD_ASBLM_NM",
    "description": "소개의원명"
   },
   {
    "name": "CITZN_AGM_CNT",
    "description": "국민동의건수"
   },
   {
    "name": "RCP_DT",
    "description": "접수일"
   },
   {
    "name": "JRCMIT_NM",
    "description": "소관위원회명"
   },
   {
    "name": "JRCMIT_CMMT_DT",
    "description": "소관위원회 회부일"
   },
   {
    "name": "JRCMIT_PRSNT_DT",
    "description": "소관위원회 상정일"
   },
   {
    "name": "JRCMIT_PROC_DT",
    "description": "소관위원회 처리일"
   },
   {
    "name": "JRCMIT_PROC_RSLT",
    "description": "소관위원회 처리결과"
   },
   {
    "name": "RGS_PRSNT_DT",
    "description": "본회의 심의 상정일"
   },
   {
    "name": "RGS_RSLN_DT",
    "description": "본회의 심의 의결일"
   },
   {
    "name": "RGS_CONF_NM",
    "description": "본회의 심의 회의명"
   },
   {
    "name": "RGS_CONF_RSLT",
    "description": "본회의 심의결과"
   },
   {
    "name": "GVRN_TRSF_DT",
    "description": "정부 이송일"
   },
   {
    "name": "GVRN_OC_NM",
    "description": "정부 부처명"
   },
   {
    "name": "GVRN_RSLT_DT",
    "description": "정부처리결과 보고일"
   },
   {
    "name": "PROC_NTC_DT",
    "description": "처리 통지일"
   },
   {
    "name": "ACHV_RATIO",
    "description": "달성도"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11486",
  "code": "PTTINFOPPSR",
  "name": "청원 소개의원 정보",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회사무처",
  "description": "청원 소개의원의 정보를 제공합니다.",
  "params": [
   {
    "name": "PTT_ID",
    "type": "STRING",
    "required": true,
    "description": "청원ID",
    "example": "PTT_ID='PRC_N2H3F0O8Z1A1G1X3W0N0A5J0F1M9Z1'"
   }
  ],
  "fields": [
   {
    "name": "PTT_ID",
    "description": "청원ID"
   },
   {
    "name": "PTT_NO",
    "description": "청원번호"
   },
   {
    "name": "PTTR_NM",
    "description": "청원자명"
   },
   {
    "name": "REP_DIV",
    "description": "대표구분"
   },
   {
    "name": "INTD_ASBLM_NM",
    "description": "소개의원명"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11490",
  "code": "PTTJUDGE",
  "name": "청원 심사정보",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회사무처",
  "description": "청원 심사정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": "ERACO='제17대'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "PTT_ID",
    "description": "청원ID"
   },
   {
    "name": "PTT_NO",
    "description": "청원번호"
   },
   {
    "name": "PTT_NM",
    "description": "청원명"
   },
   {
    "name": "PTT_KIND",
    "description": "청원종류"
   },
   {
    "name": "PTTR_NM",
    "description": "청원자명"
   },
   {
    "name": "INTD_ASBLM_NM",
    "description": "소개의원명"
   },
   {
    "name": "CITZN_AGM_CNT",
    "description": "국민동의건수"
   },
   {
    "name": "RCP_DT",
    "description": "접수일"
   },
   {
    "name": "JRCMIT_NM",
    "description": "소관위원회명"
   },
   {
    "name": "JRCMIT_CMMT_DT",
    "description": "소관위원회 회부일"
   },
   {
    "name": "JRCMIT_PRSNT_DT",
    "description": "소관위원회 상정일"
   },
   {
    "name": "JRCMIT_PROC_DT",
    "description": "소관위원회 처리일"
   },
   {
    "name": "JRCMIT_PROC_RSLT",
    "description": "소관위원회 처리결과"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11482",
  "code": "PTTRCP",
  "name": "청원 접수목록",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회사무처",
  "description": "청원 접수목록을 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "ERACO='제21대'"
   }
  ],
  "fields": [
   {
    "name": "CITZN_AGM_CNT",
    "description": "국민동의건수"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   },
   {
    "name": "INTD_ASBLM_NM",
    "description": "소개의원명"
   },
   {
    "name": "RCP_DT",
    "description": "접수일"
   },
   {
    "name": "PTT_ID",
    "description": "청원ID"
   },
   {
    "name": "PTT_NM",
    "description": "청원명"
   },
   {
    "name": "PTT_NO",
    "description": "청원번호"
   },
   {
    "name": "PTTR_NM",
    "description": "청원자명"
   },
   {
    "name": "PTT_KIND",
    "description": "청원종류"
   }
  ]
 },
 {
  "infId": "OQ50H1000962NX16376",
  "code": "ncryefyuaflxnqbqo",
  "name": "청원 처리현황",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회사무처",
  "description": "의원소개청원과 국민동의청원의 처리현황 정보를 제공합니다.",
  "params": [
   {
    "name": "BILL_NO",
    "type": "STRING",
    "required": false,
    "description": "청원번호",
    "example": "BILL_NO='2100069'"
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안ID",
    "example": "BILL_ID='PRC_Z2Q1G0R6R1R4F1Y6J4B3K5E8F5Z9H7'"
   },
   {
    "name": "AGE",
    "type": "STRING",
    "required": true,
    "description": "대",
    "example": "AGE='21'"
   },
   {
    "name": "BILL_NAME",
    "type": "STRING",
    "required": false,
    "description": "청원명",
    "example": "BILL_NAME='청원명 검색어'  (예시) BILL_NAME=국민학교"
   },
   {
    "name": "PROPOSER",
    "type": "STRING",
    "required": false,
    "description": "청원인",
    "example": "PROPOSER='청원인 검색어'  (예시) PROPOSER=그린스케일"
   },
   {
    "name": "APPROVER",
    "type": "STRING",
    "required": false,
    "description": "소개의원",
    "example": "APPROVER='소개의원 검색어'  (예시) APPROVER=강금식"
   },
   {
    "name": "PROC_RESULT_CD",
    "type": "STRING",
    "required": false,
    "description": "의결결과",
    "example": "PROC_RESULT_CD='원안가결'"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "type": "STRING",
    "required": false,
    "description": "소관위코드",
    "example": "CURR_COMMITTEE_ID='9700513'"
   },
   {
    "name": "CURR_COMMITTEE",
    "type": "STRING",
    "required": false,
    "description": "소관위",
    "example": "CURR_COMMITTEE='건설교통위원회'"
   }
  ],
  "fields": [
   {
    "name": "BILL_NO",
    "description": "청원번호"
   },
   {
    "name": "BILL_ID",
    "description": "의안ID"
   },
   {
    "name": "AGE",
    "description": "대"
   },
   {
    "name": "BILL_NAME",
    "description": "청원명"
   },
   {
    "name": "PROPOSER",
    "description": "청원인"
   },
   {
    "name": "APPROVER",
    "description": "소개의원"
   },
   {
    "name": "PROPOSE_DT",
    "description": "접수일자"
   },
   {
    "name": "PROC_RESULT_CD",
    "description": "의결결과"
   },
   {
    "name": "CURR_COMMITTEE_ID",
    "description": "소관위코드"
   },
   {
    "name": "CURR_COMMITTEE",
    "description": "소관위"
   },
   {
    "name": "COMMITTEE_DT",
    "description": "위원회회부일"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11496",
  "code": "PTTCNTMAIN",
  "name": "청원 통계",
  "category": "주제별 공개>국민참여>국회 민원",
  "org": "국회사무처",
  "description": "청원 통계의 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": "ERACO='제21대'"
   }
  ],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "RCP_CNT",
    "description": "접수 건수"
   },
   {
    "name": "ACP_CNT",
    "description": "채택 건수"
   },
   {
    "name": "NOT_SUBMIT_CNT",
    "description": "본회의불부의 건수"
   },
   {
    "name": "WTHD_CNT",
    "description": "철회 건수"
   },
   {
    "name": "DSU_CNT",
    "description": "폐기 건수"
   },
   {
    "name": "REFT_SUBT",
    "description": "처리건수 소계"
   },
   {
    "name": "NOT_FINISH_CNT",
    "description": "계류 건수"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11422",
  "code": "CLAWLEGI",
  "name": "최근 헌재결정과 개정대상 법률",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "최근 헌재결정과 개정대상 법률의 정보를 조회합니다.",
  "params": [
   {
    "name": "REV_LAW_SITU_TTLL",
    "type": "STRING",
    "required": false,
    "description": "개정대상법률현황제목",
    "example": "REV_LAW_SITU_TTLL='개정대상법률현황제목 검색어'  (예시) REV_LAW_SITU_TTLL=헌재결정"
   }
  ],
  "fields": [
   {
    "name": "REV_LAW_SITU_TTLL",
    "description": "개정대상법률현황제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일자"
   },
   {
    "name": "LINK_URL",
    "description": "링크 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11428",
  "code": "NANETPBLMLEGINEW",
  "name": "최신외국입법정보",
  "category": "보고서ㆍ발간물",
  "org": "국회도서관",
  "description": "최신외국입법정보의 정보를 제공합니다.",
  "params": [
   {
    "name": "PBLM_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간물 제목",
    "example": "PBLM_TTL='발간물 제목 검색어'  (예시) PBLM_TTL=고령자"
   }
  ],
  "fields": [
   {
    "name": "PBLM_TTL",
    "description": "발간물 제목"
   },
   {
    "name": "PBL_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11432",
  "code": "NABOPBLMDCSNREPORT",
  "name": "토론회 결과보고서",
  "category": "보고서ㆍ발간물",
  "org": "국회예산정책처",
  "description": "토론회 결과보고서의 정보를 제공합니다.",
  "params": [
   {
    "name": "PBLM_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간물 제목",
    "example": "PBLM_TTL='발간물 제목 검색어'  (예시) PBLM_TTL=나라살림"
   }
  ],
  "fields": [
   {
    "name": "PBLM_TTL",
    "description": "발간물 제목"
   },
   {
    "name": "WRT_DEPT",
    "description": "작성부서"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "O0TLLI0008796R14875",
  "code": "nzkepuxpasyzvbrsu",
  "name": "퇴직 공직자 취업이력 공시",
  "category": "주제별 공개>행정>감사",
  "org": "국회사무처",
  "description": "취업심사대상기관에 취업한 국회 퇴직공직자(2급 이상)의 퇴직 시 직위, 취업기관, 취업일, 취업직위 등의 정보를 제공합니다.",
  "params": [
   {
    "name": "YR",
    "type": "STRING",
    "required": false,
    "description": "연도",
    "example": "YR='연도 검색어'  (예시) YR=2021"
   },
   {
    "name": "PN",
    "type": "STRING",
    "required": false,
    "description": "성명",
    "example": "PN='성명 검색어'  (예시) PN=강기윤"
   },
   {
    "name": "RTR_THEN_PSIT_NM",
    "type": "STRING",
    "required": false,
    "description": "퇴직 시 직위",
    "example": ""
   },
   {
    "name": "GETJOB_INST_NM",
    "type": "STRING",
    "required": false,
    "description": "취업기관",
    "example": ""
   },
   {
    "name": "PSIT_NM",
    "type": "STRING",
    "required": false,
    "description": "직위",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "YR",
    "description": "연도"
   },
   {
    "name": "PN",
    "description": "성명"
   },
   {
    "name": "RTR_DT",
    "description": "퇴직일"
   },
   {
    "name": "RTR_THEN_PSIT_NM",
    "description": "퇴직 시 직위"
   },
   {
    "name": "GETJOB_INST_NM",
    "description": "취업기관"
   },
   {
    "name": "GETJOB_DT",
    "description": "취업일"
   },
   {
    "name": "PSIT_NM",
    "description": "직위"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11506",
  "code": "VCONFSPCCONFLIST",
  "name": "특별위원회 회의록",
  "category": "의정활동별 공개",
  "org": "국회 특별위원회",
  "description": "특별위원회 회의록 정보를 제공합니다.",
  "params": [
   {
    "name": "ERACO",
    "type": "STRING",
    "required": true,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CMIT_CD",
    "type": "STRING",
    "required": false,
    "description": "위원회코드",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OMYCKJ0011621210030",
  "code": "njwcdwalactbvidal",
  "name": "행정입법 분석연구",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "국회사무처에서 행정입법(대통령령, 총리령, 부령 등)에 대해 분석ㆍ연구한 자료를 제공합니다.",
  "params": [
   {
    "name": "ARTICLE_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "ARTICLE_TITLE='제목 검색어'  (예시) ARTICLE_TITLE=법제실"
   },
   {
    "name": "CATEGORY_NM",
    "type": "STRING",
    "required": false,
    "description": "구분",
    "example": "CATEGORY_NM='행정입법'"
   }
  ],
  "fields": [
   {
    "name": "ARTICLE_TITLE",
    "description": "제목"
   },
   {
    "name": "WRITER_NM",
    "description": "작성자"
   },
   {
    "name": "CATEGORY_NM",
    "description": "구분"
   },
   {
    "name": "CREATE_DT",
    "description": "등록일"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11430",
  "code": "NANETPBLMLEGI",
  "name": "현안,외국에선",
  "category": "보고서ㆍ발간물",
  "org": "국회도서관",
  "description": "현안,외국에선의 정보를 제공합니다.",
  "params": [
   {
    "name": "PBLM_TTL",
    "type": "STRING",
    "required": false,
    "description": "발간물 제목",
    "example": "PBLM_TTL='발간물 제목 검색어'  (예시) PBLM_TTL=법의관"
   }
  ],
  "fields": [
   {
    "name": "PBLM_TTL",
    "description": "발간물 제목"
   },
   {
    "name": "WRT_DT",
    "description": "작성일"
   },
   {
    "name": "LINK_URL",
    "description": "링크URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11470",
  "code": "BILLSESSPROD",
  "name": "회기정보",
  "category": "주제별 공개>정책",
  "org": "국회사무처",
  "description": "회기정보를 제공합니다.",
  "params": [],
  "fields": [
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "SESS_BG_DT",
    "description": "회기시작일"
   },
   {
    "name": "SESS_ED_DT",
    "description": "회기종료일"
   }
  ]
 },
 {
  "infId": "OU8JBT0015343C14378",
  "code": "nkimylolanvseqagq",
  "name": "회의록 대별 위원회 목록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "회의록 대별 위원회 코드 정보를 제공합니다.",
  "params": [
   {
    "name": "TH",
    "type": "STRING",
    "required": false,
    "description": "대수",
    "example": ""
   },
   {
    "name": "CLASS_ID",
    "type": "STRING",
    "required": false,
    "description": "회의종류",
    "example": ""
   },
   {
    "name": "CMIT_NM",
    "type": "STRING",
    "required": false,
    "description": "위원회명",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "TH",
    "description": "대수"
   },
   {
    "name": "CLASS_ID",
    "description": "회의종류"
   },
   {
    "name": "CLASS_NM",
    "description": "회의종류명"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "CMIT_CD",
    "description": "위원회코드"
   },
   {
    "name": "SUB_CMIT_CD",
    "description": "소위원회코드"
   },
   {
    "name": "SUB_CMIT_NM",
    "description": "소위원회명"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11516",
  "code": "VCONFATTAPPENDIXLIST",
  "name": "회의록별 부록 정보",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "회의록별 부록 정보를 제공합니다.",
  "params": [
   {
    "name": "CONF_ID",
    "type": "STRING",
    "required": true,
    "description": "회의ID",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "FILE_KND",
    "description": "파일종류"
   },
   {
    "name": "FILE_CN",
    "description": "파일설명"
   },
   {
    "name": "DOWN_URL",
    "description": "다운URL"
   },
   {
    "name": "CONFER_NUM",
    "description": "회의번호"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11520",
  "code": "VCONFDETAIL",
  "name": "회의록별 상세정보",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "회의록별 상세정보를 제공합니다.",
  "params": [
   {
    "name": "CONF_ID",
    "type": "STRING",
    "required": true,
    "description": "회의ID",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "CONF_DT",
    "description": "회의일자"
   },
   {
    "name": "CONF_KND",
    "description": "회의종류"
   },
   {
    "name": "CMIT_NM",
    "description": "위원회명"
   },
   {
    "name": "SB_CMIT_NM",
    "description": "소위원회명"
   },
   {
    "name": "CONF_PLC",
    "description": "회의장소"
   },
   {
    "name": "BG_PTM",
    "description": "시작시간"
   },
   {
    "name": "ED_PTM",
    "description": "종료시간"
   },
   {
    "name": "CONF_PTM",
    "description": "회의시간"
   },
   {
    "name": "HR_HRG_YN",
    "description": "인사청문회여부"
   },
   {
    "name": "PBHRG_YN",
    "description": "공청회여부"
   },
   {
    "name": "HRG_YN",
    "description": "청문회여부"
   },
   {
    "name": "SITG_YN",
    "description": "연석회의여부"
   },
   {
    "name": "RMND_SPH_YN",
    "description": "대통령위임연설여부"
   },
   {
    "name": "RDJM_SPH_YN",
    "description": "대통령시정연설여부"
   },
   {
    "name": "FRNGUS_SPH_YN",
    "description": "외빈연설여부"
   },
   {
    "name": "DOWN_URL",
    "description": "다운로드 URL"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11524",
  "code": "VCONFBLLLIST",
  "name": "회의별 안건목록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "회의별 안건목록 정보를 제공합니다.",
  "params": [
   {
    "name": "CONF_ID",
    "type": "STRING",
    "required": true,
    "description": "회의ID",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "BLL_NO",
    "description": "안건 번호"
   },
   {
    "name": "BLL_NM",
    "description": "안건명"
   },
   {
    "name": "BLL_LV",
    "description": "안건 레벨"
   }
  ]
 },
 {
  "infId": "OOWY4R001216HX11525",
  "code": "VCONFBILLLIST",
  "name": "회의별 의안목록",
  "category": "의정활동별 공개",
  "org": "국회사무처",
  "description": "회의별 의안목록 정보를 제공합니다.",
  "params": [
   {
    "name": "CONF_ID",
    "type": "STRING",
    "required": false,
    "description": "회의ID",
    "example": ""
   },
   {
    "name": "BILL_ID",
    "type": "STRING",
    "required": false,
    "description": "의안 ID",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "CONF_ID",
    "description": "회의ID"
   },
   {
    "name": "ERACO",
    "description": "대수"
   },
   {
    "name": "SESS",
    "description": "회기"
   },
   {
    "name": "DGR",
    "description": "차수"
   },
   {
    "name": "BILL_ID",
    "description": "의안 ID"
   },
   {
    "name": "BILL_NM",
    "description": "의안명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 URL"
   }
  ]
 },
 {
  "infId": "O5K6OC001166I215604",
  "code": "negjnychalvyrcifv",
  "name": "NABO 결산 분석",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 결산분석시리즈는 결산 총괄분석 정보, 위원회별, 공공기관별 결산 분석에 대한 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OTSI7L0011705B12017",
  "code": "nlugechzaowgqlopk",
  "name": "NABO 경제 정책 및 동향 분석",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 경제 정책 및 동향 분석 입니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OZN379001174FW17905",
  "code": "ncnpwqimabagvdmky",
  "name": "NABO 경제재정수첩",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 경제재정수첩은 국내 주요한 경제통계, 재정통계, 위원회별 통계 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "O6MC3G0011698G17444",
  "code": "npmbwjybaffxwvbbk",
  "name": "NABO 경제전망",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 경제전망 입니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OB3OEN0011786012232",
  "code": "nsenmxrjatgxxndrm",
  "name": "NABO 경제ㆍ산업동향 이슈",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 경제ㆍ산업동향 & 이슈는 국내경제동향, 해외경제동향 및 시점별 이슈 분석 정보, 최신 산업별 이슈 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OLH92R0011733J15777",
  "code": "nmwywvbbajlawfrsk",
  "name": "NABO 대한민국 공공기관",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 대한민국 공공기관의 지정, 수입,지출, 재무, 인력, 인건비, 경영평가, 지방이전, 정부출자 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "O3YBRH0011715419177",
  "code": "nxrkedghaikxodlja",
  "name": "NABO 대한민국 재정",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 대한민국 재정은 재정, 수입, 지출, 재정수지, 국가채무, 재정제도, 공공기관, 상임위 소관 부처별 재정 현황 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "O0IS020011724J12768",
  "code": "naqdzohuagtisumcw",
  "name": "NABO 대한민국 지방재정",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 대한민국 지방재정은 지방재정의 의의, 지방재정 현황, 지방재정의 성립과 관리 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OFZZ1G001167FC10024",
  "code": "npsofwddayuhqhfgh",
  "name": "NABO 비용추계 및 재정전망",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 비용추계 및 재정전망 입니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OGM9FC001165FS12631",
  "code": "nxeytfqvawilyincp",
  "name": "NABO 예산 분석",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 예산안분석시리즈는 예산안 총평, 주요정책과제별, 위원회별, 공공기관, 성인지 예산에 대한 다양한 분석 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "O2QQLK001176HI14481",
  "code": "nsjmwljyauxvdodgh",
  "name": "NABO 재정동향 이슈",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 재정동향 & 이슈는 주요 재정지표, 주요 재정이슈,외국의 재정동향 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "ORMEIR001164VQ17801",
  "code": "nzjvrirbauqmffblj",
  "name": "NABO 재정사업 평가",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "국회예산정책처 재정사업 평가 입니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "O2U9RG001168QQ15766",
  "code": "ncsrgzrwabonoefxi",
  "name": "NABO 조세분석 및 연구",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 조세분석 및 연구 입니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OH01G5001175B914429",
  "code": "nfhoxrreafqmtsesg",
  "name": "NABO 조세수첩",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 조세수첩은 조세, 국세, 지방세, 조세특례 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "O13FRZ001177X318752",
  "code": "njnuvjckavvwaohhj",
  "name": "NABO 추계 세제 이슈",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO 추계&세제 이슈는 추계세제, 주요 정책현안 분석, 한눈에 보는 조세지표 등 다양한 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OB5IBW001180FQ10640",
  "code": "npbizvcmabezbhcez",
  "name": "NABO Focus",
  "category": "보고서ㆍ발간물>국회예산정책처",
  "org": "국회예산정책처",
  "description": "NABO Focus는 최신 국회예산정책처에서 수시로 재정/경제 이슈에 대한 분석 정보를 제공합니다.",
  "params": [
   {
    "name": "DEPARTMENT_NAME",
    "type": "STRING",
    "required": false,
    "description": "부서명",
    "example": "DEPARTMENT_NAME='부서명 검색어'  (예시) DEPARTMENT_NAME=한국사회책"
   },
   {
    "name": "SUBJECT",
    "type": "STRING",
    "required": false,
    "description": "보고서명",
    "example": "SUBJECT='보고서명 검색어'  (예시) SUBJECT=2003년도"
   }
  ],
  "fields": [
   {
    "name": "REG_DATE",
    "description": "발간일"
   },
   {
    "name": "DEPARTMENT_NAME",
    "description": "부서명"
   },
   {
    "name": "SUBJECT",
    "description": "보고서명"
   },
   {
    "name": "LINK_URL",
    "description": "링크 주소"
   }
  ]
 },
 {
  "infId": "OB1YJN001063U411224",
  "code": "nshnpsvaalefpwslj",
  "name": "NATV 뉴스_기타",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회방송국에서 제공하는 \"기타\" 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "COMP_MAIN_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "COMP_MAIN_TITLE='제목 검색어'  (예시) COMP_MAIN_TITLE=11월부터"
   },
   {
    "name": "COMP_CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "COMP_MAIN_TITLE",
    "description": "제목"
   },
   {
    "name": "REG_DATE",
    "description": "등록일자"
   },
   {
    "name": "COMP_CONTENT",
    "description": "내용"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기"
   }
  ]
 },
 {
  "infId": "OFPR4Q001057VP11437",
  "code": "nufjqmgtawuzxhila",
  "name": "NATV 뉴스_본회의",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회방송국에서 제공하는 \"본회의\" 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "COMP_MAIN_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "COMP_MAIN_TITLE='제목 검색어'  (예시) COMP_MAIN_TITLE=소급적용"
   },
   {
    "name": "COMP_CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "COMP_MAIN_TITLE",
    "description": "제목"
   },
   {
    "name": "REG_DATE",
    "description": "등록일자"
   },
   {
    "name": "COMP_CONTENT",
    "description": "내용"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기"
   }
  ]
 },
 {
  "infId": "ODNHIU0010588P19122",
  "code": "nuizrfvoaepvwrjtz",
  "name": "NATV 뉴스_위원회",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회방송국에서 제공하는 \"위원회\" 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "COMP_MAIN_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "COMP_MAIN_TITLE='제목 검색어'  (예시) COMP_MAIN_TITLE=대통령,"
   },
   {
    "name": "REG_DATE",
    "type": "STRING",
    "required": true,
    "description": "등록일자",
    "example": "REG_DATE='등록일자 검색어'  (예시) REG_DATE=2021-11-30"
   },
   {
    "name": "COMP_CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "COMP_MAIN_TITLE",
    "description": "제목"
   },
   {
    "name": "REG_DATE",
    "description": "등록일자"
   },
   {
    "name": "COMP_CONTENT",
    "description": "내용"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기"
   }
  ]
 },
 {
  "infId": "OK3DIS001059MR19626",
  "code": "ndkuweviadcqkbjdl",
  "name": "NATV 뉴스_의장단",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회방송국에서 제공하는 \"의장단\" 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "COMP_MAIN_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "COMP_MAIN_TITLE='제목 검색어'  (예시) COMP_MAIN_TITLE=박"
   },
   {
    "name": "COMP_CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "COMP_MAIN_TITLE",
    "description": "제목"
   },
   {
    "name": "REG_DATE",
    "description": "등록일자"
   },
   {
    "name": "COMP_CONTENT",
    "description": "내용"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기"
   }
  ]
 },
 {
  "infId": "OFOEZN001060N312362",
  "code": "nauvppbxargkmyovh",
  "name": "NATV 뉴스_인물",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회방송국에서 제공하는 \"인물\" 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "COMP_MAIN_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "COMP_MAIN_TITLE='제목 검색어'  (예시) COMP_MAIN_TITLE=국회방송"
   },
   {
    "name": "COMP_CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "COMP_MAIN_TITLE",
    "description": "제목"
   },
   {
    "name": "REG_DATE",
    "description": "등록일자"
   },
   {
    "name": "COMP_CONTENT",
    "description": "내용"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기"
   }
  ]
 },
 {
  "infId": "OZUY2X001061ON17910",
  "code": "nbzyjjyoamdqqjorw",
  "name": "NATV 뉴스_정당",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회방송국에서 제공하는 \"정당\" 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "COMP_MAIN_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "COMP_MAIN_TITLE='제목 검색어'  (예시) COMP_MAIN_TITLE=소급"
   },
   {
    "name": "REG_DATE",
    "type": "STRING",
    "required": true,
    "description": "등록일자",
    "example": "REG_DATE='등록일자 검색어'  (예시) REG_DATE=2021-12-01"
   },
   {
    "name": "COMP_CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "COMP_MAIN_TITLE",
    "description": "제목"
   },
   {
    "name": "REG_DATE",
    "description": "등록일자"
   },
   {
    "name": "COMP_CONTENT",
    "description": "내용"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기"
   }
  ]
 },
 {
  "infId": "OVRNQQ001062CO16787",
  "code": "nzdppcljavkxnylqs",
  "name": "NATV 뉴스_토론회/세미나",
  "category": "주제별 공개>언론·미디어·국회일정",
  "org": "국회사무처",
  "description": "국회방송국에서 제공하는 \"토론회/세미나\" 뉴스 정보를 제공합니다.",
  "params": [
   {
    "name": "COMP_MAIN_TITLE",
    "type": "STRING",
    "required": false,
    "description": "제목",
    "example": "COMP_MAIN_TITLE='제목 검색어'  (예시) COMP_MAIN_TITLE=벚꽃"
   },
   {
    "name": "REG_DATE",
    "type": "STRING",
    "required": false,
    "description": "등록일자",
    "example": "REG_DATE='등록일자 검색어'  (예시) REG_DATE=2021-11-30"
   },
   {
    "name": "COMP_CONTENT",
    "type": "STRING",
    "required": false,
    "description": "내용",
    "example": ""
   }
  ],
  "fields": [
   {
    "name": "COMP_MAIN_TITLE",
    "description": "제목"
   },
   {
    "name": "REG_DATE",
    "description": "등록일자"
   },
   {
    "name": "COMP_CONTENT",
    "description": "내용"
   },
   {
    "name": "LINK_URL",
    "description": "상세보기"
   }
  ]
 },
 {
  "infId": "OOBAOA001213RL17443",
  "code": null,
  "name": "OPEN API 전체 현황",
  "category": "보고서ㆍ발간물>국회사무처",
  "org": "국회사무처",
  "description": "OPEN API 전체현황",
  "params": [],
  "fields": []
 }
];
