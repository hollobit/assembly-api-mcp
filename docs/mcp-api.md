# MCP 도구가 쓰는 국회 API 코드

> 기준: v1.1.18 (2026-12-30)
> API명과 필수 인자는 서버에 내장된 카탈로그(`src/api/catalog.generated.ts`)의 값입니다.
> 도구의 인자와 동작은 [tool-mapping.md](tool-mapping.md)를 참조하세요.

서버가 접근하는 API는 세 곳입니다.

| 출처 | API 수 | 접근 방법 | 인증키 |
|---|---|---|---|
| 열린국회정보 (open.assembly.go.kr) | 공식 목록 281개 (호출 코드가 확인된 것 276개) + 보충 2개(`ALLBILLV2`, `BPMBILLSUMMARY`) | 전용 도구 또는 `query_assembly` | `ASSEMBLY_API_KEY` (선택. 없으면 호출당 5건. HTTP 서버는 접속자가 키를 보내지 않으면 서버의 키를 쓰며, `SHARE_SERVER_KEY=false`로 끌 수 있음) |
| 국민참여입법센터 (lawmaking.go.kr) | 8개 | `assembly_org type="lawmaking"` | `LAWMKING_OC` (필수) |
| 국회예산정책처 (nabo.go.kr) | 3개 | `get_nabo` | `NABO_API_KEY` (필수) |

아래 표는 전용 도구가 부르는 코드입니다. 표에 없는 API는 `discover_apis`로 찾아 `query_assembly`로 부릅니다. 필수 인자는 API 기준이며, 전용 도구를 쓸 때는 도구가 알아서 채웁니다. `AGE`와 `ERACO`는 대수(예: `22`, `제22대`)입니다.

---

## Lite 도구 (6개)

### 1. assembly_member

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `nwvrqwxyaytdsfvhu` | 국회의원 인적사항 | - | 의원 검색, 인적사항 (기본) |
| `nzmimeepazxkubdpn` | 국회의원 발의법률안 | `AGE` | analyze=true: 발의법안 |
| `ncocpgfiaoituanbr` | 의안별 표결현황 | `AGE` | analyze=true: 최근 표결 안건 목록 |
| `nojepdqqaweusdfbi` | 국회의원 본회의 표결정보 | `BILL_ID`, `AGE` | analyze=true: 안건별 본인 표결 |
| `nexgtxtmaamffofof` | 국회의원 의원이력 | - | analyze=true: 경력 |
| `nyzrglyvagmrypezq` | 국회의원 위원회 경력 | - | analyze=true: 위원회 경력 |
| `negnlnyvatsjwocar` | 국회의원 SNS정보 | - | analyze=true: SNS |
| `nmfcjtvmajsbhhckf` | 국회의원 의정보고서 | - | analyze=true: 의정보고서 |
| `npeslxqbanwkimebr` | 국회의원 영상회의록(발언영상) | `CT1`, `TAKING_DATE` | analyze=true: 발언영상 |
| `NAMEMBERLEGIPTT` | 국회의원 청원현황 | `NAAS_CD` | analyze=true: 소개한 청원 |
| `ALLNAMEMBER` | 국회의원 정보 통합 API | - | scope="history": 역대 의원 |
| `nokivirranikoinnk` | 역대 국회 선거일, 의원정수, 임기정보 | - | scope="history" + age: 선거·정수·임기 |
| `nubbgpxmawmzkclkc` | 역대 국회의장단 정보 | - | scope="history" + age: 의장단 |
| `nedjqrnlavrvcycue` | 역대 정당별 국회의원 선거결과 | - | scope="history" + age: 정당별 선거결과 |
| `ngdeoqgoablceakpp` | 역대 국회의원 재선 현황 | - | scope="history" + age: 재선 현황 |
| `nmkjkjpwaxfhwdnjl` | 역대 여성 국회의원 현황 | - | scope="history" + age: 여성 의원 현황 |
| `nepjpxkkabqiqpbvk` | 정당 및 교섭단체 의석수 현황 | - | mode="party_stats" |
| `ENNAMEMBER` | (영문)국회의원 정보 | - | lang="en" |

