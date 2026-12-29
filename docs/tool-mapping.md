# MCP 도구 매핑 가이드

> 도구별 인자와 동작, 응답 형식, 설계 원칙을 정리합니다.
> 기준: v1.1.0 (2026-12-29)
> 도구가 부르는 API 코드 전체는 [mcp-api.md](mcp-api.md)에 있습니다.

---

## 설계 원칙

### 1. 질문 단위로 묶는다

API를 하나씩 도구로 만들지 않고, 사용자가 묻는 대상(의원, 의안, 회의, 기관)에 맞춰 묶습니다.

```
"이해민 의원에 대해 알려줘"   → assembly_member(name="이해민", analyze=true)
"AI 관련 법안 현황은?"        → assembly_bill(keywords="AI,인공지능")
"이번 주 국회 일정은?"        → assembly_session(type="schedule", date_from="이번주")
```

### 2. Lite는 최소, Full은 심층

| 프로필 | 도구 수 | 대상 |
|---|---|---|
| Lite (기본) | 6개 | 일반 사용. 도구가 적어 모델이 고르기 쉽고 토큰을 덜 씁니다 |
| Full | 11개 (Lite 6 + 심층 5) | 의안·청원·연구자료를 깊이 볼 때 |

### 3. 도구를 늘리지 않고 인자를 늘린다

예를 들어 통계는 새 도구가 아니라 `assembly_bill(mode="stats")`입니다.

### 4. 인자를 보고 모드를 정한다

```
assembly_session(bill_id="2223695")         → 표결
assembly_session(meeting_type="본회의")     → 회의록
assembly_session(date_from="2026-12-29")    → 일정
```

### 5. 일부가 실패해도 나머지는 돌려준다

여러 API를 함께 부르는 도구는 실패한 부분을 응답에 표시하고 나머지를 돌려줍니다. 실패를 빈 결과로 숨기지 않습니다. 일부 조회가 실패해 결과를 확정할 수 없으면 `status`가 `INCOMPLETE`입니다. 실패한 항목은 `section_errors`나 해당 항목의 `error`에 나옵니다.

---

## 공통 동작

### 응답 형식

모든 도구가 같은 모양의 JSON을 돌려줍니다.

| 항목 | 뜻 |
|---|---|
| `status` | `OK`, `NOT_FOUND`, `LIMITED`, `INCOMPLETE` 또는 오류 코드 |
| `total` / `returned` | 전체 건수 / 이번에 받은 건수 |
| `notice` | 체험 모드이거나 일부만 받았을 때의 안내 |
| `hint` | 결과가 없거나 오류일 때 무엇을 바꾸면 되는지 |
| `next` | 이어서 쓸 만한 호출 예시 |
| `truncated` | 응답이 약 40,000자를 넘어 뺀 건수 |

오류 코드는 `AUTH_ERROR`, `MISSING_KEY`(입법센터·NABO 키 없음), `MISSING_PARAMETER`, `INVALID_PARAMETER`, `UNKNOWN_API`, `RATE_LIMITED`, `UPSTREAM_ERROR`, `REQUEST_TIMEOUT`, `NETWORK_ERROR`, `UNKNOWN`입니다. 오류 응답에는 예전 클라이언트를 위해 `code`도 같은 값으로 들어갑니다. 본문의 HTML 태그와 엔티티는 지워서 돌려줍니다.

### 체험 모드

사용할 열린국회정보 키가 없으면 API가 호출당 5건만 주고 페이지 이동을 무시합니다. 전체보다 적게 받은 응답은 `LIMITED`로 표시하고 `notice`에 안내를 붙입니다. 일정·회의록처럼 여러 건을 받아 서버에서 거르는 조회는 5건 안에서만 찾습니다. 따라서 `LIMITED`인데 결과가 비어 있어도 자료가 없다는 뜻이 아닙니다.

### 입력 정규화

| 항목 | 받는 표기 |
|---|---|
| 정당 | 민주당, 국힘, 조국당 |
| 위원회 | 법사위, 과방위, 국토위, 예결위 |
| 의원 이름 | "박주민 의원" → 박주민 |
| 의안번호 | "제2223695호" → 2223695 |
| 날짜 | 20261229, 2026.12.29, 2026년 12월 29일, 오늘, 내일, 이번주, 다음주, 이번달, 올해 |

