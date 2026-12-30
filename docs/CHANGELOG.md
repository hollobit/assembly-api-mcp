# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.1.13] - 2026-12-30

1.1.12 공개 배포본 검토에서 나온 세 가지를 고쳤습니다. 이번 세 가지는 "요청마다 달라야 할 것이 요청과 무관하게 정해진" 데서 나왔습니다. 다시 쓰는 수집 결과에 요청별 기간 안내가 섞여 있었고, `next_args` 하나가 다음 쪽과 다음 기간이라는 두 단계를 겸했고, `include_explanations`는 회의 종류마다 따로 붙여 일부 종류만 읽었습니다. 도구와 인자 이름은 그대로입니다.

### Fixed

- **종료일을 바꾸면 다음 기간 안내가 사라지거나 틀리던 문제**: 다 받은 회의 묶음을 2분 동안 다시 쓰는데, 그 묶음에 조회 기간과 원래 요청한 종료일이 함께 들어 있었습니다. 2021~2024년을 조회한 뒤 2분 안에 2021~2025년을 조회하면 앞 4개 연도가 같아 앞선 결과를 그대로 받았고, `TRUNCATED`와 2025년을 이어 받을 인자 없이 `OK` 19건으로 끝났습니다(해양수산법안심사소위원회, 2025년 6건 누락 위험). 반대 순서로는 요청 범위 밖의 기간을 안내했습니다. 다시 쓰는 것은 수집 결과뿐이고, 조회 기간·`requested_period`·이어 받기 안내는 요청마다 다시 만듭니다. 수집기는 재사용 키를 만든 값만 받으므로, 키에 없는 조건으로 결과가 달라질 수 없습니다. 앞 구간이 같은 요청은 전처럼 수집 결과를 함께 씁니다(상위 API를 다시 부르지 않습니다).
- **다음 쪽이 남았는데 `next_args`가 다음 기간을 가리키던 문제**: 2021-02-01~2025-12-31을 10건씩 받으면 첫 응답(19건 중 10건)의 `next_args`가 2025년부터였습니다. 그 값만 따라가면 10+6=16건으로 9건이 빠졌습니다. `next_page_args`(같은 조건의 다음 쪽)와 `next_period_args`(다음 기간)로 나누고, `next_args`에는 지금 실행할 한 단계만 싣습니다. `next_args`만 반복해 따라가면 25건을 한 번씩 받습니다. 응답이 길어 항목을 줄인 쪽은 줄어든 크기에 맞는 위치를 가리킵니다(문장형 `next`와 같은 곳).
- **`include_explanations`가 일반 위원회 목록과 회의 상세에서 무시되던 문제**: 국정감사·공청회 등 회의록 목록에서만 읽었습니다. 회의록ID가 있는 조회 모두에서 같은 필드(`explanations`, `related_scope`)로 답합니다. 본회의·위원회·소위원회 목록은 그 쪽에 실린 회의의 설명을, `conf_id` 상세는 그 회의의 설명을 줍니다(문화체육관광위원회 053838: 1건). 인사청문 요청안과 토론회는 회의록이 아니어서 전처럼 `ignored_filters`에 나옵니다.
- 본회의 조회가 햇수 한도에 걸렸을 때 `committee`가 `ignored_filters`에서 빠지던 문제를 고쳤습니다(쓰지 않은 조건을 이어 받기 인자에 옮겨 적느라 읽은 것으로 잡혔습니다).

### Changed

- 회의 목록의 다음 기간 인자가 `next_args`에서 `next_period_args`로 옮겨졌습니다. `next_args`는 남아 있고, 다음 쪽이 남았으면 다음 쪽을, 아니면 다음 기간을 가리킵니다. 쪽을 직접 넘긴 뒤 첫 응답의 `next_args`로 다음 기간에 가던 자동화는 `next_period_args`를 읽거나, `next_args`만 따라가도록 바꾸세요([MIGRATION](../MIGRATION.md)).
- 쪽을 나누는 모든 도구의 응답에, 다음 쪽이 남았으면 `next_page_args`와 `next_args`가 실립니다(문장형 `next`의 쪽 안내와 같은 위치, 받은 인자를 그대로 담습니다).

### Added

- 계약 시험 `tests/unit/meeting-request-independence-contract.test.ts`(86건): 실제 캐시를 켜고, 어떤 요청이 앞에 있었든 처음 받은 응답과 같은지(계약 10), `next_args`만 따라가 전체를 한 번씩 받는지(계약 11), `include_explanations`가 회의 종류와 관계없이 같은 필드로 오는지(계약 12)를 회의 종류마다 확인합니다. 지금까지의 계약 시험은 캐시 없는 대역으로만 돌아 재사용이 만드는 차이를 보지 못했습니다.
- `npm run check:live`에 같은 세 계약을 더했습니다(종료일 2024→2025→2024→2026→2025 순서의 다음 기간, `next_args`만 따라간 집합, 일반 위원회·상세의 설명).

## [1.1.12] - 2026-12-30

1.1.11 공개 배포본 검토에서 나온 세 가지를 고쳤습니다. 지난 네 가지가 "회의 종류마다 따로 처리"에서 나왔다면, 이번 세 가지는 "같은 것을 달리 다룬" 데서 나왔습니다. 같은 2025년을 표기에 따라 다른 길로 조회했고, 회의 목록에 그 회의와 무관한 조건으로 받은 자료를 붙였고, 한 이름(`안건수`)에 두 가지 뜻을 실었습니다. 도구와 인자 이름은 그대로입니다.

### Fixed

- **같은 해인데 표기에 따라 결과가 달랐던 문제**: `date_from="2025"`만 주면 연 단위로 한 번 조회해 안건 22,792행 중 5,000행만 받았고(소위원회 54건, `TRUNCATED`, 이어 받을 인자 없음), `date_to="2025"`를 더하면 열두 달로 나눠 310건을 받았습니다. `date_to`를 생략하면 `date_from`이 가리키는 기간 전체로 펴서 같은 길로 조회합니다. `2025`, `2025`~`2025`, `2025-01-01`~`2025-12-31`, 달마다 따로 조회한 합이 모두 같은 집합입니다. 날짜를 주지 않은 조회(올해)도 같습니다.
- **다 받지 못한 기간을 이어 받을 수 없던 문제**: 상한을 접두(연·월)마다 따로 두어, 넘으면 `coverage.agenda_rows`만 알리고 끝났습니다. 상한을 기간에 겁니다. 구간마다 첫 쪽으로 전체 건수를 먼저 보고, 많으면 연 → 월 → 일로 나누며, 한 응답에 받는 안건 행(25,000행)을 넘으면 앞에서부터 이어진 구간만 받고 `period`·`requested_period`·`next_args`·`coverage.period_days`로 나머지를 이어 받게 합니다. 따라가면 전체와 같은 집합이 됩니다.
- **회의와 무관한 보고서·설명이 붙던 문제**: 국정감사 목록의 `audit_reports`는 전체 358건의 앞 5건(모두 2025년)이어서 2023·2024년 회의에도 2025년 보고서가 붙었고, `include_explanations`의 `explanations`는 그 대수 382건의 앞 5건이어서 다른 회의의 설명이 붙었습니다. 그 쪽에 실린 회의와 이어진 것만 붙입니다: 결과보고서는 연도(`RPT_YR`)와 위원회가 같은 것, 설명은 회의록ID(`CONF_ID`)가 같은 것, 국정조사 결과보고서는 조회한 대수의 것. 상위 API가 조건을 무시해도(`AUDITREPORTRESULT`의 `CMIT_NM`) 받은 뒤에 한 번 더 거릅니다. 없으면 빈 배열이고 `related_scope`에 무엇으로 이었는지 적습니다.
- **`안건수`의 뜻이 검색어에 따라 달랐던 문제**: `keyword`가 회의명에 맞으면 회의 전체 안건 수(54), 안건에만 맞으면 맞은 안건 수(7)였습니다. `일치안건수`(검색어에 맞은 안건)와 `전체안건수`(회의의 안건 전부)로 나눕니다. `keyword="정보통신"`은 24와 54, `"인공지능"`은 7과 `null`(안건명으로만 찾아 전체 수를 확인하지 않음, 상세 조회 안내)입니다.

