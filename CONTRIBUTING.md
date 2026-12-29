# Contributing

국회 API MCP 서버(assembly-api-mcp)에 기여해 주셔서 감사합니다.

## 개발 환경 설정

```bash
git clone https://github.com/hollobit/assembly-api-mcp.git
cd assembly-api-mcp
npm install
cp .env.example .env
# (선택) .env에 ASSEMBLY_API_KEY 입력 — https://open.assembly.go.kr 에서 무료 발급
# 비워 두면 체험 모드(호출당 5건)로 동작
```

## 개발 명령어

```bash
npm run build      # TypeScript 빌드
npm test           # 테스트 실행
npm run dev        # 개발 모드 (tsx)
npm run lint       # 타입 체크
```

## 프로필 구조

이 프로젝트는 **Lite/Full 프로필**로 MCP 도구를 제공합니다.

- **Lite** (기본, 6개 도구): `src/tools/lite/` — 도메인 엔티티 기반 통합
- **Full** (11개 도구): Lite 6개 + `src/tools/full/` 심층 5개 (bill_detail, committee_detail, petition_detail, research_data, get_nabo)

새 도구를 추가할 때:
1. Lite 도구(Full에도 포함됨): `src/tools/lite/`에 파일을 만들고 `lite/index.ts`에서 등록
2. Full 전용 도구: `src/tools/full/`에 파일을 만들고 `src/tools/register-all.ts`의 Full 부분에 등록
3. 등록은 `server.registerTool`이 아니라 `src/tools/shared/register.ts`의 `registerAssemblyTool`로 합니다. 입력 정규화, 오류 변환, 응답 형식(`status`, `notice` 등), 읽기 전용 표시가 자동으로 적용됩니다
4. 결과가 없을 때의 안내(`hint`)와 다음 호출(`next`)은 `src/tools/shared/hints.ts`에 추가
5. REST로도 열려면 `src/openapi/routes.ts`에 경로 한 줄을 추가합니다. `/openapi.json`은 도구 스키마에서 자동으로 만들어집니다
6. `src/instructions.ts`의 사용 안내에 새 도구를 언급

## API 코드 추가

도구에서 쓰는 API 코드는 `src/api/codes.ts`에 정의합니다. 전체 API의 코드·인자·출력 필드는 내장 카탈로그(`src/api/catalog.generated.ts`)에 있으며, 자동 생성 파일이므로 직접 고치지 않습니다.

```bash
npx tsx scripts/build-catalog.ts   # 카탈로그 갱신 (ASSEMBLY_API_KEY 필요)
```

1. `discover_apis`나 [열린국회정보](https://open.assembly.go.kr)에서 실제 API 코드 확인
2. `codes.ts`에 코드 추가 (주석에 검증 데이터 수 기록)
3. 도구에서 `API_CODES.XXX`로 참조

## 테스트

- 테스트 프레임워크: [vitest](https://vitest.dev)
- 테스트 파일: `tests/unit/*.test.ts`
- 커버리지 목표: 80% 이상
- `global.fetch`를 mock하여 API 호출 테스트

```bash
npm test                        # 전체 테스트
npx vitest run --coverage       # 커버리지 포함
npx vitest run tests/unit/xxx   # 개별 파일
```

## 버전

버전 문자열은 여러 파일에 있습니다(`package.json`, `src/version.ts`, `server.json`, 플러그인 정의 등). 바꾼 뒤 모두 같은지 확인하세요.

```bash
node scripts/check-versions.mjs
```

## PR 제출

1. `main`에서 feature 브랜치 생성
2. 코드 작성 + 테스트 추가
3. `npm test` 및 `npm run lint` 통과 확인
4. PR 제출 (변경 내용 요약 포함)

## 커밋 메시지

```
<type>: <description>

Types: feat, fix, refactor, docs, test, chore
```

## 코딩 스타일

- TypeScript strict mode
- 불변 패턴 (spread, readonly)
- 함수 < 50줄, 파일 < 400줄
- 한국어 에러 메시지 (사용자 대면)
- `console.log` 금지 (CLI 제외, `process.stderr.write` 사용)
