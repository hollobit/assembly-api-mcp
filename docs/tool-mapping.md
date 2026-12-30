# MCP 도구 매핑 가이드

> 도구별 인자와 동작, 응답 형식, 설계 원칙을 정리합니다.
> 기준: v1.1.18 (2026-12-30)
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

응답이 약 40,000자를 넘으면 목록을 줄이고 `truncated`에 뺀 건수를 남깁니다. 무엇이든 뺀 응답은 `status`가 `TRUNCATED`입니다(v1.1.15, 전에는 `items`가 아닌 목록이 줄면 `OK`였습니다). 쪽을 넘기는 목록은 길이 제한에 맞는 만큼 남기며(절반씩 자르지 않습니다), 쪽 목록이 여럿인 응답(연구자료의 기관별 목록, 회의 상세의 의안·안건·부록)은 모두 같은 건수까지만 남깁니다. 쪽을 넘기는 목록을 줄였으면 `next`가 `다음 페이지: page_size=25, page=2`처럼 남은 건수에 맞는 위치를 알려 줍니다. 다음 위치는 늘 이 응답에 남은 마지막 행의 바로 다음입니다. 나누어떨어지는 위치가 되도록 남기는 건수를 조금 더 줄이는 일이 있습니다(v1.1.14, 전의 `같은 범위 다시 받기`는 없어졌습니다). `next_args`에도 같은 위치가 실립니다.

`page`와 `page_size`는 1 이상의 정수만 받습니다. `query_assembly`의 `params`에 넣은 `pIndex`·`pSize`도 같은 규칙으로 `page`·`page_size`에 합쳐집니다.

일부만 조회하거나 담은 항목이 있으면 `coverage`에 항목별 `{ total, returned }`를 싣고 `status`가 `TRUNCATED`가 됩니다. 쪽으로 나눠 주는 목록의 마지막 쪽(`from`이 있고 `remaining`이 0)은 일부로 치지 않습니다(v1.1.17). 추적 모드의 `coverage.histories`에는 처리 경과를 조회하지 않은 의안번호(`not_loaded`)가, `bill_detail`에는 `page_size`에서 끊은 `proposers`·`meetings.committee_meetings`·`meetings.law_committee_meetings`·`minutes`가 실립니다.

회의 목록 응답의 `collection`은 그 응답의 수집 결과를 어떻게 얻었는지 알려 줍니다(v1.1.17): `cache`(`miss`=새로 받음, `hit`=보관 시간 안, `stale`=보관 시간이 지난 결과를 주고 뒤에서 새로 받는 중), `collected_at`(받은 시각), `upstream_requests`, `agenda_rows`. 보관 시간은 최근 기간 2분·끝난 지 90일 넘은 기간 6시간이고, 지난 결과는 각각 1시간·24시간까지만 씁니다.

쪽을 넘기는 동안에는 한 시점의 목록만 씁니다(v1.1.18). 다음 쪽의 인자(`next_page_args`·`next_args`)에 `snapshot`(그 목록의 수집 시각)이 실리고, 그 값이 오면 뒤에서 목록이 새로 수집됐어도 받던 목록을 줍니다(쓰는 동안 30분씩 붙들어 둡니다). 그 목록이 더 없으면 `INVALID_PARAMETER`이니 `snapshot`과 `page`를 빼고 1쪽부터 다시 받으세요. `page`만 바꿔 직접 요청하면 이 보호가 없습니다. 다음 기간(`next_period_args`)은 다른 목록이라 `snapshot`이 없습니다. 소위원회는 안건에서 모은 쪽만 고정됩니다.

여러 API를 함께 부르는 도구는 실패한 부분을 응답에 표시하고 나머지를 돌려줍니다. 실패를 빈 결과로 숨기지 않습니다. 일부 조회가 실패해 결과를 확정할 수 없으면 `status`가 `INCOMPLETE`입니다. 실패한 항목은 `section_errors`나 해당 항목의 `error`에 나옵니다.

---

## 공통 동작

### 응답 형식

모든 도구가 같은 모양의 JSON을 돌려줍니다.