### Changed

- 연도 하나를 조회하면 상위 API를 열두 달로 나눠 부릅니다. 응답의 `period`는 `2025`가 아니라 `2025-01-01~2025-12-31`입니다.
- `keyword`를 준 위원회·소위원회·본회의 항목에는 `안건수` 대신 `일치안건수`·`전체안건수`·`일치안건`이 나옵니다(회의명으로 찾은 회의는 `안건`도). `keyword`가 없으면 `안건수`는 그대로이고 `전체안건수`가 같은 값으로 더해집니다.
- `audit_reports_total`·`investigation_reports_total`·`explanations_total`이 없어지고 `related_scope`가 생겼습니다.
- 긴 기간이 햇수 한도(4개 연도) 말고 안건 행 한도로도 잘립니다. 잘린 범위는 `coverage.period_days`에 나옵니다(`period_years`는 햇수 한도일 때만).

### Performance

- 같은 조건의 다음 쪽은 안건 행을 다시 받아 묶지 않습니다. 다 받은 회의 묶음을 2분 동안 두고 다시 씁니다(2025년 소위원회 1쪽 약 5초, 2쪽부터 수 ms). 일부만 받았거나 실패가 섞인 결과는 두지 않습니다.
- 회의 안건을 받을 때 상위 API에 동시에 보내는 요청을 6개로 묶고 실패한 요청은 한 번 더 보냅니다. 수십 쪽을 한꺼번에 보내면 상위 API가 느려져 일부 쪽이 시간 초과로 실패했습니다.

### Added

- `tests/unit/meeting-equivalence-contract.test.ts`: 계약 네 가지를 회의 종류 전부에 돌립니다. 같은 달력 기간은 어떻게 적든 같은 집합, 다 받지 못한 기간은 `next_args`를 따라가면 전체와 같음, 부가 자료는 그 쪽의 회의와 이어짐(조건을 무시하는 대역으로 확인), `일치안건수` ≤ `전체안건수`.
- `npm run check:live`에 같은 계약을 더했습니다(표기 세 가지의 집합 비교, 부가 자료 연결, 안건 수).

## [1.1.11] - 2026-12-30

1.1.10 공개 배포본 검토에서 나온 네 가지(같은 회의가 두 번 나옴, 이어 받는 기간과 회의가 겹침, 검색어가 한쪽 목록에만 적용됨, 소위원회만 `date_to` 단독을 받음)를 고쳤습니다. 네 건의 원인은 하나입니다. 회의 목록을 종류마다 따로 거르고 따로 쪽을 나눠서, 한 종류에서 고친 것이 다른 종류에는 남았습니다. 그래서 회의 목록 코드를 종류별 모듈로 나누고, 어느 종류든 응답 직전에 같은 한 곳(`finishMeetingList`)을 거치게 했습니다. 도구와 인자 이름은 그대로입니다.

### Fixed

- **같은 회의가 두 번 나오던 문제**: 소위원회 전용 목록(`VCONFSUBCCONFLIST`)은 제22대 33행 중 한 회의(053980, 교육위원회 의학교육소위원회 2024-08-16)를 두 번 싣습니다. 두 출처 사이의 중복만 뺐기 때문에 전용 목록 안의 중복은 그대로 나왔고, `page_size=1`의 1쪽과 2쪽이 같은 회의였습니다. 모든 회의 목록에서 같은 회의록ID는 한 건으로 묶은 뒤에 쪽을 나눕니다. 회의종류가 다른 행이면 둘 다 적습니다.
- **이어 받는 기간과 회의가 겹치던 문제**: 소위원회를 5개 연도로 요청하면 위원회 회의 목록은 앞의 4개 연도만 조회했는데 전용 목록은 5개 연도 전부를 걸러, `period`가 2021~2024인 응답에 2025년 회의가 섞였고 `next_args`로 받은 다음 응답에 같은 회의가 또 나왔습니다. 조회 기간을 한 번만 정해 두 목록에 그대로 넘깁니다. 응답의 회의일은 모두 `period` 안에 있고, 이어 받은 응답끼리 회의가 겹치지 않습니다.
- **검색어가 회의명을 찾지 못하던 문제**: `keyword`가 위원회 회의 목록에서는 안건명만, 전용 목록에서는 이름만 찾아 `keyword="조세소위원회"`가 0건이고 `committee="조세소위원회"`는 2건이었습니다. 위원회·소위원회 조회의 `keyword`는 안건명과 회의명 양쪽에서 찾아 합치고, 항목의 `검색어일치`(`회의명`·`안건`)로 어디에 맞았는지 적습니다. 본회의는 회의명이 모두 같아 안건만 찾습니다.
- **소위원회만 `date_to` 단독을 받던 문제**: `meeting_type="소위원회", date_to="2025-11-20"`이 `OK`로 전용 목록만 돌려줬습니다(같은 사흘에 두 날짜를 주면 24건). 국정감사·공청회 등 회의록 목록도 `date_to`만 받으면 그 날짜가 속한 대수의 처음부터 조회했습니다. 회의 목록은 종류와 관계없이 `date_to`만 주면 같은 말로 `INVALID_PARAMETER`입니다.
- 소위원회 응답의 `sources.dedicated`·`general`이 원자료 행 수여서 `dedicated=2, general=1, overlap=2`처럼 맞지 않던 것을 서로 다른 회의 수로 바로잡고, 원자료 행 수는 `dedicated_rows`로 따로 적습니다.

### Changed

- 국정감사·인사청문회·공청회·예결위·특별위·국정조사·시정연설 목록에 `date_to`만 주면 거절합니다(전에는 받았습니다). `date_from`을 함께 주세요.
- 위원회 회의 조회의 `keyword`가 회의명(위원회·소위원회 이름)에 맞는 회의도 돌려줍니다. 안건에 맞은 회의만 쓰려면 항목의 `검색어일치`에 `안건`이 있는 것을 고르세요. 검색어가 있으면 상위 API를 구간마다 두 번 조회합니다.
- 회의록 목록(국정감사 등)은 조건이 없어도 목록 전체를 받아 회의 단위로 쪽을 나눕니다(전에는 상위 API의 쪽을 그대로 넘겼습니다). 목록은 대수마다 수백 건이라 조회 한 번으로 끝납니다.
- 접두 하나(`date_from="2025"`)만 준 조회도 받은 뒤에 기간을 한 번 더 확인합니다.

### Added

- `tests/unit/meeting-list-contract.test.ts`: 회의 목록이면 지켜야 할 계약 다섯 가지(중복 없음과 쪽 크기 무관, 기간 준수, 이어 받기에 겹침 없음, 좁힌 결과 = 넓힌 결과 중 검색어가 든 회의, `date_to` 단독 거절)를 열 가지 회의 종류 모두에 돌립니다. 원자료 대역은 일부러 같은 회의를 두 번 싣고 기간 밖의 행을 끼워 줍니다. 회의 종류를 더하면 이 시험이 그 종류에도 저절로 적용됩니다.
- `npm run check:live`(`scripts/check-live-contract.ts`): 같은 계약을 실제 열린국회정보 자료에 돌립니다. 이번의 중복 행처럼 대역이 모르는 원자료의 버릇은 실제 자료로만 드러나므로 릴리스 전에 실행합니다(API 키 필요, CI에서는 돌리지 않습니다).

## [1.1.10] - 2026-12-30

1.1.9 공개 배포본 검토에서 나온 세 가지(소위원회 누락, 날짜 조건과 실제 조회 범위, 영문 위원회)를 고쳤습니다. 세 건 모두 전에 손댄 자리에서 다시 나온 것이라, 이번에는 재현 사례가 아니라 지켜야 할 성질을 시험으로 고정했습니다(`tests/unit/meeting-invariants.test.ts`). 도구와 인자 이름은 그대로입니다.

### Fixed

