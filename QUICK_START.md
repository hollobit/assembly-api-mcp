# 빠른 시작 가이드

5분 안에 국회 API MCP 서버를 연결하는 방법입니다. **인증키 없이도 바로 시작할 수 있습니다.**

---

## 먼저 알아 둘 것: 인증키

인증키는 선택입니다. 로컬에 설치하거나 직접 운영하는 서버에서는 키가 없으면 **체험 모드**로 동작합니다.

| | 인증키 없음 (체험 모드) | 인증키 있음 |
|---|---|---|
| 호출당 결과 | 5건, 페이지 이동 불가 | 최대 100건, 전체 페이지 |
| 응답 표시 | 받은 것보다 자료가 더 있으면 `status: "LIMITED"`, `notice`에 안내 | `status: "OK"` |

공개 원격 서버(`https://assembly-api-mcp.fly.dev`)는 다릅니다. 키를 보내지 않으면 운영자의 공용 키로 조회하므로 전체 결과가 오지만, 호출 한도를 다른 사용자와 함께 씁니다. 한도를 넘으면 `RATE_LIMITED`가 나올 수 있습니다.

어느 쪽이든 무료 인증키를 발급받아 쓰는 것을 권장합니다.

1. [열린국회정보](https://open.assembly.go.kr) 회원가입 (무료)
2. 로그인 → **마이페이지** → **OPEN API** → **인증키 발급**
3. 발급된 키를 복사

---

## 방법 고르기

| 쓰는 곳 | 방법 |
|---|---|
| Claude Code | [플러그인](#claude-code-플러그인) |
| Claude Desktop, Cursor, VS Code, Windsurf, Gemini CLI, Codex CLI | [자동 설치](#자동-설치-로컬-실행) |
| claude.ai (웹), Claude 모바일 | [원격 서버 연결](#claudeai-웹--claude-모바일) |
| ChatGPT GPTs | [OpenAPI Actions](#chatgpt-gpts) |
| 개발, 코드 수정 | [직접 빌드](#직접-빌드) |

---

## Claude Code 플러그인

Claude Code에서 다음 두 줄을 실행합니다.

```
/plugin marketplace add hollobit/assembly-api-mcp
/plugin install assembly-api@assembly-api-marketplace
```

원격 서버(Full 11개 도구)에 연결되므로 Node.js를 설치할 필요가 없습니다. 도구 사용법을 담은 스킬도 함께 들어갑니다. 인증키는 플러그인 설정에서 선택으로 넣으며, 비워 두면 운영자의 공용 키로 조회합니다.

---

## 자동 설치 (로컬 실행)

Node.js 18 이상이 필요합니다 ([nodejs.org](https://nodejs.org)).

```bash
npx -y assembly-api-mcp setup
```

마법사가 다음을 차례로 물어봅니다.

1. 열린국회정보 인증키 (Enter만 누르면 체험 모드). 입력한 키가 유효한지 바로 확인합니다
2. 국회예산정책처(NABO) 인증키 (선택)
3. 국민참여입법센터 OC (선택)
4. 도구 프로필: `lite` 6개 또는 `full` 11개
5. 설정할 AI 클라이언트

기존 설정 파일은 `.bak`으로 백업하고 다른 MCP 서버 설정은 그대로 둡니다. 기존 파일이 올바른 JSON이 아니면 덮어쓰지 않고 멈춥니다.

다시 실행해도 됩니다. 입력하지 않고 넘긴 키는 저장된 값을 그대로 둡니다. `.bak`이 이미 있으면 `.bak.날짜시각`으로 백업을 하나 더 만듭니다. 인증키가 들어가므로 설정 파일과 백업은 소유자만 읽고 쓸 수 있게(권한 0600) 저장합니다.

### 질문 없이 설치

```bash
npx -y assembly-api-mcp setup --yes --key YOUR_API_KEY --profile full --client claude-desktop,cursor
```

| 옵션 | 설명 |
|---|---|
| `--yes`, `-y` | 질문 없이 진행. `--key`가 없으면 환경 변수 `ASSEMBLY_API_KEY`를 쓰고, 그것도 없으면 체험 모드 |
| `--key KEY` | 열린국회정보 인증키 |
| `--nabo-key KEY` | 국회예산정책처 인증키 (선택) |
| `--lawmaking-oc OC` | 국민참여입법센터 OC (선택) |
| `--profile lite\|full` | 도구 프로필 (기본: `lite`) |
| `--client 목록` | `claude-desktop`, `claude-code`, `cursor`, `vscode`, `windsurf`, `gemini`, `codex` (쉼표 구분). 생략하면 설치된 것으로 보이는 클라이언트 전부 |
| `--local` | npx 대신 현재 설치 경로를 직접 실행하도록 등록 |
| `--help`, `-h` | 도움말 |

`claude-code`와 `vscode`는 명령을 실행한 폴더에 `.mcp.json`, `.vscode/mcp.json`을 만듭니다. 인증키가 들어가므로 git에 커밋하지 않도록 주의하세요.

설치가 끝나면 AI 클라이언트를 다시 시작합니다. Claude Desktop은 완전히 종료(macOS: Cmd+Q, 트레이 아이콘까지)한 뒤 다시 실행해야 합니다.

---

## 원격 서버 (설치 불필요)

```
https://assembly-api-mcp.fly.dev/mcp
```

| 설정 | 방법 |
|---|---|
| 인증키 (선택) | 헤더 `apikey: KEY` (권장). `x-api-key: KEY`, `Authorization: Bearer KEY`도 됩니다. 헤더를 넣을 수 없으면 `?key=KEY` |
| 도구 프로필 | `?profile=lite` (6개, 기본) 또는 `?profile=full` (11개) |
| 국민참여입법센터 OC (선택) | `?lawmakingOc=OC` |

키를 보내지 않으면 운영자의 공용 키로 조회합니다. 호출 한도를 다른 사용자와 함께 쓰므로 본인 키를 넣는 것을 권장합니다. `YOUR_API_KEY`나 `발급받은_인증키` 같은 예시 값이 그대로 전달되면 키가 없는 것으로 봅니다.

URL에 넣은 키는 접속 기록에 남을 수 있으니, 가능하면 헤더를 쓰세요. [설정 도우미](https://assembly-api-mcp.fly.dev/) 페이지에서 클라이언트별 설정 코드를 만들 수도 있습니다.

> NABO 키는 요청으로 보낼 수 없습니다. 본인 키로 `get_nabo`를 쓰려면 로컬로 설치해 키를 넣으세요.

### claude.ai (웹) / Claude 모바일

1. [claude.ai](https://claude.ai) 로그인 → **설정** → **커넥터** → **커스텀 커넥터 추가**
2. 이름: `국회 API` (원하는 이름)
3. URL: `https://assembly-api-mcp.fly.dev/mcp` (키를 쓰려면 끝에 `?key=YOUR_API_KEY`)
4. 저장한 뒤 새 대화에서 질문

도구를 처음 호출할 때 나오는 허용 버튼을 눌러야 합니다. 모바일에서는 로컬 서버를 실행할 수 없으므로 원격 서버만 쓸 수 있습니다.

### Claude Code (플러그인 없이)

```bash
claude mcp add --transport http assembly-api https://assembly-api-mcp.fly.dev/mcp --header "apikey: YOUR_API_KEY"
```

### ChatGPT (GPTs)

1. [ChatGPT](https://chatgpt.com) → **Explore GPTs** → **Create**
2. **Configure** 탭 → **Actions** → **Create new action**
3. **Import from URL**에 `https://assembly-api-mcp.fly.dev/openapi.json` 입력
4. 인증키를 쓰려면 **Authentication** → **API Key** → **Custom**, 헤더 이름 `apikey`. 비워 두면 운영자의 공용 키로 조회
5. **Privacy policy URL** 입력 후 저장

`?profile=full`을 붙이면 Full 전용 경로까지 가져옵니다. 이 경로는 호출할 때도 `profile=full` 인자가 필요합니다.

---

## REST API

MCP를 쓰지 않는 프로그램에서도 같은 자료를 조회할 수 있습니다. REST API는 MCP 도구를 그대로 부르므로 결과가 같습니다.

```bash
# 의원 검색 (키 없이: 운영자의 공용 키로 조회)
curl "https://assembly-api-mcp.fly.dev/api/members?name=박주민"

# 의안 검색 (키는 헤더로)
curl -H "apikey: YOUR_API_KEY" "https://assembly-api-mcp.fly.dev/api/bills?keyword=교육&page_size=5"

# Full 전용 경로
curl -H "apikey: YOUR_API_KEY" "https://assembly-api-mcp.fly.dev/api/bills/2223695?profile=full"
```

- 쿼리 인자는 도구의 인자 이름과 같습니다 (예: `/api/votes?bill_id=2223695`).
- 인증키는 헤더(`apikey`, `x-api-key`, `Authorization: Bearer`) 또는 `?key=`로 보내며, 선택입니다.
- 모든 인자는 `/openapi.json`에서 확인합니다. 도구 스키마에서 자동으로 만들어집니다.

성공하면 도구 응답이 `data`에 들어갑니다.

```json
{"success": true, "data": {"status": "OK", "total": 686, "returned": 5, "items": ["…"]}}
```

실패하면 원인과 해결 방법이 옵니다.

```json
{"success": false, "status": "MISSING_PARAMETER", "code": "MISSING_PARAMETER", "error": "필수 인자가 빠졌습니다: BILL_ID, AGE", "hint": "…"}
```

| HTTP | 경우 |
|---|---|
| 200 | 조회함 (`NOT_FOUND`, `LIMITED`, `TRUNCATED`, `INCOMPLETE` 포함) |
| 400 | `MISSING_PARAMETER`, `INVALID_PARAMETER` |
| 401 | `AUTH_ERROR`, `MISSING_KEY` |
| 403 | `PROFILE_REQUIRED`: Full 전용 경로를 `profile=full` 없이 호출 |
| 404 | `UNKNOWN_API` 또는 없는 경로 |
| 429 | `RATE_LIMITED`. 주소별 요청 수를 넘은 경우에는 `Retry-After` 헤더도 옴 |
| 502 | `UPSTREAM_ERROR`, `NETWORK_ERROR` |
| 504 | `REQUEST_TIMEOUT` |

### REST API 경로

모두 `GET`입니다.

| 경로 | 설명 | 도구 | 프로필 |
|-----------|------|------|--------|
| `/api/members` | 국회의원 검색·상세·분석 | `assembly_member` | Lite |
| `/api/legislators/{name}/analysis` | 의원 의정활동 종합 분석 | `assembly_member` | Lite |
| `/api/bills` | 법안 검색·상세·통계 | `assembly_bill` | Lite |
| `/api/legislation/track` | 주제별 법안 추적 (`keywords`) | `assembly_bill` | Lite |
| `/api/schedule` | 국회 일정 | `assembly_session` | Lite |
| `/api/meetings` | 회의록 검색·상세 | `assembly_session` | Lite |
| `/api/votes` | 본회의 표결 | `assembly_session` | Lite |
| `/api/org` | 위원회·청원·입법예고·보도자료 (`type`으로 선택) | `assembly_org` | Lite |
| `/api/legislation/notices` | 입법예고 | `assembly_org` | Lite |
| `/api/discover` | 국회 API 탐색 | `discover_apis` | Lite |
| `/api/query/{api_code}` | 국회 API 직접 호출. 나머지 쿼리 인자는 API 인자로 전달 | `query_assembly` | Lite |
| `/api/bills/{bill_id}` | 법안 심층 조회 | `bill_detail` | Full |
| `/api/bills/review` | 법안 심사 경과 (`bill_id` 필요) | `bill_detail` | Full |
| `/api/bills/history` | 법안 처리 이력 (`bill_id` 필요) | `bill_detail` | Full |
| `/api/committees` | 위원회 상세 | `committee_detail` | Full |
| `/api/petitions` | 청원 검색·상세·통계 | `petition_detail` | Full |
| `/api/research` | 국회 연구자료 통합 검색 | `research_data` | Full |
| `/api/library` | 국회도서관 자료 검색 | `research_data` | Full |
| `/api/budget` | 국회예산정책처 분석자료 검색 | `research_data` | Full |
| `/api/nabo` | 예산정책처 보고서·간행물·채용 | `get_nabo` | Full |

---

## 직접 빌드

코드를 고치려면 저장소를 받아 빌드합니다. CLI만 쓸 때는 [저장소 없이](#cli에서) 실행할 수 있습니다.

```bash
git clone https://github.com/hollobit/assembly-api-mcp.git
cd assembly-api-mcp
npm install
npm run build

# 이 폴더의 빌드를 AI 클라이언트에 등록
node dist/index.js setup --local
```

CLI나 HTTP 서버에서 쓸 키는 `.env`에 넣습니다 (선택).

```bash
cp .env.example .env
```

```env
ASSEMBLY_API_KEY=발급받은_키
```

### 동작 확인

```bash
npx tsx src/cli.ts test
```

API별로 `✓`와 전체 건수가 나오고, 마지막 줄에 정상 작동한 API 수가 표시됩니다. 실패가 있으면 종료 코드가 1입니다.

### 클라이언트에 직접 등록

자동 설치를 쓰지 않는다면 설정 파일을 직접 고칩니다. Claude Desktop은 macOS `~/Library/Application Support/Claude/claude_desktop_config.json`, Windows `%APPDATA%\Claude\claude_desktop_config.json`입니다.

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

Windows에서는 경로를 `"C:\\Users\\YOUR_USERNAME\\git\\assembly-api-mcp\\dist\\index.js"`처럼 역슬래시 두 개로 씁니다. 다른 클라이언트의 파일 위치와 형식은 [README](README.md#ai-클라이언트-연동)에 있습니다.

### HTTP 서버로 실행

```bash
MCP_TRANSPORT=http npm start
# → http://localhost:3000/mcp     MCP 엔드포인트
# → http://localhost:3000/health  상태 확인 (버전, 세션 수)
```

다른 사람도 접속하는 서버라면 아래 환경 변수를 확인하세요.

| 변수 | 기본값 | 설명 |
|---|---|---|
| `SHARE_SERVER_KEY` | `true` | 키를 보내지 않은 접속에 서버의 `ASSEMBLY_API_KEY`를 빌려준다. `false`면 그런 접속은 체험 모드(호출당 5건) |
| `TRUST_PROXY` | `false` | 프록시 뒤에서 운영하면 `fly`(Fly.io: `Fly-Client-IP`) 또는 `xff`(그 밖의 프록시: `X-Forwarded-For`의 맨 오른쪽 주소. `true`도 같은 뜻)로 접속자를 구분. 고른 헤더 하나만 믿습니다 |
| `MAX_SESSIONS` | `200` | 동시에 유지하는 MCP 세션 수 |
| `MAX_SESSIONS_PER_IP` | `20` | 한 주소가 동시에 가질 수 있는 MCP 세션 수 |
| `REQUESTS_PER_MINUTE` | `120` | 한 주소가 1분에 보낼 수 있는 요청 수. 넘으면 HTTP 429. `0`이면 제한 없음 |

자세한 설명은 [README](README.md#http-모드-직접-운영)에 있습니다.

### 브라우저 테스터

`examples/api-tester.html`을 브라우저로 열면 열린국회정보 API를 직접 호출해 볼 수 있습니다.

---

## 사용해 보기

AI에게 그냥 물어보면 됩니다.

- "이번 주 국회 일정 알려줘"
- "인공지능 관련 법안 어디까지 진행됐어?"
- "이해민 의원의 의정활동을 분석해줘"
- "의안 2223695번, 본회의에서 정당별로 어떻게 표결했어?"
- "법사위 위원 명단 보여줘"
- "현재 계류 중인 청원 목록을 보여줘"

정당·위원회 약칭(민주당, 국힘, 법사위, 과방위), "박주민 의원", "제2223695호", 여러 날짜 표기(20261229, 2026.12.29, 오늘, 이번주)를 그대로 써도 됩니다.

### CLI에서

저장소 없이 npm 패키지로 실행합니다 (1.1.0부터).

```bash
npx -y assembly-api-mcp cli members --party 국민의힘 --size 5   # 의원 검색
npx -y assembly-api-mcp cli bills --name 부동산                 # 의안 검색
npx -y assembly-api-mcp cli activity --name 이해민              # 의원 의정활동
npx -y assembly-api-mcp cli pending --size 10                   # 계류 의안
npx -y assembly-api-mcp cli help                                # 전체 명령

# MCP 도구를 그대로 실행 (응답 JSON도 같음)
npx -y assembly-api-mcp cli tools
npx -y assembly-api-mcp cli call assembly_bill --bill-name 인공지능 --bill-type all
```

저장소에서는 `npm run cli -- <명령>`으로 실행합니다. 종료 코드는 0 성공, 1 조회 실패, 2 사용법 오류입니다.

---

## 문제 해결

### 결과가 5건만 나옴

체험 모드입니다. 인증키를 넣으면 전체 자료를 조회합니다. `npx -y assembly-api-mcp setup`을 다시 실행하거나 클라이언트 설정의 `env`에 `ASSEMBLY_API_KEY`를 추가하세요.

### 결과가 0건이거나 오류가 남

응답의 `status`와 `hint`를 확인하세요. `NOT_FOUND`는 조회했지만 조건에 맞는 자료가 없다는 뜻입니다. `INCOMPLETE`나 `AUTH_ERROR`, `UPSTREAM_ERROR` 같은 오류 코드는 조회하지 못했다는 뜻이므로 자료가 없다고 판단하면 안 됩니다. `hint`에 무엇을 바꾸면 되는지 나옵니다. 전체 목록은 [README의 응답 형식](README.md#응답-형식)에 있습니다.

### Claude Desktop에서 "server disconnected" 오류

저장소의 `.env`에 `MCP_TRANSPORT=http`가 있으면 stdio 대신 HTTP 모드로 시작됩니다. 클라이언트 설정의 `env`에 `"MCP_TRANSPORT": "stdio"`를 넣으세요. 클라이언트 설정이 `.env`보다 우선합니다.

### Claude Desktop에서 도구가 보이지 않음

Claude Desktop을 완전히 종료(macOS: Cmd+Q, 트레이 아이콘까지)한 뒤 다시 실행하세요.

### 호출 한도 초과 (`RATE_LIMITED`)

원인은 두 가지입니다.

- 열린국회정보가 정한 호출 한도(오류 메시지 기준 일별 한도)를 넘었습니다. 다음 날 다시 시도하세요. 공개 원격 서버를 키 없이 쓰고 있다면 본인 인증키를 넣으세요.
- HTTP 서버가 정한 주소별 요청 수를 넘었습니다. `Retry-After` 헤더와 `hint`에 나온 시간이 지난 뒤 다시 시도하세요.

### 포트 충돌 (HTTP 모드)

`EADDRINUSE` 오류가 나면 해당 포트를 쓰는 프로그램을 확인하거나 다른 포트를 씁니다.

```bash
lsof -i :3000
MCP_TRANSPORT=http MCP_PORT=3001 npm start
```

---

## 다음 단계

- [README.md](README.md) — 전체 설명, 도구 목록, 응답 형식
- [USECASE.md](USECASE.md) — 활용 사례 100선
- [docs/tool-mapping.md](docs/tool-mapping.md) — 도구별 인자와 동작
- [docs/mcp-api.md](docs/mcp-api.md) — 도구가 쓰는 국회 API 코드
- [docs/api-catalog.md](docs/api-catalog.md) — 국회 API 목록