| 항목 | 뜻 |
|---|---|
| `status` | `OK`, `NOT_FOUND`, `LIMITED`, `TRUNCATED`, `INCOMPLETE` 또는 오류 코드 |
| `total` / `returned` | 전체 건수 / 이번에 받은 건수 |
| `notice` | 체험 모드이거나 일부만 받았을 때의 안내 |
| `hint` | 결과가 없거나 오류일 때 무엇을 바꾸면 되는지 |
| `next` | 이어서 쓸 만한 호출 예시 |
| `truncated` | 응답이 약 40,000자를 넘어 뺀 건수 |

오류 코드는 `AUTH_ERROR`, `MISSING_KEY`(입법센터·NABO 키 없음), `MISSING_PARAMETER`, `INVALID_PARAMETER`, `UNKNOWN_API`, `RATE_LIMITED`, `UPSTREAM_ERROR`, `REQUEST_TIMEOUT`, `NETWORK_ERROR`, `UNKNOWN`입니다. 오류 응답에는 예전 클라이언트를 위해 `code`도 같은 값으로 들어갑니다. 본문의 HTML 태그와 엔티티는 지워서 돌려줍니다.

### 체험 모드

사용할 열린국회정보 키가 없으면 API가 호출당 5건만 주고 페이지 이동을 무시합니다. 서버는 그 5건 안에서 요청한 쪽을 잘라 주므로(`page_size=2`면 1쪽 2건, 2쪽 다음 2건, 3쪽 1건) 같은 행이 되풀이되지 않고, 5건을 벗어난 쪽은 빈 목록과 더 넘기지 말라는 `hint`로 답합니다. 전체보다 적게 받은 응답은 `LIMITED`로 표시하고 `notice`에 안내를 붙입니다. 일정·회의록처럼 여러 건을 받아 서버에서 거르는 조회는 5건 안에서만 찾습니다. 따라서 `LIMITED`인데 결과가 비어 있어도 자료가 없다는 뜻이 아닙니다.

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
| `bill_id` | 의안ID(PRC_…)나 의안번호로 상세, 제안자, 심사경과, 조회시각. `include_summary=true`면 제안이유 및 주요내용까지 |
| `bill_type` | `alternative` 위원회 대안·위원회안, `government` 정부 제출, `all` 의원·위원장·정부 모두 |
| `keywords="AI,인공지능"` | 여러 키워드 추적 (최대 5개). `page_size`는 키워드별 건수(기본 10). `bill_type`을 함께 줄 수 있음. `include_history=true`면 상위 5건의 처리 경과·소관위 회의·회의록 포함 |
| `mode="stats"` | 총괄·발의주체별 통계(임기가 끝난 대수는 역대 통계 행도). `stats_detail=true`면 위원회별·의안종류별까지, 현재 대수면 위원회별 계류 표(`pending_stats`, 범위·출처·조회시각 포함)도. 지난 대수에서는 `pending_stats: null`과 사유. 계류·역대 표의 조회가 실패하면 그 항목에 `error`를 싣고 `INCOMPLETE` |
| `lang="en"` + `status="recent"` | 영문 최신 처리 의안. 영문 의안명(`bill_name`)으로만 거르고 대수를 구분하지 않음. 행에는 `본회의의결일`이 있고 가결·부결은 제공되지 않아 `처리상태`는 "결과 미제공" |

`bill_type`을 주면 의안정보 통합 API(`ALLBILLV2`)로 찾습니다.

- `bill_name`(또는 `keyword`), `committee`, `age`, `page`, `page_size`로 거릅니다.
- 계류 의안(`status="pending"`)은 현재 대수만 조회할 수 있습니다. 다른 대수의 `age`를 함께 주면 `INVALID_PARAMETER`입니다(계류 의안 API가 대수를 무시하고 현재 대수 의안을 주기 때문입니다).
- `strict=true`면 적용할 수 없는 조건(`ignored_filters`에 실리는 것)이 있을 때 조회하지 않고 `INVALID_PARAMETER`로 거절합니다. 건수를 자동 집계할 때 씁니다.
- 모드마다 반영하는 조건이 다릅니다. 나머지를 주면 기본은 `ignored_filters`와 `notice`로 알리고, `strict=true`면 거절합니다. `page_size`와 기본값과 같은 값(`status="all"`, `page=1`)은 따지지 않습니다.

  | 모드 | 반영하는 조건 |
  |---|---|
  | 상세 (`bill_id`) | `include_summary`, `age`(의안의 대수와 다르면 `strict`와 무관하게 거절) |
  | 추적 (`keywords`) | `bill_type`, `include_history`, `age` |
  | 통계 (`mode="stats"`) | `stats_detail`, `age` |
  | 검색 | `bill_name`·`keyword`, `proposer`, `committee`, `status`, `bill_type`, `age`, `page`, `lang`(`status="recent"`일 때만) |