- **소위원회 회의 24건 중 23건이 빠지던 문제**: 전용 목록(`VCONFSUBCCONFLIST`)이 0건일 때만 위원회 회의 목록으로 보완했기 때문에, 전용 목록에 한 건이라도 있으면 나머지가 통째로 빠졌습니다(2025-11-18~20: 24건 중 1건). `date_from`을 주면 전용 목록의 건수와 관계없이 두 출처를 늘 합쳐 회의록ID로 중복을 빼고, 그 뒤에 정렬하고 쪽을 나눕니다. 항목마다 `출처`를, 응답에 `sources`(`dedicated`·`general`·`overlap`)를 싣습니다. 한 출처가 실패하면 받은 쪽만 싣고 `section_errors`와 `INCOMPLETE`로 알립니다.
- **`date_to`만 주면 말없이 버려지던 문제**: `assembly_session(type="meeting", meeting_type="본회의", date_to="2024-06-05")`가 종료일을 무시하고 올해 회의를 줬고, `date_to="garbage"`도 통과했습니다. 본회의·위원회·소위원회 병합 조회는 `date_to`만 주면 `INVALID_PARAMETER`로 거절하고, `date_to`는 `date_from`이 없어도 형식을 검사합니다.
- **달력에 없는 날짜**: `2025-02-29`가 `NOT_FOUND`로, `2025-04-31~05-02`가 `OK`로 나왔습니다. 달마다 마지막 날을 검사해 거절합니다.
- **해를 넘기는 긴 기간에서 첫해만 조회하던 문제**: `2025-11-01~2026-05-31`이 2025년 회의만 주면서 `OK`였습니다. 12개월까지는 월별로, 그보다 길면 연도별로 전부 조회합니다. 4개 연도를 넘으면 앞의 4개 연도만 조회하고 `TRUNCATED`로 답하며, `period`(실제 조회 기간), `requested_period`, `coverage.period_years`, `next_args`(이어 받을 인자)를 줍니다.
- **지난 국회의 공청회·국정감사·인사청문회 등이 0건이던 문제**: 회의록 목록은 날짜를 줘도 현재 대수(22대)만 조회했습니다. `age`를 주지 않으면 본회의·위원회와 같이 날짜가 속한 대수를 조회하고(걸치면 모두), 응답의 `age`/`ages`로 알립니다.
- **영문 위원회의 이름·위원장이 모두 빈 문자열이던 문제**: `assembly_org(type="committee", lang="en")`가 한국어 목록의 항목 이름(`COMMITTEE_NAME`·`HG_NM`)만 읽어 15행 전부가 비었고, `committee_name="Education"`은 늘 0건이었습니다. 영문 목록의 `CMIT_NM`·`CRMN_NM`·`CMIT_DIV_CD`·`CMTM_CNT`(현원)·`CMTM_PSNUM`(정원)을 읽고 `링크`를 더했습니다.
- **보도자료의 빈 항목**: 영문 보도자료는 제목·등록일이, 국문 보도자료는 링크가 모든 행에서 비어 있었습니다(항목 이름이 `ARTC_TTL`·`WRT_DT`, `CONTENT_URL`). 국문에는 `게시판`을 더했습니다.
- **회의가 몰리는 달의 회의가 빠지던 문제**: 한 번의 조회에서 받는 안건 행의 상한(5,000행)을 2025년 12월(8,232행) 같은 달이 넘어, 월 단위 조회에서 그 달의 회의 일부가 빠졌습니다(`TRUNCATED`로 알리기는 했습니다). 날짜·월 단위 조회의 상한을 10,000행으로 올렸습니다. 2025-11~12 소위원회 조회가 70건에서 116건이 됩니다.
- **여러 구간 중 하나가 실패하면 전부 오류가 되던 문제**: 기간을 날짜·월·연도로 나눠 조회할 때 한 구간이 시간 초과되면 받은 구간까지 버렸습니다. 받은 구간은 싣고 실패한 구간을 `section_errors`(`meetings.<구간>(제N대)`)와 `INCOMPLETE`로 알립니다. 모든 구간이 실패하면 전과 같이 오류입니다.
- **조회하지 못한 범위가 있는데 0건이면 `NOT_FOUND`로 답하던 문제 (모든 도구)**: `coverage`에 덜 받은 항목이 있으면 0건이어도 `TRUNCATED`입니다. 임기 경계에 걸친 조회(`ages`)가 0건일 때 `OK`로 나가던 것도 `NOT_FOUND`로 바로잡았습니다.

### Changed

- 본회의·위원회 회의 조회에 `date_to`만 주면 거절합니다. 전에는 무시되어 올해 회의가 나왔으므로, 이 호출에 기대던 결과는 원래도 요청과 달랐습니다. `date_from`을 함께 주세요.
- 국정감사·공청회 등 회의록 목록은 `age` 없이 지난 국회의 날짜를 주면 그 대수를 조회합니다(전에는 22대를 조회해 0건). 22대만 보려면 `age=22`를 주세요.
- 소위원회 조회(`date_from` 지정)의 항목에 `출처`가 붙고, 위원회 회의 목록에서 온 회의는 `회의명`·`안건수`·`안건`·`영상URL`을 함께 싣습니다. 응답 `source`의 문구가 바뀌었습니다.
- 회의록 목록 응답에 `age`(또는 `ages`)가 늘 실립니다.
- `assembly_org(type="committee", lang="en")`에 `include_members`를 주면 위원 명단을 붙일 수 없다고 `ignored_filters`로 알립니다(위원 명단은 한국어 위원회명으로만 묶을 수 있습니다). 영문 목록에는 `간사`가 없습니다.

### Added

- `tests/unit/meeting-invariants.test.ts` — 성질 시험 4종: 기간을 쪼갠 합집합과 한 번에 조회한 결과가 같다 / 결과의 날짜는 요청 범위를 벗어나지 않는다 / 조회하지 못한 범위가 있으면 `OK`도 `NOT_FOUND`도 아니다 / 언어별 실제 응답 항목으로 출력이 채워진다.
- `src/tools/lite/meeting-period.ts` — 회의 조회 기간 계산을 `session-meeting.ts`에서 분리.

## [1.1.9] - 2026-12-30

1.1.8 공개 배포본 검토에서 나온 회의 조회 문제를 고치고, 1.1.0~1.1.8 검토에서 되풀이된 유형(틀린 결과가 `OK`로 나가는 것)을 모든 도구에서 미리 찾아 고쳤습니다. 도구와 인자 이름은 그대로입니다.

### Fixed

