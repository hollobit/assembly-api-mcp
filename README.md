# assembly-api-mcp

**국회의원·법안·표결·일정·회의록·청원을 AI에게 한국어로 물어보세요.** 대한민국 국회의 공식 공개 데이터(열린국회정보 Open API 281개)를 [MCP](https://modelcontextprotocol.io) 서버로 제공합니다.

***국가 AI 전환(AX)은 AI 챗봇쓴다고 되지 않죠. 국민들의 일상이 AI로 편리해져야 그것이 진정한 네이티브 AI 시대겠죠***

```
"이번 주 국회 일정 알려줘"
"인공지능 관련 법안 어디까지 진행됐어?"
"기업구조조정 촉진법 개정안 본회의에서 누가 반대했어?"
"우리 지역구 의원이 최근 발의한 법안은?"
```

## 바로 쓰기

**인증키 없이 바로 시작할 수 있습니다.** 로컬에 설치하면 키가 없을 때 체험 모드(호출당 5건)로 동작하고, [무료 인증키](#인증키-무료-선택)를 넣으면 전체 자료를 조회합니다. 공개 원격 서버는 키가 없으면 [운영자의 공용 키](#원격-서버-설치-불필요)로 조회합니다.

| 쓰는 곳 | 방법 | 설치 |
|---|---|---|
| **Claude Code** | 플러그인 | `/plugin marketplace add hollobit/assembly-api-mcp` → `/plugin install assembly-api@assembly-api-marketplace` |
| **Claude Desktop · Cursor · VS Code · Windsurf · Gemini CLI · Codex** | 자동 설치 (Node.js 18+) | `npx -y assembly-api-mcp setup` |
| **claude.ai (웹·모바일)** | 커넥터 추가 | 설정 → 커넥터 → 커스텀 커넥터 추가 → `https://assembly-api-mcp.fly.dev/mcp` |
| **Cursor** | 원클릭 | [![Cursor에 설치](https://cursor.com/deeplink/mcp-install-dark.svg)](https://cursor.com/en/install-mcp?name=assembly-api&config=eyJ1cmwiOiJodHRwczovL2Fzc2VtYmx5LWFwaS1tY3AuZmx5LmRldi9tY3AifQ%3D%3D) |
| **VS Code** | 원클릭 | [![VS Code에 설치](https://img.shields.io/badge/VS_Code-MCP_서버_설치-0098FF?logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=assembly-api&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A//assembly-api-mcp.fly.dev/mcp%22%7D) |
| **ChatGPT (GPTs Actions)** | OpenAPI 가져오기 | `https://assembly-api-mcp.fly.dev/openapi.json` |
| **그 밖의 MCP 클라이언트** | 원격 URL | `https://assembly-api-mcp.fly.dev/mcp` (도구 11개: `?profile=full`) |

설치 뒤에는 그냥 물어보면 됩니다. 정당·위원회 약칭(민주당, 법사위)이나 "이번주", "2026.12.29" 같은 날짜 표현도 그대로 통합니다.

> 디자인 자료는 별도 워크스페이스에서 관리합니다: [design/README.md](design/README.md)

### 자동 설치

```bash
npx -y assembly-api-mcp setup
```

마법사가 인증키(선택) → 도구 구성 → 사용할 AI 클라이언트를 물어보고 설정 파일을 대신 고칩니다. 기존 설정은 `.bak`으로 백업하고 다른 MCP 서버 설정은 건드리지 않습니다. 다시 실행할 때 입력하지 않은 키는 저장된 값을 그대로 둡니다. macOS·Windows·Linux 모두 같은 명령입니다.

질문 없이 한 줄로 끝내려면:

```bash
npx -y assembly-api-mcp setup --yes --client claude-desktop,cursor --key 발급받은_인증키
```

| 옵션 | 설명 |
|---|---|
| `--yes`, `-y` | 질문 없이 진행 (키가 없으면 체험 모드로 설치) |
| `--key KEY` | 열린국회정보 인증키 |
| `--profile lite\|full` | 도구 구성. `lite` 6개(기본), `full` 11개 |
| `--client 목록` | `claude-desktop`, `claude-code`, `cursor`, `vscode`, `windsurf`, `gemini`, `codex` (쉼표 구분) |
| `--nabo-key KEY`, `--lawmaking-oc OC` | 국회예산정책처·국민참여입법센터 키 (선택) |

### 원격 서버 (설치 불필요)

```
https://assembly-api-mcp.fly.dev/mcp
```

| 설정 | 방법 | 설명 |
|---|---|---|
| 인증키 (선택) | 헤더 `apikey: KEY` (권장) 또는 `?key=KEY` | 없으면 운영자의 공용 키로 조회 (아래). 헤더는 `x-api-key`, `Authorization: Bearer KEY`도 됩니다 |
| 도구 구성 | `?profile=lite` 또는 `?profile=full` | Lite 6개 / Full 11개. 이 공개 서버는 생략하면 Full 11개입니다(직접 띄운 서버의 기본은 Lite) |
| 국민참여입법센터 OC (선택) | `?lawmakingOc=OC` | `assembly_org type="lawmaking"`에 필요 |

이 공개 서버는 키를 보내지 않아도 전체 결과를 돌려줍니다. 대신 운영자의 키를 여러 사람이 함께 쓰므로 호출 한도도 공유하며, `RATE_LIMITED`가 나올 수 있습니다. 무료로 발급받은 본인 키를 쓰는 것을 권장합니다.

`YOUR_API_KEY`, `발급받은_인증키`, `sample`, `${user_config.api_key}`처럼 예시나 자리표시자가 그대로 전달되면 키가 없는 것으로 봅니다.

[설정 도우미](https://assembly-api-mcp.fly.dev/) 페이지에서 클라이언트별 설정 코드를 만들어 줍니다.

### 인증키 (무료, 선택)

1. [open.assembly.go.kr](https://open.assembly.go.kr) 회원가입 → 마이페이지 → OPEN API → 인증키 발급
2. `npx -y assembly-api-mcp setup`을 다시 실행해 키를 넣거나, 설정의 `ASSEMBLY_API_KEY`에 직접 넣습니다

로컬 설치나 직접 운영하는 서버에 키가 없으면 체험 모드입니다.

| | 인증키 없음 (체험 모드) | 인증키 있음 |
|---|---|---|
| 호출당 결과 | 5건 (페이지 이동 불가) | 최대 100건, 전체 페이지 |
| 응답 표시 | `status: "LIMITED"` + 안내 | `status: "OK"` |

국민참여입법센터(`assembly_org type="lawmaking"`)와 국회예산정책처(`get_nabo`) 자료는 각 기관 키가 따로 필요합니다: [입법센터 OC](https://opinion.lawmaking.go.kr), [NABO 키](https://www.nabo.go.kr/ko/api/apply.do?key=2509230004).

### 직접 빌드

> 상세한 가이드는 [QUICK_START.md](QUICK_START.md)를 참조하세요.

```bash
git clone https://github.com/hollobit/assembly-api-mcp.git
cd assembly-api-mcp
npm install && npm run build
node dist/index.js setup --local     # 이 폴더의 빌드를 클라이언트에 등록
```

## 주요 기능

- **도구 6개(Lite) / 11개(Full)** — 의원·법안·회의·기관 단위로 묶은 통합 도구 ([활용 사례 100선](USECASE.md))
- **국회 API 281개 전부 접근** — 내장 카탈로그(공식 목록 281개 + 목록에 없지만 호출되는 2개 = 283개)에서 `discover_apis`로 찾아 `query_assembly`로 호출. 필수 인자가 빠지면 무엇이 필요한지 알려 줍니다. 국민참여입법센터 8개·NABO 3개 API도 함께 제공
- **믿을 수 있는 응답** — 모든 응답에 `status`가 붙습니다. "없음"(`NOT_FOUND`), "일부만 받음"(`LIMITED`), "조회 실패"(오류 코드)를 구분하고, 다음에 무엇을 부를지 `next`로 알려 줍니다
- **편한 입력** — 약칭(민주당, 법사위), 의안번호(2223695), 여러 날짜 표기(오늘, 이번주, 20261229)를 그대로 받습니다
- **표결 분석** — 의안별 찬반 집계와 의원별·정당별 표결
- **입법 전 과정 추적** — 입법계획·예고 → 위원회 심사 → 본회의 표결 → 공포 ([legislative-lifecycle](docs/legislative-lifecycle.md))
- **역대 국회·영문 데이터** — `scope="history"`, `lang="en"`
- **REST API + OpenAPI 스펙** — MCP 도구와 같은 결과를 HTTP로 (`/api/*`, `/openapi.json`)
- **stdio + HTTP** — 로컬 실행과 원격 서버 모두 지원, CLI 포함

## 업데이트 내역

> **전체 변경사항:** [CHANGELOG](docs/CHANGELOG.md) | **이전 버전에서 올리기:** [MIGRATION.md](MIGRATION.md)

### v1.1.18 — 같은 검색 안에서 목록이 바뀔 때의 이어받기 (2026-12-30)

- `bill_detail`은 어떤 항목을 골랐든 `disposition`(처리상태·대안반영폐기 여부)을 싣습니다. 대안반영폐기된 원안에는 표결·요약만 골라도 "표결은 대안에서 이뤄졌다"고 안내하고, 같은 대수·같은 위원회의 대안을 찾는 인자를 줍니다.
- 연구자료: 실패한 기관도 직전 건수를 `cursor`에 남겨 복구 뒤 대조합니다. 다른 기관 범위(`source`)의 `cursor`는 거절합니다.
- 회의 목록: 다음 쪽 인자에 `snapshot`이 실려, 쪽을 넘기는 동안 한 시점의 목록만 씁니다. 그 목록이 없어지면 `INVALID_PARAMETER`로 처음부터 받게 합니다.

### v1.1.17 — 조건을 떠나 쓰이던 cursor와 재검색 안내 (2026-12-30)

- 연구자료의 `cursor`는 그것을 받은 검색에서만 쓸 수 있습니다. 다른 검색어에 넘기거나 그 사이 자료 수가 바뀌면 `INVALID_PARAMETER`로 거절합니다(전에는 0행과 같은 `cursor`를 `OK`로 되풀이했습니다).
- 별칭 후보(`suggestions`)마다 다시 검색할 인자 `args`가 실립니다. 대수·발의 유형 같은 조건은 그대로 두고 `bill_name`만 바꾼 것입니다. `bills`가 표본의 일부면 `at_least`로 알립니다.
- 연구자료에 같은 기록이 두 번 실린 행이 있으면 `duplicate_rows`로, 후보 법률에 폐지법률안이 있으면 `repeal_bills`로 알립니다.
- 대안반영폐기된 원안에는 표결 조회 대신 "표결은 대안에서 이뤄졌다"고 안내합니다. 끝까지 받은 회의 상세의 마지막 쪽은 `OK`입니다.
- 보관 시간이 지난 회의 수집 결과는 바로 주고 뒤에서 새로 받습니다. 응답의 `collection`에서 캐시 여부와 수집 시각을 볼 수 있습니다.

### v1.1.16 — 기관별 이어받기, 별칭 법률 후보, 지난 기간 캐시, 실제 자료 점검 자동화 (2026-12-30)

- 연구자료(`research_data`)는 기관마다 따로 이어 받습니다. `next_args`의 `cursor`를 그대로 넘기면 되고, 짧은 기관이 끝나면 남은 기관이 응답을 채웁니다('경제' 100건씩: 요청 14회 → 8회). `page`·`page_size` 호출은 그대로 됩니다.
- `김영란법`·`노란봉투법`·`민식이법` 같은 별칭으로 검색해 0건이면 정식 법률명 후보를 `suggestions`로 알려 줍니다(별칭 41개).
- 지난 기간의 회의 수집 결과를 6시간 두어, 같은 해를 다시 물을 때 수 초짜리 첫 조회를 되풀이하지 않습니다. 첫 조회도 약 3.1초 → 2.6초(2024년 위원회).
- 실제 열린국회정보 자료로 계약을 확인하는 점검이 GitHub Actions에서 날마다 돕니다(Secret `ASSEMBLY_API_KEY` 필요).

### v1.1.15 — 여러 목록이 함께 쓰는 쪽 위치, 약칭 검색 후보 (2026-12-30)

- 연구자료(`research_data`)를 큰 쪽으로 받아도 행이 빠지지 않습니다. 기관별 목록은 모두 같은 건수까지만 남기고 다음 쪽은 그다음 행에서 시작합니다('경제' 100건씩: 656행 중 338행 → 656행). 회의 상세의 의안·안건·부록도 같습니다.
- 무엇이든 뺀 응답은 `OK`가 아니라 `TRUNCATED`입니다. 연구자료의 `total`은 어느 쪽에서든 같습니다.
- 응답을 줄일 때 절반씩 자르지 않고 길이 제한에 맞는 만큼 남깁니다(2024년 위원회 69건씩: 요청 12회 → 10회).
- 의안명 검색이 0건이고 검색어가 붙여 쓴 약칭(`인공지능기본법`)이면 정식 법률명 후보를 `suggestions`로 알려 줍니다.
- HTTP 서버에서 같은 인증키를 쓰는 서로 다른 접속이 동시에 보낸 같은 요청을 한 번만 처리합니다.

### v1.1.14 — 줄어든 응답의 이어 받기, 부가 자료 범위, 옵션 보존 (2026-12-30)

- 응답이 길어 한 쪽이 줄어도 받은 것을 버리지 않습니다. 다음 쪽은 늘 남은 마지막 행의 바로 다음에서 시작합니다("같은 범위 다시 받기"가 없어졌습니다). `next_args`만 따라 이어 붙이면 겹치지 않습니다.
- 줄어든 쪽의 `explanations`·`audit_reports`는 응답에 남은 회의의 것만 붙습니다.
- 다음 기간과 회의 상세 다음 쪽의 인자에 `include_explanations`·`age` 같은 옵션이 그대로 남습니다.
- 위원회 이름이 바뀌어 국정감사 결과보고서를 잇지 못하면 `related_scope.audit_reports.unmatched`로 알립니다.
- 여러 해 조회에서 받지 않을 연도의 상위 요청을 줄였고, 겹친 같은 조건의 요청은 한 번만 수집합니다.

### v1.1.13 — 요청마다 다시 만드는 기간 안내, 한 단계씩 이어 받기 (2026-12-30)

- 종료일만 다른 요청을 이어 보내도 다음 기간 안내가 사라지거나 틀리지 않습니다. 서버가 다시 쓰는 것은 수집 결과뿐이고, 조회 기간과 이어 받기 안내는 요청마다 다시 만듭니다.
- `next_args`만 반복해 따라가면 전부 받습니다. 다음 쪽(`next_page_args`)과 다음 기간(`next_period_args`)을 나누고, `next_args`는 늘 지금 실행할 한 단계를 가리킵니다. 회의 목록의 다음 기간을 `next_args`로 읽던 자동화는 [MIGRATION](MIGRATION.md)을 보세요.
- `include_explanations=true`가 본회의·위원회·소위원회 목록과 회의 상세(`conf_id`)에서도 `explanations`를 줍니다.
- 실제 캐시를 켠 계약 시험(어떤 순서로 불러도 같은 응답)을 더했습니다.

### v1.1.12 — 연도 표기, 부가 자료 연결, 안건 수의 뜻 (2026-12-30)

- 같은 해는 어떻게 적든 같은 결과입니다. `date_from="2025"`만 주면 일부(소위원회 54건)만 나오던 것이 `date_to`를 함께 준 것과 같은 310건이 됩니다.
- 한 번에 다 받지 못하는 긴 기간은 앞부분만 조회하고 `next_args`로 이어 받습니다. 따라가면 전체와 같은 집합입니다.
- 국정감사의 `audit_reports`와 `include_explanations`의 `explanations`는 그 쪽에 실린 회의와 이어진 것만 붙습니다(연도·위원회 또는 회의록ID). 없으면 빈 배열입니다.
- `keyword`를 준 회의 항목의 안건 수를 `일치안건수`(검색어에 맞은 안건)와 `전체안건수`(회의 전체)로 나눴습니다.
- 같은 조건의 다음 쪽이 안건을 다시 받지 않아 빨라졌습니다.

### v1.1.11 — 회의 목록의 중복·겹침·검색어 (2026-12-30)

- 회의 목록에서 같은 회의가 두 번 나오지 않습니다. 원자료가 같은 회의를 두 번 싣는 경우(소위원회 전용 목록)에도 한 건으로 묶은 뒤 쪽을 나눕니다.
- 긴 기간을 `next_args`로 이어 받을 때 앞 응답과 회의가 겹치지 않습니다. 응답의 회의일은 모두 `period` 안에 있습니다.
- 위원회·소위원회 조회의 `keyword`가 안건명과 회의명 양쪽에서 찾습니다(`keyword="조세소위원회"`가 0건이던 문제). 항목의 `검색어일치`로 어디에 맞았는지 알 수 있습니다.
- 회의 목록은 종류와 관계없이 `date_to`만 주면 거절합니다(전에는 소위원회·국정감사 등이 받았습니다).
- 회의 목록의 계약을 모든 회의 종류에 돌리는 시험과, 같은 계약을 실제 자료로 확인하는 `npm run check:live`를 더했습니다.

### v1.1.10 — 소위원회 누락, 날짜 조건, 영문 위원회 (2026-12-30)

- 소위원회 회의 조회(`date_from` 지정)가 전용 목록과 위원회 회의 목록을 늘 합쳐 찾습니다. 전에는 전용 목록에 한 건이라도 있으면 나머지가 빠졌습니다(사흘 24건 중 1건).
- 회의 조회에서 `date_to`만 주거나 달력에 없는 날짜(`2025-02-29`)를 주면 거절합니다. 해를 넘기는 긴 기간도 전부 조회하고, 4개 연도를 넘으면 `TRUNCATED`와 `next_args`로 이어 받게 합니다.
- 공청회·국정감사 등 회의록 목록은 `age`를 주지 않으면 날짜가 속한 대수를 조회하고 `age`/`ages`로 알립니다.
- `assembly_org(type="committee", lang="en")`의 이름·위원장이 비던 문제와 영문 이름 검색, 보도자료의 빈 제목·등록일·링크를 고쳤습니다.
- 조회하지 못한 범위가 있으면 0건이어도 `NOT_FOUND`가 아니라 `TRUNCATED`입니다.

### v1.1.9 — 회의 조회의 빠짐, 말없이 버려지던 인자 (2026-12-30)

- 임기 경계(5월 30일)에 걸친 기간의 회의 조회에서 새 국회의 회의가 빠지던 문제를 고쳤습니다. `age`를 주지 않으면 걸친 대수를 모두 조회합니다.
- 회의 상세의 다음 쪽 안내에 `page_size`를 싣고 `next_args`를 더했습니다. 하루 안건이 500건을 넘는 날의 회의별 안건 수, 소위원회 전용 목록에 없는 소위원회 회의도 바로잡았습니다.
- 모든 도구에서, 선택된 모드가 쓰지 않는 인자를 `ignored_filters`로 알리고, 전체가 필요한 목록을 일부만 받으면 `TRUNCATED`, 일부 조회가 실패하면 `INCOMPLETE`로 답합니다.
- `assembly_org(type="committee")`는 쪽을 지정하지 않으면 위원회 전체를 돌려줍니다. 회의 조회의 날짜는 `YYYY`·`YYYY-MM`·`YYYY-MM-DD`만 받습니다.

### v1.1.8 — 회의 상세의 조회 범위, 빈 인자 (2026-12-29)

- 의안이 100건을 넘는 회의의 상세(`assembly_session(conf_id=…)`)가 앞 100건만 주면서 `OK`로 오던 문제를 고쳤습니다. 전체 건수를 `coverage`로 알리고 `TRUNCATED`로 답하며, `page=2`부터 나머지를 이어 받을 수 있습니다.
- `bill_name=""`처럼 빈 값을 함께 주면 `keyword`가 지워져 전체 목록이 나오던 문제를 고쳤습니다. 모든 도구에서 빈 문자열·공백뿐인 값은 주지 않은 인자로 다룹니다.
- `assembly_bill(bill_id=…)`에서 발의자 명단 조회가 실패하면 `section_errors.proposers`와 `INCOMPLETE`로 알립니다.
- 회의의 대수와 다른 `age`를 `conf_id`와 함께 주면 거절합니다. 넓힌 검색 안내에 대수를 유지합니다.

### v1.1.7 — 검색 조건이 빠지던 문제 (2026-12-29)

- 처리 완료(`status="processed"`)·최근 본회의(`status="recent"`) 검색에 `committee`를 줘도 모든 위원회의 목록이 나오던 문제를 고쳤습니다. 이 두 API는 소관위를 다른 이름(`CURR_COMMITTEE`)으로 받습니다.
- 영문 검색(`lang="en"`)이 의안명 조건을 반영하지 않던 문제를 고쳤습니다. 처리된 의안을 "계류"로 표시하던 것도 고쳐, 본회의 의결일을 싣고 결과는 "결과 미제공"으로 둡니다. 영문 API가 받지 않는 대수·위원회·제안자는 `ignored_filters`로 알립니다.
- 통계의 계류·역대 표 조회가 실패했는데 `OK`로 오던 문제를 고쳤습니다. 실패한 표에 `error`를 싣고 `INCOMPLETE`로 답합니다.

### v1.1.6 — 통계 표의 범위, 모드가 쓰지 않는 조건 알림 (2026-12-29)

- 지난 대수 통계(`mode="stats", age=21, stats_detail=true`)에 22대의 위원회별 계류 표가 섞여 나오던 문제를 고쳤습니다. 이 표는 현재 대수의 자료뿐이라 지난 대수에서는 싣지 않고 사유를 알립니다.
- `assembly_bill(bill_id=…, age=…)`도 `bill_detail`처럼 의안의 실제 대수와 다른 `age`를 거절합니다.
- 통계·상세 모드에 그 모드가 쓰지 않는 조건(`bill_name` 등)을 주면 `ignored_filters`로 알리고, `strict=true`면 거절합니다.
- 한 번도 실리지 않던 역대 의안 통계를 고쳤습니다. 임기가 끝난 대수를 조회하면 그 대수의 행이 나옵니다.

### v1.1.5 — 대수 검증, 체험 모드 쪽 넘기기 (2026-12-29)

- 지난 대수(`age=21`)와 `status="pending"`을 함께 주면 22대 계류안이 `OK`로 오던 문제를 고쳤습니다. 계류 의안은 현재 대수만 조회할 수 있어 `INVALID_PARAMETER`로 거절합니다.
- 의안의 실제 대수와 다른 `age`를 주면 표결이 빠진 채 `OK`로 오던 문제를 고쳤습니다(`bill_detail`, `assembly_session`의 의안별 표결). `age`는 생략하면 의안에서 자동으로 읽습니다.
- 체험 모드에서 2쪽·3쪽이 1쪽과 같은 5건을 주던 문제를 고쳤습니다. 앞 5건 안에서 쪽을 나눠 주고, 그 밖은 빈 목록과 안내로 답합니다.
- `assembly_bill(strict=true)`: 적용할 수 없는 조건이 있으면 조회하지 않고 거절합니다.

### v1.1.4 — 다음 쪽 안내와 조회 범위 표시 (2026-12-29)

- `query_assembly`의 `params`에 `pIndex`·`pSize`를 넣었을 때 `next`가 엉뚱한 쪽을 가리키던 문제를 고쳤습니다. `page`·`page_size`와 같은 값으로 다루고, 0·음수·소수는 거절합니다.
- 0건인데 `OK`로 답하던 추적 모드와 `bill_type` 검색이 `NOT_FOUND`로 답합니다.
- 일부만 조회한 항목을 `coverage`(전체 건수와 담은 건수)로 알리고 `status`를 `TRUNCATED`로 줍니다. 추적 모드에서 처리 경과를 조회하지 않은 의안번호, `bill_detail`에서 `page_size`로 끊은 회의·회의록이 해당합니다.
- 체험 모드 추적이 `page_size`보다 많이 담던 문제를 고쳤습니다.
- 원격 서버가 세션이 쌓이면 메모리 부족으로 재시작되던 문제를 고쳤습니다. 세션당 메모리가 약 3.4MB에서 0.26MB로 줄었습니다.

### v1.1.3 — 추적 모드 정확성, 제안이유 조회 (2026-12-29)

- 키워드 추적(`keywords` + `include_history`)이 다른 의안의 심사 이력을 붙이던 문제와, 소관위 회의가 빈 항목으로 나오던 문제를 고쳤습니다. 의안번호로 확정한 그 의안의 처리 경과만 붙입니다.
- 긴 응답을 줄였을 때 `next`가 다음 쪽을 건너뛰던 문제를 고쳤습니다. 줄인 응답은 `status: "TRUNCATED"`이고 이어 받을 `page_size`·`page`를 알려 줍니다.
- 제안이유 및 주요내용을 조회합니다: `assembly_bill(bill_id=…, include_summary=true)`, `bill_detail(fields=["summary"])`.
- 추적 모드가 `bill_type`을 받고, 같은 의안을 다시 볼 때 5분간 캐시를 씁니다. 추적의 부가 조회는 동시에 보냅니다.
- 추적 모드 응답의 `histories`·`committee_meetings`·`bill_meetings` 모양이 바뀌었습니다. 자세한 내용은 [CHANGELOG](docs/CHANGELOG.md).

### v1.1.2 — 브라우저 클라이언트 접속 (2026-12-29)

- `/mcp`에 CORS 응답 추가: 브라우저에서 직접 접속하는 MCP 클라이언트(웹 MCP Inspector 등)도 연결됩니다

### v1.1.1 — 공개 서버 보강 (2026-12-29)

- `TRUST_PROXY`는 `fly` 또는 `xff` 중 믿을 헤더 하나를 고릅니다 (`true`는 `xff`)
- 크기·시간 제한에 걸린 요청은 연결을 끊습니다

### v1.1.0 — 남은 문제 정리 (2026-12-29)

- **위원회 대안 검색 수정** — `bill_type="alternative"`가 법안명을 무시하던 문제를 고치고, `government`·`all`을 추가
- **터미널에서 바로** — `npx -y assembly-api-mcp cli call assembly_member --name 박주민`처럼 MCP 도구를 그대로 실행
- **공개 서버 보호** — 주소별 요청 수·세션 수 제한, 세션이 함께 쓰는 크기 제한 캐시, 세션별 로그
- **빠뜨림 없는 응답** — 일부 조회가 실패하면 `section_errors`와 `INCOMPLETE`로 알림
- 날짜 범위 회의록, 위원 명단, CLI `--diff` 수정

### v1.0.0 — 쉬운 설치, 믿을 수 있는 응답 (2026-12-29)

- **인증키 없이 시작** — 체험 모드(호출당 5건). 더 이상 동작하지 않는 `sample` 키 의존 제거
- **Claude Code 플러그인, 한 줄 설치, 원클릭 배지, MCP Registry 등록 파일**
- **응답 형식 통일** — `status` / `total` / `returned` / `hint` / `next` ([MIGRATION](MIGRATION.md#v07--v10))
- **잘못된 결과를 내던 호출 수정** — 의안 상세, 일정 기간 조회, 의원별 표결, 회의록, 청원·의안 통계, 연구자료 검색 등
- **REST API를 MCP 도구와 같은 코드로 통합**, 쓰지 않는 옛 코드 21개 파일 삭제
- 도구 이름과 Lite 6개 / Full 11개 구성은 그대로입니다

### v0.7.0 — 국회예산정책처(NABO) Open API 통합 (2026-04-12)

- `get_nabo` 도구 추가 (Full) — 보고서·정기간행물·채용정보. REST `/api/nabo`
- [입법 라이프사이클 가이드](docs/legislative-lifecycle.md) 추가

### v0.6.0 — 국민참여입법센터 API 통합 (2026-04-11)

- `assembly_org(type="lawmaking")` — 입법현황·계획·예고, 행정예고, 법령해석례, 의견제시사례

### v0.5.0 — API 커버율 확장 (2026-04-09)

- 역대 국회(`scope="history"`), 영문(`lang="en"`), 국정감사·인사청문 회의록, 보도자료, 정당 의석 통계

### v0.4.0 — 도구 구조 통합 (Breaking Change)

v0.3의 개별 도구들을 엔티티 단위 도구로 합쳤습니다. 대조표는 [MIGRATION.md](MIGRATION.md#v03--v04)를 참조하세요.

## AI 클라이언트 연동

인증키는 선택입니다. 로컬 실행은 키가 없으면 체험 모드(호출당 5건)로 동작하고, 공개 원격 서버는 운영자의 공용 키로 조회합니다. 아래 예시에서 키 없이 쓰려면 `ASSEMBLY_API_KEY`나 `apikey` 줄을 빼면 됩니다.

> 처음 설치하는 방법을 단계별로 보려면 [QUICK_START.md](QUICK_START.md)를 참조하세요.

### 자동 설정 (권장)

`npx -y assembly-api-mcp setup`은 아래 설정 파일을 대신 고칩니다. 기존 파일은 `.bak`으로 백업하고(이미 `.bak`이 있으면 `.bak.날짜시각`), 다른 MCP 서버 설정은 그대로 둡니다. 다시 실행할 때 입력하지 않은 키는 저장된 값을 유지합니다. 인증키가 들어가므로 설정 파일과 백업은 소유자만 읽고 쓸 수 있게(권한 0600) 저장합니다. 기존 파일이 올바른 JSON이 아니면 건드리지 않고 오류를 알립니다.

| `--client` 값 | 고치는 파일 |
|---|---|
| `claude-desktop` | macOS `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows `%APPDATA%\Claude\claude_desktop_config.json`, Linux `~/.config/Claude/claude_desktop_config.json` |
| `claude-code` | 현재 폴더의 `.mcp.json` |
| `cursor` | `~/.cursor/mcp.json` |
| `vscode` | 현재 폴더의 `.vscode/mcp.json` |
| `windsurf` | `~/.codeium/windsurf/mcp_config.json` |
| `gemini` | `~/.gemini/settings.json` |
| `codex` | `~/.codex/config.toml` |

`claude-code`와 `vscode`는 명령을 실행한 폴더에 설정을 만듭니다. 인증키가 든 `.mcp.json`이나 `.vscode/mcp.json`을 git에 커밋하지 않도록 주의하세요.

### Claude Code

플러그인으로 설치하면 원격 서버(Full 11개 도구)에 연결되고, 도구 사용법을 담은 스킬도 함께 들어갑니다. 인증키는 플러그인 설정에서 선택으로 넣습니다. 비워 두면 운영자의 공용 키로 조회합니다.

```
/plugin marketplace add hollobit/assembly-api-mcp
/plugin install assembly-api@assembly-api-marketplace
```

플러그인 없이 연결하려면:

```bash
# 원격 서버
claude mcp add --transport http assembly-api https://assembly-api-mcp.fly.dev/mcp --header "apikey: YOUR_API_KEY"

# 로컬 실행
claude mcp add --env ASSEMBLY_API_KEY=YOUR_API_KEY --transport stdio assembly-api -- npx -y assembly-api-mcp
```

### Claude Desktop · Cursor · Windsurf · Gemini CLI (로컬)

위 표의 설정 파일에 아래 내용을 넣습니다. 네 클라이언트의 형식이 같습니다.

```json
{
  "mcpServers": {
    "assembly-api": {
      "command": "npx",
      "args": ["-y", "assembly-api-mcp"],
      "env": {
        "ASSEMBLY_API_KEY": "YOUR_API_KEY",
        "MCP_TRANSPORT": "stdio",
        "MCP_PROFILE": "lite"
      }
    }
  }
}
```

저장소를 받아 직접 빌드했다면 `"command": "node"`, `"args": ["/absolute/path/to/assembly-api-mcp/dist/index.js"]`로 바꿉니다.

> Claude Desktop은 완전히 종료(트레이 포함)한 뒤 다시 실행해야 설정이 적용됩니다.

### VS Code

프로젝트 루트의 `.vscode/mcp.json`에 넣습니다. 최상위 키가 `mcpServers`가 아니라 `servers`입니다.

```json
{
  "servers": {
    "assembly-api": {
      "command": "npx",
      "args": ["-y", "assembly-api-mcp"],
      "env": {
        "ASSEMBLY_API_KEY": "YOUR_API_KEY",
        "MCP_TRANSPORT": "stdio",
        "MCP_PROFILE": "lite"
      }
    }
  }
}
```

### Codex CLI

`~/.codex/config.toml`:

```toml
[mcp_servers.assembly-api]
command = "npx"
args = ["-y", "assembly-api-mcp"]

[mcp_servers.assembly-api.env]
ASSEMBLY_API_KEY = "YOUR_API_KEY"
MCP_TRANSPORT = "stdio"
MCP_PROFILE = "lite"
```

### claude.ai (웹) / Claude 모바일

설정 → 커넥터 → 커스텀 커넥터 추가에서 원격 서버 URL을 등록합니다.

```
https://assembly-api-mcp.fly.dev/mcp
```

헤더를 넣을 수 없는 화면에서는 `https://assembly-api-mcp.fly.dev/mcp?key=YOUR_API_KEY`처럼 URL에 키를 붙입니다. URL의 키는 접속 기록에 남을 수 있으므로, 헤더를 지원하는 클라이언트에서는 헤더를 쓰세요. 도구 11개를 모두 쓰려면 `profile=full`을 붙입니다.

### ChatGPT (GPTs Actions)

1. GPT 생성 → Configure → Actions → Create new action
2. **Import from URL**: `https://assembly-api-mcp.fly.dev/openapi.json` (Full 경로까지: `?profile=full`)
3. 인증키를 쓰려면 Authentication → API Key → Custom, 헤더 이름 `apikey`

> `?profile=full`로 가져온 스펙의 Full 전용 경로는 호출할 때도 `profile=full` 인자가 필요합니다. 없으면 HTTP 403이 돌아옵니다.

### HTTP 모드 (직접 운영)

```bash
MCP_TRANSPORT=http MCP_PORT=3000 npm start
# → MCP 엔드포인트: http://localhost:3000/mcp
# → REST API:       http://localhost:3000/api/members?name=박주민
# → OpenAPI 스펙:   http://localhost:3000/openapi.json
# → 상태 확인:      http://localhost:3000/health
```

요청에 키가 없으면 서버에 설정한 `ASSEMBLY_API_KEY`를 씁니다. 외부에 공개하는 서버에서 키를 빌려주지 않으려면 `SHARE_SERVER_KEY=false`로 둡니다. 그러면 키를 보내지 않은 접속은 체험 모드(호출당 5건)가 됩니다. 이 설정은 열린국회정보 키에만 적용됩니다. 서버에 넣은 `LAWMKING_OC`와 `NABO_API_KEY`는 모든 접속이 함께 씁니다.

- **요청 수 제한**: 한 주소가 1분에 `REQUESTS_PER_MINUTE`(기본 120)번까지 `/mcp`, `/api/*`, `/openapi.json`을 부를 수 있습니다. 넘으면 HTTP 429와 `Retry-After` 헤더, `status: "RATE_LIMITED"`를 돌려줍니다.
- **세션 수 제한**: `MAX_SESSIONS`(기본 200)나 `MAX_SESSIONS_PER_IP`(기본 20)에 닿으면 새 접속을 거절하지 않고 가장 오래 쓰지 않은 세션을 닫습니다. 닫혔거나 모르는 세션 ID로 요청하면 404가 돌아오며, 클라이언트는 다시 초기화하면 됩니다.
- **프록시 뒤에서 운영할 때**: `TRUST_PROXY=fly`(Fly.io) 또는 `TRUST_PROXY=xff`(그 밖의 프록시)로 둡니다. 그러지 않으면 모든 접속이 프록시 주소 하나로 보여 제한을 함께 받습니다. 프록시가 없는 서버에서는 켜지 마세요. 접속자가 헤더로 주소를 속일 수 있습니다.
- `/health`는 `status`, `version`, `sessions`(현재 세션 수)를 돌려줍니다.

### REST API

경로마다 MCP 도구를 그대로 부르므로 결과가 같습니다. 쿼리 인자는 도구의 인자 이름과 같고, 전체 경로 20개는 [QUICK_START.md](QUICK_START.md#rest-api-경로)에 있습니다.

```bash
curl -H "apikey: YOUR_API_KEY" "https://assembly-api-mcp.fly.dev/api/bills?keyword=교육&page_size=5"
```

```json
{"success": true, "data": {"status": "OK", "total": 686, "returned": 5, "items": ["…"], "next": ["…"]}}
```

오류는 `{"success": false, "status": "…", "error": "…", "hint": "…"}` 형식이며 HTTP 상태 코드(400, 401, 403, 404, 429, 502, 504)로도 구분됩니다. Full 전용 경로를 `profile=full` 없이 부르면 403과 `status: "PROFILE_REQUIRED"`가 옵니다.

### 연동 지원 현황

| 클라이언트 | 로컬 (stdio) | 원격 (HTTP) |
|-----------|:---:|:---:|
| Claude Code | ✅ | ✅ 플러그인 |
| Claude Desktop | ✅ | ✅ 커넥터 |
| Cursor · VS Code · Windsurf · Gemini CLI · Codex CLI | ✅ | ✅ |
| claude.ai (웹) · Claude 모바일 | - | ✅ 커넥터 |
| ChatGPT (GPTs) | - | ✅ OpenAPI Actions (REST API) |

## MCP 도구 목록

도구는 모두 읽기 전용이며, MCP annotation에도 그렇게 표시됩니다. 서버는 도구 선택 방법과 `status`의 뜻을 담은 안내(MCP `instructions`)도 함께 보냅니다.

### Lite 프로필 (6개, 기본)

| 도구 | 설명 |
|------|------|
| `assembly_member` | 의원 검색. 1명이면 인적사항 상세, `analyze=true`면 발의법안·최근 표결·경력·위원회 경력·SNS·의정보고서·발언영상·청원. `scope="history"` 역대 국회, `mode="party_stats"` 의석수, `lang="en"` 영문 |
| `assembly_bill` | 법안 검색(`bill_name` 또는 `keyword`), 상세·심사경과(`bill_id`에 의안ID나 의안번호), 여러 주제 추적(`keywords`), 통계(`mode="stats"`, 세부는 `stats_detail=true`). 기본 검색은 의원 발의 법률안만 찾음. 위원회 대안은 `bill_type="alternative"`, 정부 제출안은 `"government"`, 모두는 `"all"` |
| `assembly_session` | `type="schedule"` 일정(기본: 오늘부터 2주, 최대 6개월), `"meeting"` 회의록(`date_from`~`date_to`로 기간, `conf_id`로 상세), `"vote"` 표결(`keyword`로 의안명 검색, `bill_id`를 주면 찬반 집계·정당별 집계·반대/기권/불참 명단) |
| `assembly_org` | `type="committee"` 위원회, `"petition"` 청원, `"legislation_notice"` 국회 입법예고, `"press"` 보도자료, `"lawmaking"` 국민참여입법센터 |
| `discover_apis` | 내장 카탈로그(283개: 공식 목록 281개 + 보충 2개)를 키워드로 검색. `api_code`를 주면 인자와 출력 필드까지 |
| `query_assembly` | API 코드로 직접 호출. 필수 인자가 빠지면 이름·설명·예시를 알려 줌 |

### Full 프로필 (11개)

`MCP_PROFILE=full` 또는 원격 URL의 `?profile=full`로 켭니다. Lite 6개에 아래 5개가 더해집니다.

| 도구 | 설명 |
|------|------|
| `bill_detail` | 법안 1건의 기본정보·심사경과·제안자·회의·회의록·표결·예결산 심사를 한 번에. `fields`로 골라 조회 (`summary`를 넣으면 제안이유 및 주요내용) |
| `committee_detail` | 위원회 현황, 위원 명단(`committee_name`, `include_members=true`), 개정대상 법률, 자료실 |
| `petition_detail` | 청원 목록·검색(`status`, `keyword`), 상세(`petition_id`에 청원ID나 청원번호), 통계(`mode="stats"`) |
| `research_data` | 연구자료 제목 검색. `source`: `library`, `research`, `budget`, `publications`, `future`, `all`(기본) |
| `get_nabo` | 국회예산정책처 보고서·정기간행물·채용정보 (`NABO_API_KEY` 필요) |

### 응답 형식

모든 도구는 같은 모양의 JSON으로 답합니다.

| 항목 | 뜻 |
|------|------|
| `status` | 조회 결과 상태 (아래 표) |
| `total` / `returned` | 조건에 맞는 전체 건수 / 이번에 받은 건수 |
| `notice` | 체험 모드이거나 일부만 받았을 때의 안내 |
| `hint` | 결과가 없거나 오류일 때 무엇을 바꾸면 되는지 |
| `next` | 이어서 쓸 만한 호출 예시 |
| `truncated` | 응답이 약 40,000자를 넘어 일부를 뺐을 때, 뺀 건수와 이어 받는 방법 |

| `status` | 뜻 |
|------|------|
| `OK` | 조회 성공 |
| `NOT_FOUND` | 조회했지만 조건에 맞는 자료가 없음 |
| `LIMITED` | 체험 모드라 일부(호출당 5건)만 받음 |
| `TRUNCATED` | 일부만 실림. 응답이 길어 줄였으면 `next`의 `page_size`·`page`로 이어 받음(`page`만 1 올리면 건너뜀). 조회 범위를 끊었으면 `coverage`에 전체 건수와 담은 건수 |
| `INCOMPLETE` | 일부 조회가 실패함. 실패한 항목은 `section_errors`나 해당 항목의 `error`에 표시. 받은 내용이 전부가 아닐 수 있고, 비어 있어도 자료가 없다는 뜻이 아님 |
| `AUTH_ERROR`, `MISSING_KEY`, `MISSING_PARAMETER`, `INVALID_PARAMETER`, `UNKNOWN_API`, `RATE_LIMITED`, `UPSTREAM_ERROR`, `REQUEST_TIMEOUT`, `NETWORK_ERROR`, `UNKNOWN` | 조회하지 못함. `error`와 `hint`에 원인과 해결 방법. 예전 클라이언트를 위해 같은 값이 `code`에도 들어감 |

### 입력 표기

| 항목 | 그대로 써도 되는 예 |
|------|------|
| 정당 | 민주당, 국힘, 조국당 |
| 위원회 | 법사위, 과방위, 국토위, 예결위 |
| 의원 이름 | "박주민 의원" |
| 의안 | 2223695, 제2223695호, PRC_… |
| 날짜 | 20261229, 2026.12.29, 2026년 12월 29일, 오늘, 내일, 이번주, 다음주, 이번달, 올해 |

> 활용 예시는 [활용 사례 100선](USECASE.md), 도구별 인자와 API 코드는 [docs/tool-mapping.md](docs/tool-mapping.md)를 참조하세요.

## CLI 사용법

CLI는 npm 패키지에 들어 있어 저장소를 받지 않아도 됩니다 (1.1.0부터).

```bash
npx -y assembly-api-mcp cli members --name 박주민
npx -y assembly-api-mcp cli help        # 전체 명령
npx -y assembly-api-mcp --version       # 버전 확인
```

키는 환경 변수나 현재 폴더의 `.env`에 `ASSEMBLY_API_KEY`로 넣습니다. 없으면 체험 모드(호출당 5건)로 동작합니다.

저장소를 받아 `npm install`까지 마친 폴더에서는 `npm run cli -- <명령>`이나 `npx tsx src/cli.ts <명령>`으로 실행합니다. 아래 예시는 저장소 기준이며, `npx tsx src/cli.ts`를 `npx -y assembly-api-mcp cli`로 바꾸면 저장소 없이도 같습니다.

옵션은 `--이름 값`과 `--이름=값` 둘 다 됩니다. 종료 코드는 0 성공, 1 조회 실패, 2 사용법 오류입니다.

### MCP 도구 그대로 실행

`call`은 MCP 도구를 직접 부르고, MCP·REST와 같은 응답 JSON을 출력합니다. Full 도구까지 11개를 모두 쓸 수 있습니다. 인자 이름의 밑줄은 붙임표로 써도 됩니다(`--bill-id`는 `bill_id`).

```bash
# 도구 목록
npx -y assembly-api-mcp cli tools

# 위원회 대안·정부 제출안까지 법안 검색
npx -y assembly-api-mcp cli call assembly_bill --bill-name 인공지능 --bill-type all

# 의안별 표결
npx -y assembly-api-mcp cli call assembly_session --type vote --bill-id 2223695
```

### 의원 검색

```bash
# 전체 의원 목록 (기본 20명)
npx tsx src/cli.ts members

# 이름으로 검색
npx tsx src/cli.ts members --name 이재명

# 정당별 검색
npx tsx src/cli.ts members --party 더불어민주당
npx tsx src/cli.ts members --party 국민의힘

# 선거구별 검색
npx tsx src/cli.ts members --district 서울

# 결과 수 조절
npx tsx src/cli.ts members --party 더불어민주당 --size 50
```

### 의원 의정활동

```bash
# 의원별 인적사항 + 발의 법안 조회
npx tsx src/cli.ts activity --name 박주민
npx tsx src/cli.ts activity --name 이해민

# 조회 건수 조절
npx tsx src/cli.ts activity --name 한동훈 --size 5
```

### 의안 검색

```bash
# 의안명 키워드 검색
npx tsx src/cli.ts bills --name AI
npx tsx src/cli.ts bills --name 부동산
npx tsx src/cli.ts bills --name 교육

# 의안번호로 검색
npx tsx src/cli.ts bills --bill-no 2204567

# 제안자로 검색
npx tsx src/cli.ts bills --proposer 안철수

# 특정 대수 의안 검색 (기본: 22대)
npx tsx src/cli.ts bills --name 환경 --age 21

# 결과 수 조절
npx tsx src/cli.ts bills --name 의료 --size 50
```

### 의안 상세

```bash
# BILL_ID로 의안 상세 조회 (bills 검색 결과에서 BILL_ID 확인)
npx tsx src/cli.ts bill-detail <BILL_ID>
```

### 표결 / 계류 / 처리 / 최근 의안

```bash
# 의안별 표결 현황
npx tsx src/cli.ts votes
npx tsx src/cli.ts votes --size 50

# 계류 중인 의안
npx tsx src/cli.ts pending
npx tsx src/cli.ts pending --size 10

# 처리된 의안
npx tsx src/cli.ts processed
npx tsx src/cli.ts processed --age 21

# 최근 본회의 처리 의안
npx tsx src/cli.ts recent

# 본회의 부의안건
npx tsx src/cli.ts plenary
```

### API 탐색 및 테스트

```bash
# 열린국회정보 전체 API 목록 (키가 없으면 5건만 표시)
npx tsx src/cli.ts meta

# 전체 API 작동 테스트 (11개 핵심 API 점검, 실패가 있으면 종료 코드 1)
npx tsx src/cli.ts test

# 도움말
npx tsx src/cli.ts help
```

### 국민참여입법센터 API (lawmaking.go.kr)

> `.env`에 `LAWMKING_OC=<발급받은OC>` 설정 필요
>
> `--key`와 `--keyword`는 모든 `--type`에서 검색어입니다. 1.0까지는 `--type notice`의 `--key`가 입법예고 차수로 쓰였고 `--diff`는 무시됐습니다.

```bash
# 입법현황 목록
npx tsx src/cli.ts lawmaking --type status

# 입법계획 목록 (키워드 검색)
npx tsx src/cli.ts lawmaking --type plan --key 교육

# 입법예고 목록 (진행중)
npx tsx src/cli.ts lawmaking --type notice

# 종료된 입법예고 (--diff: 0 진행 중, 1 종료)
npx tsx src/cli.ts lawmaking --type notice --diff 1

# 입법예고를 법령명으로 검색
npx tsx src/cli.ts lawmaking --type notice --key 교육

# 행정예고 목록
npx tsx src/cli.ts lawmaking --type admin

# 법령해석례 검색
npx tsx src/cli.ts lawmaking --type interpretation --key 자동차

# 의견제시사례 목록
npx tsx src/cli.ts lawmaking --type opinion
```

### 국회예산정책처 NABO API (nabo.go.kr)

> `.env`에 `NABO_API_KEY=<발급받은키>` 설정 필요

```bash
# 보고서 자료 검색 (기본)
npx tsx src/cli.ts nabo --type report

# 키워드 검색
npx tsx src/cli.ts nabo --type report --key 예산

# 정기간행물 조회
npx tsx src/cli.ts nabo --type periodical
npx tsx src/cli.ts nabo --type periodical --key 경제

# 채용정보 조회
npx tsx src/cli.ts nabo --type recruitments

# 페이지네이션
npx tsx src/cli.ts nabo --type report --page 2 --size 20
```

### 교차 검색 (2~3개 API 소스 통합)

`cross` 명령어로 국회(open.assembly.go.kr) + 국민참여입법센터(lawmaking.go.kr) + NABO(nabo.go.kr)를 동시에 검색합니다.

```bash
# 2개 소스: 국회 + NABO (예: "교육" 관련 의안과 예산 분석보고서 동시 검색)
npx tsx src/cli.ts cross --keyword 교육 --sources assembly,nabo

# 2개 소스: 국민참여입법센터 + NABO (예: "교통" 관련 입법예고와 NABO 보고서 동시 검색)
npx tsx src/cli.ts cross --keyword 교통 --sources lawmaking,nabo

# 3개 소스: 국회 + 국민참여입법센터 + NABO (예: "의료" 관련 입법 전/중/후 데이터 통합 검색)
npx tsx src/cli.ts cross --keyword 의료 --sources assembly,lawmaking,nabo

# 전체 소스 (기본값, --sources all)
npx tsx src/cli.ts cross --keyword 예산 --sources all --size 10
```

**출력 예시 (`--sources assembly,lawmaking,nabo`):**
```
=== "교육" 교차 검색 (assembly, lawmaking, nabo) ===

[국회(assembly)] 의안 검색 (총 N건)
BILL_NO  | BILL_NAME               | COMMITTEE  | PROC_RESULT
---------|-------------------------|------------|------------
2201234  | 교육기본법 일부개정법률안 | 교육위원회  | 계류

[국민참여입법센터(lawmaking)] 입법예고 (총 N건)
법령명         | 소관부처 | 공고일자
--------------|----------|----------
교육기본법     | 교육부   | 2026.03.01

[NABO(nabo.go.kr)] NABO 보고서 (총 N건)
제목                      | 작성부서 | 게시일
--------------------------|----------|--------
2026 교육예산 분석보고서   | NABO     | 2026.03.15
```

**소스 조합 가이드:**

| 조합 | 용도 | 설명 |
|------|------|------|
| `assembly,nabo` | 입법 중 + 입법 후 | 의안 심사경과 + NABO 예산 분석 |
| `lawmaking,nabo` | 입법 전 + 입법 후 | 입법예고 + NABO 정책보고서 |
| `assembly,lawmaking` | 입법 전 + 입법 중 | 입법예고 + 실제 의안 검색 |
| `all` (기본) | 입법 전/중/후 전체 | 입법 라이프사이클 완전 추적 |

> `cross` 명령어는 각 소스를 병렬로 호출하므로 1개 소스 장애 시에도 다른 소스 결과는 정상 반환됩니다.

## 문서

| 문서 | 설명 |
|------|------|
| [QUICK_START.md](QUICK_START.md) | 5분 안에 시작하는 빠른 설정 가이드 |
| [design/README.md](design/README.md) | 디자인 자료 저장 규칙 및 외부 디자인 도구 사용 가이드 |
| [design/DESIGN.md](design/DESIGN.md) | 이 저장소의 canonical 디자인 기준 문서 |
| [docs/api-catalog.md](docs/api-catalog.md) | 국회 Open API 목록 (카테고리별 분류) |
| [docs/mcp-api.md](docs/mcp-api.md) | MCP 도구가 쓰는 국회 API 코드 |
| [docs/discovered-codes.md](docs/discovered-codes.md) | API 코드 발굴 과정 및 검증된 엔드포인트 파라미터 |
| [docs/tool-mapping.md](docs/tool-mapping.md) | 도구별 인자와 동작, 사용 API |
| [docs/test-scenarios.md](docs/test-scenarios.md) | 도구별 확인 시나리오 |
| [docs/mcp-design-analysis.md](docs/mcp-design-analysis.md) | MCP 도구 설계 분석 문서 (초기 설계 기록) |
| [docs/legislative-lifecycle.md](docs/legislative-lifecycle.md) | 입법 라이프사이클 완전 가이드 — 입법 전/중/후 데이터 추적 |
| [docs/benchmark/](docs/benchmark/README.md) | 성능 평가용 테스트 케이스 123건과 평가 기준, 국회 관련 MCP 비교, 검토 보고서 17건 |

## 문제 해결

### Claude Desktop에서 "server disconnected" 오류

프로젝트의 `.env` 파일에 `MCP_TRANSPORT=http`이 설정되어 있으면, Claude Desktop이 기대하는 stdio 모드 대신 HTTP 모드로 서버가 시작됩니다. 클라이언트 설정에서 `MCP_TRANSPORT`를 명시적으로 override하세요:

```json
{
  "mcpServers": {
    "assembly-api": {
      "command": "node",
      "args": ["/absolute/path/to/assembly-api-mcp/dist/index.js"],
      "env": {
        "ASSEMBLY_API_KEY": "YOUR_API_KEY",
        "MCP_TRANSPORT": "stdio",
        "MCP_PROFILE": "lite"
      }
    }
  }
}
```

> `.env` 파일의 `MCP_TRANSPORT` 값은 서버가 `dotenv`로 자동 로드합니다. 클라이언트 설정의 `env`에서 같은 변수를 지정하면 `.env`보다 우선 적용됩니다.

### Claude Desktop에서 도구가 보이지 않음

Claude Desktop을 **완전히 종료** (macOS: Cmd+Q, 트레이 아이콘까지 닫기) 후 재시작하세요. 설정 파일 변경은 재시작 후에만 적용됩니다.

### 결과가 5건만 나옴 / `status`가 `LIMITED`

인증키 없이 체험 모드로 동작하고 있습니다. 호출당 5건만 오고 `page`, `page_size`는 적용되지 않습니다. 무료 [인증키](#api-키-발급)를 넣으면 전체 자료를 조회합니다.

- `npx -y assembly-api-mcp setup`을 다시 실행해 키를 입력하거나, 클라이언트 설정의 `env`에 `ASSEMBLY_API_KEY`를 추가합니다.
- 직접 운영하는 HTTP 서버라면 서버에 `ASSEMBLY_API_KEY`를 설정하거나, 접속할 때 `apikey` 헤더나 `?key=`로 키를 보냅니다.
- 일정처럼 여러 건을 받아 거르는 조회는 5건 안에서만 찾으므로, `LIMITED`인데 결과가 비어 있어도 자료가 없다는 뜻이 아닙니다.

### 결과가 0건이거나 오류가 남

응답의 `status`와 `hint`를 먼저 확인하세요.

- `NOT_FOUND` — 조회는 됐지만 조건에 맞는 자료가 없습니다. `hint`대로 검색어를 줄이거나 대수(`age`)·기간을 바꿉니다. 대수를 생략하면 현재(22대) 국회입니다.
- `TRUNCATED` — 일부만 실렸습니다. 응답이 길어 줄였으면 `next`에 나온 `page_size`·`page`로 이어 받고, 조회 범위를 끊었으면 `coverage`의 전체 건수(`total`)와 담은 건수(`returned`)를 확인합니다.
- `INCOMPLETE` — 일부 조회가 실패했습니다. 실패한 항목(`section_errors` 등)을 확인하고 다시 조회합니다.
- `AUTH_ERROR` — 인증키가 유효하지 않습니다. 키를 고치거나, 지우고 체험 모드로 쓰세요.
- `MISSING_KEY` — 국민참여입법센터 OC(`LAWMKING_OC`)나 국회예산정책처 키(`NABO_API_KEY`)가 없습니다. 해당 자료를 쓸 때만 필요합니다.
- `MISSING_PARAMETER` — `query_assembly`에 필수 인자가 빠졌습니다. 응답의 `required`에 이름과 예시가 있습니다.
- `UPSTREAM_ERROR`, `REQUEST_TIMEOUT`, `NETWORK_ERROR` — 열린국회정보나 네트워크 문제입니다. 자료가 없다는 뜻이 아니므로 잠시 뒤 다시 시도합니다.

### 호출 한도 초과 (`RATE_LIMITED`)

원인은 두 가지입니다.

- 열린국회정보가 정한 호출 한도(오류 메시지 기준 일별 한도)를 넘었습니다. 다음 날 다시 시도하세요. 공개 원격 서버를 키 없이 쓰고 있다면 한도를 다른 사용자와 함께 쓰는 것이므로, 본인 인증키를 넣으세요.
- HTTP 서버가 정한 주소별 요청 수를 넘었습니다. HTTP 429가 오고, `Retry-After` 헤더와 `hint`에 몇 초 뒤에 다시 부르면 되는지 나옵니다.

`npx -y assembly-api-mcp cli test`로 API 상태를 점검할 수 있습니다.

### 포트 충돌 (HTTP 모드)

HTTP 모드에서 `EADDRINUSE` 오류가 발생하면 해당 포트를 사용 중인 프로세스를 확인하세요:

```bash
lsof -i :3000
# 다른 포트로 변경
MCP_PORT=3001 npm start
```

## 환경 변수

| 변수 | 필수 | 기본값 | 설명 |
|------|------|--------|------|
| `ASSEMBLY_API_KEY` | X (권장) | - | 열린국회정보 인증키. 없으면 체험 모드(호출당 5건) |
| `DATA_GO_KR_SERVICE_KEY` | X | - | 공공데이터포털 ServiceKey |
| `NANET_API_KEY` | X | - | 국회도서관 API 키 |
| `NABO_API_KEY` | X | - | 국회예산정책처 API 키 (`get_nabo`에 필요) |
| `LAWMKING_OC` | X | - | 국민참여입법센터 OC (`assembly_org type="lawmaking"`에 필요) |
| `MCP_PROFILE` | X | `lite` | `lite` 또는 `full` |
| `MCP_TRANSPORT` | X | `stdio` | `stdio` 또는 `http` |
| `MCP_PORT` | X | `3000` | HTTP 모드 포트 |
| `LOG_LEVEL` | X | `info` | 로그 레벨 |
| `CACHE_ENABLED` | X | `true` | 캐시 활성화 |
| `SHARE_SERVER_KEY` | X | `true` | HTTP 모드. 키를 보내지 않은 접속에 서버의 `ASSEMBLY_API_KEY`를 빌려준다. `false`면 그런 접속은 체험 모드(호출당 5건) |
| `TRUST_PROXY` | X | `false` | HTTP 모드. HTTP 모드에서 `fly`(Fly.io: `Fly-Client-IP`) 또는 `xff`(그 밖의 프록시: `X-Forwarded-For`의 맨 오른쪽 주소. `true`도 같은 뜻)로 접속자를 구분. 고른 헤더 하나만 믿습니다 |
| `MAX_SESSIONS` | X | `200` | HTTP 모드. 동시에 유지하는 MCP 세션 수 |
| `MAX_SESSIONS_PER_IP` | X | `20` | HTTP 모드. 한 주소가 동시에 가질 수 있는 MCP 세션 수 |
| `REQUESTS_PER_MINUTE` | X | `120` | HTTP 모드. 한 주소가 1분에 보낼 수 있는 요청 수. `0`이면 제한 없음 |

## API 키 발급

열린국회정보 인증키는 무료이고 선택입니다. 없어도 쓸 수 있지만, 전체 자료를 보고 호출 한도를 혼자 쓰려면 발급을 권장합니다.

1. [열린국회정보](https://open.assembly.go.kr) 접속
2. 회원가입 (무료)
3. 로그인 후 마이페이지 > OPEN API > 인증키 발급
4. `npx -y assembly-api-mcp setup`에 입력하거나, 클라이언트 설정 또는 `.env`의 `ASSEMBLY_API_KEY`에 입력

### 국민참여입법센터 API 키 발급

1. [opinion.lawmaking.go.kr](https://opinion.lawmaking.go.kr) 접속
2. 정보공개 서비스 신청 (무료)
3. 신청 승인 후 OC 확인 — `@` 앞부분이 OC입니다
4. `.env` 파일에 `LAWMKING_OC=<OC값>`으로 입력

## 프로젝트 구조

```
assembly-api-mcp/
├── src/
│   ├── index.ts                  # 진입점 (서버 시작, setup·remote·cli 명령)
│   ├── server.ts                 # McpServer 초기화 (stdio/HTTP)
│   ├── config.ts                 # 환경 변수, 체험 모드 판정
│   ├── instructions.ts           # 모델에 보내는 사용 안내 (MCP instructions)
│   ├── request-params.ts         # HTTP 요청에서 인증키·프로필 읽기
│   ├── version.ts                # 버전 문자열
│   ├── cli.ts                    # CLI 진입점 (저장소에서 실행할 때)
│   ├── cli/
│   │   ├── run.ts                # 명령 실행, 종료 코드
│   │   ├── args.ts, context.ts, help.ts, table.ts
│   │   └── commands/             # assembly, external, tools(call) 명령
│   ├── http/
│   │   ├── client-ip.ts          # 접속자 주소 판별
│   │   ├── rate-limit.ts         # 주소별 요청 수 제한
│   │   └── sessions.ts           # MCP 세션 보관, 세션 수 제한
│   ├── setup.ts                  # 설치 마법사
│   ├── setup/
│   │   ├── clients.ts            # 클라이언트별 설정 파일 위치·등록
│   │   ├── options.ts            # setup 명령행 옵션
│   │   └── validate.ts           # 인증키 확인
│   ├── api/
│   │   ├── client.ts             # 열린국회정보 HTTP 클라이언트
│   │   ├── catalog.ts            # 내장 API 카탈로그 조회
│   │   ├── catalog.generated.ts  # 카탈로그 데이터 (자동 생성)
│   │   ├── codes.ts              # API 코드 상수
│   │   ├── errors.ts             # 오류 코드 분류
│   │   ├── text.ts               # HTML 태그·엔티티 정리
│   │   ├── lawmaking.ts          # 국민참여입법센터 클라이언트
│   │   ├── nabo.ts               # 국회예산정책처 클라이언트
│   │   ├── cache.ts              # 메모리 캐시
│   │   ├── mcp-logger.ts         # MCP 로그 전달
│   │   ├── request-context.ts    # 요청 단위 메모 (체험 모드로 잘린 호출 표시)
│   │   ├── monitor.ts            # 응답 시간 기록
│   │   └── rate-limiter.ts       # 호출 수 추적
│   ├── services/
│   │   └── tool-runner.ts        # MCP 연결 없이 도구 실행 (REST와 CLI `call`이 사용)
│   ├── tools/
│   │   ├── register-all.ts       # 프로필별 도구 등록
│   │   ├── helpers.ts            # 오류 응답 변환
│   │   ├── discover.ts           # discover_apis
│   │   ├── query.ts              # query_assembly
│   │   ├── nabo.ts               # get_nabo (Full)
│   │   ├── lite/
│   │   │   ├── index.ts          # Lite 도구 등록
│   │   │   ├── assembly-member.ts, member-analysis.ts, member-history.ts
│   │   │   ├── assembly-bill.ts
│   │   │   ├── assembly-session.ts, session-schedule.ts, session-meeting.ts, session-vote.ts
│   │   │   └── assembly-org.ts
│   │   ├── full/                 # bill-detail, committee-detail, petition-detail, research-data
│   │   └── shared/
│   │       ├── register.ts       # 도구 등록 래퍼 (정규화 + 봉투)
│   │       ├── envelope.ts       # 응답 형식 (status, notice, truncated …)
│   │       ├── hints.ts          # 도구별 hint·next
│   │       ├── normalize.ts      # 약칭·날짜·의안번호 정규화
│   │       ├── bill-lookup.ts    # 의안 1건 조회
│   │       ├── petitions.ts      # 청원 조회
│   │       ├── terms.ts          # 날짜와 국회 대수 변환
│   │       └── fetch-all.ts      # 여러 페이지 모아 받기
│   ├── openapi/
│   │   ├── routes.ts             # REST 경로 20개 → 도구 매핑
│   │   ├── router.ts             # /api/*, /openapi.json 처리
│   │   └── spec.ts               # OpenAPI 3.1 스펙 생성
│   ├── pages/landing.ts          # 설정 도우미 페이지
│   ├── resources/static-data.ts  # MCP 리소스
│   └── prompts/templates.ts      # MCP 프롬프트
├── tests/unit/                   # 단위 테스트 (vitest)
├── scripts/
│   ├── build-catalog.ts          # API 카탈로그 갱신
│   ├── check-versions.mjs        # 버전 문자열 일치 확인
│   ├── discover-all-codes.ts     # API 코드 일괄 발굴 (초기 조사용)
│   └── test-lawmaking.ts         # 입법센터 API 점검
├── plugins/assembly-api/         # Claude Code 플러그인 (원격 연결 + 스킬)
├── .claude-plugin/marketplace.json  # 플러그인 마켓플레이스 정의
├── server.json                   # MCP Registry 등록 파일
├── examples/                     # 설정 예시, 브라우저 API 테스터
├── design/                       # 디자인 기준 문서
├── docs/                         # 상세 문서
├── .env.example                  # 환경 변수 템플릿
├── Dockerfile, docker-compose.yml, fly.toml, smithery.yaml
└── QUICK_START.md
```

## 개발

```bash
npm run build      # TypeScript 빌드
npm test           # 테스트 실행
npm run dev        # 개발 모드 (tsx)
npm run cli        # CLI 실행
npm run lint       # 타입 체크 (tsc --noEmit)

npx tsx scripts/build-catalog.ts   # API 카탈로그 갱신 (ASSEMBLY_API_KEY 필요)
node scripts/check-versions.mjs    # 버전 문자열 일치 확인
```

## Docker

`docker-compose.yml`이 `.env`를 읽으므로 먼저 `cp .env.example .env`를 실행합니다. 인증키는 비워 두어도 됩니다.

```bash
docker compose up -d
# HTTP 모드로 포트 3000에서 실행
# Health check: curl localhost:3000/health
```

## 참고 프로젝트

- [korean-law-mcp](https://github.com/chrisryugj/korean-law-mcp) — 한국 법률 MCP 서버
- [data-go-mcp-servers](https://github.com/Koomook/data-go-mcp-servers) — 공공데이터 MCP 서버

## Star history

[![Star History Chart](https://starchart.cc/hollobit/assembly-api-mcp.svg)](https://starchart.cc/hollobit/assembly-api-mcp)

## 라이선스

MIT License - [LICENSE](LICENSE) 참조

Jonghong Jeon (hollobit@etri.re.kr)