---

## Lite 도구 (6개)

### 1. `assembly_member` — 국회의원

| 인자 | 동작 |
|---|---|
| `name`, `party`, `district`, `committee` | 현역 의원 검색. 1명이면 인적사항 상세 |
| `analyze=true` | 첫 번째로 일치한 의원의 발의법안, 최근 표결, 경력, 위원회 경력, SNS, 의정보고서, 발언영상, 청원. 실패한 항목은 `section_errors`에 표시 |
| `scope="history"` | 역대 의원 검색. `age`만 주면 그 대수의 선거·의장단·정당별 선거결과·재선·여성 의원 현황 |
| `mode="party_stats"` | 정당·교섭단체별 의석수 |
| `lang="en"` | 영문 의원 정보 (이름도 영문으로 검색) |

v0.7까지는 1명만 찾으면 분석까지 자동으로 실행했지만, 지금은 `analyze=true`일 때만 실행합니다.

### 2. `assembly_bill` — 의안

| 인자 | 동작 |
|---|---|
| `bill_name` 또는 `keyword`, `proposer`, `committee` | 의안 검색. `status`와 `bill_type`을 생략하면 의원 발의 법률안만 |
| `status` | `all`(기본), `pending` 계류, `processed` 처리, `recent` 최근 본회의 처리 |
| `bill_id` | 의안ID(PRC_…)나 의안번호로 상세, 제안자, 심사경과 |
| `bill_type` | `alternative` 위원회 대안·위원회안, `government` 정부 제출, `all` 의원·위원장·정부 모두 |
| `keywords="AI,인공지능"` | 여러 키워드 추적 (최대 5개). `include_history=true`면 심사이력 포함 |
| `mode="stats"` | 총괄·발의주체별·역대 통계. `stats_detail=true`면 위원회별·의안종류별·계류의안까지 |
| `lang="en"` + `status="recent"` | 영문 최신 처리 의안 |

`bill_type`을 주면 의안정보 통합 API(`ALLBILLV2`)로 찾습니다.

- `bill_name`(또는 `keyword`), `committee`, `age`, `page`, `page_size`로 거릅니다.
- `proposer`로는 거르지 못하며, 주면 `notice`로 알립니다. `status`도 적용되지 않습니다.
- 결과에 `의안종류`와 `소관위처리결과`가 함께 나옵니다.
- 1.0에서는 `bill_type="alternative"`가 법안명을 무시하고 관계없는 목록을 돌려주는 버그가 있었습니다. 1.1.0에서 고쳤습니다.

`bill_type` 없이 법안명으로 검색하면 의원 발의안만 찾으므로, `next`(결과가 없으면 `hint`)에 `bill_type="all"`로 다시 찾는 호출을 안내합니다. `proposer`를 함께 준 검색에는 나오지 않습니다.

제안이유·주요내용 본문은 API로 제공되지 않아 상세링크를 돌려줍니다.

### 3. `assembly_session` — 일정·회의록·표결

| 인자 | 동작 |
|---|---|
| `type="schedule"` | 일정. 기본은 오늘부터 2주, `date_from`~`date_to`는 최대 6개월. `keyword`, `committee`로 거름 |
| `type="meeting"` | 회의록. 회의 단위로 묶어 안건을 함께 표시 |
| `meeting_type` | 위원회(기본), 본회의, 소위원회, 국정감사, 인사청문회, 공청회, 예결위, 특별위, 국정조사, 시정연설, 인사청문, 토론회 |
| `conf_id` | 회의 1건의 상세, 의안·안건 목록, 부록 |
| `include_explanations=true` | 제안설명서 목록 포함 |
| `type="vote"` | 의안별 표결현황 목록. `keyword`로 의안명 검색. 날짜·위원회 조건은 적용되지 않음 |
| `type="vote"` + `bill_id` | 찬반 집계, 정당별 집계, 반대·기권·불참 의원 명단 |
| `type="vote"` + `vote_type` | 본회의 처리안건: 법률안, 예산안, 결산, 기타 |
| `lang="en"` | 영문 일정 (schedule만) |