- 검색은 조건에 따라 서로 다른 API로 가고, API마다 받는 조건이 다릅니다. 표에 없는 조건은 보내지 않고 `ignored_filters`로 알립니다.

  | 검색 | API | 의안명 | 제안자 | 소관위 | 대수 |
  |---|---|---|---|---|---|
  | 기본 (`status="all"`) | `nzmimeepazxkubdpn` | `BILL_NAME` | `PROPOSER` | `COMMITTEE` | `AGE` |
  | 계류 (`pending`) | `nwbqublzajtcqpdae` | `BILL_NAME` | `PROPOSER` | `CURR_COMMITTEE` | 현재 대수만 |
  | 계류 + `committee` | `ndiwuqmpambgvnfsj` | `BILL_NAME` | `PROPOSER` | `CURR_COMMITTEE` | 현재 대수만 |
  | 처리 완료 (`processed`) | `nzpltgfqabtcpsmai` | `BILL_NAME` | `PROPOSER` | `CURR_COMMITTEE` | `AGE` |
  | 최근 본회의 (`recent`) | `nxjuyqnxadtotdrbw` | `BILL_NAME` | `PROPOSER` | `CURR_COMMITTEE` | `AGE` |
  | 영문 (`recent` + `lang="en"`) | `ENBCONFBILL` | `BILL_NM` | 받지 않음 | 받지 않음 | 구분하지 않음 |
  | 통합 (`bill_type`) | `ALLBILLV2` | `BILL_NM` | 받지 않음 | `JRCMIT_NM` | `ERACO` |
- `proposer`로는 거르지 못하며, 주면 `notice`로 알립니다. `status`도 적용되지 않습니다.
- 결과에 `의안종류`와 `소관위처리결과`가 함께 나옵니다.
- 1.0에서는 `bill_type="alternative"`가 법안명을 무시하고 관계없는 목록을 돌려주는 버그가 있었습니다. 1.1.0에서 고쳤습니다.

`bill_type` 없이 법안명으로 검색하면 의원 발의안만 찾으므로, `next`(결과가 없으면 `hint`)에 `bill_type="all"`로 다시 찾는 호출을 안내합니다. `proposer`를 함께 준 검색에는 나오지 않습니다.

의안명 검색이 0건이고 검색어가 붙여 쓴 법 이름 꼴(`인공지능기본법`, `중대재해처벌법`)이면 정식 법률명 후보를 `suggestions`에 싣습니다(v1.1.15). 같은 대수의 통합 검색에서 핵심어가 들어 있고 같은 종류(기본법·특별법·법)로 끝나는 법률명을 많은 순으로 최대 5개 찾습니다. `status`는 `NOT_FOUND` 그대로이며, 후보의 `bill_name`으로 다시 검색하면 됩니다. 별칭(`김영란법`, `노란봉투법`, `민식이법`, `데이터3법`, `단통법` 등 41개)은 표에서 정식 법률명을 찾아, 그 법률의 의안이 해당 대수에 있으면 후보로 냅니다(v1.1.16). 여러 법률을 가리키는 별칭은 모두 냅니다. 표에 없는 별칭과 특정 사건의 일회성 법안 이름(특검법 등)은 후보가 없습니다.

후보마다 다시 검색할 인자 `args`가 있습니다(v1.1.17). 이번 검색의 `age`·`bill_type`·`status`·`committee`를 그대로 두고 `bill_name`만 바꾼 것이니 그대로 넘기세요(법률명만 넘기면 22대 의원발의 검색으로 바뀝니다). `bills`는 그 법률명으로 찾은 앞 100건 안의 의안 수이고, 검색 결과가 그보다 많으면 `at_least: true`가 붙습니다. 그 법률의 모든 개정안을 센 수라 별칭이 가리키는 특정 개정만의 수가 아닙니다. 표본에 그 법률의 폐지법률안이 있으면 `repeal_bills`에 그 수가 실립니다(`단통법`). 의안이 검색된다고 지금 시행 중인 법률인 것은 아니며, 현행 여부는 이 서버가 알려 주지 않습니다.