- **임기 경계에 걸친 기간에서 새 국회의 회의가 빠지던 문제**: `assembly_session(type="meeting", meeting_type="본회의", date_from="2024-05-28", date_to="2024-06-05")`가 21대 회의만 줬고, `date_from="2024-05"`는 0건이었습니다. `age`를 주지 않으면 기간이 걸친 대수를 모두 조회해 합치고(`ages`), `age`를 주면 그 대수만 봅니다.
- **회의 상세의 다음 쪽 안내**: 안내에 `page_size`가 빠져 `page_size=50`으로 받다가 안내를 따르면 51~100번째가 빠졌습니다. 안내와 새 필드 `next_args`에 받은 `page_size`를 그대로 싣고, 마지막 쪽에서는 "마지막"이라고 적습니다. 원자료 대조용 `query_assembly` 호출은 목록마다 따로 적습니다(전에는 `VCONFBILLLIST·VCONFBLLLIST`를 한 코드처럼 적었습니다). `coverage`에 `remaining`을 더했습니다.
- **하루 안건이 500건을 넘으면 회의별 안건 수가 틀리던 문제**: 2025-11-30 기획재정위원회는 안건 1,082건 중 500건만 받아 N053822의 안건 수가 764가 아니라 182로 나왔습니다. 안건을 끝까지 받아 묶고, 상한(5,000건)을 넘으면 `coverage.agenda_rows`와 `TRUNCATED`로 알립니다.
- **소위원회 전용 목록이 비면 회의가 없다고 답하던 문제**: 전용 목록(`VCONFSUBCCONFLIST`)은 일부 회의만 싣습니다. 비어 있으면 같은 조건으로 일반 위원회 회의 목록에서 소위원회 회의를 찾아 `source`와 함께 주고, 거기에도 없으면 0건의 범위를 `notice`에 적습니다.
- **회의 조회의 날짜**: `date_from="2024-05", date_to="2024-06"`처럼 형식이 섞이면 `date_to`가 버려졌고, 날짜가 아닌 값도 그대로 통과했습니다. 연·월은 그 기간의 첫날·마지막 날로 펴서 쓰고, 형식이 틀리거나 순서가 뒤집히면 `INVALID_PARAMETER`입니다. 국정감사·공청회 등 회의록 목록도 `date_to`까지의 범위로 거릅니다.
- **받은 인자를 말없이 쓰지 않던 문제 (모든 도구)**: 표결 상세의 `keyword`, 영문 일정의 `date_from`처럼 선택된 모드가 읽지 않는 인자를 `ignored_filters`와 `notice`로 알립니다. 쪽을 나누지 않는 조회에 `page=2` 이상을 주면 같은 결과가 다시 온다는 것도 알립니다. 계류 청원의 `age`, 위원회를 지정하지 않은 `include_members`·`include_resources`도 같습니다.
- **일부만 받고 `OK`로 답하던 조회**: 합계·명단처럼 전체가 필요한 목록(위원 명단, 정당 통계, 청원 통계·동의자, 의원별 표결, 일정, 통계 표, 예산 심사, 의원 경력)을 다 받지 못하면 `coverage`의 `upstream.<API코드>`와 `TRUNCATED`로 알립니다. 위원회 이름 검색이 목록의 앞쪽(20건·100건)에서만 찾던 것도 고쳐 전체(360여 건)에서 찾습니다.
- **실패를 `OK`로 답하던 조회**: 의원 분석의 최근 표결 조회 실패는 `section_errors.votes`, 의안 상세의 예산 심사 조회 실패는 `section_errors.budget`으로 남겨 `INCOMPLETE`가 됩니다. 국민참여입법센터·국회예산정책처가 자료 대신 점검 화면(HTML)을 돌려주면 "없음"이 아니라 오류입니다.
- **다음 쪽 안내 (모든 도구)**: `page_size`를 준 호출의 `next`에 같은 `page_size`를 싣습니다. `research_data`는 고정 문구 `page=2` 대신 실제 다음 쪽만 안내합니다.
- 통계 표가 모두 비었을 때 `OK`가 아니라 `NOT_FOUND`입니다. 조건에 맞는 회의록이 없으면 조건과 무관한 부가 보고서를 붙이지 않습니다.
- 의원 분석(`analyze=true`)에서 조건에 맞는 의원이 여럿이면 첫 번째만 분석했다는 것과 나머지 후보(`candidates`)를 함께 줍니다.

### Changed

- `assembly_org(type="committee")`는 `page`·`page_size`를 주지 않으면 위원회 전체를 돌려줍니다(전에는 앞 20건을 전체처럼 줬습니다). 쪽을 나누려면 `page`·`page_size`를 주세요.
- 체험 모드(인증키 없음)는 전체가 표본(5건)보다 많으면 어느 쪽을 요청했든 `LIMITED`입니다. 회의 상세도 체험 모드에서는 다음 쪽을 안내하지 않습니다.
- 회의 조회에 날짜 형식이 아닌 `date_from`·`date_to`를 주면 거절합니다(`YYYY`, `YYYY-MM`, `YYYY-MM-DD`).
- 의원 분석의 경력·위원회 경력은 앞 10건이 아니라 전체를 싣습니다.
- 앞의 몇 건만 싣는 부가 목록에 전체 건수를 더했습니다: `audit_reports_total`, `investigation_reports_total`, `explanations_total`, `amendment_targets_total`, `resources_total`.

### Added

- 예상 문제 탐침 테스트(`tests/unit/contract-probes.test.ts`): 도구의 모든 모드에 나머지 인자를 하나씩 더한 1,000개 이상의 호출 모양을 만들고, 상위 API를 실패·오류 코드·점검 화면·빈 응답·"더 있음"·체험 모드로 바꿔 가며 응답이 그 사실을 드러내는지 판정합니다. 새 도구나 모드가 같은 실수를 하면 테스트에서 걸립니다.

## [1.1.8] - 2026-12-29

1.1.7 공개 배포본 검토에서 나온 문제를 고쳤습니다. 도구와 인자 이름은 그대로입니다.

### Fixed

- **회의 상세가 100건에서 멈추고도 `OK`로 오던 문제**: `assembly_session(type="meeting", conf_id="N053823")`은 의안 318건 중 100건만 주면서 전체 건수도 경고도 없었고, `page=2`를 줘도 같은 100건이었습니다. 이제 의안·안건·부록 중 한 쪽에 다 담지 못한 목록을 `coverage`(`total`, `returned`, `from`)로 알리고 응답은 `TRUNCATED`가 됩니다. `page`를 올리면 다음 100건을 주며, `notice`에 다음 호출과 원자료 대조 방법(`query_assembly`의 `VCONFBILLLIST`·`VCONFBLLLIST`)을 적습니다. 하위 목록 조회 실패는 전과 같이 `section_errors`와 `INCOMPLETE`입니다.
- **빈 `bill_name`이 `keyword`를 지우던 문제**: `assembly_bill(keyword="소득세법", bill_name="")`이 검색어 없는 22대 전체 22,297건을 `OK`로 줬습니다(`strict=true`에서도). 빈 문자열과 공백뿐인 값은 인자 정리 단계에서 "주지 않은 인자"로 지웁니다. 모든 도구에 적용됩니다.
- **간편 상세의 발의자 명단 조회 실패가 `OK`로 오던 문제**: `assembly_bill(bill_id=…)`에서 발의자 조회가 실패하면 명단만 빠졌습니다. 기본정보는 그대로 주되 `section_errors.proposers`를 남겨 `INCOMPLETE`가 됩니다. 명단이 실제로 비어 있는 경우는 `OK`입니다.
- **넓힌 검색 안내가 대수를 빠뜨리던 문제**: `age=21`로 검색한 결과의 `next`가 `bill_type="all"`만 안내해, 따라 하면 22대 결과가 나왔습니다. 안내에 `age`를 유지합니다. 영문 검색(`lang="en"`)에서는 한글 통합 검색을 안내하지 않습니다.

### Changed

- `assembly_session(conf_id=…)`에 회의의 대수와 다른 `age`를 주면 `INVALID_PARAMETER`입니다(의안 상세와 같은 기준). `age`를 빼면 됩니다.
- `assembly_session(conf_id=…)`의 `page`·`page_size`가 하위 목록의 쪽으로 쓰입니다. `page_size`를 생략하면 100건입니다. 100건 이하인 회의의 응답은 전과 같습니다.
- 100건을 넘는 회의의 상세는 `OK`가 아니라 `TRUNCATED`입니다.

## [1.1.7] - 2026-12-29

1.1.6 공개 배포본 검토에서 나온, 검색 조건이 말없이 빠지던 문제를 고쳤습니다. 모두 `assembly_bill`이며 도구와 인자 이름은 그대로입니다.

### Fixed

- **처리 완료·최근 본회의 검색에서 위원회 조건이 빠지던 문제**: `assembly_bill(status="processed", bill_name="소득세법", committee="교육위원회")`이 모든 위원회를 합친 87건을 `OK`로 줬습니다(`status="recent"`는 4건). 이 두 API는 소관위를 `CURR_COMMITTEE`로 받는데 기본 검색의 이름(`COMMITTEE`)을 보냈고, 열린국회정보는 모르는 인자 이름을 오류 없이 무시합니다. 이제 교육위원회는 0건(`NOT_FOUND`), 기획재정위원회는 49건·2건으로 원자료와 같습니다. 기본·계류·통합 검색의 위원회 조건은 그대로입니다.
- **영문 검색이 의안명 조건을 반영하지 않던 문제**: `lang="en", status="recent"`에 어떤 `bill_name`을 줘도 1,485건이 나왔습니다. 영문 API는 의안명을 `BILL_NM`으로 받습니다. 이제 `Spec`은 164건, 없는 제목은 0건으로 원자료와 같습니다.
- **영문 검색이 처리된 의안을 "계류"로 표시하던 문제**: 영문 API에는 본회의 결과 필드가 없어 기본값 "계류"가 채워졌습니다. `본회의의결일`과 `소관위원회`를 원자료 그대로 싣고 `처리상태`는 "결과 미제공"으로 둡니다. 의결일만으로 가결·부결을 짐작하지 않습니다.
- **통계의 보조 표 조회 실패가 `OK`로 오던 문제**: 위원회별 계류 표(`pending_stats`)나 역대 통계(`historical_stats`)의 조회가 실패하면 항목이 말없이 빠졌습니다. 이제 그 항목에 `error`를 싣고 응답이 `INCOMPLETE`가 됩니다. 성공한 표는 그대로 줍니다. 정상 조회했는데 자료가 없으면 `null`과 사유를 `notice`로 남깁니다.

