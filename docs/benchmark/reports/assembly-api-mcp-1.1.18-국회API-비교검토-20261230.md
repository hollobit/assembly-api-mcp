# assembly-api-mcp 1.1.18 기술 검토와 국회 API 비교

2026년 12월 30일 한국시간 · 공개 배포판과 원격 서비스 · 기술 검증

**의안 검색과 반복 조회에는 1.1.18을 권한다. 대안에 반영돼 폐기된 원안은 Full의 `bill_detail`에서 처리 경과를 확인한 뒤 대안 번호로 표결을 인용하는 것이 안전하다.** 간편 상세인 `assembly_bill`은 처리상태를 맞게 표시해도 원안의 표결을 먼저 권했다. 이번 검토에서 가장 먼저 고칠 부분이다.

## 1. 지난 지적사항 판정

| 1.1.17의 문제 | 1.1.18의 검증 결과 | 판정 근거와 범위 |
|---|---|---|
| 원안에 요약·표결만 요청하면 원안 표결 권유 | Full `bill_detail` 3개 원안 × 3개 필드 모두 대안 안내. 21대 유지 | 원격 기존 재현 조건 해결. `assembly_bill`은 Lite·Full 모두 별도 수정 필요 |
| 한 기관이 실패하면 이전 총수 유실 | 두 재개 경로 모두 `budget:25/26` 유지. 25·27건으로 바뀌면 거절, 26건 유지 시 정상 | 로컬 장애 모의시험 6가지. 총수가 같은 재정렬은 별도 한계 |
| 기관을 바꿔도 이전 위치 사용 | 예산정책처→전체·생략, 전체→예산정책처, 경제→인공지능 모두 거절. 같은 조건에서 쪽 크기만 바꾸면 정확한 위치로 재개 | 원격 해결. 새 검색은 `cursor`와 `page`를 뺀다 |
| 목록 갱신 시 다음 쪽 중복 | 일반 위원회 8가지 갱신 시험에서 첫 목록 유지. 소위원회 전용 목록은 새로 읽음 | 일반 목록 해결. 소위원회는 모의시험에서 중복 재현 |

