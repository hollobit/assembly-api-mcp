# assembly-api-mcp 1.1.3과 국회 의안 조회 서비스 비교

**2026년 12월 29일 · 한국 시간 · 공개 배포본과 실데이터 검토**

**국회 의안 검색·처리 경과·표결에는 1.1.3을 기본으로 권한다.** 발언 인용이 필요한 조사에는 Korean Bill & Debate MCP의 회의록 분석을 덧붙일 가치가 있다. 다음 패치에서 가장 먼저 손볼 곳은 페이지 안내와 조회 범위 표시다. 잘못된 다음 쪽 안내를 자동으로 따라가면 이미 처리한 의안을 다시 수집한다.

## 1. 선택 기준과 장단점

- **[assembly-api-mcp 1.1.3](https://github.com/hollobit/assembly-api-mcp/tree/b2442a81625822c00875285dbe7be939fb6e927c)**은 검색 결과에서 상세, 심사, 표결, 회의록 링크까지 연결된다. 의원 발의만 찾는 기본값과 정부안·위원회안까지 찾는 통합 검색의 범위가 다르다. 반복 조회가 빠르다. 키워드별 상위 결과와 이력 수집 범위가 다르고 일부 필터를 함께 쓸 수 없다.
- **[열린국회정보 Open API](https://open.assembly.go.kr/)**는 원본 필드와 총건수를 확인하기 좋고 서로 다른 법률명 검색에서 가장 빨랐다. 애플리케이션에서 대수 표기, 의안번호와 내부 ID, 페이지, 여러 API 간 연결과 오류 처리를 직접 관리해야 한다. 무인증 요청은 앞부분 대조용으로 썼다.
- **[Korean Bill & Debate MCP](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/README.md#L314-L345)**는 누가 어떤 질문과 답변을 했는지, 검토보고서와 근거 문서가 어디 있는지 조사하기 좋다. 로컬 기본 8개 도구와 조사 작업을 저장·재개하는 서버 구성의 도구 13개를 구분해야 한다. [본인 인증이 필요](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/docs/mcp-clients.md)하고 회의록 추출과 의안별 발언 판별은 별도 검증이 필요하다. 실제 PDF 분석은 이번에 시험했고, 원격 조사·재개는 문서로 확인했다.
- **[한국 공공데이터 통합 MCP 6.0.0](https://github.com/hjsh200219/korea-public-data-mcp)**는 법령·판례·기업공시 등과 의안을 함께 조사할 때 편하다. 확장 검색에서 인공지능기본법 42건의 번호와 날짜가 모두 맞았다. 국회법 총건수는 2건 차이가 났고, 의안번호를 다시 추출하려면 이 시험에서 받은 서식 있는 문장을 해석해야 했다.
- **[BillLens 1.0.0](https://github.com/yongkyu4803/NA-bills-mcp)**는 22대의 제안이유와 쉬운 요약, 문장 의미로 탐색하는 기능이 강점이다. 이번에는 제목 필터와 번호 조회를 시험했다. 총건수·제안일에 차이가 있었고 반복 검색 1회에서 도구 오류가 났다. 의미 검색의 품질과 요약 정확도는 평가하지 않았다.

**실무 예시**  
제2212749호가 어떻게 처리됐는지 확인하려면 1.1.3의 상세 조회가 알맞다. 안건이 논의된 회의에서 어떤 발언이 오갔는지 쓰려면 원문 PDF의 해당 쪽과 앞뒤 발언을 확인한다. 관련 의안을 빠짐없이 정리해야 한다면 공식 총건수와 수집한 고유 의안번호 수가 같을 때까지 대조한다. 여러 서비스가 같은 국회 데이터에 의존하므로 같은 결과가 나와도 독립된 원문을 여러 개 확인한 것으로 세지 않는다.

## 2. 응답 시간과 정확도

단위는 ms이며 작을수록 빠르다. 각 칸은 최대 8회 성공값의 중앙값이다. 반복 열에서는 준비 호출 1회씩을 별도로 뺐다. 마지막 열은 세 항목을 합한 정상 응답 수다.

| 경로 | 서로 다른 법률명 8개 | 같은 법률명 반복 | 같은 의안 상세 반복 | 정상 응답 |
|---|---:|---:|---:|---:|
| 1.1.3 공개 원격 Full | 269.9 | 46.5 | 46.4 | 24/24 |
| 1.1.3 로컬 Full, 무인증 | 162.59 | 1.14 | 1.455 | 24/24 |
| 열린국회정보 직접 | 151.95 | 153.2 | 108.9 | 24/24 |
| 한국 공공데이터 통합 | 984.65 | 958.9 | 642.35 | 24/24 |
| BillLens | 1,974.9 | 1,805.9 (7회) | 2,038.15 | 23/24 |
| Korean Bill & Debate 원격 | 미측정 | 미측정 | 미측정 | 인증 전 HTTP 401 |

- **반복 성능의 해석**. 로컬은 사용자 컴퓨터와 같은 기기 안에서 통신하고, 원격은 네트워크 왕복이 필요하다. 정상 응답은 요청한 첫 5건 또는 의안 상세 핵심값이 반환된 경우다. 무인증 로컬의 목록 범위 제한은 그대로 적용된다. 잠깐의 측정으로 장기 가동률을 추정할 수 없다.
- **조건**. Node.js 26.12.0에서 경로별 연결을 유지하고 한 번에 한 요청씩 실행했다. 로컬·공식·통합·BillLens의 순서를 순환했고, 공개 1.1.3은 초기 지연 후 같은 세트를 별도로 측정했다. 같은 법률명은 인공지능기본법의 정식명, 상세는 제2212749호다. 응답 본문을 받아 외부 응답 형식을 읽는 시간까지 포함하고, 서버 연결·결과 대조·호출 사이 대기는 제외했다. 서로 다른 검색도 서버에 이미 저장돼 있을 수 있다. 상세 응답은 서비스별로 포함 범위가 다르다.
- **안정성**. 1.1.3 공개 서버는 측정 전 상태 조회 7초·18초, 초기 연결 15.5초 한도를 넘겼다가 이후 응답했다. 24회 집계는 복구 후 값이다. BillLens 반복 8번째 호출은 3,865.8ms에 오류가 반환돼 중앙값에서 제외했다. 원인은 미확인이다. 인증 거절 시간과 로컬 파일 분석 시간은 원격 의안 검색 속도에서 제외했다.

### 버전 효과를 분리한 추가 시험

두 버전의 npm 배포 파일을 같은 기기의 별도 로컬 프로세스에서 같은 의존성으로 실행했다. 개인 키 없이 버전 순서를 번갈아 가며 첫 호출 후 8회씩 반복했다. 위의 다섯 경로 측정과 별도다.

| 작업 | 1.1.2 첫 회 | 1.1.3 첫 회 | 1.1.2 반복 중앙값 | 1.1.3 반복 중앙값 |
|---|---:|---:|---:|---:|
| 내부 ID로 제2212749호 상세 | 254.64 | 250.24 | 107.645 | 2.14 |
| 정식명 키워드 상위 5건과 이력 | 790.75 | 615.44 | 370.77 | 1.785 |

첫 상세 응답은 약 4ms 차이였다. 반복 상세에서 두 버전 모두 같은 의안번호·처리 결과를 돌려줬다. 1.1.3은 [의안번호·내부 ID를 모두 캐시하는 처리](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/api/client.ts#L68-L98)와 [기본 보관 시간 300초](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/config.ts#L204)를 적용한다. 캐시는 잠시 보관한 결과를 재사용하는 기능이다. 추적은 1.1.2가 LIMITED, 1.1.3이 OK였고 응답 내용과 길이도 바뀌었다. 이 수치를 전체 작업의 속도 향상 배율로 쓰기 어렵다.

### 제목 검색의 일치 범위

22대 기준으로 의원·정부·위원회안을 함께 찾았다. 왼쪽부터 각 경로가 표시한 전체 건수다. 첫 다섯 건은 번호 집합으로 비교했다.

| 법률명 | 1.1.3 원격 | 1.1.3 로컬 | 국회 | 통합 | BillLens |
|---|---:|---:|---:|---:|---:|
| 소득세법 | 220 | 220 | 220 | 220 | 220 |
| 도로교통법 | 167 | 167 | 167 | 167 | 167 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 | 105 |
| 국회법 | 281 | 281 | 281 | 279 | 279 |
| 근로기준법 | 184 | 184 | 184 | 184 | 183 |
| 건축법 | 66 | 66 | 66 | 66 | 65 |
| 국가공무원법 | 94 | 94 | 94 | 94 | 94 |
| 산업안전보건법 | 155 | 155 | 155 | 155 | 154 |

- 총건수 일치는 1.1.3 원격·로컬 각각 8/8, 통합 7/8, BillLens 4/8이다. 첫 5건의 번호 집합은 각각 8/8, 8/8, 8/8, 5/8이었다. 도로교통법은 BillLens에서 같은 번호 중 두 건의 순서만 달랐다. 집계 시점·수록 범위·정렬 방식의 차이를 더 구분해야 한다.
- **인공지능기본법 정식명 42건**은 같은 날 국민참여입법센터와 대조해 둔 표를 기준으로 원격 3곳에서 각 15·15·12건을 받았다. 세 곳 모두 고유 번호 42개가 같았다. 제안일은 1.1.3과 통합이 42/42, BillLens가 41/42였다. [제2213849호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)는 국회 ALLBILL 재조회와 통합에서 2025-10-31, BillLens 목록과 상세에서 2025-11-01이었다. 이번에 공식 웹페이지 42개를 모두 다시 열지는 않았다.
- **제2212749호 상세**는 정상 응답마다 의안번호, 법률명, 2025-09-05, 대안반영폐기, 2025-12-30이 포함됐는지 검사했다. 심사 이력은 아래의 6건에 대해 처리 경과 17개 항목을 대조했다.

## 3. 1.1.3에서 고쳐진 항목

[배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.3) · [변경 이력](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/docs/CHANGELOG.md#L10-L38) · [구버전 배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.2)

1. **배포 확인**. npm 파일 무결성 확인 후 실행했다. 로컬과 원격 모두 1.1.3으로 응답했다. 같은 소스에서 빌드한 실행 파일과 배포본 dist를 비교해 차이가 없었다. 빌드 후 저장소 시험 43개 파일 729건이 모두 통과했다. 아래 추가 시험에서 확인한 경계 조건은 별도다.
2. **이력 혼입**. 인공지능기본법 2224068·2224027, 소득세법 2224119·2223960, 위원회 대안 2215126·2206772를 추적했다. 번호와 내부 ID가 각각 같은지 확인한 뒤 국회 BILLINFODETAIL의 소관위 5개·법사위 4개·본회의 4개·이송 1개·공포 3개 필드를 비교했다. 빈 문자열·공백·null을 같은 빈 값으로 간주할 때 102칸 전부 일치했다. 값이 있는 39칸과 빈 63칸이다. 이전의 다른 의안 이력 혼입은 이 표본에서 재현되지 않았다.
3. **긴 응답**. ‘인공지능’ 100건을 query_assembly에서 50건씩 요청했다. 첫 회는 TRUNCATED로 25건을 받고, 안내대로 크기 25의 2·3·4쪽을 이어받았다. 100건 모두 고유했고 별도로 20건씩 5쪽을 받은 결과와 순서까지 같았다. [일반 페이지 복구 코드](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/tools/shared/envelope.ts#L201-L235)
4. **제안이유 및 주요내용**. 2212749·2206772·2213849·2224068 네 건을 국회 BPMBILLSUMMARY의 원문과 대조했다. 두 건은 그대로 일치했고 나머지 두 건에도 공백·줄바꿈 외의 차이가 없었다. 법률안 조문 전문은 별도 문서다. discover_apis에서 ALLBILLV2와 BPMBILLSUMMARY도 각각 한 건으로 검색됐다.
5. **제목과 범위**. 정식명으로 기본 검색하면 의원 발의 40건, 통합 검색하면 위원회 대안 2건이 추가된다. ‘인공지능’으로 범위를 넓힌 대안 검색은 4건이다. 가상 번호 2299999는 NOT_FOUND였다. 최상위 page 0·-1·1.2와 page_size 0은 모두 거절됐다. 시험한 로컬 SDK의 오류 표시는 -32602였다.
6. **표결과 회의**. [제2206772호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)는 투표 264명 중 찬성 260·반대 1·기권 3, [제2215126호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)는 225명 중 221·0·4로 응답했다. 두 건의 합계가 맞는지 확인했다. 개인별 표결 전수 대조는 하지 않았다. 제2215126호는 추적 결과의 소관위 심사 기록 3행에 회의명·날짜·결과가 들어 있었다.

## 4. Korean Bill & Debate로 같은 의안을 어디까지 볼 수 있나

**[제2212749호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I)의 한 사례**로 연결 범위를 확인했다. 1.1.3에서 받은 소관위 심사 13행은 회의 4일에 상정·제안설명·의결 등 여러 절차가 기록된 것이다. 연결된 공식 회의록 PDF 4개를 내려받아 Korean Bill & Debate의 [PDF 텍스트 추출](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/pdf_text.py#L46-L58)과 [쪽별 발언 분석](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)을 로컬에서 실행했다.

| 공식 PDF와 회의일 | 전체 쪽 | 추출한 발언 구간 | 번호 2212749가 적힌 쪽 | 로컬 처리 중앙값 | 세 번의 처리 시간 (ms) |
|---|---:|---:|---|---:|---|
| [11월 17일 전체회의](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 2, 5, 18 | 153.51 | 153.51, 155.61, 150.56 |
| [11월 18일 소위원회](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 1, 4, 6, 20, 25 | 283.61 | 286.10, 283.52, 283.61 |
| [11월 21일 소위원회](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 2, 3, 18 | 133.31 | 133.31, 138.02, 131.41 |
| [11월 24일 전체회의](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 2, 5, 9 | 132.52 | 136.30, 132.52, 131.75 |

- 모두 2025년 회의다. 내려받는 시간과 원격 접속을 빼고 PDF를 읽어 발언과 관계를 추출하는 부분만 문서당 3회 측정했다. 128쪽에서 전체 발언 구간 684개에 쪽 위치가 붙었고, 같은 문서 내 연속 발언 680쌍의 앞뒤 연결도 일치했다. 자동 분석에서 실패로 분류한 구간은 없었다. 발언자·질의응답 관계를 사람이 전부 검수하지는 않았다.
- **인용 시 주의**. 684개는 회의 전체 발언이다. 발언 본문에 의안번호 문자열이 들어 있는 구간은 5개였다. 번호가 의사일정에만 나오기도 하고 여러 법안이 함께 논의되므로 이 숫자로 제2212749호 관련 발언 수를 결정할 수 없다. 발언과 법안의 연결 근거를 함께 제시해야 한다.
- **시험 경계**. Korean Bill & Debate 쪽도 공개 소스의 표기 버전이 1.1.3이다. [검토한 소스](https://github.com/epoko77-ai/korean-bill-debate-mcp/tree/cdf7f589af6ceb07e071d67f8d401d91c9f61a83)에서 선별한 단위·통합 시험 193건과 추가 10건이 통과했다. 원격 서버 인증 전에는 HTTP 401이었다. 개인 키를 사용하지 않았으므로 원격 검색 시간, 실제 서비스의 도구 수, 인증 후 조사 완주율은 평가하지 않았다.

## 5. 다음 버전에서 먼저 고칠 부분

### 1순위. 원시 페이지 인자와 다음 쪽 안내를 하나로 통일

[원시 인자 처리](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/tools/query.ts#L85-L100) · [다음 쪽 안내 계산](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/tools/shared/hints.ts#L195-L207)

`query_assembly`에 아래 입력을 사용했다.

```json
{"api_code":"ALLBILLV2","params":{"ERACO":"제22대","BILL_NM":"인공지능 발전과 신뢰 기반 조성 등에 관한 기본법","pIndex":4,"pSize":5}}
```

- 실제 4쪽은 2218002로 시작했지만 안내가 `page=2`였다. 그대로 따르니 2220070으로 시작하는 2쪽으로 돌아갔다. 같은 질의를 최상위 `page=4, page_size=5`로 보내면 같은 4쪽을 받고 올바르게 5쪽을 안내했다. 5쪽 첫 번호는 2215967이었다. 원시 `pIndex=0`은 입력 오류 대신 NOT_FOUND를 반환했다.
- 원시 인자를 인식해도 일반 다음 쪽 계산이 계속 실행된다. 요청 전에 두 표현을 한 쌍의 양의 정수로 통일하고 실제 적용값으로 다음 쪽을 계산한다. 충돌 시 명확히 거절하거나 우선순위를 고정한다. 통일할 수 없는 경우에는 잘못된 안내를 생략한다.
- **통과 기준**. 두 방식 모두 4쪽 뒤 5쪽, 마지막 9쪽은 2건과 종료, 처음부터 모은 번호 42개가 한 번씩만 등장해야 한다. 0·음수·소수는 경로와 무관하게 거절한다. 지금은 최상위 인자만 쓰면 된다.

### 2순위. 검색 결과 없음과 조회 범위 제한을 분리

[빈 결과 판정](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/tools/shared/envelope.ts#L58-L81) · [키워드 결과 합치기](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/tools/lite/bill-track.ts#L239-L285) · [무인증 5건 처리](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/api/client.ts#L102-L107)

- **같은 약칭, 다른 상태**. `assembly_bill`에서 `bill_name="인공지능기본법"`은 NOT_FOUND와 재검색 안내, `keywords="인공지능기본법"`은 OK와 0건이었다. 전자는 적용하지 않는 필터까지 붙이자 0건이면서 OK가 됐다. 키워드 목록이나 무시한 필터 이름까지 데이터로 판정한다. 실제 의안 목록과 유효한 결과 섹션만 검사한다.
- **요청량 초과**. 22대 기본법 정식명을 `keywords`로 넣고 `page_size=2`를 지정했다. 원격은 2건, 무인증 로컬은 “2건씩” 안내와 함께 5건을 반환했다. 이력 포함 여부를 바꿔도 같았다. 키워드별 상한을 합치기 전에 적용하고 원래 총건수 40은 별도로 유지한다.
- **일부만 확인한 상태**. 원격에서 정식명, `bill_type="all"`, `include_history=true`, `page_size=7`로 추적하면 의안 7건 중 이력은 설계대로 상위 5건만 붙었다. 제2212749호 `bill_detail`에서 `fields=["meetings","minutes"], page_size=2`는 실제 13행·4문서 중 2행·2문서만 주고 OK였다. 각 항목에 조회 대상 수, 반환 수, 더 있는지, 조회하지 않은 번호를 붙인다. 누락된 이력과 심사 전 의안을 구별할 수 있어야 한다.
- **조건 미적용**. 정식명과 `status="pending"`만 지정하면 30건이었다. `bill_type="all"`을 함께 주면 `ignored_filters`에 status를 명시하고 처리 완료 12건까지 포함한 42건을 반환했다. 현 버전은 경고를 제공한다. 자동 집계용으로는 조건을 모두 적용할 수 없을 때 실행을 거절하는 선택지를 추가하거나 클라이언트에서 해당 경고를 검사한다.

### 3순위. 조사 근거를 연결하고 운영 상태를 쉽게 확인

- [목록](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/tools/lite/assembly-bill.ts#L62-L75)과 [상세](https://github.com/hollobit/assembly-api-mcp/blob/b2442a81625822c00875285dbe7be939fb6e927c/src/tools/shared/bill-lookup.ts#L77-L109)는 다른 관점에서 상태를 요약한다. 제2206772호의 ‘원안가결’은 본회의 의결 결과이고 ‘공포’는 후속 단계다. 두 필드를 분리하면 자동 보고에서 처리 단계가 되돌아가는 오해를 줄일 수 있다.
- **발언 근거 연결**. 회의록 링크에 회의 ID, 의안번호, 쪽, 발언 순번, 직전·직후 발언, 의안과 연결한 근거를 선택적으로 추가한다. 첫 단계로 PDF의 번호 등장 쪽과 해당 안건 구간을 구분한다. 부가 분석에 실패해도 의안 조회 결과는 유지한다.
- **응답 형식 호환**. 기존 `histories[번호]` 배열이 1.1.3에서는 처리 경과 객체로 바뀌었다. 오래된 자동화가 배열을 기대한다면 변환 예시와 형식 검사를 추가한다. 표준 검색은 일반 페이지 인자를 쓰고, 추적의 `total`과 `keyword_totals`를 구분한다.
- **운영·문서**. 원격 서버 기동, 첫 실제 조회, 같은 조회 반복을 별도 측정한다. 직전의 일시 지연 원인은 미확인이다. API 목록은 소개 문구에 281개, 이번 `discover_apis` 응답에는 283개가 표시됐다. 공식 목록과 수동 보완분의 집계 기준을 함께 적으면 해석이 쉬워진다.

## 부록. 재현 방법과 시간 원자료

### 시험 경로

- 원격 1.1.3은 `https://assembly-api-mcp.fly.dev/mcp?profile=full`, 로컬은 `assembly-api-mcp@1.1.3`의 Full 프로필이다. 검색은 `assembly_bill`로 대수 22·통합 유형·첫 5건, 상세는 `bill_detail`에 내부 ID와 `fields=["detail","lifecycle"]`를 넣었다.
- 국회는 [ALLBILLV2](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%9D%B8%EA%B3%B5%EC%A7%80%EB%8A%A5&pIndex=1&pSize=5)의 `ERACO=제22대`, `BILL_NM`과 [BILLINFODETAIL](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&BILL_ID=PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8&pIndex=1&pSize=1)의 `BILL_ID`를 썼다. 제안이유는 [BPMBILLSUMMARY](https://open.assembly.go.kr/portal/openapi/BPMBILLSUMMARY?Type=json&BILL_NO=2212749&pIndex=1&pSize=1), 제안일은 [ALLBILL](https://open.assembly.go.kr/portal/openapi/ALLBILL?Type=json&BILL_NO=2213849&pIndex=1&pSize=1)로 확인했다. 공식 링크도 요청 환경에 따라 체험 범위와 응답 형식이 달라질 수 있다.
- 통합은 `https://public-data.up.railway.app/mcp`의 `assembly`에서 `bill_search_extended`와 `bill_detail`을 호출했다.
- BillLens는 `https://korea-bills-mcp.vercel.app/api/mcp`의 `bills_filter`에 `keyword, limit, offset`을, `bills_get`에 `bill_no`를 넣고 JSON으로 받았다.
- Korean Bill & Debate는 `https://korean-bill-debate-mcp.vercel.app/mcp` 접속과 로컬 공개 코드 실행을 분리했다. PDF는 국회 공식 서버에서 읽고 기기에서 처리했다. 사용자 인증정보는 쓰지 않았다.

### 재시험할 입력

아래 각 행은 별개의 입력이다. 위에서부터 `assembly_bill` 3회, `query_assembly` 1회, `bill_detail` 2회다.

```jsonl
{"age":22,"bill_name":"인공지능 발전과 신뢰 기반 조성 등에 관한 기본법","bill_type":"all","page_size":15,"page":1}
{"age":22,"keywords":"인공지능 발전과 신뢰 기반 조성 등에 관한 기본법","include_history":true,"page_size":2}
{"age":22,"keywords":"인공지능기본법","page_size":5}
{"api_code":"ALLBILLV2","params":{"ERACO":"제22대","BILL_NM":"인공지능"},"page_size":50,"page":1}
{"bill_id":"2212749","fields":["detail","lifecycle","summary","meetings","minutes"]}
{"bill_id":"2212749","fields":["meetings","minutes"],"page_size":2}
```

### 서로 다른 법률명 (ms)

| 법률명 | 1.1.3 원격 | 1.1.3 로컬 | 국회 직접 | 통합 | BillLens |
|---|---:|---:|---:|---:|---:|
| 소득세법 | 575.7 | 259.41 | 256.7 | 1721 | 2591.4 |
| 도로교통법 | 233.6 | 275.47 | 146.2 | 910.6 | 1850.7 |
| 개인정보 보호법 | 250.6 | 159.85 | 179.6 | 1881.6 | 2456.6 |
| 국회법 | 270.1 | 130.68 | 156.7 | 961.6 | 1492.3 |
| 근로기준법 | 232.1 | 165.33 | 190.4 | 964.7 | 1399.1 |
| 건축법 | 269.7 | 201.94 | 147.2 | 1004.6 | 2099.1 |
| 국가공무원법 | 273.6 | 147.12 | 108.2 | 1805 | 1806.6 |
| 산업안전보건법 | 313.4 | 109.36 | 103.9 | 903.2 | 2197.9 |

### 같은 정식명 반복 (ms)

| 회차 | 1.1.3 원격 | 1.1.3 로컬 | 국회 직접 | 통합 | BillLens |
|---|---:|---:|---:|---:|---:|
| 첫 회 | 237.3 | 211.4 | 144.6 | 950.7 | 2141.8 |
| 1 | 51.9 | 1.21 | 214.4 | 952.1 | 1805.9 |
| 2 | 45.8 | 1.18 | 105.5 | 965.7 | 1733.1 |
| 3 | 48.3 | 1.52 | 159.1 | 2321.5 | 975.6 |
| 4 | 46.1 | 1.36 | 161.2 | 1015.4 | 2333.3 |
| 5 | 46.2 | 1.04 | 206.7 | 927.6 | 3017.4 |
| 6 | 46.8 | 0.89 | 145.5 | 901.1 | 2204.4 |
| 7 | 46.1 | 1.1 | 147.3 | 1846.8 | 1388.1 |
| 8 | 48.1 | 0.93 | 115.6 | 915.5 | 3865.8 (오류) |

### 같은 의안 상세 반복 (ms)

| 회차 | 1.1.3 원격 | 1.1.3 로컬 | 국회 직접 | 통합 | BillLens |
|---|---:|---:|---:|---:|---:|
| 첫 회 | 301.5 | 166.95 | 165.1 | 1694 | 2533.4 |
| 1 | 43.9 | 1.5 | 161.5 | 635.4 | 2051.6 |
| 2 | 50.1 | 1.49 | 93.2 | 662.4 | 2110.9 |
| 3 | 48.9 | 1.18 | 76.9 | 1508.9 | 2024.9 |
| 4 | 48 | 1.32 | 70.9 | 645.3 | 2970 |
| 5 | 47.1 | 3.21 | 152.4 | 629.4 | 1724.1 |
| 6 | 44.7 | 1.17 | 121.9 | 612.4 | 2051.4 |
| 7 | 44.9 | 1.42 | 95.9 | 1734.2 | 1730.8 |
| 8 | 45.7 | 1.91 | 176.5 | 639.4 | 1716.2 |

### 로컬 버전 교차 시험 (ms)

| 회차 | 1.1.2 상세 | 1.1.3 상세 | 1.1.2 추적 | 1.1.3 추적 |
|---|---:|---:|---:|---:|
| 첫 회 | 254.64 | 250.24 | 790.75 | 615.44 |
| 1 | 142.3 | 2.7 | 345.25 | 2.05 |
| 2 | 111.66 | 2.22 | 371.47 | 1.08 |
| 3 | 79.9 | 2.17 | 322.54 | 1.83 |
| 4 | 70.75 | 1.08 | 477.53 | 2.44 |
| 5 | 103.63 | 1.42 | 408.99 | 2.17 |
| 6 | 169.72 | 1.99 | 370.07 | 1.43 |
| 7 | 182.8 | 2.11 | 453.53 | 1.74 |
| 8 | 88.99 | 2.47 | 286.88 | 1.4 |

### 인공지능기본법 관련 의안 42건의 번호·제안일 재대조

기준은 같은 날 작성한 공식 기록 대조표다. 의안번호 링크는 국민참여입법센터다. 날짜는 제안일이며, 오늘 이후의 추가 의안이나 상태 변경은 반영하지 않는다.

| 의안번호 | 기준일자 | 1.1.3 원격 | 통합 | BillLens |
|---|---|---|---|---|
| [2224068](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2224068/detailRP?yType=I) | 2026-12-17 | 2026-12-17 | 2026-12-17 | 2026-12-17 |
| [2224027](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2224027/detailRP?yType=I) | 2026-12-16 | 2026-12-16 | 2026-12-16 | 2026-12-16 |
| [2220998](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220998/detailRP?yType=I) | 2026-09-01 | 2026-09-01 | 2026-09-01 | 2026-09-01 |
| [2220395](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220395/detailRP?yType=I) | 2026-08-03 | 2026-08-03 | 2026-08-03 | 2026-08-03 |
| [2220174](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220174/detailRP?yType=I) | 2026-07-27 | 2026-07-27 | 2026-07-27 | 2026-07-27 |
| [2220070](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220070/detailRP?yType=I) | 2026-07-21 | 2026-07-21 | 2026-07-21 | 2026-07-21 |
| [2220058](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220058/detailRP?yType=I) | 2026-07-21 | 2026-07-21 | 2026-07-21 | 2026-07-21 |
| [2220043](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220043/detailRP?yType=I) | 2026-07-20 | 2026-07-20 | 2026-07-20 | 2026-07-20 |
| [2219835](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219835/detailRP?yType=I) | 2026-07-08 | 2026-07-08 | 2026-07-08 | 2026-07-08 |
| [2219563](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219563/detailRP?yType=I) | 2026-06-26 | 2026-06-26 | 2026-06-26 | 2026-06-26 |
| [2219516](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219516/detailRP?yType=I) | 2026-06-25 | 2026-06-25 | 2026-06-25 | 2026-06-25 |
| [2219406](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219406/detailRP?yType=I) | 2026-06-22 | 2026-06-22 | 2026-06-22 | 2026-06-22 |
| [2218933](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218933/detailRP?yType=I) | 2026-05-12 | 2026-05-12 | 2026-05-12 | 2026-05-12 |
| [2218919](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218919/detailRP?yType=I) | 2026-05-11 | 2026-05-11 | 2026-05-11 | 2026-05-11 |
| [2218268](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218268/detailRP?yType=I) | 2026-04-13 | 2026-04-13 | 2026-04-13 | 2026-04-13 |
| [2218002](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218002/detailRP?yType=I) | 2026-03-31 | 2026-03-31 | 2026-03-31 | 2026-03-31 |
| [2217784](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2217784/detailRP?yType=I) | 2026-03-26 | 2026-03-26 | 2026-03-26 | 2026-03-26 |
| [2216804](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216804/detailRP?yType=I) | 2026-02-12 | 2026-02-12 | 2026-02-12 | 2026-02-12 |
| [2216516](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216516/detailRP?yType=I) | 2026-02-03 | 2026-02-03 | 2026-02-03 | 2026-02-03 |
| [2216221](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216221/detailRP?yType=I) | 2026-01-22 | 2026-01-22 | 2026-01-22 | 2026-01-22 |
| [2215967](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215967/detailRP?yType=I) | 2026-01-12 | 2026-01-12 | 2026-01-12 | 2026-01-12 |
| [2215322](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215322/detailRP?yType=I) | 2025-12-17 | 2025-12-17 | 2025-12-17 | 2025-12-17 |
| [2215298](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215298/detailRP?yType=I) | 2025-12-16 | 2025-12-16 | 2025-12-16 | 2025-12-16 |
| [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I) | 2025-12-10 | 2025-12-10 | 2025-12-10 | 2025-12-10 |
| [2213849](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I) | 2025-10-31 | 2025-10-31 | 2025-10-31 | **2025-11-01** |
| [2213598](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213598/detailRP?yType=I) | 2025-10-15 | 2025-10-15 | 2025-10-15 | 2025-10-15 |
| [2213297](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213297/detailRP?yType=I) | 2025-09-25 | 2025-09-25 | 2025-09-25 | 2025-09-25 |
| [2213094](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213094/detailRP?yType=I) | 2025-09-18 | 2025-09-18 | 2025-09-18 | 2025-09-18 |
| [2212749](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I) | 2025-09-05 | 2025-09-05 | 2025-09-05 | 2025-09-05 |
| [2212675](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212675/detailRP?yType=I) | 2025-09-03 | 2025-09-03 | 2025-09-03 | 2025-09-03 |
| [2211795](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211795/detailRP?yType=I) | 2025-07-29 | 2025-07-29 | 2025-07-29 | 2025-07-29 |
| [2211775](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211775/detailRP?yType=I) | 2025-07-28 | 2025-07-28 | 2025-07-28 | 2025-07-28 |
| [2211766](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211766/detailRP?yType=I) | 2025-07-28 | 2025-07-28 | 2025-07-28 | 2025-07-28 |
| [2211720](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211720/detailRP?yType=I) | 2025-07-25 | 2025-07-25 | 2025-07-25 | 2025-07-25 |
| [2210903](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210903/detailRP?yType=I) | 2025-06-17 | 2025-06-17 | 2025-06-17 | 2025-06-17 |
| [2210815](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210815/detailRP?yType=I) | 2025-06-13 | 2025-06-13 | 2025-06-13 | 2025-06-13 |
| [2210633](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210633/detailRP?yType=I) | 2025-05-29 | 2025-05-29 | 2025-05-29 | 2025-05-29 |
| [2210616](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210616/detailRP?yType=I) | 2025-05-28 | 2025-05-28 | 2025-05-28 | 2025-05-28 |
| [2209896](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209896/detailRP?yType=I) | 2025-04-17 | 2025-04-17 | 2025-04-17 | 2025-04-17 |
| [2209732](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209732/detailRP?yType=I) | 2025-04-11 | 2025-04-11 | 2025-04-11 | 2025-04-11 |
| [2208339](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2208339/detailRP?yType=I) | 2025-02-21 | 2025-02-21 | 2025-02-21 | 2025-02-21 |
| [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I) | 2024-12-20 | 2024-12-20 | 2024-12-20 | 2024-12-20 |