### Changed

- 검색을 `src/tools/lite/bill-search.ts`로 옮기고, 조건별로 고른 API마다 받는 조건을 표 하나(`SEARCH_ROUTES`)로 관리합니다. 상위 API에 보낼 인자와 `ignored_filters`·`strict` 검사가 같은 표를 씁니다. 표의 인자 이름이 API 명세에 있는지 테스트로 확인합니다.
- 영문 검색에 `age`·`committee`·`proposer`를 주면 `ignored_filters`에 실리고 `strict=true`에서는 `INVALID_PARAMETER`입니다. 영문 목록은 대수를 구분하지 않습니다(예전에도 `age`는 적용되지 않았습니다).
- 통계에서 현재 대수를 조회할 때는 역대 통계 API를 부르지 않습니다(임기가 끝난 대수만 자료가 있습니다). 지난 대수인데 행이 없으면 `historical_stats: null`입니다(예: 제21대).

## [1.1.6] - 2026-12-29

1.1.5 공개 배포본 검토에서 나온 세 가지를 고쳤습니다. 모두 `assembly_bill`이며 도구와 인자 이름은 그대로입니다.

### Fixed

- **지난 대수 통계에 현재 대수의 계류 표가 섞이던 문제**: `assembly_bill(mode="stats", age=21, stats_detail=true)`의 `pending_stats`에 22대 위원회별 계류 표(계 17,273건)가 실렸습니다. 이 표의 API(`BILLCNTRSVT`)는 대수 조건을 받지 않고 늘 현재 대수의 현황만 줍니다. 지난 대수에서는 이 API를 부르지 않고 `pending_stats: null`과 사유를 `notice`로 알립니다. 현재 대수에서는 표에 `scope`(대수·범위·출처·조회시각)를 함께 싣습니다. 총괄 표(`main`)와는 집계 단위·시점이 달라 계류 합계가 다를 수 있다는 점도 `scope`에 적었습니다.
- **간편 상세 조회가 대수를 검사하지 않던 문제**: `assembly_bill(bill_id="2206772", age=21)`이 22대 의안을 `OK`로 돌려줬습니다. `bill_detail`·`assembly_session`과 같은 검사를 써서, 의안에서 읽은 대수와 다른 `age`는 `strict`와 무관하게 `INVALID_PARAMETER`로 거절합니다. 의안번호와 의안ID 모두 같습니다.
- **통계·상세 모드가 쓰지 않는 조건을 말없이 버리던 문제**: `mode="stats"`에 `bill_name`을 주면 그 법률의 통계가 아니라 전체 통계가 아무 표시 없이 나왔고, `bill_id`와 `bill_name`을 함께 주면 `bill_name`이 무시됐습니다. 이제 모든 모드에서 반영하지 못한 조건을 `ignored_filters`와 `notice`로 알리고, `strict=true`면 조회 전에 거절합니다.
- **역대 의안 통계(`historical_stats`)가 한 번도 실리지 않던 문제**: 이 API는 대수를 `"20대 국회"` 형식으로 받는데 `"제20대"`를 보내 항상 0행이었습니다. 임기가 끝난 대수(제20대 이하)를 조회하면 그 대수의 행 하나를 싣습니다. 현재 자료가 없는 대수에서는 항목이 없습니다.

### Changed

- 모드별 허용 인자를 표 하나(`src/tools/lite/bill-args.ts`)로 관리합니다. 통계 모드는 `src/tools/lite/bill-stats.ts`로 나눴습니다.
- `ignored_filters`에 실리는 이름이 늘었습니다. 검색 모드의 `include_history`·`include_summary`·`stats_detail`, `status="recent"`가 아닌 검색의 `lang`, 추적 모드의 `include_summary`·`lang`, 선택된 모드와 다른 `mode`가 포함됩니다. `strict=true`로 호출하던 곳에서는 이런 조합이 새로 `INVALID_PARAMETER`가 됩니다.
- 1.1.5까지 `OK`였던 `assembly_bill(bill_id=…, age=다른 대수)`가 `INVALID_PARAMETER`가 됩니다. `age`는 생략하면 됩니다.

## [1.1.5] - 2026-12-29

1.1.4 공개 배포본 검토에서 나온, 정상(`OK`)처럼 보이지만 틀린 응답 세 가지를 막았습니다. 도구 이름은 그대로이고 `assembly_bill`에 `strict` 인자가 하나 늘었습니다.

### Fixed

- **지난 대수를 지정한 계류 검색이 현재 대수 의안을 돌려주던 문제**: `assembly_bill(age=21, status="pending", …)`이 22대 계류안 30건을 `OK`로 줬습니다. 계류 의안 API는 현재 대수의 자료만 갖고 있고 `AGE`를 보내도 무시합니다. 현재 대수가 아닌 `age`와 `status="pending"`을 함께 주면 `INVALID_PARAMETER`로 거절합니다(위원회를 함께 준 경우 포함). `age`를 생략하거나 현재 대수를 주면 그대로 조회합니다.
- **의안의 대수와 다른 `age`를 주면 표결이 빠지던 문제**: 22대 의안에 `bill_detail(bill_id="2206772", fields=["vote"], age=21)`을 주면 표결이 있는데도 `vote` 없이 `OK`였습니다. 의안에서 읽은 대수와 다른 `age`는 `INVALID_PARAMETER`로 거절합니다. `assembly_session(type="vote", bill_id=…, age=…)`도 같습니다. `age`는 생략하는 것이 안전합니다.
- **체험 모드에서 2쪽·3쪽이 1쪽과 같은 행을 주던 문제**: 인증키가 없으면 열린국회정보는 쪽 인자를 무시하고 늘 같은 앞 5건을 줍니다. 이제 그 5건 안에서 요청한 범위만 잘라 줍니다(`page_size=2`면 1쪽 2건, 2쪽 다음 2건, 3쪽 1건). 범위를 벗어난 쪽은 빈 목록과 `LIMITED`, 더 넘기지 말라는 `hint`로 답합니다. `query_assembly`를 포함한 모든 도구에 적용됩니다.
- 복제 폴더 이름이 `assembly-api-mcp`가 아니면 설치 테스트 1건이 실패하던 문제(테스트가 폴더 이름에 기대고 있었습니다).

### Added

- `assembly_bill`의 `strict`: `true`면 적용할 수 없는 조건이 있을 때(응답의 `ignored_filters`에 해당) 조회하지 않고 `INVALID_PARAMETER`로 거절합니다. 예: `bill_type="all"`과 `status="pending"`. 건수를 자동으로 집계할 때 씁니다. 기본은 예전처럼 경고만 합니다.
- `bill_detail`의 `vote`: 본회의 표결 기록이 없으면 항목을 빼지 않고 `null`로 줍니다. 조회 실패(`{ error }`, `INCOMPLETE`)와 구분됩니다.

### Changed

- 위 두 가지 대수 검사 때문에, 1.1.4까지 `OK`로 돌아오던 잘못된 대수 조합이 `INVALID_PARAMETER`가 됩니다.
- `bill_detail`에서 `vote`를 요청했는데 표결 기록이 없으면 응답에 `vote: null`이 들어갑니다(예전에는 키가 없었습니다).

## [1.1.4] - 2026-12-29

1.1.3 공개 배포본을 실데이터로 검토한 결과에서 나온 문제를 고쳤습니다. 잘못된 다음 쪽 안내와, 일부만 조회했는데 `OK`로 답하던 경우입니다. 도구 이름과 인자는 그대로입니다.