### 2. assembly_bill

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `nzmimeepazxkubdpn` | 국회의원 발의법률안 | `AGE` | 검색 (기본), keywords 추적 |
| `nwbqublzajtcqpdae` | 법률안 심사 및 처리(계류의안) | - | status="pending" |
| `ndiwuqmpambgvnfsj` | 위원회 계류법률안 | `CURR_COMMITTEE` | status="pending" + committee |
| `nzpltgfqabtcpsmai` | 법률안 심사 및 처리(처리의안) | `AGE` | status="processed" |
| `nxjuyqnxadtotdrbw` | 법률안 심사 및 처리(최근 본회의처리 의안) | `AGE` | status="recent" |
| `ENBCONFBILL` | (영문)최신 처리 의안 | - | status="recent" + lang="en" |
| `ALLBILLV2` | 의안정보 통합 API | - (도구가 `ERACO`를 보냄) | bill_type: 위원회 대안, 정부 제출, 전체 검색 |
| `ALLBILL` | 의안정보 통합 API | `BILL_NO` | bill_id (의안번호): 상세·심사경과 |
| `BILLINFODETAIL` | 의안 상세정보 | `BILL_ID` | bill_id (의안ID): 상세·심사경과 |
| `BILLINFOPPSR` | 의안 제안자정보 | `BILL_ID` | bill_id: 제안자 명단 |
| `ALLBILL` | 의안정보 통합 API | `BILL_NO` | keywords + include_history: 처리 경과 (bill_type을 주면 검색 결과에서 바로 읽음) |
| `BILLJUDGECONF` | 의안 위원회심사 회의정보 조회 | `BILL_ID` | keywords + include_history: 위원회 회의 |
| `VCONFBILLCONFLIST` | 의안별 회의록 목록 | `BILL_ID` | keywords + include_history: 의안별 회의록 |
| `BILLCNTMAIN` | 처리 의안통계(총괄) | `ERACO` | mode="stats": 총괄 |
| `BILLCNTPRPSR` | 처리 의안통계(발의주체별 법률안) | `ERACO` | mode="stats": 발의주체별 |
| `nzivskufaliivfhpb` | 역대 의안 통계 | `ERACO`("20대 국회" 형식) | mode="stats": 요청한 대수의 역대 통계 행 (임기가 끝난 대수만) |
| `BILLCNTCMIT` | 처리 의안통계(위원회별) | `ERACO` | stats_detail=true: 위원회별 |
| `BILLCNTLAWDIV` | 처리 의안통계(의안종류별ㆍ위원회별) | `ERACO` | stats_detail=true: 의안종류별 |
| `BILLCNTLAWCMIT` | 처리 의안통계(위원회별 법률안) | `ERACO` | stats_detail=true: 위원회별 법률안 |
| `BILLCNTRSVT` | 계류의안 통계 | - (대수를 받지 않음) | stats_detail=true: 위원회별 계류 표 (현재 대수를 조회할 때만) |

`ALLBILLV2`는 내장 카탈로그에 없는 코드입니다. 도구는 `ERACO`(제22대), `BILL_NM`(의안명), `JRCMIT_NM`(소관위원회), `PPSR_KND`(위원장, 정부)로 거릅니다. 1.0에서 `bill_type="alternative"`가 쓰던 `nxtkyptyaolzcbfwl`은 의안명 조건이 전달되지 않아 1.1.0에서 바꿨습니다.

제안이유와 주요내용 본문은 열린국회정보가 API로 제공하지 않습니다. 응답의 상세링크(의안정보시스템)에서 확인합니다.

### 3. assembly_session

일정:

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `ALLSCHEDULE` | 국회일정 통합 API | - | type="schedule" |
| `ENSCHEDULENOTICE` | (영문)국회일정 | - | type="schedule" + lang="en" |

회의록 (`type="meeting"`, `meeting_type`으로 선택):

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `nzbyfwhwaoanttzje` | 본회의 회의록 | `DAE_NUM`, `CONF_DATE` | 본회의 |
| `ncwgseseafwbuheph` | 위원회 회의록 | `DAE_NUM`, `CONF_DATE` | 위원회 (기본) |
| `VCONFSUBCCONFLIST` | 소위원회 회의록 (일부 회의만 실림. 날짜를 주면 위원회 회의 목록과 합쳐 조회) | - | 소위원회 |
| `VCONFAPIGCONFLIST` | 국정감사 회의록 | `ERACO` | 국정감사 |
| `AUDITREPORTRESULT` | 국정감사 결과보고서 | - | 국정감사: 결과보고서 |
| `VCONFCFRMCONFLIST` | 인사청문회 회의록 | `ERACO` | 인사청문회 (회의록) |
| `nrvsawtaauyihadij` | 인사청문회 | - | 인사청문 (후보자·처리현황) |
| `VCONFPHCONFLIST` | 공청회 회의록 | `ERACO` | 공청회 |
| `VCONFBUDGETCONFLIST` | 예결산특별위원회 회의록 | `ERACO` | 예결위 |
| `VCONFSPCCONFLIST` | 특별위원회 회의록 | `ERACO` | 특별위 |
| `VCONFPIPCONFLIST` | 국정조사 회의록 | `ERACO` | 국정조사 |
| `INVESTREPORTRESULT` | 국정조사 결과보고서 | - | 국정조사: 결과보고서 |
| `VCONFSNACONFLIST` | 대통령시정연설 포함 회의록 | `ERACO` | 시정연설 |
| `nyioaasianxlkcqxs` | 지역현안 입법지원 토론회 개최 내역 | - | 토론회 |
| `VCONFDETAIL` | 회의록별 상세정보 | `CONF_ID` | conf_id: 회의 상세 |
| `VCONFBILLLIST` | 회의별 의안목록 | - | conf_id: 의안 목록 |
| `VCONFBLLLIST` | 회의별 안건목록 | `CONF_ID` | conf_id: 안건 목록 |
| `VCONFATTAPPENDIXLIST` | 회의록별 부록 정보 | `CONF_ID` | conf_id: 부록 |
| `VCONFATTEXPLANLIST` | 제안설명서 목록 | - | include_explanations=true: 이 쪽 회의(CONF_ID)의 제안설명서. 회의 목록(본회의·위원회·소위원회 포함)과 회의 상세 모두 |