추적 모드(`keywords`)는 쪽을 넘기지 않습니다. 키워드마다 앞에서 `page_size`건씩 모으고, 키워드별 전체 건수를 `keyword_totals`에 싣습니다. `bill_name`·`proposer`·`committee`·`status`·`page`는 적용되지 않으며, 준 경우 `ignored_filters`와 `notice`로 알립니다.

`include_history=true`의 처리 경과(`histories`)는 의안번호로 확정한 그 의안의 기록입니다. 의안 심사정보 API(`BILLJUDGE`)는 의안명·의안ID·의안번호 필터를 모두 무시하고 전체 목록을 주므로 쓰지 않습니다(1.1.2까지는 이 API 때문에 다른 의안의 이력이 붙었습니다). 요청과 다른 의안의 자료가 돌아오면 붙이지 않고 `section_errors`에 남깁니다. 처리 경과는 앞의 5건만 조회하며, 나머지 의안번호는 `coverage.histories.not_loaded`에 실립니다(심사 전이라는 뜻이 아닙니다).

제안이유 및 주요내용은 `include_summary=true`(상세 모드)로 받습니다. `BPMBILLSUMMARY`를 의안번호로 조회하며, 조문 전문은 아닙니다. 요청하지 않으면 조회 방법을 `본문안내`로 돌려줍니다.

의안 1건 조회(`BILL_ID`·`BILL_NO`가 들어간 요청)는 5분간 캐시합니다(`CACHE_TTL_BILL`). 응답의 `조회시각`이 그 기록을 받아 온 시각입니다.

### 3. `assembly_session` — 일정·회의록·표결

| 인자 | 동작 |
|---|---|
| `type="schedule"` | 일정. 기본은 오늘부터 2주, `date_from`~`date_to`는 최대 6개월. `keyword`, `committee`로 거름 |
| `type="meeting"` | 회의록. 회의 단위로 묶어 안건을 함께 표시 |
| `meeting_type` | 위원회(기본), 본회의, 소위원회, 국정감사, 인사청문회, 공청회, 예결위, 특별위, 국정조사, 시정연설, 인사청문, 토론회 |
| `conf_id` | 회의 1건의 상세, 의안·안건 목록, 부록. 목록은 한 쪽에 100건씩이고, 더 있으면 `coverage`(전체·담은 건수·시작 위치)와 `TRUNCATED`로 알림. `page`로 이어 받음. 목록을 끝낸 마지막 쪽은 `OK`(v1.1.17). 회의의 대수와 다른 `age`는 거절 |
| `include_explanations=true` | 이 쪽에 실린 회의(`conf_id`를 주면 그 회의)의 제안설명서 포함 (없으면 빈 배열). 회의 목록 전 종류와 회의 상세에서 같음 |
| `type="vote"` | 의안별 표결현황 목록. `keyword`로 의안명 검색. 날짜·위원회 조건은 적용되지 않음 |
| `type="vote"` + `bill_id` | 찬반 집계, 정당별 집계, 반대·기권·불참 의원 명단 |
| `type="vote"` + `vote_type` | 본회의 처리안건: 법률안, 예산안, 결산, 기타 |
| `lang="en"` | 영문 일정 (schedule만) |

회의록의 `date_from`은 회의일의 앞부분과 비교합니다. `2026`, `2026-12`, `2026-12-29`처럼 줍니다.

본회의·위원회 회의록은 다음과 같이 동작합니다.

- `date_from`과 `date_to`를 주면 그 기간을 조회합니다. 14일까지는 날짜별로, 12개월까지는 월별로, 그보다 길면 연도별로 나눠 조회합니다. 4개 연도를 넘거나 한 응답에 받는 안건 행 한도(25,000행, 약 1년 치)를 넘으면 앞부분만 조회하고 `TRUNCATED`로 답하며, `period`(실제 조회 기간)·`requested_period`·`next_args`(이어 받을 인자)·`coverage.period_days`를 줍니다. `date_to`를 생략하면 `date_from`이 가리키는 기간 전체이며, 같은 달력 기간은 어떻게 적든(`2025`, `2025`~`2025`, `2025-01-01`~`2025-12-31`) 같은 조회입니다(v1.1.12).
- `date_to`만 주면 거절합니다(`INVALID_PARAMETER`). 달력에 없는 날짜(`2025-02-29`, `2025-04-31`)도 거절합니다.
- 날짜를 생략하면 올해입니다. 이전 대수를 `age`로 주면 그 대수가 시작한 해입니다.
- `age`를 생략하면 날짜가 속한 대수를 씁니다 (예: 2018년은 20대).
- 응답의 `period`와 `age`에 실제로 조회한 기간과 대수가 나옵니다.