### Fixed

- **`query_assembly`의 `params`에 `pIndex`를 넣으면 다음 쪽 안내가 틀리던 문제**: `params={"pIndex":4,"pSize":5}`로 4쪽을 받았는데 `next`가 `page=2`를 가리켜, 따라가면 이미 받은 쪽으로 돌아갔습니다. `params`의 `pIndex`·`pSize`를 호출 전에 `page`·`page_size`와 한 쌍으로 합치고, 그 값으로 요청과 안내를 모두 계산합니다. 두 곳의 값이 다르면 `INVALID_PARAMETER`입니다.
- `params`의 `pIndex`·`pSize`에 0·음수·소수를 넣으면 `NOT_FOUND`나 1쪽이 돌아오던 문제. 최상위 `page`와 똑같이 `INVALID_PARAMETER`로 거절합니다.
- **0건인데 `OK`로 답하던 문제**: 추적 모드(`keywords`)와 `bill_type` 검색이 0건일 때, 입력을 되돌려 준 `keywords`·`ignored_filters`를 결과로 잘못 세었습니다. `NOT_FOUND`와 재검색 안내를 줍니다.
- **공개 서버가 메모리 부족으로 재시작되던 문제**: HTTP 서버는 세션마다 도구 스키마를 새로 만들어 Full 프로필 한 세션이 힙을 약 3.4MB 썼습니다. 접속을 끊은 세션도 30분간 남아, 256MB 서버가 세션 20여 개에서 강제 종료됐습니다(2026-12-29 18:33 KST, Fly 기록 `oom_killed=true`). 재시작되는 몇 초에서 십여 초 동안 요청이 실패하거나 늦었습니다. 스키마를 세션 간에 함께 쓰도록 바꿔 세션당 약 0.26MB가 됐습니다. 힙을 96MB로 제한한 로컬 시험에서 예전에는 세션 10여 개에서 죽었고, 지금은 세션 20개와 조회 120건을 135MB 안에서 마칩니다.
- **체험 모드 추적이 `page_size`보다 많이 담던 문제**: 인증키 없이 `page_size=2`를 줘도 5건이 왔습니다. 키워드별로 `page_size`건까지만 담고, 전체 건수는 `keyword_totals`에 그대로 둡니다.

### Added

- **조회 범위 `coverage`**: 일부만 조회하거나 담은 항목이 있으면 전체 건수(`total`)와 담은 건수(`returned`)를 알리고 `status`가 `TRUNCATED`가 됩니다. 담기지 않은 것을 "없음"으로 읽지 않게 하기 위해서입니다.
  - 추적 모드의 처리 경과는 앞의 5건만 조회합니다. 6건 이상이면 `coverage.histories.not_loaded`에 조회하지 않은 의안번호가 실립니다.
  - `bill_detail`의 제안자·회의·회의록을 `page_size`에서 끊었으면 `coverage.proposers`, `coverage["meetings.committee_meetings"]`, `coverage.minutes` 등으로 알립니다. 예전에는 13건 중 2건만 주고 `OK`였습니다.

### Changed

- `status: "TRUNCATED"`의 뜻이 넓어졌습니다. 응답이 길어 줄인 경우에 더해, 조회 범위를 끊은 경우(`coverage`)에도 씁니다. 1.1.3에서 `OK`였던 일부 응답이 `TRUNCATED`로 바뀝니다. `status === "OK"`만 성공으로 처리하던 자동화는 `TRUNCATED`도 자료가 있는 응답으로 다뤄야 합니다.
- `query_assembly`가 `params` 안의 `pIndex`·`pSize`를 상위 API에 그대로 넘기지 않고 `page`·`page_size`로 옮겨 보냅니다. 결과는 같습니다.

### 1.1.3에서 올릴 때

추적 모드의 `histories[의안번호]`는 1.1.3부터 원시 행 배열이 아니라 처리 경과 객체입니다. 배열을 기대하던 코드는 이렇게 바꿉니다.

```js
// 1.1.2까지: histories["2212749"][0].JRCMIT_NM
// 1.1.3부터: histories["2212749"]["소관위원회"]
const history = payload.histories?.[billNo];
const committee = Array.isArray(history) ? history[0]?.JRCMIT_NM : history?.["소관위원회"];
```

추적 응답의 `total`은 이번 응답에 담은 의안 수(중복 제거 후)이고, 키워드별 전체 건수는 `keyword_totals`입니다.

## [1.1.3] - 2026-12-29

공개 서버를 다른 국회 MCP와 비교 실측한 검토에서 나온 문제를 고쳤습니다. 도구 이름과 Lite 6 / Full 11 구성은 그대로입니다.

### Fixed

- **추적 모드가 다른 의안의 심사 이력을 붙이던 문제**: `assembly_bill(keywords=…, include_history=true)`가 필터를 무시하는 `BILLJUDGE`를 법안명으로 불러, 응답은 `OK`인데 21대의 무관한 의안 이력이 붙었습니다. 이 API를 쓰지 않고, 의안번호로 확정한 그 의안의 처리 경과(소관위→법사위→본회의→공포)만 붙입니다. 요청과 다른 의안의 자료가 돌아오면 붙이지 않고 `INCOMPLETE`로 알립니다.
- **추적 모드의 소관위 회의가 빈 항목(`{}`)으로 나오던 문제**: 없는 필드명을 읽고 있었습니다. `bill_detail`과 같은 변환 함수를 쓰도록 합쳤습니다(`회의명`, `회의일`, `결과`).
- **긴 응답을 줄인 뒤 다음 쪽이 건너뛰던 문제**: 50건을 요청해 25건만 실린 응답의 `next`가 `page=2`를 가리켜 26~50번째가 빠졌습니다. 줄인 응답은 `status`가 `TRUNCATED`이고, `next`가 남은 건수에 맞는 `page_size`와 `page`를 함께 안내합니다. 안내만 따라가면 빠지거나 겹치는 행이 없습니다.
- **제안이유를 "제공되지 않는다"고 안내하던 문제**: `BPMBILLSUMMARY`로 조회할 수 있습니다. 아래 Added 참고.
- `page=0`·음수·소수와 `page_size=0`이 통과하던 문제. `INVALID_PARAMETER`로 거절합니다.

### Added

- **제안이유 및 주요내용**: `assembly_bill(bill_id=…, include_summary=true)`, `bill_detail(bill_id=…, fields=["summary"])`. 조문 전문은 아닙니다. 등록된 내용이 없으면 `null`, 조회에 실패하면 `INCOMPLETE`입니다.
- 추적 모드가 `bill_type`을 받습니다. 위원회 대안·정부 제출안까지 키워드로 추적할 수 있습니다. 예전에는 조용히 무시됐습니다.
- 추적 모드 응답의 `keyword_totals`(키워드별 전체 건수)와 `ignored_filters`(적용되지 않은 인자). `bill_type` 검색의 `ignored_filters`.
- 의안 상세의 `조회시각`: 열린국회정보에서 그 기록을 받아 온 시각.
- `discover_apis`·`query_assembly` 카탈로그에 `ALLBILLV2`, `BPMBILLSUMMARY` 추가(공식 API 목록에 없어 빠져 있었습니다).
- 환경변수 `CACHE_TTL_BILL`(기본 300초).

### Changed

- **성능**: 추적 모드의 부가 조회(처리 경과·소관위 회의·회의록)를 의안별·종류별로 차례로 기다리지 않고 한꺼번에 보냅니다. `bill_type`을 준 추적은 검색 결과에 처리 경과가 들어 있어 추가 호출이 없습니다.
- **성능**: 의안ID(`BILL_ID`)가 들어간 요청은 캐시하지 않았으나, 의안 1건 조회(`BILL_ID`·`BILL_NO`)를 5분간 캐시합니다. 같은 의안의 상세·회의·표결을 다시 볼 때 상위 API를 부르지 않습니다. 의안번호 조회는 1시간에서 5분으로 줄었고, 만료된 값은 돌려주지 않고 새로 받습니다.
- **성능**: 통계 모드의 7개 API, 의안ID로 조회한 상세의 기본정보·발의자를 동시에 조회합니다.
- 추적 모드의 `histories`는 원시 행 배열에서 처리 경과 객체로, `committee_meetings`·`bill_meetings`는 정리된 필드로 바뀌었습니다. 실패 영역 이름은 `history`에서 `histories`로 바뀌었습니다.
- 약칭 검색(`인공지능기본법`)이 0건일 때 핵심어로 다시 찾도록 안내합니다.
- `assembly-bill.ts`에서 추적 모드를 `bill-track.ts`로, 의안 부가 조회를 `shared/bill-sections.ts`로 나눴습니다.

