# Migration Guide

- [v1.0 → v1.1](#v10--v11) — 위원회 대안 검색, CLI, 공개 서버 요청 수 제한
- [v0.7 → v1.0](#v07--v10) — 응답 형식, 인증키, REST API
- [v0.3 → v0.4](#v03--v04) — 도구 이름 통합

## v1.0 → v1.1

도구 이름과 Lite 6개 / Full 11개 구성은 그대로입니다. 대부분은 바꿀 것이 없습니다. 아래에 해당하면 확인하세요.

| 바뀐 점 | 1.0 | 1.1 |
|---|---|---|
| `assembly_bill(bill_type="alternative")` | 법안명을 무시하고 관계없는 목록을 돌려줌 (버그) | `bill_name`, `committee`, `age`로 실제로 거름. 같은 호출이라도 결과와 건수가 다릅니다 |
| `bill_type` 값 | `alternative` | `alternative`, `government`(정부 제출), `all`(의원·위원장·정부 모두) |
| CLI `lawmaking --type notice --key` | 입법예고 차수 | 검색어. 차수는 `--diff`로 줍니다 (예: 종료된 예고는 `--key 1` → `--diff 1`) |
| CLI 실행 | 저장소를 받아야 함 | `npx -y assembly-api-mcp cli <명령>`으로도 실행. 도구를 그대로 부르는 `tools`, `call` 추가 |
| HTTP 서버 (공개 서버 포함) | 요청 수 제한 없음 | 한 주소가 1분에 120번(기본값)을 넘기면 HTTP 429와 `Retry-After`, `status: "RATE_LIMITED"` |
| 회의 조회에 `date_to`만 줌 (1.1.10) | 무시하고 올해 회의를 돌려줌 (버그) | `INVALID_PARAMETER`. `date_from`을 함께 주세요 |
| 공청회·국정감사 등에 지난 국회의 날짜만 줌 (1.1.10) | 22대를 조회해 0건 | 그 날짜가 속한 대수를 조회하고 `age`/`ages`로 알림. 22대만 보려면 `age=22` |
| 소위원회·국정감사·공청회 등 회의록 목록에 `date_to`만 줌 (1.1.11) | 받아서 전용 목록 또는 그 대수의 처음부터 조회 | `INVALID_PARAMETER`. `date_from`을 함께 주세요 |
| 위원회·소위원회 회의 조회에 `keyword`를 줌 (1.1.11) | 안건명에 맞는 회의만 | 회의명(위원회·소위원회 이름)에 맞는 회의도 포함. 안건에 맞은 것만 쓰려면 항목의 `검색어일치`에 `안건`이 있는 것을 고르세요 |
| 소위원회 응답의 `sources`를 읽음 (1.1.11) | `dedicated`·`general`이 원자료 행 수 | 서로 다른 회의 수. 원자료 행 수는 `dedicated_rows` |
| 회의 조회에 `date_from`만 연도로 줌 (1.1.12) | 연 단위 한 번 조회, 안건 5,000행에서 끊김(2025년 소위원회 54건) | `date_to`를 같은 값으로 준 것과 같은 조회(310건). 응답의 `period`가 `2025`가 아니라 `2025-01-01~2025-12-31` |
| 위원회·소위원회·본회의 항목의 `안건수`를 `keyword`와 함께 읽음 (1.1.12) | 맞은 안건 수이거나 회의 전체 안건 수 | `keyword`가 있으면 `안건수` 대신 `일치안건수`·`전체안건수`(모르면 `null`)·`일치안건`. `keyword`가 없으면 `안건수`는 그대로이고 `전체안건수`가 같은 값으로 더해짐 |
| 국정감사의 `audit_reports`, `include_explanations`의 `explanations`를 읽음 (1.1.12) | 조건과 무관한 전체 목록의 앞 5건 (`*_total`과 함께) | 그 쪽에 실린 회의와 이어진 것만(연도·위원회 또는 회의록ID). 없으면 빈 배열. `audit_reports_total`·`explanations_total`은 없어지고 `related_scope`가 생김 |
| `coverage.period_years`로 잘린 기간을 판단 (1.1.12) | 4개 연도 한도에서만 잘림 | 안건 행 한도로도 잘림. `coverage.period_days`와 `next_args`를 보세요 |
| 응답이 줄었을 때 `next`의 "같은 범위 다시 받기"를 보고 그 쪽을 버림 (1.1.14) | 다음 위치가 맞지 않으면 그 쪽의 첫 행부터 다시 안내 | 그 안내는 없어짐. 늘 "다음 페이지"이고 받은 응답을 그대로 이어 붙임. 줄어든 쪽은 전보다 몇 건 덜 담길 수 있음 |
| `next_period_args`나 회의 상세 `next_args`에 옵션을 직접 다시 넣음 (1.1.14) | `include_explanations`·`age` 등이 빠져 있음 | 이번에 쓴 인자가 모두 들어 있음. 다시 넣지 않아도 됨 |
| `audit_reports=[]`를 "결과보고서 없음"으로 읽음 (1.1.14) | 구분할 방법 없음 | `related_scope.audit_reports.unmatched`가 있으면 이름으로 잇지 못한 것. `same_year_committees`에서 바뀐 위원회 이름을 확인 |
| 회의 목록의 다음 쪽을 `page`만 바꿔 직접 요청 (1.1.18) | 쪽마다 그때의 목록에서 잘라 줌 | 그대로 동작하지만 목록이 중간에 바뀌면 중복·누락이 생김. 응답의 `next_args`를 그대로 넘기면 `snapshot`이 함께 가서 같은 목록을 씀. `snapshot`이 거절되면(`INVALID_PARAMETER`) `snapshot`과 `page`를 빼고 1쪽부터 다시 받을 것 |
| `research_data`의 `cursor`를 `source`를 바꿔 다시 씀 (1.1.18) | 일부 기관만 담긴 `cursor`도 받음 | `cursor`에 없는 기관이 검색 대상에 있으면 `INVALID_PARAMETER`. `keyword`·`source`를 바꾸면 `cursor`와 `page`를 뺄 것 |
| `research_data`의 실패한 기관 묶음·`retry_cursor`를 읽음 (1.1.18) | `{기관, offset, error}`, `budget:25` | 직전 건수가 있으면 `known_total`과 `budget:25/26`. 복구 뒤 건수가 다르면 거절. `total`은 그 건수를 더한 값 |
| `bill_detail` 응답의 최상위 키를 고정으로 가정 (1.1.18) | 고른 항목만 | `disposition`이 늘 실림. 대안반영폐기된 원안의 안내는 고른 항목과 무관하게 대안을 가리킴 |
| `research_data`의 `cursor`를 직접 만들거나 다른 검색에 다시 씀 (1.1.17) | 형식만 맞으면 받음. 검색어가 달라도 0행과 같은 `cursor`를 `OK`로 돌려줌 | `cursor` 끝에 `;q=…`(검색어 지문)가 붙음. 다른 검색어에 쓰거나 적힌 전체 건수가 지금과 다르면 `INVALID_PARAMETER`. `cursor`를 빼고 처음부터 다시 받을 것. 지문 없는 `cursor`도 받지만 건수는 검사함 |
| `research_data`에서 `next_args`가 없으면 끝난 것으로 봄 (1.1.17) | 실패한 기관만 남아도 `next_args` | 실패한 기관만 남으면 `next_args` 없이 `status`가 `INCOMPLETE`이고 `retry_cursor`가 실림. 끝났는지는 `status`로 판단 |
| `assembly_bill` 후보의 `bill_name`만 꺼내 다시 검색 (1.1.17) | `suggestions[].bill_name`, `bills` | `suggestions[].args`를 그대로 넘길 것(대수·발의 유형 유지). `bills`가 일부만 센 값이면 `at_least: true` |
| 회의 상세 마지막 쪽의 `status`를 `TRUNCATED`로 기대 (1.1.17) | 다 받아도 `TRUNCATED` | 목록을 끝낸 쪽은 `OK`. 남은 쪽이 있으면 `TRUNCATED` |
| 같은 회의 목록 요청의 응답을 통째로 비교 (1.1.17) | 같은 요청이면 같은 응답 | `collection`(캐시 여부·수집 시각)만 달라질 수 있음. 비교할 때는 이 필드를 빼고, 자료가 최대 1시간 전 것일 수 있음(`collected_at`) |
| `research_data`의 `next_args`에서 `page`를 읽거나 `next_page_args`를 씀 (1.1.16) | `next_args`·`next_page_args`에 `page`·`page_size` | `next_args`에 `cursor`(기관:받은 건수/전체)가 실리고 `page`는 없음. `next_page_args`는 나오지 않음. `next_args`를 통째로 넘기면 됨. `page`·`page_size`를 직접 올려 넘기는 호출은 그대로 동작 |
| `research_data` 기관별 묶음의 필드를 고정으로 읽음 (1.1.16) | `기관`·`total`·`items` | 그 목록이 시작한 위치 `offset`이 더해짐 |
| `assembly_bill`을 별칭(`김영란법` 등)으로 검색 (1.1.16) | 0건, 후보 없음 | 0건이고 `suggestions`에 정식 법률명 후보. `status`는 그대로 `NOT_FOUND` |
| `research_data`를 `next_args`로 끝까지 받음 (1.1.15) | 큰 쪽에서 기관별 목록이 따로 줄어 행이 빠지고 `status`는 `OK`. `total`은 쪽마다 줄어듦 | 줄어든 응답은 `TRUNCATED`이고 모든 기관이 같은 건수까지만 남음. `next_args`만 따라가면 전부 받음. `total`은 어느 쪽에서든 같음. 전에 쓰던 "25건 이하로 받기" 우회는 필요 없음 |
| `truncated`가 있는 응답의 `status`를 `OK`로 기대 (1.1.15) | 쪽 목록(`items`)이 아닌 목록이 줄면 `OK` | 무엇이든 뺐으면 `TRUNCATED`(실패·체험 모드 상태가 먼저). 줄어든 쪽에 남는 건수는 전보다 많을 수 있음(절반씩 자르지 않음) |
| `assembly_bill` 0건 응답의 필드를 고정으로 읽음 (1.1.15) | `total`·`items`·`hint` | 약칭 꼴 검색어면 `suggestions`가 더해짐. `status`는 그대로 `NOT_FOUND` |
| 회의 목록의 첫 응답 `next_args`로 다음 기간을 조회 (1.1.13) | `next_args`는 늘 다음 기간 | `next_args`는 지금 실행할 한 단계: 다음 쪽이 남았으면 다음 쪽(`next_page_args`), 아니면 다음 기간(`next_period_args`). 쪽을 직접 넘긴다면 마지막 쪽 뒤에 `next_period_args`를 쓰고, 아니면 `next_args`만 따라가세요 |
| 위원회·본회의·소위원회 목록이나 `conf_id` 상세에 `include_explanations=true`를 줌 (1.1.13) | 무시(`ignored_filters`에 표시) | `explanations`와 `related_scope`가 붙음 (없으면 빈 배열) |
| 소위원회 회의 조회에 `date_from`을 줌 (1.1.10) | 전용 목록만 (일부 회의) | 위원회 회의 목록과 합친 결과. 항목에 `출처`가 붙고 건수가 늘어납니다 |

서버를 직접 운영한다면:

- 새 환경 변수 `SHARE_SERVER_KEY`, `TRUST_PROXY`, `MAX_SESSIONS`, `MAX_SESSIONS_PER_IP`, `REQUESTS_PER_MINUTE`가 생겼습니다. 기본값과 설명은 [README](README.md#환경-변수)에 있습니다.
- 프록시 뒤에서 운영하면 `TRUST_PROXY=fly`(Fly.io) 또는 `TRUST_PROXY=xff`(그 밖의 프록시)로 두세요. 그러지 않으면 모든 접속이 한 주소로 보여 요청 수 제한을 함께 받습니다.
- 키를 보내지 않은 접속은 지금처럼 서버의 `ASSEMBLY_API_KEY`를 씁니다. 빌려주지 않으려면 `SHARE_SERVER_KEY=false`로 두세요.

## v0.7 → v1.0

도구 이름, 인자 이름, Lite 6개 / Full 11개 구성은 그대로입니다. **설정을 바꾸지 않아도 계속 동작합니다.** 응답을 직접 파싱하는 코드가 있다면 아래를 확인하세요.

### 누가 영향을 받나

| 사용 방식 | 영향 | 할 일 |
|---|---|---|
| AI 클라이언트에서 대화로 사용 | 없음 | 없음 (더 정확한 답을 받습니다) |
| `sample` 키로 사용 | 열린국회정보가 `sample` 키를 더 이상 받지 않아 0.7에서는 모든 호출이 실패했습니다 | 설정에서 `ASSEMBLY_API_KEY`를 지우면 체험 모드(5건), 발급받은 키를 넣으면 전체 조회 |
| 원격 URL `…/mcp?key=…&profile=…` | 없음 (`profile=lite`·`profile=full` 모두 유지) | 선택: 키를 URL 대신 `apikey` 헤더로 옮기면 접속 기록에 키가 남지 않습니다 |
| MCP 응답 JSON을 직접 파싱 | 있음 | 아래 "응답 형식" |
| REST API (`/api/*`) 사용, GPTs Actions | 있음 | 아래 "REST API". `/openapi.json`을 다시 가져오세요 |

### 인증키

- 키가 없어도 서버가 시작됩니다. 호출당 5건만 받고 응답에 `status: "LIMITED"`와 안내가 붙습니다.
- `ASSEMBLY_API_KEY=sample`은 "키 없음"으로 취급합니다.

### 응답 형식

모든 응답 맨 앞에 `status`가 붙고, 필요할 때 `returned` / `notice` / `hint` / `next` / `truncated`가 추가됩니다. 기존 항목(`total`, `items` 등)은 그대로입니다.

```jsonc
// 성공
{ "status": "OK", "total": 96, "returned": 20, "items": [ … ], "next": ["상세·심사경과: assembly_bill(bill_id=\"2224345\")"] }
// 결과 없음
{ "status": "NOT_FOUND", "total": 0, "items": [], "hint": "bill_name을 더 짧은 핵심어로 …" }
// 오류 (isError: true)
{ "status": "MISSING_PARAMETER", "code": "MISSING_PARAMETER", "error": "필수 인자가 빠졌습니다: ERACO", "hint": "…" }
```

| 바뀐 점 | 이전 | 현재 |
|---|---|---|
| 오류 구분 | `code` | `status` (`code`도 같은 값으로 남아 있음) |
| 열린국회정보 오류 | `total: 0`으로 보임 | 오류 응답 (`AUTH_ERROR`, `UPSTREAM_ERROR` 등) |
| `total` | 일부 도구에서 "이번에 받은 건수" | 조건에 맞는 전체 건수. 받은 건수는 `returned` |
| 청원 목록의 `status` (pending 등) | `status` | `filter` (봉투의 `status`와 겹치지 않도록) |
| 문자열 | HTML 태그·엔티티 포함 | 정리된 텍스트 |
| 긴 응답 | 그대로 | 약 40,000자를 넘으면 가장 큰 목록을 줄이고 `truncated`에 표시 |

도구별로 달라진 항목:

| 도구 | 변경 |
|---|---|
| `assembly_member` | 1명 검색 시 `{total: 1, member: {…}}`만 반환. 발의법안·표결 등은 `analyze=true`일 때 (`bills`, `recent_votes`, `career`, `committee_career`, `sns`, `reports`, `speeches`, `petitions`) |
| `assembly_bill` | 상세·목록 항목이 한글 키로 통일(의안ID, 의안번호, 의안명, 제안자, 소관위원회, 처리상태 …). `mode="stats"`는 총괄·발의주체별만, 전체는 `stats_detail=true` |
| `assembly_session` | 일정: 날짜 생략 시 오늘부터 2주, `period` 포함. 표결: `bill_id`를 주면 `items`(집계) + `member_votes`(집계·정당별·반대/기권/불참 명단), 목록 기본값은 표결이 이뤄진 모든 안건. 회의록: 회의 단위로 묶어 `안건` 배열 |
| `bill_detail` | `fields`: `detail`, `lifecycle`, `proposers`, `meetings`, `minutes`, `vote`, `budget` (이전 `review`, `history`는 `lifecycle`로 처리) |
| `research_data` | 기관별 섹션(`library`, `research`, `budget`, `publications`, `future`) + 합계 `total` |
| `petition_detail` | `mode="stats"` → `summary`(접수·채택·계류) + 위원회별 `items` |
| `discover_apis` | `items[].api_code`(바로 호출 가능한 코드), `required`, `optional`. `total`은 카탈로그 전체 수, 검색 결과 수는 `matched` |
| `assembly_org` | `type="lawmaking"` + `keyword`는 입법현황을 법령명으로 검색 (입법계획은 `srch_txt` 또는 `lm_pln_yy`) |

### REST API

경로는 그대로이며, 내부에서 MCP 도구를 그대로 부릅니다.

- 쿼리 인자 이름이 MCP 도구 인자와 같아졌습니다 (예: `/api/bills?bill_name=…` 또는 `keyword=…`, `/api/votes?bill_id=…`).
- 응답: `{"success": true, "data": { "status": "OK", … }}`. 이전의 `meta`는 없어지고 `data.total` / `data.returned`를 씁니다.
- 오류: `{"success": false, "status": "…", "error": "…", "hint": "…"}` + HTTP 400(인자) / 401(인증키) / 403(Full 전용 경로, `PROFILE_REQUIRED`) / 404(없는 API) / 429(한도) / 502·504(국회 서버).
- `key`는 선택입니다. 헤더 `apikey`로도 보낼 수 있습니다.
- `/api/bills/review`, `/api/bills/history`는 `bill_id`가 필요하며 `bill_detail`의 `lifecycle`을 반환합니다.
- 새 경로 `/api/org`. `/api/legislation/notices`는 Lite에서도 쓸 수 있습니다.

### 소스를 직접 가져다 쓰는 경우

쓰이지 않던 옛 모듈(`src/tools/bills.ts`, `src/tools/lite/chains.ts` 등 21개)과 `src/openapi/handlers.ts`, `src/tools/index.ts`, `src/api/index.ts`를 삭제했습니다. 도구 등록은 `src/tools/register-all.ts`의 `registerAllTools`, MCP 없이 도구를 부르려면 `src/services/tool-runner.ts`의 `createToolRunner`를 쓰세요.

## v0.3 → v0.4

v0.4.0에서 도구 이름이 전면 변경되었습니다. v0.3에서 사용하던 도구 이름을 새 이름으로 대체해야 합니다.

### 도구 이름 변경 대조표

| v0.3 (이전) | v0.4+ (현재) | 비고 |
|-----------|-----------|------|
| `search_members` | `assembly_member` | 검색 + 분석 통합 |
| `analyze_legislator` | `assembly_member` | 통합됨 |
| `search_bills` | `assembly_bill` | 검색 + 추적 통합 |
| `track_legislation` | `assembly_bill` | 통합됨 (keywords 파라미터) |
| `get_schedule` | `assembly_session` | type="schedule" |
| `search_meetings` | `assembly_session` | type="meeting" 통합 |
| `get_votes` | `assembly_session` | type="vote" 통합 |
| `get_committees` | `assembly_org` | type="committee" |
| `search_petitions` | `assembly_org` | type="petition" 통합 |
| `get_legislation_notices` | `assembly_org` | type="legislation_notice" 통합 |
| `get_bill_detail` | `bill_detail` | (Full 프로필) |
| `get_bill_review` | `bill_detail` | (Full 프로필, 통합됨) |
| `get_bill_history` | `bill_detail` | (Full 프로필, 통합됨) |
| `get_bill_proposers` | `bill_detail` | (Full 프로필, 통합됨) |
| `search_library` | `research_data` | (Full 프로필) |
| `search_research_reports` | `research_data` | (Full 프로필, 통합됨) |
| `get_budget_analysis` | `research_data` | (Full 프로필, 통합됨) |

### 예시: v0.3 → v0.4+ 마이그레이션

### Before (v0.3)

```json
{
  "name": "search_members",
  "arguments": { "name": "이재명" }
}
```

### After (v0.4+)

```json
{
  "name": "assembly_member",
  "arguments": { "name": "이재명" }
}
```

### Lite 프로필 기본값 변경

Lite 프로필의 기본값이 변경되었습니다:

| 파라미터 | v0.3 | v0.4+ | 비고 |
|---------|------|-------|------|
| 기본 프로필 | 없음 | `lite` | Lite/Full 명시적 선택 |
| age 기본값 | 21 | 22 | 현재 대수 기본 |

### 파라미터 변경

| 도구 | 파라미터 변경 |
|------|------------|
| `assembly_bill` | `status` 파라미터 추가 (`pending`/`processed`/`recent`) |
| `assembly_session` | `type` 파라미터로 schedule/meeting/vote 전환 |
| `assembly_org` | `type` 파라미터로 committee/petition/legislation_notice 전환 |

### 새 프로필 시스템

v0.4+에서는 Lite/Full 두 가지 프로필이 있습니다:

### Lite (기본, 6개 도구)

```bash
MCP_PROFILE=lite npx assembly-api-mcp
```

| 도구 | 역할 |
|------|------|
| `assembly_member` | 의원 검색 + 분석 |
| `assembly_bill` | 의안 검색 + 추적 |
| `assembly_session` | 일정 + 회의록 + 표결 |
| `assembly_org` | 위원회 + 청원 + 입법예고 |
| `discover_apis` | 276개 API 탐색 |
| `query_assembly` | 범용 API 호출 |

### Full (11개 도구)

```bash
MCP_PROFILE=full npx assembly-api-mcp
```

Lite 6개 + Full 전용 5개:

| 도구 | 역할 |
|------|------|
| `bill_detail` | 의안 심층 조회 |
| `committee_detail` | 위원회 심층 |
| `petition_detail` | 청원 심층 |
| `research_data` | 연구자료 통합 |
| `get_nabo` | NABO 보고서/정기간행물 |

### 자동 검증

마이그레이션 후 다음 명령으로 동작을 확인할 수 있습니다:

```bash
npm test
npx tsx src/cli.ts test
npx tsx src/cli.ts members --name 이임장
```

### 도움이 필요한 경우

문제가 있으면 [GitHub Issues](https://github.com/hollobit/assembly-api-mcp/issues/new/choose)에 알려주세요.