소위원회는 `date_from`을 주면 전용 목록(`VCONFSUBCCONFLIST`)과 위원회 회의 목록을 합쳐 회의록ID로 중복을 뺀 결과를 줍니다. 전용 목록은 회의 일부만 싣기 때문입니다. 항목의 `출처`와 응답의 `sources`로 어디서 왔는지 알 수 있습니다(`dedicated_rows`는 전용 목록의 원자료 행 수, `dedicated`·`general`·`overlap`은 서로 다른 회의 수). 날짜가 없으면 전용 목록만 조회하고 그 사실을 `notice`에 적습니다.

회의 목록은 종류와 관계없이 같은 규칙을 따릅니다(v1.1.11). 같은 회의(회의록ID)는 한 건이고, 회의일은 응답의 `period` 안에 있으며, 쪽은 그 뒤에 나눕니다. `next_args`로 이어 받은 응답끼리는 회의가 겹치지 않습니다. `keyword`는 안건명과 회의명(위원회·소위원회 이름) 양쪽에서 찾고, 안건 단위 목록(위원회·소위원회)의 항목에는 어디에 맞았는지 `검색어일치`로 적습니다. 본회의는 회의명이 모두 같아 안건만 찾습니다. `date_to`만 주면 어느 종류든 `INVALID_PARAMETER`입니다.

안건 단위 목록(본회의·위원회·소위원회)의 안건 수는 뜻에 따라 이름이 다릅니다(v1.1.12). `전체안건수`는 회의의 안건 전부, `일치안건수`는 `keyword`에 맞은 안건 수입니다. `keyword`가 없으면 `안건수`(=`전체안건수`)와 `안건`을, 있으면 `일치안건수`·`일치안건`과 `전체안건수`를 줍니다. 안건명으로만 찾은 회의는 맞은 안건만 받았으므로 `전체안건수`가 `null`이고, `conf_id` 상세로 확인합니다.

회의록 목록에 붙는 부가 자료는 그 쪽에 실린 회의와 이어진 것만 붙습니다(v1.1.12). 국정감사의 `audit_reports`는 회의의 연도(`RPT_YR`)와 위원회가 같은 결과보고서, `explanations`는 회의록ID(`CONF_ID`)가 같은 제안설명서, 국정조사의 `investigation_reports`는 조회한 대수의 결과보고서입니다. 이어지는 것이 없으면 빈 배열이고, 무엇으로 이었는지는 `related_scope`에 나옵니다.

이어 받기는 `next_args` 하나만 따라가면 됩니다(v1.1.13). 다음 쪽과 다음 기간이 함께 남을 수 있어 둘을 이름으로 나눕니다. `next_page_args`는 같은 조건의 다음 쪽, `next_period_args`는 이 기간을 다 받은 뒤의 다음 기간이고, `next_args`는 늘 지금 실행할 한 단계입니다(다음 쪽이 남았으면 다음 쪽, 아니면 다음 기간). `next_args`만 반복해 따라가면 요청한 기간의 회의를 빠짐없이 한 번씩 받습니다. 쪽을 직접 넘기는 경우에는 마지막 쪽까지 받은 뒤 `next_period_args`로 넘어가세요. `next_page_args`와 `next_args`는 쪽을 나누는 다른 도구의 응답에도 같은 뜻으로 실립니다.

응답이 길어 한 쪽의 항목을 줄였을 때도 받은 것을 버리지 않습니다(v1.1.14). 다음 쪽(`next_page_args`)은 늘 이 응답에 남은 마지막 행의 바로 다음에서 시작하므로 그대로 이어 붙이면 됩니다. 쪽은 쪽 번호와 쪽 크기로만 가리킬 수 있어, 다음 위치가 나누어떨어지도록 남기는 건수를 조금 더 줄이는 일이 있습니다(들어가는 건수의 절반보다는 많이 남깁니다). 전에 나오던 "같은 범위 다시 받기" 안내는 없어졌습니다. 이 규칙은 쪽을 나누는 모든 도구에 같습니다.