회의록의 `date_from`은 회의일의 앞부분과 비교합니다. `2026`, `2026-12`, `2026-12-29`처럼 줍니다.

본회의·위원회 회의록은 다음과 같이 동작합니다.

- `date_from`과 `date_to`를 모두 일 단위로 주면 그 기간을 조회합니다. 14일까지는 날짜별로, 6개월까지는 월별로 나눠 조회합니다. 6개월을 넘으면 시작일이 속한 해만 조회하므로 기간을 나눠 부르세요.
- 날짜를 생략하면 올해입니다. 이전 대수를 `age`로 주면 그 대수가 시작한 해입니다.
- `age`를 생략하면 날짜가 속한 대수를 씁니다 (예: 2018년은 20대).
- 응답의 `period`와 `age`에 실제로 조회한 기간과 대수가 나옵니다.

소위원회·국정감사 등 그 밖의 회의록 목록은 `date_from`만 쓰고 `date_to`는 쓰지 않습니다.

### 4. `assembly_org` — 위원회·청원·입법예고·보도자료·입법센터

| 인자 | 동작 |
|---|---|
| `type="committee"` | 위원회 목록. `committee_name` + `include_members=true`면 위원 명단. `lang="en"` 영문 |
| `type="petition"` | 청원 목록 (`petition_status`: pending, processed, all). `petition_id`로 상세 |
| `type="legislation_notice"` | 진행 중인 국회 입법예고. `bill_name`이나 `keyword`로 검색 |
| `type="press"` | 보도자료. `lang="en"` 영문 |
| `type="lawmaking"` | 국민참여입법센터 (아래) |

#### `type="lawmaking"` (국민참여입법센터)

`LAWMKING_OC`가 필요합니다. `category`로 자료를 고릅니다.

| `category` | 인자 | 자료 |
|---|---|---|
| `legislation` (기본) | `keyword` (법령명) | 입법현황 |
| `legislation` | `lm_pln_yy`, `srch_txt`, `search_knd` 중 하나 이상 | 입법계획 |
| `legislation` | `diff="0"` 진행 중, `"1"` 종료 | 입법예고 |
| `admin` | `keyword`, `closing` (N 진행, Y 종료) | 행정예고 |
| `interpretation` | `keyword`, `prd_fr_day`, `prd_to_day`, `ls_cpt_org` | 법령해석례 |
| `opinion` | `sc_text_type` (caseNm, caseNo, reqOrgNm), `sc_text` | 의견제시사례 |

`plan`이나 `notice`라는 `category` 값은 없습니다. 상세는 `detail_seq`로 조회하며, `legislation`에서는 `keyword`를 함께 주면 입법계획, `diff`를 함께 주면 입법예고, 둘 다 없으면 입법현황의 상세입니다.

국회 API와의 관계:

| 국민참여입법센터 | 열린국회정보 | 차이 |
|---|---|---|
| 입법예고 | 진행중 입법예고 (`type="legislation_notice"`) | 앞의 것은 정부 입법예고, 뒤의 것은 국회에 제출된 법률안의 입법예고 |
| 행정예고, 법령해석례, 의견제시사례 | 없음 | 입법센터에만 있음 |

### 5. `discover_apis` — API 탐색

내장 카탈로그(281개)에서 찾으므로 인증키와 네트워크가 필요 없습니다.

| 인자 | 동작 |
|---|---|
| `keyword`, `category` | API 검색. `api_code`와 필수·선택 인자를 돌려줌 |
| `api_code` | API 1개의 인자와 출력 필드 |

`total`은 카탈로그 전체 수(281), `matched`가 검색에 맞은 수입니다.

### 6. `query_assembly` — API 직접 호출

| 인자 | 동작 |
|---|---|
| `api_code` | 호출할 API. 목록 번호(INF_ID)를 넣어도 코드로 바꿔 호출 |
| `params` | API 인자 (예: `{"AGE": "22"}`) |
| `page`, `page_size` | 페이지 |

필수 인자가 빠지면 API를 부르기 전에 `MISSING_PARAMETER`와 함께 인자의 이름, 설명, 예시를 돌려줍니다.

---

## Full 전용 도구 (5개)