[1.1.18 변경 기록과 알려진 한계](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/docs/CHANGELOG.md#L10-L33) · [npm 배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.18) · [원격 상태](https://assembly-api-mcp.fly.dev/health)

### 배포와 자동 시험

공개 소스와 npm의 `gitHead`는 `2843461980e849ed45b2ef82341a66218c5dcd35`였다. 임시 복사본의 `package.json`, npm, 원격 상태, Lite·Full 초기화 응답이 모두 1.1.18이었다. npm 배포 파일 무결성과 빌드 산출물 364개를 비교했다. `dist` 파일 내용은 모두 일치했다. 원격의 표시 버전은 확인했으며 서버 내부 파일까지 대조하지는 않았다.

- Node.js 26.12.0, npm 11.20.0. 격리한 디렉터리에서 `npm ci --ignore-scripts --no-audit --no-fund`, 타입 검사, 빌드, 기본 시험과 `diff -qr` 비교를 수행했다.
- 기본 시험 61개 파일 **1,487/1,487 통과**. 이전에 작성한 별도 회귀시험 49건도 통과했다. 기간 12건, 쪽 이어받기 19건, 연구자료·별칭 경계 18건이다. 갱신·장애·순서 교체 시나리오는 별도로 판정했다.
- 24,000개 가상 안건을 같은 수집기로 1회와 동시 3회 요청했을 때 상위 호출은 양쪽 모두 44회였다. 동일 HTTP 클라이언트와 공유 캐시를 쓴 별도 2요청은 모의 호출 1회였다. 다른 서버 프로세스 사이의 동작은 측정하지 않았다.
- 실서버에는 공개 자료를 읽는 요청만 보냈다. 장애·재정렬 자료는 로컬에서 생성했다. 프로젝트, 운영 설정, 배포를 변경하지 않았다.

## 2. 성능과 용도별 선택

아래 값은 같은 기기에서 항목별 8회씩 잰 중앙값이다. 단위는 ms다. 4개 온라인 경로 96회와 로컬 24회가 모두 첫 시도에 검증 조건을 충족했다. 각 검색에서 첫 5건을 비교했고, ‘첫 5건’ 열은 의안번호와 제안일 쌍의 집합이 국회와 같았던 검색어 수다.

| 경로 | 다른 제목 8개 | 같은 제목 8회 | 같은 상세 8회 | 총수 일치 | 첫 5건 일치 |
|---|---|---|---|---|---|
| 1.1.18 원격 Full | 244.57 | 45.64 | 46.75 | 8/8 | 8/8 |
| 열린국회정보 직접 | 132.01 | 148.01 | 109.68 | 기준 | 기준 |
| 한국 공공데이터 통합 | 928.02 | 924.92 | 636.15 | 7/8 | 8/8 |
| BillLens | 1,407.51 | 1,353.82 | 1,739.95 | 4/8 | 5/8 |
| 1.1.18 로컬 표본 | 136.92 | 1.34 | 1.11 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 인증 필요 | 미측정 | 미측정 | 미확인 | 미확인 |

**해석.** 다른 제목을 한 번씩 찾을 때는 국회 직접 조회가 가장 빨랐다. 실제로 속도를 잰 원격 MCP 3종에서는 1.1.18이 세 항목 모두 가장 빨랐다. 같은 제목·상세를 반복했을 때 직접 조회 시간의 각각 31%·43%였다. 로컬 표본은 키 없이 첫 5개까지만 볼 수 있고 캐시를 활용하므로 원격 순위에서 제외했다.

| 경로 | 강점 | 한계와 쓰임새 |
|---|---|---|
| [1.1.18](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/README.md) · Lite 6개, Full 11개 도구 | 심사·표결·회의록과 연구자료를 이어 보기 좋다. 쪽을 넘길 때 다음 입력을 제공한다 | 대안이 있는 원안은 Full 상세 권장. 연간 회의 첫 응답이 길다 |
| [열린국회정보](https://open.assembly.go.kr/) | 원자료 필드와 총수 검증, 서로 다른 제목의 즉시 조회 | 의안 ID 변환, 표결 별도 조회, 안건을 회의 단위로 묶는 작업이 필요하다. 입력을 받아도 조건이 적용되는지 확인해야 한다 |
| [한국 공공데이터 통합](https://github.com/hjsh200219/korea-public-data-mcp) · 서버 6.0.0, 20개 | 법령·판례·공시와 국회 자료를 함께 조사하기 편하다. 정식명 42건의 번호·날짜 일치 | 국회법 총수 279 대 281. 응답문에서 필드를 추출해야 한다 |
| [BillLens](https://github.com/yongkyu4803/NA-bills-mcp) · 서버 1.0.0, 7개 | 주제 탐색과 쉬운 설명, 요약 읽기에 좋다 | 키워드 검색 범위가 달라 총수 차이를 전부 누락으로 판단할 수 없다. 표본 1건에서 제안일 하루 차이 |
| [Korean Bill & Debate](https://github.com/epoko77-ai/korean-bill-debate-mcp) · 공개 코드 1.1.3 | 일부 별칭에서 대표 원안·대안을 직접 제시한다. 회의록 발언자·쪽·앞뒤 문답까지 확인할 수 있다 | 공개 원격 초기화는 HTTP 401. 로컬 숫자 검색은 대수 확인 필요. 발언 구간과 의안 간 실제 관련성도 검토해야 한다 |

도구 개수는 초기화 직후 노출 수다. 한 도구에 여러 동작을 담는 서비스도 있어 기능 개수로 해석하지 않았다.

### 측정 방법과 입력

동일 Node 프로세스에서 대상 호출을 하나씩 보내고 매회 첫 서비스를 바꿨다. 요청 직전부터 응답과 JSON 또는 텍스트를 읽은 시점까지 측정했다. 연결 초기화와 도구 목록 조회는 제외했다. 반복 두 항목은 경로별 준비 1회씩 총 10회를 뺐다. 서버 캐시를 지우지 않았으므로 서로 다른 제목도 최초 미저장 요청으로 단정할 수 없다. 검색은 제목과 최대 반환 건수를 맞췄고 상세는 동일 의안의 번호·처리 결과·제안일·처리일 포함 여부를 확인했다. 반환 분량과 부가 기능이 달라 서버 자체 연산 시간이나 버전 간 개선 폭, 장기 가동률은 비교할 수 없다.

- 검색 ① 아래 제목 8개 순서대로 각 1회. ② `인공지능 발전과 신뢰 기반 조성 등에 관한 기본법` 8회. 모든 경로에서 반복 검색 총수는 42였다.
- 상세 ③ 제2212749호. 2025-09-05 제안, 2025-12-30 처리, 대안반영폐기. 의안 ID를 받는 경로에는 미리 확인한 ID를 썼다. 별도 번호 변환 시간은 제외했다.
- 1.1.18은 [Full](https://assembly-api-mcp.fly.dev/mcp?profile=full), [Lite](https://assembly-api-mcp.fly.dev/mcp?profile=lite), 통합은 [Railway](https://public-data.up.railway.app/mcp), BillLens는 [Vercel](https://korea-bills-mcp.vercel.app/api/mcp)를 사용했다. 속도 표에는 Full을 사용했다. BillLens는 대수를 명시하지 않은 키워드 조회라 동일한 결과 범위를 보장하지 않는다.

| 22대 제목 | 열린국회정보 | 1.1.18 Full | 통합 | BillLens | 로컬 표본 총수 |
|---|---|---|---|---|---|
| 소득세법 | 221 | 221 | 221 | 221 | 221 |
| 도로교통법 | 167 | 167 | 167 | 167 | 167 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 | 105 |
| 국회법 | 281 | 281 | 279 | 279 | 281 |
| 근로기준법 | 184 | 184 | 184 | 183 | 184 |
| 건축법 | 67 | 67 | 67 | 66 | 67 |
| 국가공무원법 | 94 | 94 | 94 | 94 | 94 |
| 산업안전보건법 | 155 | 155 | 155 | 154 | 155 |

**대표 입력.** 검색 대상은 첫 번째 제목이다. 국회 직접 호출은 `Type=json`을 추가했다.

- 1.1.18 원격 Full  `assembly_bill({"bill_name":"소득세법","age":22,"bill_type":"all","page_size":5,"page":1})` / `bill_detail({"bill_id":"PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8","fields":["detail","lifecycle"]})`

- 열린국회정보 직접  `ALLBILLV2({"ERACO":"제22대","BILL_NM":"소득세법","pSize":5,"pIndex":1})` / `BILLINFODETAIL({"BILL_ID":"PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8","pSize":1})`

- 한국 공공데이터 통합  `assembly({"action":"bill_search_extended","age":"22","bill_name":"소득세법","size":5,"page":1})` / `assembly({"action":"bill_detail","bill_id":"PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8"})`

- BillLens  `bills_filter({"keyword":"소득세법","limit":5,"offset":0,"response_format":"json"})` / `bills_get({"bill_no":"2212749","response_format":"json"})`

기본 의원발의 검색도 위 제목 8개와 AI기본법 정식명까지 9개를 국회 `nzmimeepazxkubdpn`과 비교했다. 9개 모두 총수와 첫 5건 번호·제안일이 맞았다. 모든 유형은 `bill_type="all"`로 지정한다.

정식명 전체 유형은 3개 원격 MCP에서 15건씩 3쪽을 수집했다. 세 곳 모두 고유 번호 42개가 같았다. 1.1.18의 각 ID를 국회 `BILLINFODETAIL`에 직접 42번 넣어 번호와 날짜를 확인했다. 1.1.18과 통합은 날짜까지 모두 맞고 BillLens는 [제2213849호](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_P2N5L1M0U3U1S1U1S2S2Q4Z5Z3X4Y1)만 국회 2025-10-31, BillLens 2025-11-01이었다. 원인과 다른 의안으로의 일반화는 미확인이다.

## 3. 수정 우선순위와 재현 방법

### 1순위 · 간편 상세에서도 원안에 대한 표결 권유를 막는다

**원격 재현.** 아래 3개 의안에서 각각 `bill_detail`에 `fields=["vote"]`, `["summary"]`, `["minutes"]`를 한 가지씩 넣었다. 모두 `disposition`에 대안반영폐기·소관위 처리일·대안 검색 조건이 들어갔다. 21대 원안은 21대를 유지했다. 반면 `assembly_bill`에 번호만 넣으면 Lite와 Full 6회 모두 처리상태에 대안반영폐기가 적혀 있는데도 첫 안내가 원안 표결이었다. Full에서 `include_summary=true`를 추가한 3회도 같았다.

1. `assembly_bill({"bill_id":"2203072"})`의 `next[0]`을 확인한다.
2. `assembly_session({"type":"vote","bill_id":"2203072"})`는 `NOT_FOUND`, 0건이다. 안내문은 다시 `assembly_bill`에서 처리상태를 확인하라고 해 두 도구를 오갈 수 있다. 실제 자동 무한 반복까지 관찰하지는 않았다.
3. `bill_detail({"bill_id":"2203072","fields":["vote"]})`의 `disposition.대안_검색`을 `assembly_bill`에 넘긴다. 아래 후보 중 통합 심사 근거를 확인한 뒤 `bill_detail({"bill_id":"2206772","fields":["detail","lifecycle","vote"]})`처럼 대안 자체를 조회한다.

**수정 제안.** [간편 상세 안내](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/shared/hints.ts#L74-L89)와 [표결이 없을 때의 안내](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/shared/hints.ts#L139-L146)가 [Full의 처리상태 판정](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/full/bill-detail.ts#L181-L198)과 [대안 안내](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/shared/hints.ts#L207-L236)를 공유하도록 한다. Lite에서도 쓸 수 있게 대안 조회용 `assembly_bill` 입력을 반환한다. 처리 결과를 모르면 심사경과 확인을 먼저 제시한다. 원안 3건과 실제 표결한 대안 3건 양쪽에서 안내 방향을 검사하면 표결 링크를 일괄 제거하는 부작용도 피할 수 있다.

### 2순위 · 대안 후보를 위원회와 처리일로 좁히고 근거를 구분한다

원안·대안 쌍은 직전 입법 검토의 회의록 근거를 기준으로 삼았다. 이번에는 검색 안내를 끝까지 따라가 후보 위치와 날짜를 확인했고, 세 대안 각각의 투표·찬성·반대·기권 수는 열린국회정보 표결 API와 다시 대조했다. 아래 ‘순번’은 이 측정 시점의 목록 순서다.

| 원안 | 대안·국회 표결 | 소관위 처리일 | 순번 / 전체 | 같은 날짜 | 투표 / 찬성 / 반대 / 기권 | 심사 기록 |
|---|---|---|---|---|---|---|
| 2203072 | [2206772](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=22&BILL_ID=PRC_R2V4H1W1T2K5M1O6E4Q9T0V7Q9S0U0) | 2024-11-26 | 56 / 71 | 3건 | 264 / 260 / 1 / 3 | [회의록](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52360#page=5) |
| 2212749 | [2215126](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=22&BILL_ID=PRC_X2K5E1X1J2P1Y1Q7O0W8F1P9L8H5M2) | 2025-11-24 | 35 / 71 | 7건 | 225 / 221 / 0 / 4 | [회의록](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873#page=12) |
| 2112880 | [2113774](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=21&BILL_ID=PRC_A2Z1Q1X1T2J5O1L3M2D6F0C7O5I2U7) | 2021-11-29 | 63 / 105 | 7건 | 199 / 186 / 5 / 8 | [회의록](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=46136#page=8) |

1. `assembly_bill({"committee":"과학기술정보방송통신위원회","age":22,"bill_type":"alternative"})`와 `assembly_bill({"committee":"정무위원회","age":21,"bill_type":"alternative"})`를 각각 끝까지 받았다. 22대 과방위 71개와 21대 정무위 105개의 고유 번호는 `query_assembly`로 받은 `ALLBILLV2` 전체와 같았다. 국회 직접 호출에서는 총수와 첫 5개 번호를 확인했다.
2. 각 행의 `JRCMIT_PROC_DT`가 원안의 `소관위_처리일`과 같은지 비교했다. [현재 검색 결과](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/lite/bill-search.ts#L145-L163)는 이 값을 따로 반환하지 않는다. `처리일`에는 `PROC_DT` 또는 `RGS_RSLN_DT`가 들어가며 본회의 날짜와 소관위 처리일이 서로 다를 수 있다.
3. 국회에 이 날짜를 입력값으로 추가한 3회는 총수 71·71·105가 그대로였고 첫 5행의 날짜가 모두 지정일과 달랐다. [카탈로그](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/api/catalog-extra.ts#L38-L62)도 이 값을 출력 항목으로 설명한다. **내려받은 결과에서 날짜를 대조한다.** 같은 날짜에 여럿이 남으므로 회의록 안건명·심사보고를 확인하기 전에는 후보로 표시한다.

- 2203072 · [2024-11-26 조건 시험](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&JRCMIT_NM=%EA%B3%BC%ED%95%99%EA%B8%B0%EC%88%A0%EC%A0%95%EB%B3%B4%EB%B0%A9%EC%86%A1%ED%86%B5%EC%8B%A0%EC%9C%84%EC%9B%90%ED%9A%8C&PPSR_KND=%EC%9C%84%EC%9B%90%EC%9E%A5&JRCMIT_PROC_DT=2024-11-26) · 같은 날 처리한 번호 2206775, **2206772**, 2206761

- 2212749 · [2025-11-24 조건 시험](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&JRCMIT_NM=%EA%B3%BC%ED%95%99%EA%B8%B0%EC%88%A0%EC%A0%95%EB%B3%B4%EB%B0%A9%EC%86%A1%ED%86%B5%EC%8B%A0%EC%9C%84%EC%9B%90%ED%9A%8C&PPSR_KND=%EC%9C%84%EC%9B%90%EC%9E%A5&JRCMIT_PROC_DT=2025-11-24) · 같은 날 처리한 번호 **2215126**, 2214896, 2214864, 2214863, 2214862, 2214861, 2214860

- 2112880 · [2021-11-29 조건 시험](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C21%EB%8C%80&JRCMIT_NM=%EC%A0%95%EB%AC%B4%EC%9C%84%EC%9B%90%ED%9A%8C&PPSR_KND=%EC%9C%84%EC%9B%90%EC%9E%A5&JRCMIT_PROC_DT=2021-11-29) · 같은 날 처리한 번호 **2113774**, 2113773, 2113768, 2113766, 2113765, 2113763, 2113761

현재 쓸 수 있는 원자료 조회 예시는 `query_assembly({"api_code":"ALLBILLV2","params":{"JRCMIT_NM":"과학기술정보방송통신위원회","ERACO":"제22대","PPSR_KND":"위원장"},"page_size":30})`이다. `next_args`를 끝까지 따라간 뒤 각 행의 소관위 처리일과 원안의 날짜를 비교한다. 수집량이 많으면 사용자가 대안 찾기를 요청했을 때만 별도 조회하는 방식을 권한다.

### 3순위 · 소위원회도 합친 목록 전체를 고정한다

**정상 원격 경로.** `assembly_session({"type":"meeting","date_from":"2025-11-18","date_to":"2025-11-20","meeting_type":"위원회","page_size":10})`를 보낸 뒤 반환된 `next_args`를 그대로 재호출했다. 처음 20개는 한 번에 29건을 받은 결과 앞 20개와 순서까지 일치했다. 존재하지 않는 수집 시각과 다른 위원회를 지정하면 `INVALID_PARAMETER`로 끝났다. 일반 위원회는 [수집 시각별 보관](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/lite/meeting-agenda.ts#L322-L338)을 적용한다. 로컬에서 시계를 121초 또는 6시간 1초 전진시키고 원목록 `ABCD`를 유지하거나 `XABCD`, `XABC`, `BCD`로 바꾼 8가지 조건 모두 첫 쪽 `AB`와 다음 쪽 `CD`를 받았다.

**같은 입력으로 자동 수집하는 중 발생할 수 있는 한계.** [소위원회 목록](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/lite/meeting-subcommittee.ts#L73-L89)은 회의 안건에서 얻은 목록에 전용 자료원을 합친다. 안건 목록은 고정되지만 전용 목록은 다음 쪽마다 다시 읽는다. 아래는 국회에 장애를 일으키지 않고 안건 쪽을 `ABC`로 고정해 시험한 결과다. 0은 새 회의 ID다. 같은 수집 시각을 유지한 채 클라이언트가 반환된 다음 입력을 그대로 따랐다.

| 전용 목록의 변화 | 쪽별 회의 ID | 판정 |
|---|---|---|
| ABCD → ABCD | AB / CD | 4개 정상 |
| ABCD → 0ABC | AB / BC | 양쪽 모두 OK·총 4. B가 중복되고 첫 목록의 D가 빠짐 |
| ABCD → 0ABCD | AB / BC / D | 총수 4→5. B 중복 |
| ABCD → 장애 | AB / C | 둘째 쪽 INCOMPLETE로 경고 |
| 장애 → 0ABC | AB / BC | 첫 쪽 INCOMPLETE. 계속 받으면 중복 |

**권장 수정.** 전용 자료와 안건을 합친 최종 ID 순서를 쪽으로 자르기 전에 보관한다. 저장 비용이 문제라면 합친 ID 순서의 변경 여부를 확인해 재시작을 요청한다. `INCOMPLETE`는 해당 구간을 완전히 수집한 것으로 저장하지 않는다. 현재 방식은 같은 서버 프로세스 안에서만 목록이 유지되므로 거절 시 해당 기간을 처음부터 다시 받는다.

**사용자가 조건을 바꾼 별도 경계 사례.** 11월 18~20일 위원회 첫 10건을 받은 뒤 다음 입력에서 `meeting_type`만 소위원회로 바꾸면 24개 중 11~20번째가 나왔다. 앞쪽과 `N053762`가 겹쳤다. 위원회를 그대로 두고 2쪽의 `page_size`만 5·10·15로 바꾸면 각각 6~10번째, 11~20번째, 16~29번째였다. [쪽 번호 방식](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/lite/meeting-list.ts#L91-L99)의 계산과 일치한다. 클라이언트는 `next_args`를 수정하지 말고 회의 종류·쪽 크기를 바꿀 때는 `page`·`snapshot`을 지우고 다시 시작한다. 처음부터 조건을 바꾼 호출과 서버가 잘못 생성한 다음 입력은 구분할 필요가 있다.

### 4순위 · 총수가 같은 연구자료 교체까지 감지한다

**해결된 범위.** `research_data({"keyword":"경제","page_size":100})`로 시작했다. `next_args`에서 검색어만 ‘인공지능’으로 바꾸거나 기관만 ‘budget’으로 바꾸면 모두 거절됐다. 반대로 `source="budget"`, `page_size=25`로 시작해 다음 요청에서 `source`를 빼거나 `all`로 바꿔도 거절됐다. 같은 검색에서 크기만 14로 바꾸면 예산정책처 26~39번째가 정확히 나왔다. 연구자료는 기관별로 읽은 행 수를 기록하므로 회의 쪽 번호 방식과 다르다.

**장애 모의시험.** 첫 25행 수신 시 예산정책처 총수를 26으로 정하고 한 번 장애를 냈다. 다른 기관이 먼저 끝난 경우의 `retry_cursor`, 아직 남은 경우의 `next_args` 모두 종전 총수 26을 보존했다. 25 또는 27행으로 복구하면 `INVALID_PARAMETER`, 26행을 유지하면 `OK`였다. [구현](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/full/research-data.ts#L87-L152)

**남은 한계.** 총수 26을 유지하고 1~26번을 0~25번으로 교체했다. 장애가 없어도, 한 번 장애를 겪어도 1~25번 뒤에 25번을 다시 받아 `OK`로 끝났다. 수신 26행 중 고유 25개다. 마지막 항목만 확인하는 방법은 경계 밖의 변경을 놓칠 수 있다. 장기 수집은 출처별 목록 버전을 우선 쓰고 버전이 없으면 직전 쪽 끝과 다음 쪽 시작이 겹치도록 일부 행을 다시 읽어 변화를 점검한다. 원자료 자체의 중복도 있으므로 제목이나 링크가 같다는 이유로 삭제하지 않는다.

## 4. 실제 회의와 연구자료 수집

각 연속 조회의 첫 입력을 아래에 기재했다. 두 번째부터는 응답에서 받은 `next_args`를 끝까지 그대로 보냈다. 시간은 개별 요청의 응답 시간 합계이며 사용자 대기 시간 전체나 반복 중앙값과 구별된다.

| 조회 | 요청 수 | 첫 쪽 ms | 합계 ms | 검산 |
|---|---|---|---|---|
| 2024년 위원회 | 10 | 3,725.00 | 4,361.14 | 607개 회의 · 설명서 89개 |
| 2025년 11월 위원회 | 3 | 3,700.99 | 3,822.19 | 142개 회의 · 설명서 19개 |
| 2025년 소위원회 | 7 | 3,117.58 | 3,524.26 | 310개 회의 |
| 해양수산법안심사소위 | 3 | 1,770.68 | 2,596.88 | 10 + 9 + 6 = 25개 |
| N053823 회의 상세 | 4 | 296.79 | 1,073.42 | 의안 318행 |
| 경제, 요청 크기 100 | 8 | 413.88 | 1,863.73 | 656행 |
| 경제, 요청 크기 25 | 20 | 564.62 | 4,008.42 | 656행 |
| 인공지능, 요청 크기 25 | 2 | 561.11 | 721.97 | 40 + 5 = 45행 |

2025년 소위원회는 첫 요청이 합계의 88.5%였다. 전용 목록에서 찾은 15건 모두 안건에서 찾은 310건에 포함됐다. 이 표본으로 다른 기간도 전용 목록을 생략해도 된다고 판단할 수 없다. [수집 과정](https://github.com/hollobit/assembly-api-mcp/blob/2843461980e849ed45b2ef82341a66218c5dcd35/src/tools/lite/meeting-agenda.ts#L306-L338)의 안건 수집·전용 목록·설명서 처리 시간을 각각 기록하면 병목을 더 정확히 찾을 수 있다. 연간 전체 집계는 유지하고 최근 몇 건만 필요한 별도 조회에서는 기간을 먼저 좁히는 방법이 유용하다.

- 네 회의 목록은 각각 ID 중복 0건이었다. 설명서의 `CONF_ID`가 실제 표시된 쪽의 회의 ID와 모두 맞았다. 회의 N053823의 의안 ID 318행은 원본 형식으로 별도 조회한 목록과 순서까지 일치했다. 2025-11-18~20 회의 29개의 국회 상세에서 소위원회명이 있는 24개와 두 도구의 분류 결과를 부록 C에 담았다.
- 연구자료 ‘경제’는 100건 설정으로 요청 횟수가 20회에서 8회로 60% 줄었다. 두 방식에서 총수 656이 매번 유지됐고, 기관별로 순서·제목·구분·작성일·링크가 같았다. 같은 서버의 `query_assembly`로 따로 받은 기관별 원본 형식 656행과 전부 대조했다. 국회 직통으로는 기관별 총수와 첫 최대 5행 제목을 대조했다. 동일 서버 경유 검증과 국회 직접 전수 검증은 구분했다.
- 고유 링크는 655개였다. 입법조사처 79·80번째는 원본 형식부터 같았다. [국회 제목 조회](https://open.assembly.go.kr/portal/openapi/ALLNARSPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%ED%95%9C%EA%B5%AD%EA%B2%BD%EC%A0%9C+%ED%99%9C%EC%84%B1%ED%99%94%EC%99%80+%EA%B5%AC%EC%A1%B0%EC%A1%B0%EC%A0%95%EC%9D%84+%EC%9C%84%ED%95%9C+%EC%A0%95%EC%B1%85%EB%B0%A9%ED%96%A5%EA%B3%BC+%EA%B3%BC%EC%A0%9C)에서 확인할 수 있다. 두 설정은 연속 1회씩 측정해 실행 순서·캐시 효과를 배제하지 못했다.

| 원자료 | 기관 코드 | 100건 설정 | 25건 설정 | 국회 총수 |
|---|---|---|---|---|
| [ALLNANETPBLM](https://open.assembly.go.kr/portal/openapi/ALLNANETPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | library | 6 | 6 | 6 |
| [ALLNARSPBLM](https://open.assembly.go.kr/portal/openapi/ALLNARSPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | research | 126 | 126 | 126 |
| [ALLNABOPBLM](https://open.assembly.go.kr/portal/openapi/ALLNABOPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | budget | 486 | 486 | 486 |
| [ALLNASPBLM](https://open.assembly.go.kr/portal/openapi/ALLNASPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | publications | 4 | 4 | 4 |
| [ALLNAFIPBLM](https://open.assembly.go.kr/portal/openapi/ALLNAFIPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | future | 34 | 34 | 34 |

### 재현용 첫 입력

- 2024년 위원회  `assembly_session({"type":"meeting","meeting_type":"위원회","date_from":"2024","page_size":69,"include_explanations":true})`

- 2025년 11월 위원회  `assembly_session({"type":"meeting","meeting_type":"위원회","date_from":"2025-11","page_size":99,"include_explanations":true})`

- 2025년 소위원회  `assembly_session({"type":"meeting","meeting_type":"소위원회","page_size":50,"date_from":"2025"})`

- 해양수산법안심사소위  `assembly_session({"type":"meeting","meeting_type":"소위원회","page_size":10,"keyword":"해양수산법안심사소위원회","date_from":"2021-02-01","date_to":"2025-12-31"})`

- N053823 회의 상세  `assembly_session({"type":"meeting","conf_id":"N053823","page_size":100})`

- 경제, 요청 크기 100  `research_data({"keyword":"경제","page_size":100})`

- 경제, 요청 크기 25  `research_data({"keyword":"경제","page_size":25})`

- 인공지능, 요청 크기 25  `research_data({"keyword":"인공지능","page_size":25})`

### 별칭 재검색과 대수 검증

| 입력 | 정식명 후보 | 후보 표시 | 후보의 args로 재검색한 총수 |
|---|---|---|---|
| `assembly_bill({"age":21,"bill_type":"all","bill_name":"민식이법"})` | 도로교통법 | 100 이상 | 288 |
| `assembly_bill({"age":21,"bill_type":"all","bill_name":"민식이법"})` | 특정범죄 가중처벌 등에 관한 법률 | 39 | 39 |
| `assembly_bill({"age":21,"bill_type":"all","bill_name":"김영란법"})` | 부정청탁 및 금품등 수수의 금지에 관한 법률 | 34 | 34 |
| `assembly_bill({"age":22,"bill_type":"all","bill_name":"AI기본법"})` | 인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 | 42 | 42 |
| `assembly_bill({"age":22,"committee":"과학기술정보방송통신위원회","bill_type":"alternative","bill_name":"AI기본법","page_size":5})` | 인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 | 42 | 2 |
| `assembly_bill({"age":22,"bill_name":"AI기본법"})` | 인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 | 42 | 40 |
| `assembly_bill({"age":22,"bill_type":"all","bill_name":"데이터3법"})` | 개인정보 보호법 | 100 이상 | 105 |
| `assembly_bill({"age":22,"bill_type":"all","bill_name":"데이터3법"})` | 정보통신망 이용촉진 및 정보보호 등에 관한 법률 | 100 이상 | 209 |
| `assembly_bill({"age":22,"bill_type":"all","bill_name":"데이터3법"})` | 신용정보의 이용 및 보호에 관한 법률 | 14 | 14 |

`suggestions[].args`는 실제 검색 조건을 유지했다. 다만 후보 수 `bills`는 같은 대수의 통합 검색 앞 100행에서 찾은 값이다. 과방위 대안으로 조건을 제한하면 42건 표시 뒤 2건이 나온다. 유형 생략 시에도 후보는 42건, 기본 의원발의 조회는 40건이다. 안내문과 함께 기계가 읽을 수 있는 ‘후보 수의 기준’과 ‘재검색 시 적용할 유형’을 명시하는 것이 좋다. 데이터3법은 앞 두 후보에 `at_least=true`가 붙었다. `bill_detail({"bill_id":"2212749","fields":["summary"],"age":21})`처럼 22대 원안에 21대를 지정하면 `INVALID_PARAMETER`로 거절했다.

## 5. Korean Bill & Debate 별도 비교

[원격 엔드포인트](https://korean-bill-debate-mcp.vercel.app/mcp)는 인증 전 초기화에서 HTTP 401이었다. 로그인하지 않은 상태로 확인한 결과다. 응답 거절 시간을 검색 성능에 넣지 않았다. 아래 결과는 [공개 소스](https://github.com/epoko77-ai/korean-bill-debate-mcp/tree/cdf7f589af6ceb07e071d67f8d401d91c9f61a83)로 **로컬에서 실행**했다. 호스팅 환경의 색인 범위·응답 속도·필터 동작은 미확인이다.

- [별칭 대응](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/search/measure_aliases.py#L96-L153)은 ‘AI기본법’에 대표 원안 2203072와 제정 대안 2206772를 직접 제시했다. 같은 함수에서 ‘AI기본법 일부개정’, ‘김영란법’, ‘민식이법’, ‘데이터3법’의 직접 대응값은 없었다. 다른 검색 방식으로도 찾을 수 없다는 뜻은 아니다. 1.1.18은 법률명 후보를 넓게 찾는 데 유용하고 제정·개정 관계는 별도로 확인해야 한다.
- 이번에 읽은 국회 의원발의 22대 의안 45건으로 로컬 검색을 시험했다. 번호·명칭·제안일은 일치했다. [의안번호 직접 검색](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)에 `assembly_term=21`을 넣어도 22대 45개를 모두 돌려줬다. 결과의 대수를 재확인한다.
- [회의록 발언 추출](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)은 6개 PDF 179쪽에서 발언 구간 747개를 추출했다. 이번 원문 재다운로드 시 HTTP 400이 있어 이전 검토에 보관한 국회 원문을 사용했다. 아래 시간에는 다운로드·서버 접속을 포함하지 않았다. 발언 구간은 해당 회의 전체의 분할 결과다. 인용 정확도나 특정 의안의 관련 발언 수를 의미하지 않는다.

| 국회 원문 | 쪽 | 발언 구간 | 3회 측정 ms | 중앙값 ms |
|---|---|---|---|---|
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 180.8 / 167.4 / 145.4 | 167.4 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 141.3 / 145.2 / 140.8 | 141.3 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 299.6 / 298.9 / 306.3 | 299.6 |
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 176.3 / 169.6 / 163.6 | 169.6 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 36 | 42 | 189.5 / 185.8 / 185.0 | 185.8 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 15 | 21 | 134.7 / 136.0 / 141.7 | 136.0 |

회의 55839에서 제2212749호 번호가 잡힌 3개 구간 중 2번은 안건 나열이었다. 171·188번과 각각 앞뒤 한 구간을 확인하면 [20쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)과 [25쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=25)의 문답을 검토할 수 있다. 1.1.18에서 국회 대수·의안·회의를 먼저 좁힌 뒤 필요할 때만 발언자와 쪽, 앞뒤 문답을 추가하는 기능을 권한다.

## 부록 A. 개별 측정값 120개

행별 1~8은 해당 경로의 측정 순서다. 단위는 ms다. 최댓값은 이번 8회 중 관측된 값이다.

### 서로 다른 제목

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최대 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1.1.18 원격 Full | 591.92 | 266.56 | 210.60 | 204.85 | 318.68 | 588.59 | 222.59 | 205.17 | 244.57 | 591.92 |
| 열린국회정보 직접 | 258.35 | 112.20 | 177.58 | 135.44 | 128.58 | 118.31 | 109.93 | 191.97 | 132.01 | 258.35 |
| 한국 공공데이터 통합 | 1969.18 | 1714.42 | 934.62 | 921.43 | 891.14 | 900.49 | 1695.97 | 869.67 | 928.02 | 1,969.18 |
| BillLens | 2730.17 | 1841.47 | 1088.28 | 1009.56 | 1390.96 | 1370.32 | 1424.06 | 1446.98 | 1,407.51 | 2,730.17 |
| 1.1.18 로컬 표본 | 284.16 | 110.82 | 128.63 | 111.22 | 257.95 | 109.67 | 145.21 | 153.83 | 136.92 | 284.16 |

### 같은 제목 반복

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최대 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1.1.18 원격 Full | 49.15 | 45.12 | 125.40 | 44.70 | 60.23 | 44.42 | 46.17 | 43.24 | 45.64 | 125.40 |
| 열린국회정보 직접 | 177.87 | 160.87 | 332.24 | 106.23 | 119.54 | 135.16 | 109.63 | 254.14 | 148.01 | 332.24 |
| 한국 공공데이터 통합 | 898.79 | 935.46 | 954.15 | 1022.73 | 918.21 | 923.71 | 926.14 | 905.89 | 924.92 | 1,022.73 |
| BillLens | 1791.11 | 1085.40 | 1598.61 | 1356.81 | 965.94 | 1001.55 | 1366.99 | 1350.83 | 1,353.82 | 1,791.11 |
| 1.1.18 로컬 표본 | 1.33 | 1.33 | 1.70 | 1.56 | 1.35 | 1.01 | 1.31 | 1.44 | 1.34 | 1.70 |

### 같은 상세 반복

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최대 |
|---|---|---|---|---|---|---|---|---|---|---|
| 1.1.18 원격 Full | 50.07 | 45.40 | 128.85 | 46.17 | 55.63 | 47.32 | 42.82 | 44.14 | 46.75 | 128.85 |
| 열린국회정보 직접 | 86.02 | 133.34 | 248.41 | 75.70 | 73.93 | 166.86 | 75.83 | 158.57 | 109.68 | 248.41 |
| 한국 공공데이터 통합 | 650.26 | 621.04 | 700.77 | 611.65 | 608.82 | 3457.42 | 1566.88 | 622.05 | 636.15 | 3,457.42 |
| BillLens | 1734.08 | 1329.86 | 1433.17 | 2336.57 | 2097.23 | 1745.82 | 1815.44 | 1308.57 | 1,739.95 | 2,336.57 |
| 1.1.18 로컬 표본 | 1.63 | 1.17 | 1.10 | 0.68 | 0.71 | 1.12 | 1.10 | 1.25 | 1.11 | 1.63 |

### 연속 조회의 쪽별 수신량과 시간

| 경로 | 행 수 | 응답 시간 ms |
|---|---|---|
| 2024년 위원회 | 69, 69, 69, 69, 69, 69, 63, 53, 53, 24 | 3725.00, 82.44, 76.03, 70.67, 70.78, 61.81, 75.41, 70.52, 71.69, 56.79 |
| 2025년 11월 위원회 | 57, 57, 28 | 3700.99, 64.06, 57.14 |
| 2025년 소위원회 | 50, 50, 50, 50, 50, 50, 10 | 3117.58, 65.64, 68.27, 71.96, 64.76, 75.70, 60.35 |
| 해양수산법안심사소위 | 10, 9, 6 | 1770.68, 49.56, 776.64 |
| N053823 회의 상세 | 100, 100, 100, 18 | 296.79, 282.21, 300.92, 193.50 |
| 경제, 요청 크기 100 | 116, 96, 93, 76, 76, 76, 78, 45 | 413.88, 261.48, 182.15, 263.32, 264.46, 73.41, 346.86, 58.17 |
| 경제, 요청 크기 25 | 85, 59, 50, 50, 50, 26, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 11 | 564.62, 179.73, 200.76, 241.31, 203.81, 161.31, 218.22, 174.22, 168.02, 231.51, 195.07, 161.91, 226.38, 184.69, 165.25, 168.23, 163.79, 180.94, 171.73, 46.92 |
| 인공지능, 요청 크기 25 | 40, 5 | 561.11, 160.86 |

## 부록 B. 인공지능기본법 정식명 검색 42건의 제안일

번호 링크는 열린국회정보 상세다. 정식명 검색에 포함되기 전 다른 이름으로 발의된 원안까지 모두 찾은 목록으로 해석하면 안 된다.

| 의안번호 | 국회 | 1.1.18 | 통합 | BillLens |
|---|---|---|---|---|
| [2224068](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_S2S6Q0R9Z2X2Y1W1X2V5W1R5Q8R7P9) | 2026-12-17 | 2026-12-17 | 2026-12-17 | 2026-12-17 |
| [2224027](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_8F6E97CE606644C996ADB17CFE5B06) | 2026-12-16 | 2026-12-16 | 2026-12-16 | 2026-12-16 |
| [2220998](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_I2J6H0I7G2G2D1B3B3Z9A1Z7Z3H0H3) | 2026-09-01 | 2026-09-01 | 2026-09-01 | 2026-09-01 |
| [2220395](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_N2O6M0N7V2V7U1S0T2R6S1N9O5M6L0) | 2026-08-03 | 2026-08-03 | 2026-08-03 | 2026-08-03 |
| [2220174](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_M2M6U0V7T0U8S1T2R3Z4A0Y6Z9X5X3) | 2026-07-27 | 2026-07-27 | 2026-07-27 | 2026-07-27 |
| [2220070](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_Y2V6U0D5B2Y2C1B3Z3V5U2R1A6X4W6) | 2026-07-21 | 2026-07-21 | 2026-07-21 | 2026-07-21 |
| [2220058](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_Z2A6Y0Z7X1Y5W0E9E2D0E3C2C3B5J1) | 2026-07-21 | 2026-07-21 | 2026-07-21 | 2026-07-21 |
| [2220043](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_J2K6S0S7R1S5Q0Q9P2X4X4V5W8V6V9) | 2026-07-20 | 2026-07-20 | 2026-07-20 | 2026-07-20 |
| [2219835](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_S2Q6Q0O7P0X7Y1W5W0V6T2U2C8C3B9) | 2026-07-08 | 2026-07-08 | 2026-07-08 | 2026-07-08 |
| [2219563](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_K2J6J0H6G1G7O1P5N4O2M1L5L7T8T4) | 2026-06-26 | 2026-06-26 | 2026-06-26 | 2026-06-26 |
| [2219516](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_G2O6M0N6M2L2S1R7S5R9P4L4M0L8J9) | 2026-06-25 | 2026-06-25 | 2026-06-25 | 2026-06-25 |
| [2219406](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_H2I6G0F6F1E8E1M1N5L4K4K6I9J3Q6) | 2026-06-22 | 2026-06-22 | 2026-06-22 | 2026-06-22 |
| [2218933](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_D2D6C0D5K1L1K1I7I4H4H1P6Q3O9M7) | 2026-05-12 | 2026-05-12 | 2026-05-12 | 2026-05-12 |
| [2218919](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_E2E6D0B4B0X6Y1W7X1V8U5U7C0C3B9) | 2026-05-11 | 2026-05-11 | 2026-05-11 | 2026-05-11 |
| [2218268](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_K2I6J0I3G1H0O1P7N0N0M3N3L7L7H2) | 2026-04-13 | 2026-04-13 | 2026-04-13 | 2026-04-13 |
| [2218002](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_G2F6N0L3M2L7K1S2Q3R4P3O8W8V9W8) | 2026-03-31 | 2026-03-31 | 2026-03-31 | 2026-03-31 |
| [2217784](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_C2K5K0J9J2H5I1G0H5P8P0O7O5N6L2) | 2026-03-26 | 2026-03-26 | 2026-03-26 | 2026-03-26 |
| [2216804](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_G2O6P0N2M0M6K1L1G1H4G5G7E9F0E6) | 2026-02-12 | 2026-02-12 | 2026-02-12 | 2026-02-12 |
| [2216516](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_C2B5B1X2X1W7X1V4V3U5U3C8B6B8Z2) | 2026-02-03 | 2026-02-03 | 2026-02-03 | 2026-02-03 |
| [2216221](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_B2A5I1I1G2H7G1G3E3F0B3Z2A2Y9Y9) | 2026-01-22 | 2026-01-22 | 2026-01-22 | 2026-01-22 |
| [2215967](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_O2M6N0L1K0L8S1T1R4S5Q1R9P2L3L5) | 2026-01-12 | 2026-01-12 | 2026-01-12 | 2026-01-12 |
| [2215322](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_V2W5U1C2C0B4C1A2A0Z4Z1V5T9U8S8) | 2025-12-17 | 2025-12-17 | 2025-12-17 | 2025-12-17 |
| [2215298](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_O2M5N1U2V1U5U1S5T1R7Z0A4Y3Z8X5) | 2025-12-16 | 2025-12-16 | 2025-12-16 | 2025-12-16 |
| [2215126](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_X2K5E1X1J2P1Y1Q7O0W8F1P9L8H5M2) | 2025-12-10 | 2025-12-10 | 2025-12-10 | 2025-12-10 |
| [2213849](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_P2N5L1M0U3U1S1U1S2S2Q4Z5Z3X4Y1) | 2025-10-31 | 2025-10-31 | 2025-10-31 | 2025-11-01 |
| [2213598](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_S2T5B1B0Z0A1Y1X4X2T6T0S5S3R7S8) | 2025-10-15 | 2025-10-15 | 2025-10-15 | 2025-10-15 |
| [2213297](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_S2R5N0N8L2M9K1L6K4R7S4Q6R4P8Q1) | 2025-09-25 | 2025-09-25 | 2025-09-25 | 2025-09-25 |
| [2213094](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_A2Z5Y0Y9M1U5T0T9S0R7Z4X3X6V3W6) | 2025-09-18 | 2025-09-18 | 2025-09-18 | 2025-09-18 |
| [2212749](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8) | 2025-09-05 | 2025-09-05 | 2025-09-05 | 2025-09-05 |
| [2212675](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_L2L5K0L9J0J1I0D8E1D7D0B8C8B2I9) | 2025-09-03 | 2025-09-03 | 2025-09-03 | 2025-09-03 |
| [2211795](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_T2U5S0T7O2P2N1M6M2K2L0T0U5S9S8) | 2025-07-29 | 2025-07-29 | 2025-07-29 | 2025-07-29 |
| [2211775](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_T2S5S0Q5R2G0E1F1D0E2C3D9L6L2K7) | 2025-07-28 | 2025-07-28 | 2025-07-28 | 2025-07-28 |
| [2211766](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_U2V5T0S7S2A2A1Y6Z2Y2Y5W1X4T0R1) | 2025-07-28 | 2025-07-28 | 2025-07-28 | 2025-07-28 |
| [2211720](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_T2U5S0T7A2B2A1Y6Y2X2X2F4F9E9F3) | 2025-07-25 | 2025-07-25 | 2025-07-25 | 2025-07-25 |
| [2210903](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_I2J5R0S6Q1R0P0P9O0K2K2I5J0H8I5) | 2025-06-17 | 2025-06-17 | 2025-06-17 | 2025-06-17 |
| [2210815](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_X2V5W0E6E0D9D1C6C2A4B5J6H6I4G2) | 2025-06-13 | 2025-06-13 | 2025-06-13 | 2025-06-13 |
| [2210633](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_J2I5I0G5F1F4N1O1M5N6L2K9K4G9H0) | 2025-05-29 | 2025-05-29 | 2025-05-29 | 2025-05-29 |
| [2210616](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_Z2A5Y0Y5W1X4W1W1S5S8R0P4Q1O5P7) | 2025-05-28 | 2025-05-28 | 2025-05-28 | 2025-05-28 |
| [2209896](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_N2M5K0S3R2R0Q1O3X5X1W1U1T7P3Q6) | 2025-04-17 | 2025-04-17 | 2025-04-17 | 2025-04-17 |
| [2209732](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_O2P5N0M3M0L7L1T6U4S6Q4R2P0Q5Y3) | 2025-04-11 | 2025-04-11 | 2025-04-11 | 2025-04-11 |
| [2208339](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_X2W5W0U2V1T9U1C7C4B1Z3A7Y0Z6G1) | 2025-02-21 | 2025-02-21 | 2025-02-21 | 2025-02-21 |
| [2206772](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_R2V4H1W1T2K5M1O6E4Q9T0V7Q9S0U0) | 2024-12-20 | 2024-12-20 | 2024-12-20 | 2024-12-20 |

## 부록 C. 2025년 11월 18~20일 회의 29건의 소위원회 분류

`assembly_session({"type":"meeting","meeting_type":"위원회","date_from":"2025-11-18","date_to":"2025-11-20","page_size":50})` · `assembly_session({"type":"meeting","meeting_type":"소위원회","date_from":"2025-11-18","date_to":"2025-11-20","page_size":50})`

국회 상세의 소위원회명 유무로 나눴다. 1.1.18과 Korean Bill & Debate 로컬 분류는 같은 24건을 소위원회로 분류했다. 이 기간에 한정한 결과다.

| 국회 회의 ID | 날짜 | 위원회 | 국회 소위원회명 | 두 경로에서 소위원회 분류 |
|---|---|---|---|---|
| [N053709](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053709) | 2025-11-18 | 예산결산특별위원회 | 예산안등조정소위원회 | 예 |
| [N053726](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053726) | 2025-11-18 | 외교통일위원회 | 예산·결산·기금심사소위원회 | 예 |
| [N053744](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053744) | 2025-11-18 | 기후에너지환경노동위원회 | 고용노동법안심사소위원회 | 예 |
| [N053748](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053748) | 2025-11-18 | 문화체육관광위원회 | 체육관광법안심사소위원회 | 예 |
| [N053749](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053749) | 2025-11-18 | 국회운영위원회 | 없음 | 아니요 |
| [N053750](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053750) | 2025-11-18 | 국토교통위원회 | 없음 | 아니요 |
| [N053751](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053751) | 2025-11-18 | 산업통상자원중소벤처기업위원회 | 중소벤처기업소위원회 | 예 |
| [N053752](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053752) | 2025-11-18 | 국토교통위원회 | 예산결산기금심사소위원회 | 예 |
| [N053754](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754) | 2025-11-18 | 과학기술정보방송통신위원회 | 정보통신방송법안심사소위원회 | 예 |
| [N053755](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053755) | 2025-11-18 | 기획재정위원회 | 조세소위원회 | 예 |
| [N053756](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053756) | 2025-11-18 | 보건복지위원회 | 법안심사제1소위원회 | 예 |
| [N053758](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053758) | 2025-11-18 | 행정안전위원회 | 예산·결산기금심사소위원회 | 예 |
| [N053759](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053759) | 2025-11-18 | 행정안전위원회 | 없음 | 아니요 |
| [N053762](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053762) | 2025-11-18 | 행정안전위원회 | 법안심사제2소위원회 | 예 |
| [N053710](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053710) | 2025-11-19 | 예산결산특별위원회 | 예산안등조정소위원회 | 예 |
| [N053727](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053727) | 2025-11-19 | 외교통일위원회 | 없음 | 아니요 |
| [N053753](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053753) | 2025-11-19 | 법제사법위원회 | 법안심사제1소위원회 | 예 |
| [N053757](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053757) | 2025-11-19 | 보건복지위원회 | 법안심사제2소위원회 | 예 |
| [N053761](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053761) | 2025-11-19 | 과학기술정보방송통신위원회 | 정보통신방송법안심사소위원회 | 예 |
| [N053764](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053764) | 2025-11-19 | 기획재정위원회 | 경제재정소위원회 | 예 |
| [N053765](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053765) | 2025-11-19 | 산업통상자원중소벤처기업위원회 | 산업통상자원지식재산소위원회 | 예 |
| [N053745](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053745) | 2025-11-20 | 기후에너지환경노동위원회 | 환경법안심사소위원회 | 예 |
| [N053760](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053760) | 2025-11-20 | 문화체육관광위원회 | 문화예술법안심사소위원회 | 예 |
| [N053763](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053763) | 2025-11-20 | 예산결산특별위원회 | 예산안등조정소위원회 | 예 |
| [N053766](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053766) | 2025-11-20 | 산업통상자원중소벤처기업위원회 | 중소벤처기업소위원회 | 예 |
| [N053767](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053767) | 2025-11-20 | 법제사법위원회 | 법안심사제1소위원회 | 예 |
| [N053770](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053770) | 2025-11-20 | 보건복지위원회 | 없음 | 아니요 |
| [N053773](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053773) | 2025-11-20 | 기획재정위원회 | 조세소위원회 | 예 |
| [N053774](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053774) | 2025-11-20 | 행정안전위원회 | 법안심사제1소위원회 | 예 |

## 부록 D. 원문이나 인증이 필요 없는 모의시험

공개 소스의 1.1.18을 빌드한 임시 복사본에서 아래 두 파일을 각각 저장하고 `node sub-repro.mjs ./dist`, `node reorder18.mjs ./dist`를 실행한다. 두 예제는 가상 행을 만들며 실제 서버에 장애를 일으키지 않는다. 내부 모듈 경로는 1.1.18 기준이다.

### 소위원회 전용 자료 변경 · sub-repro.mjs

```js
// node sub-repro.mjs ./dist
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const read = name=>import(pathToFileURL(resolve(process.argv[2]||'dist',name+'.js')));
const {createCache}=await read('api/cache');
const {handleMeeting}=await read('tools/lite/session-meeting');
const {withNextStep}=await read('tools/shared/next-step');
const {wrapSuccess}=await read('tools/shared/envelope');
const {hintsFor}=await read('tools/shared/hints');
for (const plan of [['ABCD','ABCD'],['ABCD','0ABC'],['ABCD','0ABCD'],['ABCD','fail'],['fail','0ABC']]){
 const day='2025-11-18';
 let revision=plan[0],calls=[0,0];
 const api={keyless:false,cache:createCache({enabled:true,ttlDynamic:3600,ttlStatic:86400}),
  async fetchOpenAssembly(code,p){
   if (code==='VCONFSUBCCONFLIST') {
     calls[0]++;
     if (revision==='fail') throw Error('일시적인 응답 지연');
     const rows=[...revision].map(id=>({CONF_ID:id,CMIT_NM:'교육위원회',SB_CMIT_NM:'예시소위원회',CONF_DT:day}));
     return {rows,totalCount:rows.length};
   }
   if (!p.CONF_DATE) return {rows:[],totalCount:0};
   calls[1]++;
   const rows=[...'ABC'].map(id=>({CONF_ID:id,CONF_DATE:day,COMM_NAME:'교육위원회 예시소위원회',SUB_NAME:'심사'}));
   return {rows,totalCount:rows.length};
  }};
 const run=async p=>{
  const v=await handleMeeting(api,p,{defaultPageSize:20,maxPageSize:100});
  return withNextStep(wrapSuccess(v,{
   keyless:false,truncated:false,hints:hintsFor('assembly_session',p,v,'full'),
   paging:{page:p.page,pageSize:p.page_size}
  }),p);
 };
 let args={type:'meeting',meeting_type:'소위원회',date_from:day,date_to:day,page_size:2};
 let pages=[];
 for(let k=0;args&&k<4;k++){
  const r=await run(args);
  pages.push([r.status,r.total,r.items.map(i=>i.회의록ID).join(''),r.collection?.snapshot,r.sources?.general]);
  args=r.next_args;revision=plan[1];
 }
 console.log(plan.join(' → '),JSON.stringify(pages),calls);
}
```

### 연구자료의 총수를 유지한 채 항목 교체 · reorder18.mjs

```js
// 오프라인으로 동일한 검색의 요청 사이에 총수를 유지한 채 목록을 변경한다. 실제 서버·인증 불필요.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load = p=>import(pathToFileURL(resolve(process.argv[2] || 'dist','tools',p+'.js')));
const {registerResearchDataTool}=await load('full/research-data');
const orig=globalThis.fetch;
let shift=0;let total, keyless, shape, parallel;
globalThis.fetch=async input=>{
 const u=new URL(String(input)),code=u.pathname.split('/').pop(),budget=code==='ALLNABOPBLM';
 const size=Number(u.searchParams.get('pSize')),start=(Number(u.searchParams.get('pIndex'))-1)*size;
 const n=budget?total:parallel && code==='ALLNARSPBLM'?54:3;
 const data=Array.from({length:n},(_,i)=>({MTR_TTL:'경제'+(i+1+(budget?shift:0))}));
 const row=keyless ? data.slice(0,5) : data.slice(start,start+size);
 const answer=budget&&shape==='fail'?{RESULT:{CODE:'ERROR-337',MESSAGE:'limit'}}:
 row.length?{[code]:[{head:[{list_total_count:n},{RESULT:{CODE:'INFO-000',MESSAGE:'ok'}}]},{row}]}:{RESULT:{CODE:'INFO-200',MESSAGE:'empty'}};
 return new Response(JSON.stringify(answer));
};
function client(sample=false){
 let run;
 keyless=sample;shape='normal';
 registerResearchDataTool({registerTool(name,spec,handler){run=handler}},{
  apiKeys:sample?{assemblyApiKey:''}:{assemblyApiKey:'dummy'},server:{transport:'stdio'},
  cache:{enabled:false,ttlStatic:86400,ttlDynamic:3600},
  apiResponse:{defaultType:'json',defaultPageSize:20,maxPageSize:100},profile:'full'});
 return async args=>JSON.parse((await run(args,{})).content[0].text);
}
try{
 for(parallel of [false,true]) for(const after of [26]){ shift=0;
  const go=client();total=26;
  let first=await go({source:'all',keyword:'경제',page_size:25});
  shape='fail';let failure=await go(first.next_args);shape='normal';total=after;shift=-1;
  const cursor=failure.retry_cursor??failure.next_args.cursor;
  let last=await go(failure.next_args??{keyword:'경제',source:'all',page_size:25,cursor});
  const together=[...first.budget.items,...(last.budget?.items??[])].map(x=>x.제목)
  console.log({after,route:parallel?'next_args':'retry_cursor',initial:first.next_args.cursor,retry:cursor,errorStatus:failure.status,end:last.code??last.status,lastCount:last.budget?.total,tail:last.budget?.items.map(r=>r.제목),collected:together.length,distinct:new Set(together).size})
 }
}finally{globalThis.fetch=orig}
```

첫 예제에서 전용 목록이 ABCD에서 0ABC로 바뀌면 AB와 BC가 이어진다. 둘째 예제에서 `collected=26`, `distinct=25`가 관찰된다. 장애가 없는 변형은 실패를 만드는 한 줄을 `let failure=first;total=after;shift=-1;`으로 바꾸고 나머지를 그대로 실행한다.