표결 (`type="vote"`):

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `ncocpgfiaoituanbr` | 의안별 표결현황 | `AGE` | 의안별 표결현황 목록 (기본), bill_id의 찬반 집계 |
| `nojepdqqaweusdfbi` | 국회의원 본회의 표결정보 | `BILL_ID`, `AGE` | bill_id: 의원별 찬성·반대·기권·불참 |
| `nwbpacrgavhjryiph` | 본회의 처리안건_법률안 | `AGE` | vote_type="법률안" |
| `nzgjnvnraowulzqwl` | 본회의 처리안건_예산안 | `AGE` | vote_type="예산안" |
| `nkalemivaqmoibxro` | 본회의 처리안건_결산 | `AGE` | vote_type="결산" |
| `nbslryaradshbpbpm` | 본회의 처리안건_기타 | `AGE` | vote_type="기타" |

본회의 처리안건 4종은 안건의 처리 결과 목록이고, 의원별 표결은 들어 있지 않습니다.

### 4. assembly_org

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `nxrvzonlafugpqjuh` | 위원회 현황 정보 | - | type="committee" |
| `nktulghcadyhmiqxi` | 위원회 위원 명단 | - | committee_name + include_members=true: 위원 명단 |
| `ENCMITINFO` | (영문)위원회 정보 | - | type="committee" + lang="en" |
| `nvqbafvaajdiqhehi` | 청원 계류현황 | - | type="petition" (계류, 기본) |
| `ncryefyuaflxnqbqo` | 청원 처리현황 | `AGE` | petition_status="processed" |
| `PTTRCP` | 청원 접수목록 | `ERACO` | petition_status="all" |
| `PTTINFODETAIL` | 청원 상세정보 | `PTT_ID` | petition_id: 상세 |
| `PTTINFOPPSR` | 청원 소개의원 정보 | `PTT_ID` | petition_id: 소개의원 |
| `nknalejkafmvgzmpt` | 진행중 입법예고 | - | type="legislation_notice" (진행 중) |
| `ninnagrlaelvtzfnt` | 보도자료 | - | type="press" |
| `ENPRESS` | (영문)국회 소식 및 보도자료 | - | type="press" + lang="en" |

국민참여입법센터 (`type="lawmaking"`, `LAWMKING_OC` 필요):

| 경로 | 자료 | 쓰는 경우 |
|---|---|---|
| `govLmSts` | 입법현황 | category="legislation" (기본). `keyword`는 법령명 |
| `lmPln` | 입법계획 | category="legislation" + `lm_pln_yy`, `srch_txt`, `search_knd` 중 하나 |
| `ogLmPp` | 입법예고 | category="legislation" + `diff` ("0" 진행 중, "1" 종료) |
| `ptcpAdmPp` | 행정예고 | category="admin" |
| `lsItptEmp` | 법령해석례 | category="interpretation" |
| `loLsExample` | 의견제시사례 | category="opinion" |

### 5. discover_apis

API를 호출하지 않고 내장 카탈로그에서 찾습니다. 카탈로그는 `OPENSRVAPI`(OPEN API 전체 현황, 281건)와 API별 명세로 만듭니다.

### 6. query_assembly

`api_code`로 받은 API를 그대로 부릅니다. 카탈로그에서 필수 인자를 먼저 확인하므로, 빠진 인자가 있으면 호출하지 않고 `MISSING_PARAMETER`와 인자 목록을 돌려줍니다.

---

## Full 전용 도구 (5개)