## [1.1.2] - 2026-12-29

### Fixed

- `/mcp`가 브라우저의 사전 요청(OPTIONS)에 400을 돌려주고 CORS 헤더가 없어, 브라우저에서 직접 접속하는 MCP 클라이언트가 연결하지 못하던 문제. 사전 요청에 204로 답하고 `Mcp-Session-Id`를 읽을 수 있게 노출합니다.

## [1.1.1] - 2026-12-29

### Changed

- `TRUST_PROXY`는 믿을 헤더 하나를 고릅니다: `fly`(Fly-Client-IP) 또는 `xff`(X-Forwarded-For의 맨 오른쪽 주소, `true`도 같은 뜻). 두 헤더를 함께 믿지 않습니다.
- 본문 크기·시간 제한에 걸린 MCP 요청은 읽기를 멈추고 연결을 끊습니다. 서버에 헤더·요청 시간 제한을 둡니다.

## [1.1.0] - 2026-12-29

1.0.0에서 남겨 둔 항목을 정리했습니다. 도구 이름과 Lite 6 / Full 11 구성은 그대로입니다.

### Fixed

- **위원회 대안 검색**: `assembly_bill(bill_type="alternative")`가 법안명을 전달하지 않아 무관한 고정 목록(33건)을 돌려주던 문제. 의안정보 통합 API로 바꿔 법안명·위원회·대수로 거릅니다.
- **날짜 범위 회의록**: 달이나 해를 넘기는 범위(`이번주` 등)에서 빈 결과가 나오던 문제. 2주 이내는 날짜별, 6개월 이내는 월별로 조회합니다.
- **위원 명단**: `committee_detail(committee_name=…, include_members=true)`가 명단을 돌려주지 않던 문제.
- **세션별 로그**: 원격 서버에서 로그 알림이 마지막에 접속한 클라이언트에게만 가던 문제. 도구를 호출한 세션에만 전달합니다.
- **응답 시간 제한**: 응답 헤더만 오고 본문이 멈추는 경우에도 10초 제한이 적용됩니다.
- **CLI**: `lawmaking --diff`가 무시되던 문제, `recent`·`cross`가 대수를 고정해 쓰던 문제, 한글 표의 열이 어긋나던 문제.
- 키 자리에 자리표시자(`${user_config.api_key}`, `YOUR_API_KEY` 등)가 그대로 오면 키가 없는 것으로 다룹니다. Claude Code 플러그인에서 키를 비워 둬도 동작합니다.
- 아주 긴 날짜 범위를 주면 목록을 먼저 만든 뒤 한도를 검사하던 문제.

### Added

- `assembly_bill`의 `bill_type`: `government`(정부 제출), `all`(의원·위원장·정부 모두). 기본 검색(의원 발의안) 결과에는 범위를 넓히는 호출이 `next`로 붙습니다.
- CLI가 npm 패키지에 포함됩니다: `npx -y assembly-api-mcp cli <명령>`. `tools`, `call <도구> --인자 값`으로 MCP 도구를 같은 응답 형식으로 실행합니다. 종료 코드 0(성공)/1(조회 실패)/2(사용법 오류).
- `npx -y assembly-api-mcp --version`.
- 원격 서버 운영 설정: `SHARE_SERVER_KEY`, `TRUST_PROXY`, `MAX_SESSIONS`, `MAX_SESSIONS_PER_IP`, `REQUESTS_PER_MINUTE`. 주소별 요청 수 제한(기본 분당 120건, 초과 시 429와 `Retry-After`)과 주소별 세션 수 제한(기본 20)을 둡니다. JSON-RPC 묶음은 메시지 수만큼 세고(한 번에 20개까지), MCP 요청 본문은 1MB·10초로 제한합니다. 프록시 헤더는 IP 주소 형식일 때만 받아들입니다.
- 서버 키를 빌려 쓰는 접속에는 instructions로 한도 공유를 알립니다.
- `/health` 응답에 `version`.
- OpenAPI 스펙에 400·429 응답.

### Changed

- 원격 서버의 모든 세션이 캐시를 함께 씁니다. 캐시에는 개수(500)와 크기(약 24MB) 상한이 있습니다. 서버 시작 때의 사전 로드가 실제 세션에 쓰입니다.
- CLI `lawmaking`의 `--key`는 모든 종류에서 검색어입니다. 입법예고 차수는 `--diff`로 줍니다.
- 설정 로더와 HTTP 서버 코드를 정리했습니다 (`src/http/`, `src/cli/`). `loadRemoteConfig()`는 전송 방식만 다른 `loadConfig()`입니다.
- CI가 테스트 코드까지 타입 검사합니다 (`npm run typecheck`). 플러그인 스캐너 액션을 현재 버전으로 올렸습니다.
- 문서에서 확인되지 않은 호출 한도 수치(월 10,000건)를 뺐습니다.

## [1.0.0] - 2026-12-29