### 7. `bill_detail` — 의안 1건 심층

`bill_id`(필수)에 의안ID나 의안번호를 줍니다. `fields`를 생략하면 전부 조회합니다.

| `fields` | 내용 |
|---|---|
| `detail` | 기본정보, 상세링크 |
| `lifecycle` | 소관위 → 법사위 → 본회의 → 정부이송 → 공포. 예전 이름 `review`, `history`도 같은 뜻으로 받음 |
| `proposers` | 제안자 명단 |
| `meetings` | 소관위·법사위 회의 |
| `minutes` | 의안별 회의록 |
| `vote` | 본회의 표결 집계 |
| `budget` | 예결산 심사·예비심사 |

### 8. `committee_detail` — 위원회 심층

| 인자 | 동작 |
|---|---|
| `committee_name` | 위원회 현황과 개정대상 법률 (생략하면 전체 목록) |
| `include_members` | 위원 명단. `committee_name`을 주면 기본으로 포함하며, `false`면 뺌 |
| `include_resources=true` | 위원회 자료실 포함 |

Lite에서는 `assembly_org(committee_name="…", include_members=true)`로 위원 명단을 조회합니다.

### 9. `petition_detail` — 청원 심층

| 인자 | 동작 |
|---|---|
| `status`, `keyword` | 청원 목록·검색 (`pending` 기본, `processed`, `all`) |
| `petition_id` | 청원ID나 청원번호로 상세와 소개의원 |
| `mode="stats"` | 위원회별 접수·처리 통계 |

### 10. `research_data` — 연구자료

`keyword`(필수)로 제목을 검색합니다.

| `source` | 기관 |
|---|---|
| `library` | 국회도서관 |
| `research` | 국회입법조사처 |
| `budget` | 국회예산정책처 |
| `publications` | 국회 발간물 |
| `future` | 국회미래연구원 |
| `all` (기본) | 위 전부. 예전 이름 `all_integrated`도 받음 |

### 11. `get_nabo` — 국회예산정책처

`NABO_API_KEY`가 필요합니다.

| 인자 | 동작 |
|---|---|
| `type` | `report` 보고서, `periodical` 정기간행물, `recruitments` 채용정보 |
| `keyword` | 검색어 |
| `sc_sort`, `sc_order` | 정렬 기준(`pubDt`, `subj`)과 방향(`asc`, `desc`) |

---

## API 커버리지

| 출처 | API 수 | 접근 |
|---|---|---|
| 열린국회정보 | 281개 (호출 코드가 확인된 것 276개) | 전용 도구 + `query_assembly` |
| 국민참여입법센터 | 8개 | `assembly_org type="lawmaking"` |
| 국회예산정책처 | 3개 | `get_nabo` |

카탈로그에 호출 코드가 없는 항목은 5개입니다.

| API | 대신 쓸 것 |
|---|---|
| OPEN API 전체 현황 | `OPENSRVAPI`로 호출 가능. `discover_apis`가 같은 정보를 제공 |
| 의안정보 통합 API | `ALLBILL`로 호출 가능. `assembly_bill(bill_id=…)`가 사용. `bill_type` 검색은 `ALLBILLV2`를 사용 |
| 의안 접수목록 | `BILLRCP`로 호출 가능 |
| 법률안 제안이유 및 주요내용 | 없음. 의안 상세링크에서 확인 |
| 의원연맹별 보조금 예산 | 없음 |

카탈로그는 `npx tsx scripts/build-catalog.ts`로 갱신합니다. 2026년 4월에 코드를 처음 찾은 과정은 [discovered-codes.md](discovered-codes.md)에 있습니다.

---

## 버전별 도구 수

| 항목 | v0.4 | v0.5 | v0.6 | v0.7 | v1.0 |
|---|---|---|---|---|---|
| Lite | 6 | 6 | 6 | 6 | 6 |
| Full | 10 | 10 | 10 | 11 (`get_nabo` 추가) | 11 |
| 추가된 출처 | - | - | 국민참여입법센터 | 국회예산정책처 | - |

v0.3 이하의 도구 이름과 지금 도구의 대조표는 [MIGRATION.md](../MIGRATION.md)에 있습니다.