### 7. bill_detail

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `ALLBILL` | 의안정보 통합 API | `BILL_NO` | detail, lifecycle (의안번호) |
| `BILLINFODETAIL` | 의안 상세정보 | `BILL_ID` | detail, lifecycle (의안ID) |
| `BILLINFOPPSR` | 의안 제안자정보 | `BILL_ID` | proposers |
| `BILLJUDGECONF` | 의안 위원회심사 회의정보 조회 | `BILL_ID` | meetings: 소관위 |
| `BILLLWJUDGECONF` | 의안 법사위 회의정보 조회 | `BILL_ID` | meetings: 법사위 |
| `VCONFBILLCONFLIST` | 의안별 회의록 목록 | `BILL_ID` | minutes |
| `ncocpgfiaoituanbr` | 의안별 표결현황 | `AGE` | vote |
| `BUDGETJUDGE` | 예결산 심사정보 | - | budget: 심사 |
| `BUDGETADJUDGE` | 예결산 예비심사 정보 조회 | `BILL_ID` | budget: 예비심사 |

### 8. committee_detail

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `nxrvzonlafugpqjuh` | 위원회 현황 정보 | - | 위원회 현황 |
| `nktulghcadyhmiqxi` | 위원회 위원 명단 | - | 위원 명단 |
| `CLAWSTATE` | 위원회별 개정대상 법률 현황 | - | 개정대상 법률 |
| `nbiwfpqbaipwgkhfr` | 위원회 자료실 | - | include_resources=true: 자료실 |

`committee_name`을 주면 위원 명단이 기본으로 포함됩니다. Lite에서는 `assembly_org(committee_name="…", include_members=true)`를 씁니다.

### 9. petition_detail

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `nvqbafvaajdiqhehi` | 청원 계류현황 | - | status="pending" (기본) |
| `ncryefyuaflxnqbqo` | 청원 처리현황 | `AGE` | status="processed" |
| `PTTRCP` | 청원 접수목록 | `ERACO` | status="all" |
| `PTTINFODETAIL` | 청원 상세정보 | `PTT_ID` | petition_id: 상세 |
| `PTTINFOPPSR` | 청원 소개의원 정보 | `PTT_ID` | petition_id: 소개의원 |
| `PTTCNTMAIN` | 청원 통계 | `ERACO` | mode="stats" |

### 10. research_data

| API 코드 | API명 | 필수 인자 | 쓰는 경우 |
|---|---|---|---|
| `ALLNANETPBLM` | 국회도서관 제공 자료 통합 API | - | source="library" (국회도서관) |
| `ALLNARSPBLM` | 국회입법조사처 제공 자료 통합 API | - | source="research" (국회입법조사처) |
| `ALLNABOPBLM` | 국회예산정책처 제공 자료 통합 API | - | source="budget" (국회예산정책처) |
| `ALLNASPBLM` | 국회발간물 통합 API | - | source="publications" (국회 발간물) |
| `ALLNAFIPBLM` | 국회미래연구원 제공 자료 통합 API | - | source="future" (국회미래연구원) |

`source`를 생략하면 다섯 곳을 모두 검색합니다. 이어 받을 때는 응답의 `next_args`를 그대로 넘깁니다. 기관마다 남은 양이 달라 위치를 `cursor`(`library:6/6,budget:37/486` = 기관:받은 건수/전체)에 따로 싣습니다(v1.1.16). 응답이 길어 줄면 `TRUNCATED`이고 `cursor`는 실제로 실린 행의 다음을 가리킵니다. `page`·`page_size`로 직접 넘겨도 되지만, 줄어든 응답에서 `page`만 올리면 행을 건너뜁니다. `total`은 기관별 총수의 합이며 어느 응답에서든 같습니다. `cursor`는 그것을 받은 검색에서만 쓸 수 있습니다(v1.1.17): 끝의 `;q=…`는 검색어의 지문이고, 다른 검색어에 넘기거나 그 사이 자료 수가 바뀌면 `INVALID_PARAMETER`로 거절하니 `cursor`를 빼고 처음부터 다시 받으세요.

### 11. get_nabo

열린국회정보가 아니라 국회예산정책처(nabo.go.kr) API를 씁니다. `type`은 `report`(보고서), `periodical`(정기간행물), `recruitments`(채용정보)입니다.

---

## 직접 부를 때 자주 헷갈리는 코드

| 코드 | 실제 API | 주의 |
|---|---|---|
| `nwbpacrgavhjryiph` | 본회의 처리안건_법률안 | 의원별 표결정보가 아닙니다 |
| `ncocpgfiaoituanbr` | 의안별 표결현황 | 찬반 집계입니다. 의원 이름은 없습니다 |
| `nojepdqqaweusdfbi` | 국회의원 본회의 표결정보 | `AGE`와 `BILL_ID`가 모두 필요합니다 |
| `nohgwtzsamojdozky` | 종료된 입법예고 | 전용 도구가 없어 `query_assembly`로 부릅니다 |

`OZN379001174FW17905`처럼 생긴 값은 API 코드가 아니라 포털의 목록 번호(INF_ID)입니다. `query_assembly`는 INF_ID를 받으면 카탈로그에서 실제 코드를 찾아 부릅니다.