"쉬운 설치, 믿을 수 있는 응답" 릴리스. 도구 이름과 Lite 6개 / Full 11개 구성은 그대로입니다. 응답 형식과 REST API 응답이 바뀌었으니 [MIGRATION.md](../MIGRATION.md#v07--v10)를 확인하세요.

### Fixed
- **서버 비정상 종료** — 캐시 사용 중 API 호출이 실패하면 처리되지 않은 거부(unhandled rejection)로 프로세스가 종료되던 문제
- **오류가 "0건"으로 보이던 문제** — 열린국회정보의 오류 응답(`ERROR-290` 인증키, `ERROR-300` 필수 인자 누락, `ERROR-310` 없는 API 등)을 성공으로 처리하던 문제. 이제 원인과 해결 방법이 담긴 오류로 반환
- **`sample` 키** — 열린국회정보가 더 이상 받지 않는 `sample` 키를 기본값으로 보내 모든 호출이 실패하던 문제. 키가 없으면 체험 모드(호출당 5건)로 동작
- **assembly_bill** — 의안 상세가 대부분 `null`이던 문제, 의안번호(예: `2223695`)로 조회 불가, 통계(`mode=stats`) 5종이 0건, 위원회 계류법률안 조회 실패
- **bill_detail** — 심사경과·이력이 비어 있던 문제, 발의자·회의·회의록·표결 조회
- **assembly_session** — 일정 기간 조회가 0건(최근 100건만 훑던 방식), 의안별 표결에 찬반 집계·의원별 표결 누락, 회의록이 안건 단위로 중복 반환, 국정감사 등 회의록 목록이 빈 객체
- **assembly_member** — 영문 조회가 빈 객체, 역대 국회(`scope=history`) 조회 실패, 종합 분석의 표결이 의원 본인 표결이 아니던 문제, 의원 청원·발언영상·의정보고서 조회 실패
- **research_data** — 존재하지 않는 API 코드 3종 사용, 검색어가 무시되던 문제
- **petition_detail / assembly_org(petition)** — 통계 0건, `status=all` 키워드 검색 0건, 상세 필드 불일치
- **assembly_org** — 입법예고 검색이 첫 페이지 안에서만 걸러지던 문제, 입법센터 `page_size` 무시, 보도자료 HTML 잔재
- **discover_apis** — 호출할 수 없는 `INF_ID`만 반환하던 문제, `page_size`가 검색 범위를 줄이던 문제
- `total`이 "반환 건수"였던 곳을 실제 전체 건수로 수정
- NABO 디버그 로그에 인증키가 남던 문제
- **본회의 처리안건 API 코드** — 법률안·예산안·결산·기타 코드가 서로 뒤바뀌어 `vote_type`이 다른 종류의 안건을 반환하던 문제
- 역대 의원 검색에서 `age` 조건이 첫 페이지 안에서만 적용되던 문제, 이전 대수 의안·청원 번호 조회가 현재 대수로 고정되던 문제
- 달력에 없는 날짜(`2026-13`, `2026-02-30`)를 조용히 받아들이던 문제

### Added
- **내장 API 카탈로그** — 공식 명세서에서 추출한 281개 API의 호출 코드·필수/선택 인자·출력 필드 (`scripts/build-catalog.ts`로 갱신)
- **discover_apis** — `api_code`를 주면 인자 설명·예시·출력 필드 상세 반환
- **query_assembly** — 호출 전에 필수 인자 누락을 알려 줌
- **키 없이 시작** — `ASSEMBLY_API_KEY` 없이도 서버가 시작됨 (체험 모드, 호출당 5건, `status: "LIMITED"`)
- **응답 봉투** — 모든 도구 응답에 `status`(`OK`/`NOT_FOUND`/`LIMITED`/`INCOMPLETE`/오류 코드), `returned`, `notice`, `hint`(결과가 없거나 오류일 때 해결 방법), `next`(이어서 쓸 호출), `truncated`(약 40,000자 초과 시 줄인 내역)
- **입력 정규화** — 정당·위원회 약칭(민주당, 법사위), "박주민 의원", "제2223695호", 날짜 표기(20261229, 2026.12.29, 오늘, 이번주, 이번달)
- **서버 안내문과 annotation** — MCP `instructions`로 도구 선택 방법 전달, 모든 도구에 `title`·`readOnlyHint`
- **Claude Code 플러그인** — `/plugin marketplace add hollobit/assembly-api-mcp` (원격 서버 연결 + 사용 안내 skill)
- **설치 마법사 개선** — `setup --yes --key … --client …` 비대화형 설치, Cursor·Windsurf·Gemini CLI·Codex 지원, 키 검증, 설정 백업
- **원격 서버 헤더 인증** — `apikey` / `x-api-key` / `Authorization: Bearer` (URL `?key=`도 계속 지원)
- **MCP Registry 등록 파일** `server.json`, 버전 일치 검사 `scripts/check-versions.mjs` (CI)
- **assembly_bill** — `keyword`(= `bill_name`), `stats_detail`
- REST `/api/org` 추가, `/api/legislation/notices`를 Lite에서도 제공
- 응답 문자열 정리 — HTML 엔티티·태그·CDATA·CRLF 제거
- 오류 코드 세분화 — `AUTH_ERROR`, `MISSING_PARAMETER`, `INVALID_PARAMETER`, `UNKNOWN_API`, `RATE_LIMITED`, `UPSTREAM_ERROR`, `REQUEST_TIMEOUT`, `NETWORK_ERROR`

### Changed
- 일정 조회에서 날짜를 생략하면 "오늘부터 2주"를 반환 (기존: 최신 등록순 일부)
- 의원 1명 검색 시 인적사항만 반환하고, 의정활동은 `analyze=true`일 때만 조회 (응답 크기 약 13,000자 → 1,500자)
- 일부 응답의 항목 이름이 실제 데이터에 맞게 바뀜 (예: 표결 상세 `member_votes`, 회의록 `안건` 배열). 자세한 내용은 [MIGRATION.md](../MIGRATION.md)
- `zod`를 직접 의존성으로 선언, 버전 문자열 단일 출처(`src/version.ts`)
- **REST API** — MCP 도구와 같은 핸들러를 사용. 쿼리 인자는 도구 인자와 같고, 응답은 `{success, data: {status, …}}`, 오류는 종류에 맞는 HTTP 상태(400/401/404/429/502/504). `/openapi.json`은 도구 스키마에서 생성
- 표결 목록 기본값이 "의안별 표결현황"(표결이 이뤄진 모든 안건)으로 바뀜. 종류별 목록은 `vote_type`
- `assembly_bill(mode="stats")` 기본 응답을 총괄·발의주체별로 줄임 (전체는 `stats_detail=true`)
- `assembly_org(type="lawmaking", keyword=…)`가 입법현황을 법령명으로 검색 (기존: 입법계획)
- 오류 응답에 `status` 추가 (`code`는 같은 값으로 유지)

### Removed
- 어디서도 쓰지 않던 옛 도구 모듈 21개 파일과 REST 전용 중복 핸들러(`src/openapi/handlers.ts`)
- `fly.toml`의 `ASSEMBLY_API_KEY = 'sample'`

## [0.7.0] - 2026-04-12

### Added
- **nabo.go.kr 3개 API 통합** — 보고서 자료 검색, 정기간행물, 채용정보
- **get_nabo MCP 도구** (Full 프로필) — `type=report|periodical|recruitments`
- **REST API `/api/nabo`** — Full 프로필에서 HTTP로 NABO 데이터 접근
- **도구 수 변경** — Lite 유지 (6개), Full 10개 → **11개** (+get_nabo)
- **API 소스 3개** — 국회 + lawmaking + NABO
- **API 커버 287개** (276개국회 + 8 국민참여입법센터 + 3개 NABO)
- [docs/legislative-lifecycle.md](legislative-lifecycle.md) 입법 라이프사이클 완전 가이드

### Changed
- NABO API Key 발급 링크 추가 (README)

## [0.6.0] - 2026-04-11

### Added
- **assembly_org 확장** — `type=lawmaking`으로 입법현황/계획/예고, 행정예고, 법령해석례, 의견제시사례 접근 (14개 엔드포인트)
- **279개 API 코드 등록** (271국회 + 8 국민참여입법센터)

### Changed
- Lite/Full 도구 수 변경 없음 (6/10개 유지, 파라미터 확장만)
- **fast-xml-parser 의존성 추가** — lawmaking API XML 응답 파싱

### Security
- lawmaking API URL 도메인 수정

## [0.5.0] - 2026-04-09

### Added
- **271개 API 코드 일괄 발굴** (98.2%) — 자동 발굴 스크립트로 276개 중 271개 코드 확인
- **107개 API 전용 도구 통합** (39% 커버율) — Tier 1~3 단계적 통합 완료
- **ALLBILL 의안정보 통합 API** — 의안 심사경과(소관위→법사위→본회의→공포) 자동 포함
- **역대 국회 데이터** — `assembly_member(scope="history")`로 역대 의원/선거/의장 13개 API 접근
- **국정감시 확장** — 국정조사/시정연설/인사청문/토론회 회의록 + 결과보고서
- **영문 API 지원** — 4개 도구에 `lang="en"` 파라미터
- **보도자료/연구자료 확장** — `assembly_org(type="press")`, `research_data(source="future")`
- **정당 의석수 통계** — `assembly_member(mode="party_stats")`

### Changed
- Lite/Full 도구 수 변경 없음 (기존 사용자 영향 없음)

## [0.4.0] - 2026-04-08

### Added
- **Lite/Full 프로필 도입** — 23개 도구를 6개(Lite) / 11개(Full) 프로필로 통합
- **도메인 엔티티 기반 도구 설계** — assembly_member, assembly_bill, assembly_session, assembly_org

### Changed
- **도구 이름 전면 변경** (Breaking Change) — 기존 v0.3 도구를 사용 중이었다면 마이그레이션 필요
- Lite 프로필: 23개 → 6개 도구 (토큰 73% 절감)

### Migration Required
v0.3에서 업그레이드하는 경우: [MIGRATION.md](MIGRATION.md) 참조

## [0.3.0] - 2026-04-07

### Added
- 23개 개별 MCP 도구 제공
- REST API 엔드포인트 (18개)
- MCP SDK 기반 서버

---

## Upgrade Guide

### v0.4.0 이상으로 업그레이드

v0.4.0부터 도구 이름이 바뀌었습니다.
v0.3에서 옮겨 오는 경우 [MIGRATION.md](MIGRATION.md)를 참고하세요.

### 최신 버전으로 업그레이드

```bash
git pull origin main
npm install
npm run build
```

업데이트 후 `npm test`로 전체 테스트 실행을 권장합니다.