다음 단계 인자(`next_args`·`next_page_args`·`next_period_args`)는 이번 호출이 쓴 인자를 모두 옮깁니다(v1.1.14). `include_explanations`, `age` 같은 옵션이 다음 기간이나 회의 상세의 다음 쪽에서 빠지지 않습니다. 쓰이지 않아 `ignored_filters`에 나온 인자는 옮기지 않습니다.

부가 자료는 응답에 실제로 남은 회의의 것입니다(v1.1.14). 응답이 길어 회의 목록이 줄면 `explanations`·`audit_reports`와 `related_scope`도 남은 회의에 맞춥니다. 같은 설명서(회의록ID와 내려받는 주소가 같은 것)는 한 번만 싣습니다. 국정감사 결과보고서는 연도와 위원회 이름이 같은 것만 잇기 때문에, 위원회 이름이 바뀐 해에는 보고서가 있어도 `audit_reports`가 빈 배열입니다. 그때는 `related_scope.audit_reports`의 `unmatched`(잇지 못한 회의의 연도·위원회)와 `same_year_committees`(그 연도에 보고서를 낸 위원회 이름)로 알립니다. 빈 배열만으로 보고서가 없다고 읽지 마세요.

응답은 그 요청만으로 정해집니다(v1.1.13). 서버는 다 받은 회의 묶음을 2분 동안 다시 쓰지만, 조회 기간·`requested_period`·이어 받기 안내는 요청마다 다시 만듭니다. 종료일만 다른 요청을 이어 보내도 앞선 요청의 안내를 물려받지 않습니다.

`include_explanations=true`는 회의록ID가 있는 조회에서 모두 같은 필드(`explanations`, `related_scope.explanations`)로 답합니다(v1.1.13). 본회의·위원회·소위원회 목록과 `conf_id` 상세에서도 붙습니다. 인사청문 요청안(`인사청문`)과 토론회는 회의록이 아니어서 해당이 없고, 그때는 `ignored_filters`에 나옵니다.

국정감사·공청회 등 그 밖의 회의록 목록은 `date_from`~`date_to`로 거르며, `age`를 생략하면 날짜가 속한 대수를 조회합니다(걸치면 모두). 응답의 `age`/`ages`에 조회한 대수가 나옵니다.

### 4. `assembly_org` — 위원회·청원·입법예고·보도자료·입법센터

| 인자 | 동작 |
|---|---|
| `type="committee"` | 위원회 목록. `committee_name` + `include_members=true`면 위원 명단. `lang="en"`이면 영문 목록이며 `committee_name`도 영문으로 검색(위원 명단은 붙지 않음) |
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

내장 카탈로그(283개: 공식 목록 281개 + 목록에 없지만 호출되는 `ALLBILLV2`·`BPMBILLSUMMARY`)에서 찾으므로 인증키와 네트워크가 필요 없습니다.

| 인자 | 동작 |
|---|---|
| `keyword`, `category` | API 검색. `api_code`와 필수·선택 인자를 돌려줌 |
| `api_code` | API 1개의 인자와 출력 필드 |

`total`은 카탈로그 전체 수(283), `matched`가 검색에 맞은 수입니다.

### 6. `query_assembly` — API 직접 호출

| 인자 | 동작 |
|---|---|
| `api_code` | 호출할 API. 목록 번호(INF_ID)를 넣어도 코드로 바꿔 호출 |
| `params` | API 인자 (예: `{"AGE": "22"}`) |
| `page`, `page_size` | 페이지. `params`의 `pIndex`·`pSize`도 받지만 같은 값으로 합쳐지며, 서로 다르면 `INVALID_PARAMETER` |

필수 인자가 빠지면 API를 부르기 전에 `MISSING_PARAMETER`와 함께 인자의 이름, 설명, 예시를 돌려줍니다.

---

## Full 전용 도구 (5개)

### 7. `bill_detail` — 의안 1건 심층

`bill_id`(필수)에 의안ID나 의안번호를 줍니다. `fields`를 생략하면 `summary`를 뺀 전부를 조회합니다.

| `fields` | 내용 |
|---|---|
| `detail` | 기본정보, 상세링크 |
| `lifecycle` | 소관위 → 법사위 → 본회의 → 정부이송 → 공포. 예전 이름 `review`, `history`도 같은 뜻으로 받음 |
| `proposers` | 제안자 명단 |
| `meetings` | 소관위·법사위 회의 |
| `minutes` | 의안별 회의록 |
| `vote` | 본회의 표결 집계 |
| `budget` | 예결산 심사·예비심사 |
| `summary` | 제안이유 및 주요내용 (`{ text }`). 길어서 `fields`에 넣을 때만 조회. 조문 전문은 아님 |

응답에는 어떤 항목을 골랐든 `disposition`이 실립니다(v1.1.18): `처리상태`, `대안반영폐기`(true/false). 대안에 반영되어 폐기된 원안은 본회의에서 표결하지 않으므로(표결은 대안에서 합니다) `vote`가 `null`이고, 안내(`next`)는 의원별 표결 대신 대안을 찾는 호출을 줍니다. `disposition.대안_검색`은 그 인자(이 의안의 대수·소관위원회, `bill_type="alternative"`)이고 `소관위_처리일`은 그 목록에서 대안을 고르는 기준입니다. 원안과 대안을 직접 잇는 자료는 없어 대안의 의안번호를 바로 주지는 못합니다. 대안의 표결 수치를 원안의 것으로 옮기지 마세요.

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

기관별 목록(`library.items` 등)은 위치를 따로 가집니다(v1.1.16). 남은 자료가 있으면 `next_args`에 `cursor`(`library:6/6,budget:37/486` = 기관:받은 건수/전체)가 실리고, 묶음마다 그 목록이 시작한 위치 `offset`이 있습니다. 응답이 길면 목록을 줄이고 `status`가 `TRUNCATED`가 되며, `cursor`는 실제로 실린 행의 다음을 가리킵니다. 짧은 기관이 끝나면 남은 기관이 응답을 채우고, 다 받은 기관은 다시 조회하지 않습니다. `next_args`만 따라가면 모든 기관의 모든 행을 한 번씩 받습니다. `page`·`page_size`를 직접 넘기는 호출도 그대로 되며(`cursor`와 함께 주면 `cursor`를 씁니다), 조회에 실패한 기관은 같은 위치로 `cursor`에 남습니다. 원자료에 같은 기록이 두 번 실린 행은 그대로 싣고, 그 응답의 목록에서 제목·작성일·링크가 같은 건수를 묶음의 `duplicate_rows`로 알립니다(v1.1.17). 행 수와 자료 건수가 다를 수 있다는 표시이며, 다른 응답에 나뉜 중복은 세지 못합니다.

`cursor`는 그것을 받은 검색의 그 시점 목록에서만 뜻이 있습니다(v1.1.17). 끝에 검색어의 지문(`;q=…`)이 붙고, 다른 검색어에 넘기거나 적힌 전체 건수가 지금과 다르면(받는 도중 자료가 늘거나 줄면) `INVALID_PARAMETER`로 거절합니다. 그때는 `cursor`를 빼고 처음부터 다시 받고, 이미 받은 행과 합치지 마세요. `cursor`는 그것을 받은 기관 범위에서만 씁니다(v1.1.18): `source="budget"`으로 받던 `cursor`를 전체 검색에 넘기면 거절합니다. `keyword`나 `source`를 바꾸면 새 검색이니 `cursor`와 `page`를 빼세요. 조회에 실패한 기관의 묶음에는 직전에 확인한 건수 `known_total`이 남고 `cursor`에도 `budget:25/26`처럼 실려, 복구된 뒤 건수가 달라졌으면 거절합니다. `next_args`는 이 응답에 행이 실렸을 때만 나옵니다. 실패한 기관만 남으면 `status`가 `INCOMPLETE`이고 `next_args` 대신 `retry_cursor`가 실립니다. `total`은 기관별 총수의 합이고 어느 쪽에서든 같습니다(자료가 끝난 기관도 총수는 그대로 싣습니다).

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
| 열린국회정보 | 공식 목록 281개 (호출 코드가 확인된 것 276개) + 보충 2개 | 전용 도구 + `query_assembly` |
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
