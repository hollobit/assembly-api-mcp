# 국회 API 비교 검토 | assembly-api-mcp 1.1.16
2026년 12월 30일 · 개발 검증 · 한국 시각

**의안·회의록 추적과 고정된 연구자료 수집에 1.1.16을 권한다.** 연구자료 ‘경제’에서 지난 1.1.14가 빠뜨린 318행을 이번에는 모두 받았다. 다음 수정은 **검색을 계속할 때 조건이 바뀌거나 진행이 멈추는 문제**를 다루는 편이 좋다. 인용할 발언의 원문 쪽과 문답을 확인할 때는 Korean Bill & Debate가 유용하다.

- **배포 근거**  [변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/docs/CHANGELOG.md#L10-L50) · [npm](https://registry.npmjs.org/assembly-api-mcp/1.1.16) · [상태 확인](https://assembly-api-mcp.fly.dev/health). 공개 저장소 HEAD와 npm gitHead는 `cae687bcee71fe0e080d0b6a15ae6d032a4667ed`로 같았다. 패키지 파일 무결성 확인 후 해당 소스에서 빌드한 364개 파일이 배포본과 일치했다. 원격 Full의 초기화 버전도 1.1.16이었고 도구 11개를 제공했다. 원격 실행 파일 자체의 동일성은 별도로 확인하지 않았다.
- **빌드와 시험**  Node.js 26.12.0, 임시 소스에서 `npm ci --no-audit --ignore-scripts` 후 타입 검사·빌드 및 기존 자동 시험 60개 파일 1,443건 통과. 임시 수정본도 기존 시험 전부와 추가 18건을 통과했다. 수정안은 적용하지 않았다.
- **이번 검토의 범위**  공개 원격 서비스와 국회 API의 의안·회의·연구자료 응답, 발언 추출, 공개 코드의 경계 조건을 비교했다. 측정 구간은 부록 A, 의안 42건은 부록 B, 회의 29건은 부록 C에 담았다.

## 1. 어떤 작업에 무엇을 쓸까
**표의 시간은 요청부터 응답 해석까지 밀리초 중앙값**이다. 항목별 8회이고 같은 제목과 상세는 준비 호출을 뺐다. 총수는 법률명 8개 중 국회와 전체 건수가 일치한 횟수다. 첫 5건은 순서를 무시하고 의안번호와 제안일 5쌍이 모두 같은 검색어의 수다.


| 경로 | 다른 제목 | 제목 반복 | 상세 반복 | 총수 | 첫 5건 | 유효 응답 |
|---|---|---|---|---|---|---|
| 1.1.16 원격 Full | 208.08 | 47.52 | 45.81 | 8/8 | 8/8 | 24/24 |
| 열린국회정보 직접 | 169.44 | 171.88 | 109.21 | 기준 | 기준 | 24/24 |
| 공공데이터 통합 | 911.04 | 895.26 | 621.93 | 7/8 | 8/8 | 24/24 |
| BillLens | 1,161.51 | 976.63 | 1,322.25 | 4/8 | 5/8 | 24/24 |
| 1.1.16 로컬 | 152.67 | 0.82 | 0.76 | 8/8 | 8/8 | 24/24 |
| Korean Bill & Debate 원격 | 인증 필요 | 미측정 | 미측정 | 미확인 | 미확인 | 제외 |

- **[1.1.16 원격 Full](https://assembly-api-mcp.fly.dev/mcp?profile=full)**은 측정 가능한 원격 MCP 3종 중 세 항목 모두 중앙값이 가장 낮았다. 의안번호로 처리 경과와 표결을 연결하고 여러 기관의 연구자료를 한 번에 받기 좋다. 별칭 재검색과 자료 변경 시의 이어받기는 아래 주의점이 있다. 로컬은 키 없는 표본 조회로 독립 프로세스에서 실행했다. 저장된 응답의 재사용과 네트워크 조건이 달라 원격 순위에서는 뺐다.
- **[열린국회정보](https://open.assembly.go.kr/)**는 서로 다른 법률명 검색이 가장 빨랐다. 국회가 제공하는 원래 필드와 기관별 총수를 검증하기 좋다. 서비스마다 검색 조건이 다르고 회의당 여러 안건 행을 직접 묶어야 한다. 예를 들어 [과방위 회의 한 건](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839)은 안건 54행이다.
- **[한국 공공데이터 통합](https://github.com/hjsh200219/korea-public-data-mcp)**은 국회 자료와 법령·판례·공시를 함께 조사할 때 유용하다. 이번에 연결한 6.0.0의 확장 검색은 8개 검색어 모두 첫 5건이 맞았지만 국회법 총수는 279건으로 국회보다 2건 적었다. 차이가 발생한 원인은 확인되지 않았다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp)**는 쉬운 설명과 주제 탐색에 적합하다. 접속 버전 1.0.0의 검색 총수는 4개 제목에서 달랐다. 검색 범위·정렬·갱신 시점 차이를 분리하지 못했으므로 총수 차이를 곧바로 누락으로 해석할 수 없다. 별도로 [제2213849호](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_P2N5L1M0U3U1S1U1S2S2Q4Z5Z3X4Y1)의 제안일은 국회 2025-10-31, BillLens 2025-11-01이었다.
- **[Korean Bill & Debate](https://github.com/epoko77-ai/korean-bill-debate-mcp)**는 발언 단위로 회의록을 탐색하고 앞뒤 문답과 출처 쪽을 추적하는 데 장점이 있다. [원격 서버](https://korean-bill-debate-mcp.vercel.app/mcp)는 인증 전 HTTP 401이었다. 4절의 공개 코드 시험으로 발언 분석과 회의 분류를 검증했다. 인증 후 응답 속도와 독자적인 수집 범위는 미확인이다.

## 2. 연구자료 수집과 성능

**1.1.15에서 누락을 고쳤고 1.1.16은 같은 결과에 필요한 요청 횟수를 줄였다.** `research_data`가 응답 크기에 맞춰 목록을 줄이면, 이번에 실린 마지막 행까지를 기관별로 기록한다. 앞으로는 `next_page_args`나 수동 쪽 번호 대신 `next_args` 전체를 다음 입력으로 사용한다. `cursor`는 기관별로 이미 받은 행 수와 처음 파악한 총수를 적은 문자열이다.

| 검증 방식 | 버전 | 시작 크기 | 요청 | 수신 행 | 빠진 행 |
|---|---|---:|---:|---:|---:|
| 같은 길이의 모의 자료 재생 | 1.1.14 | 100 | 5 | 338 | 318 |
| 같은 길이의 모의 자료 재생 | 1.1.15 | 100 | 14 | 656 | 0 |
| 같은 길이의 모의 자료 재생 | 1.1.16 | 100 | 8 | 656 | 0 |
| 원격 실측 | 1.1.16 | 100 | 8 | 656 | 0 |
| 원격 실측 | 1.1.16 | 25 | 20 | 656 | 0 |

- 모의 자료는 공개 자료의 길이와 순서를 재현했다. 14회에서 8회로 **6회 감소(42.9%)**했다. 클라이언트가 보내는 요청 수이며 국회에 간 내부 요청 수나 초 단위의 시간 단축률은 따로 봐야 한다.
- 원격 시험에서 개별 호출 시간 합계는 100건씩 598.42ms, 25건씩 5,125.93ms다. 호출 간 대기 시간은 제외했다. 순서와 캐시 상태가 달라 이 차이를 쪽 크기의 효과로 일반화할 수 없다.
- 모든 응답이 `total=656`을 유지했다. 기관별 수신 내역과 행 순서는 두 방식이 같았다. `query_assembly`에서도 같은 검색어로 다섯 원자료를 40건씩 따로 수집했다. 제목·구분·작성일·링크가 같은 순서로 656행 모두 일치했다. 이 원자료 대조는 같은 서비스의 원자료 경로를 거쳤다. 독립적인 제3자 자료 검증까지 의미하지 않는다.
- 입법조사처의 79·80번째 행은 원자료 자체가 같은 기록이다. 수집 검증은 126행을 보존했다. 중복을 제외한 보고서 수를 낼 때는 이 차이를 별도로 표시해야 한다.
- ‘인공지능’은 25건 설정에서 40행과 5행으로 두 번에 나뉘었고 `total`은 두 번 모두 45였다. 쪽 크기는 기관별 요청 기준이므로 한 응답의 전체 수신 행이 이 값보다 많을 수 있다.

### 기관별 대조


| 기관 | 열린국회정보 자료 | 원자료 | 100건 요청 | 25건 요청 |
|---|---|---|---|---|
| 국회도서관 | [ALLNANETPBLM](https://open.assembly.go.kr/portal/openapi/ALLNANETPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 6 | 6 | 6 |
| 국회입법조사처 | [ALLNARSPBLM](https://open.assembly.go.kr/portal/openapi/ALLNARSPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 126 | 126 | 126 |
| 국회예산정책처 | [ALLNABOPBLM](https://open.assembly.go.kr/portal/openapi/ALLNABOPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 486 | 486 | 486 |
| 국회사무처 | [ALLNASPBLM](https://open.assembly.go.kr/portal/openapi/ALLNASPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 4 | 4 | 4 |
| 국회미래연구원 | [ALLNAFIPBLM](https://open.assembly.go.kr/portal/openapi/ALLNAFIPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 34 | 34 | 34 |

### 100건 요청 기록


| 회 | 총수 | 도서관 | 조사처 | 예산처 | 사무처 | 미래연구원 | 행 합계 | 응답 ms |
|---|---|---|---|---|---|---|---|---|
| 1 | 656 | 6 | 36 | 36 | 4 | 34 | 116 | 108.11 |
| 2 | 656 | 0 | 48 | 48 | 0 | 0 | 96 | 71.74 |
| 3 | 656 | 0 | 42 | 51 | 0 | 0 | 93 | 71.63 |
| 4 | 656 | 0 | 0 | 76 | 0 | 0 | 76 | 65.24 |
| 5 | 656 | 0 | 0 | 76 | 0 | 0 | 76 | 68.26 |
| 6 | 656 | 0 | 0 | 76 | 0 | 0 | 76 | 87.56 |
| 7 | 656 | 0 | 0 | 78 | 0 | 0 | 78 | 67.86 |
| 8 | 656 | 0 | 0 | 45 | 0 | 0 | 45 | 58.02 |

**시작 요청과 실제 두 번째 요청**

- `research_data`　`{"keyword":"경제","page_size":100}`
- `research_data`　`{"keyword":"경제","page_size":100,"cursor":"library:6/6,research:36/126,budget:36/486,publications:4/4,future:34/34"}`
- `research_data`　`{"keyword":"경제","page_size":25}`
- `research_data`　`{"keyword":"인공지능","page_size":25}`

## 3. 회의와 의안 검증

실제 `next_args`를 따라 받은 결과다. 회의록 ID와 설명서의 회의 ID·링크 조합을 검사했다. 시간은 사람이 기다리는 간격을 제외한 개별 호출 시간의 합계다.


| 검사 | 요청 수 | 받은 수 | 중복 | 설명서 | 첫 응답 ms | 합계 ms |
|---|---|---|---|---|---|---|
| 2024년 위원회 | 10 | 607 | 0 | 89 | 2,994.99 | 3,610.48 |
| 2025년 11월 위원회 | 3 | 142 | 0 | 19 | 3,023.82 | 3,138.47 |
| 2025년 소위원회 | 7 | 310 | 0 | 미요청 | 3,548.87 | 3,942.10 |
| 2021년 2월~2025년 해양수산법안심사소위 | 3 | 25 | 0 | 미요청 | 1,668.52 | 2,694.08 |

- 2024년 69건씩 요청한 결과와 2025년 11월 결과에서 설명서가 현재 쪽에 없는 회의에 연결된 경우는 0건이었다. 2024년 첫 응답이 10회 합산 시간의 83.0%를 차지했다. 대량 조회 최적화에서는 첫 응답 시간을 별도 측정할 가치가 있다.
- [기재위 상세](https://open.assembly.go.kr/portal/openapi/VCONFBILLLIST?Type=json&pIndex=1&pSize=5&CONF_ID=N053823) 의안 목록은 100·100·100·18건을 받았다. 고유 의안 ID 318개가 원자료 경로와 일치했다. 마지막 응답도 `TRUNCATED`였지만 `coverage.bills.remaining=0`이며 다음 요청은 없었다. 개별 쪽의 축약 상태와 전 쪽 수집 종료를 분리해 판단해야 한다.
- 2025년 기획재정위원회 국정감사 10건에 자동 연결된 보고서는 0건이다. 응답의 `related_scope`에 다른 발간 위원회명과 이름 불일치 가능성이 나왔다. 자동화 시 미연결을 보고서 미발간으로 바꾸지 말고 [발간 자료](https://open.assembly.go.kr/portal/openapi/AUDITREPORTRESULT?Type=json&pIndex=1&pSize=5&RPT_YR=2025)에서 기관과 날짜를 대조한다.
- 같은 프로세스의 공유 캐시를 쓰는 두 HTTP 클라이언트에 동일 요청을 동시에 넣은 모의시험은 상위 호출 1회였다. 같은 수집기로는 단독과 동시 3건 모두 상위 호출 44회였다. 여러 서버에 걸친 실운영 처리량은 측정하지 않았다.
- [변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/docs/CHANGELOG.md#L20-L31)상 90일 넘게 지난 기간의 회의 결과는 6시간 보관한다. 운영 지표에는 캐시 적중 여부와 최초 수집 시각을 함께 남기고, 최근 자료와 장기 보관 자료를 구분해 보길 권한다.

### 인공지능기본법과 별칭

- `인공지능기본법`은 직접 일치 0건이었고 정식명 등 후보가 2개 나왔다. `인공지능 기본법`은 제2203072호 한 건에 일치했다. ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’은 기본 의원발의 40건, `bill_type="all"`은 위원장 대안까지 42건이었다. 특정 법률을 추적할 때는 정식명과 발의 유형을 명시한다.
- 김영란법·노란봉투법·민식이법·데이터3법·단통법·중대재해처벌법·청탁금지법까지 시험한 8개 명칭 모두 직접 일치가 없을 때 후보를 제시했다. 대조용 ‘가공법률명확인법’은 후보가 없었다. [별칭 목록](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/lite/law-aliases.ts) 전체의 적합도까지 측정하지 않았다.
- **의원발의 기본값** 이 법과 부록 A의 법률명 8개를 합한 9종 모두 국회 의원발의 자료와 총수, 첫 5건의 번호·제안일 조합이 같았다. 전체 발의 유형을 포함한 시험은 별도다.
- **제안일** 정식명으로 세 서비스가 같은 의안번호 42건을 반환했다. 1.1.16과 공공데이터 통합은 대조표와 42건 모두, BillLens는 41건의 제안일이 같았다. 상세는 부록 B에 있다.
- **표결 대조** 대안 [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)는 264표 중 찬성 260·반대 1·기권 3, [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)은 225표 중 찬성 221·반대 0·기권 4였다. 각 4개 수치가 [첫 번째 국회 기록](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=22&BILL_ID=PRC_R2V4H1W1T2K5M1O6E4Q9T0V7Q9S0U0) 및 [두 번째 국회 기록](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=22&BILL_ID=PRC_X2K5E1X1J2P1Y1Q7O0W8F1P9L8H5M2)과 일치했다. 의안번호로 심사·회의·표결 경과를 살피는 용도로는 1.1.16이 편리하다.


**회의와 의안 재현 입력**

- `assembly_session`　`{"type":"meeting","meeting_type":"위원회","date_from":"2024","page_size":69,"include_explanations":true}`
- `assembly_session`　`{"type":"meeting","meeting_type":"위원회","date_from":"2025-11","page_size":99,"include_explanations":true}`
- `assembly_session`　`{"type":"meeting","meeting_type":"소위원회","page_size":50,"date_from":"2025"}`
- `assembly_session`　`{"type":"meeting","meeting_type":"소위원회","page_size":10,"keyword":"해양수산법안심사소위원회","date_from":"2021-02-01","date_to":"2025-12-31"}`
- `assembly_session`　`{"type":"meeting","conf_id":"N053823","page_size":100}`
- `assembly_session`　`{"type":"meeting","meeting_type":"소위원회","date_from":"2025-11-18","date_to":"2025-11-20","page_size":50}`
- `assembly_session`　`{"type":"meeting","meeting_type":"국정감사","date_from":"2025","committee":"기획재정위원회","page_size":50}`
- `assembly_bill`　`{"age":22,"page_size":5,"bill_name":"인공지능기본법"}`
- `assembly_bill`　`{"age":22,"bill_type":"all","bill_name":"인공지능 발전과 신뢰 기반 조성 등에 관한 기본법"}`

## 4. Korean Bill & Debate MCP와의 차이

[공개 구현](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)을 같은 기기에서 실행했다. 앞서 내려받은 국회 원문 PDF를 입력했다. 아래 숫자는 PDF 처리 시간으로 네트워크, 원문 탐색과 다운로드는 포함하지 않는다. 발언 구간은 각 문서 전체에서 추출한 단위이며 특정 의안을 논의한 횟수가 아니다.

| 국회 PDF | 쪽 | 발언 구간 | 3회 실측 ms | 중앙값 ms |
|---|---:|---:|---|---:|
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 182.0, 147.7, 153.1 | 153.1 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 148.8, 150.1, 154.9 | 150.1 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 311.1, 309.6, 314.2 | 311.1 |
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 174.5, 178.2, 172.5 | 174.5 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 36 | 42 | 202.4, 199.3, 203.0 | 202.4 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 15 | 21 | 141.4, 144.3, 143.5 | 143.5 |
| 합계 | 179 | 747 | | |

- 55839에서 의안번호 2212749가 나온 세 구간은 [6~8쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=6), [19~21쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=19), [24~25쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=24)이었다. 세 곳 모두 앞뒤 한 발언을 함께 꺼냈다. 단순한 번호 나열과 실제 질의는 원문으로 구별해야 한다. 1.1.16에서도 사용자가 인용을 요청할 때만 발언자·원문 쪽·앞뒤 발언을 붙이면 기본 검색의 응답 부담을 줄일 수 있다.
- 동일한 국회 상세 29건을 제공하자 [로컬 분류](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/sources.py#L83-L113)도 1.1.16과 같은 소위원회 24건을 골랐다. 자체 회의 수집 능력은 이 실험에서 측정하지 않았다.
- [숫자로 된 의안번호 검색](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L381)에 국회 22대 표본 45건을 넣었다. 21대를 지정해도 45건 모두 반환했다. 번호를 직접 찾는 경로는 대수 조건을 확인하기 전에 결과를 돌려준다. 번호가 정확해도 요청 대수와 일치하는지 별도 확인하는 편이 안전하다. 원격 배포본도 같은지는 미확인이다.

## 5. 개선 우선순위와 통과 기준

### 1순위 · 연구자료 이어받기가 진행되지 않으면 멈추기

**운영 서버에서 재현한 조건**은 검색어만 바꾸고 이전 위치를 넘긴 경우다. ‘경제’ 첫 응답의 위치를 ‘인공지능’에 넣자 `OK`, 총수 656, 수신 0행과 동일한 다음 요청이 두 번 반복됐다. 새로 시작한 인공지능 검색은 45행이다. 조건을 바꾸지 않은 일반 원격 수집에서는 이 현상이 없었다.

**모의시험으로 확인한 조건**은 같은 검색어에서 자료 수가 바뀐 경우다. 예산정책처 26건 중 25건을 받은 뒤 원자료를 25건으로 줄이면 빈 응답과 같은 요청을 반복했다. 27건으로 늘리면 26번째에서 정상 종료해 마지막 1건을 확인하지 못했다. 운영 중에 실제 변경이 있었다는 뜻은 아니다.

- **원인**  [기관별 조회](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/full/research-data.ts#L78-L110)가 전달받은 총수를 우선하고, 현재 반환량이 0이어도 [다음 위치](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/full/research-data.ts#L100-L110)를 만든다.
- **당장 할 일**  검색어·기관을 바꾸면 이전 위치를 버린다. 같은 위치가 반복되면 저장을 멈추고 최초 조건으로 새로 받는다. 실패한 기관이 있으면 완료 처리 전에 해당 기관만 따로 다시 확인한다.
- **첨부 수정안**  아직 읽는 기관에서 총수가 달라지거나 남은 자료가 있는데 응답이 비면 `INVALID_PARAMETER`와 재시작 안내를 반환하고 다음 위치를 내보내지 않는다. 재시작할 때 기존 수집분과 무조건 합치지 않는다.
- **남은 범위**  같은 총수에서 순서만 바뀌거나 이미 끝난 기관에 자료가 추가되거나 캐시에서 예전 값이 돌아오면 이 검사만으로 탐지할 수 없다. 다음 단계로 검색어·기관을 위치 정보와 연결하고, 가능하다면 자료 갱신 시각과 고유 항목 ID를 함께 확인한다.


**운영 서버에서 두 번째 입력을 한 번 더 호출해 같은 위치인지 확인한다. 무한 반복은 피한다.**

- `research_data`　`{"keyword":"경제","page_size":100}`
- `research_data`　`{"keyword":"인공지능","page_size":100,"cursor":"library:6/6,research:36/126,budget:36/486,publications:4/4,future:34/34"}`

### 2순위 · 별칭을 정식명으로 바꿀 때 대수와 발의 유형 보존

21대 전체 발의 유형의 ‘민식이법’은 도로교통법과 특정범죄 가중처벌 등에 관한 법률을 제안했다. [응답 예시](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/lite/bill-search.ts#L198-L224)를 그대로 실행하면 `bill_name`만 남는다.

| 도로교통법 재검색 | 총수 | 첫 의안번호 |
|---|---:|---|
| 안내 그대로, 기본 22대 의원발의 | 161 | 2224255 |
| 21대 지정, 의원발의 | 278 | 2125938 |
| 21대 및 전체 발의 유형 유지 | 288 | 2126445 |
| [국회 원자료 21대 통합](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C21%EB%8C%80&BILL_NM=%EB%8F%84%EB%A1%9C%EA%B5%90%ED%86%B5%EB%B2%95) | 288 | 2126445 |

도로교통법 288건은 정식명 검색 전체다. 모두 ‘민식이법’ 관련 개정이라는 뜻은 아니다. [후보별 bills](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/lite/bill-suggest.ts#L70-L78)는 최대 100건을 본 표본 수다. 첨부안은 검색 조건을 보존한 `suggestion_args`를 제공하고, 표본의 뜻을 안내한다. 화면과 프로그램 모두 원 요청의 `bill_name`만 교체하고 대수·유형을 유지해야 한다.


**별칭, 안내대로 재조회, 조건 유지 순서**

- `assembly_bill`　`{"age":21,"bill_type":"all","bill_name":"민식이법"}`
- `assembly_bill`　`{"bill_name":"도로교통법"}`
- `assembly_bill`　`{"age":21,"bill_type":"all","bill_name":"도로교통법"}`

### 3순위 · 키 없는 로컬 표본에서 이어받기 위치 처리

로컬 표본 모드는 자동으로 다음 위치를 주지 않는다. 아래처럼 직접 위치를 지정하면 [표본 처리 분기](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/full/research-cursor.ts#L68-L78)에서 처음 다섯 행을 다시 받았다. 이미 두 행을 읽은 경우 3~5번째만 보여주도록 임시 수정했다. 인증된 원격 수집과는 별개의 경우다.


**로컬에서만 확인**

- `research_data`　`{"keyword":"경제","source":"budget","page_size":5,"cursor":"budget:2/486"}`

### 회귀 시험과 적용 범위

별도 복사본에만 수정안을 적용했다. 새 시험 18건은 원본 5건 통과·13건 실패에서 수정 후 18건 모두 통과로 바뀌었다. 이 13건은 다양한 입력의 시험 수이며 독립된 오류 13종을 뜻하지 않는다. 기존 자동 시험 1,443건과 기간 12건, 이어받기 19건, 연구자료 재생 9건 및 회의 응답 길이 재생도 통과했다. 적용 전후 타입 검사와 빌드를 확인했다. 운영 배포·인증 후 성능·장기 가동률은 검증하지 않았다.

## 6. 대조용 수집 내역


### 25건 대조군의 실제 수신 기록


| 쪽 | 응답 total | 도서관 | 조사처 | 예산처 | 사무처 | 미래연구원 | 시간 ms |
|---|---|---|---|---|---|---|---|
| 1 | 656 | 6 | 25 | 25 | 4 | 25 | 590.89 |
| 2 | 656 | 0 | 25 | 25 | 0 | 9 | 179.36 |
| 3 | 656 | 0 | 25 | 25 | 0 | 0 | 268.32 |
| 4 | 656 | 0 | 25 | 25 | 0 | 0 | 359.47 |
| 5 | 656 | 0 | 25 | 25 | 0 | 0 | 263.68 |
| 6 | 656 | 0 | 1 | 25 | 0 | 0 | 217.20 |
| 7 | 656 | 0 | 0 | 25 | 0 | 0 | 368.11 |
| 8 | 656 | 0 | 0 | 25 | 0 | 0 | 256.73 |
| 9 | 656 | 0 | 0 | 25 | 0 | 0 | 170.79 |
| 10 | 656 | 0 | 0 | 25 | 0 | 0 | 318.95 |
| 11 | 656 | 0 | 0 | 25 | 0 | 0 | 250.13 |
| 12 | 656 | 0 | 0 | 25 | 0 | 0 | 172.59 |
| 13 | 656 | 0 | 0 | 25 | 0 | 0 | 136.96 |
| 14 | 656 | 0 | 0 | 25 | 0 | 0 | 169.66 |
| 15 | 656 | 0 | 0 | 25 | 0 | 0 | 213.32 |
| 16 | 656 | 0 | 0 | 25 | 0 | 0 | 180.10 |
| 17 | 656 | 0 | 0 | 25 | 0 | 0 | 171.85 |
| 18 | 656 | 0 | 0 | 25 | 0 | 0 | 628.46 |
| 19 | 656 | 0 | 0 | 25 | 0 | 0 | 163.34 |
| 20 | 656 | 0 | 0 | 11 | 0 | 0 | 46.02 |

## 부록 A. 응답 시간과 조건
- 측정 순서는 매 회차 경로를 한 칸씩 바꿨다. 각 경로에서 제목 8종, 같은 제목 8회, 같은 상세 8회로 24회다. 반복 조회는 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’과 제2212749호다. 원격 서버의 저장 결과를 강제로 비우지 않았으므로 서로 다른 제목도 완전한 최초 조회라고 가정하지 않았다.
- 국회는 `ALLBILLV2`의 `ERACO=제22대`, `BILL_NM`과 `BILLINFODETAIL`을 썼다. 1.1.16은 Full 프로필의 `assembly_bill`에 `age=22, bill_type="all"`, `bill_detail`에는 `fields=["detail","lifecycle"]`를 썼다. 통합 MCP는 `bill_search_extended` 및 `bill_detail`, BillLens는 `bills_filter`와 `bills_get`을 썼다. BillLens 필터에는 별도의 대수 인자를 넣지 않았다.
- 제목 검색은 첫 쪽 5개 기준이며 성공은 번호·날짜 5쌍을 읽을 수 있는 응답이다. 상세는 번호, 대안반영폐기, 제안일 2025-09-05, 처리일 2025-12-30이 있는지 확인했다. 경로별 부가 정보량, 네트워크와 저장 상태가 다르다. 8회 표본으로 버전 간 개선 폭, 장기 가동률이나 전체 정확도를 추정할 수 없다.

| 22대 검색어 | 국회 | 1.1.16 원격 | 공공데이터 통합 | BillLens |
|---|---:|---:|---:|---:|
| 소득세법 | 221 | 221 | 221 | 221 |
| 도로교통법 | 167 | 167 | 167 | 167 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 |
| 국회법 | 281 | 281 | 279 | 279 |
| 근로기준법 | 184 | 184 | 184 | 183 |
| 건축법 | 67 | 67 | 67 | 66 |
| 국가공무원법 | 94 | 94 | 94 | 94 |
| 산업안전보건법 | 155 | 155 | 155 | 154 |

| 경로 | 측정 | 최초 시도 ms, 검색어는 위 표 순서 |
|---|---|---|
| 1.1.16 원격 Full | 서로 다른 제목 | 164.26, 213.42, 257.79, 213.62, 200.47, 291.40, 202.74, 169.11 |
| 1.1.16 원격 Full | 같은 제목 | 45.69, 50.67, 51.97, 46.98, 84.29, 44.42, 48.05, 45.39 |
| 1.1.16 원격 Full | 같은 상세 | 44.99, 44.16, 44.06, 50.81, 46.64, 45.92, 45.75, 45.88 |
| 열린국회정보 직접 | 서로 다른 제목 | 230.67, 138.89, 170.82, 130.24, 111.09, 170.03, 168.85, 179.68 |
| 열린국회정보 직접 | 같은 제목 | 157.95, 172.07, 182.12, 110.26, 174.99, 171.70, 106.68, 221.93 |
| 열린국회정보 직접 | 같은 상세 | 69.13, 97.14, 121.28, 78.49, 81.06, 121.88, 131.10, 239.12 |
| 공공데이터 통합 | 서로 다른 제목 | 1338.08, 889.43, 886.20, 1723.11, 932.65, 879.46, 1733.73, 877.90 |
| 공공데이터 통합 | 같은 제목 | 629.00, 986.93, 887.06, 926.30, 893.86, 896.67, 884.42, 942.66 |
| 공공데이터 통합 | 같은 상세 | 634.24, 606.35, 607.95, 603.00, 655.27, 676.11, 609.62, 725.88 |
| BillLens | 서로 다른 제목 | 1735.15, 1325.92, 1371.28, 997.09, 955.78, 946.44, 933.31, 1374.45 |
| BillLens | 같은 제목 | 967.72, 1372.62, 958.93, 981.18, 968.70, 972.08, 1024.78, 1370.85 |
| BillLens | 같은 상세 | 1300.37, 1317.70, 1326.80, 1363.23, 1313.00, 1460.53, 1327.52, 1315.25 |
| 1.1.16 로컬 | 서로 다른 제목 | 238.87, 156.00, 122.31, 224.52, 185.71, 121.08, 149.33, 111.06 |
| 1.1.16 로컬 | 같은 제목 | 0.85, 0.79, 0.64, 1.27, 0.94, 1.06, 0.67, 0.77 |
| 1.1.16 로컬 | 같은 상세 | 1.20, 0.69, 0.66, 1.09, 0.81, 0.71, 1.36, 0.67 |

## 부록 B. 인공지능기본법 42건

제목 검색을 경로별로 15건씩 세 쪽 받았다. 세 경로의 의안번호 집합은 모두 일치했다. 제안일 기준은 종전 국민참여입법센터 대조표를 재사용했다. 서로 다른 날짜가 나온 제2213849호는 이번에 열린국회정보 상세로 확인했다. 각 번호는 국민참여입법센터로 연결된다.

| 의안 | 기준 제안일 | 1.1.16 | 공공데이터 통합 | BillLens |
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
| [2213849](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I) | 2025-10-31 | 2025-10-31 | 2025-10-31 | 2025-11-01 |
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

## 부록 C. 국회 상세 기록 29건

2025년 11월 18~20일 일반 위원회 검색에서 얻은 회의록 ID로 열린국회정보 `VCONFDETAIL`을 개별 호출했다. 소위원회명이 있는 24행이 1.1.16 소위원회 검색과 Korean Bill & Debate 로컬 분류에 모두 포함됐다. 양쪽에 아예 수록되지 않은 회의의 존재 여부까지 판정하지는 않았다.

| 날짜 | 국회 상세 | 위원회 | 소위원회 | 원문 |
|---|---|---|---|---|
| 2025-11-18 | [N053709](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053709) | 예산결산특별위원회 | 예산안등조정소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55796) |
| 2025-11-18 | [N053726](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053726) | 외교통일위원회 | 예산·결산·기금심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55814) |
| 2025-11-18 | [N053744](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053744) | 기후에너지환경노동위원회 | 고용노동법안심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55824) |
| 2025-11-18 | [N053748](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053748) | 문화체육관광위원회 | 체육관광법안심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55827) |
| 2025-11-18 | [N053749](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053749) | 국회운영위원회 | 해당 없음 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55828) |
| 2025-11-18 | [N053750](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053750) | 국토교통위원회 | 해당 없음 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55836) |
| 2025-11-18 | [N053751](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053751) | 산업통상자원중소벤처기업위원회 | 중소벤처기업소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55829) |
| 2025-11-18 | [N053752](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053752) | 국토교통위원회 | 예산결산기금심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55837) |
| 2025-11-18 | [N053754](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754) | 과학기술정보방송통신위원회 | 정보통신방송법안심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) |
| 2025-11-18 | [N053755](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053755) | 기획재정위원회 | 조세소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55850) |
| 2025-11-18 | [N053756](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053756) | 보건복지위원회 | 법안심사제1소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55851) |
| 2025-11-18 | [N053758](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053758) | 행정안전위원회 | 예산·결산기금심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55853) |
| 2025-11-18 | [N053759](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053759) | 행정안전위원회 | 해당 없음 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55854) |
| 2025-11-18 | [N053762](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053762) | 행정안전위원회 | 법안심사제2소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55840) |
| 2025-11-19 | [N053710](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053710) | 예산결산특별위원회 | 예산안등조정소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55797) |
| 2025-11-19 | [N053727](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053727) | 외교통일위원회 | 해당 없음 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55815) |
| 2025-11-19 | [N053753](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053753) | 법제사법위원회 | 법안심사제1소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55838) |
| 2025-11-19 | [N053757](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053757) | 보건복지위원회 | 법안심사제2소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55852) |
| 2025-11-19 | [N053761](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053761) | 과학기술정보방송통신위원회 | 정보통신방송법안심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55856) |
| 2025-11-19 | [N053764](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053764) | 기획재정위원회 | 경제재정소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55858) |
| 2025-11-19 | [N053765](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053765) | 산업통상자원중소벤처기업위원회 | 산업통상자원지식재산소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55841) |
| 2025-11-20 | [N053745](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053745) | 기후에너지환경노동위원회 | 환경법안심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55825) |
| 2025-11-20 | [N053760](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053760) | 문화체육관광위원회 | 문화예술법안심사소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55855) |
| 2025-11-20 | [N053763](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053763) | 예산결산특별위원회 | 예산안등조정소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55857) |
| 2025-11-20 | [N053766](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053766) | 산업통상자원중소벤처기업위원회 | 중소벤처기업소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55842) |
| 2025-11-20 | [N053767](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053767) | 법제사법위원회 | 법안심사제1소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55843) |
| 2025-11-20 | [N053770](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053770) | 보건복지위원회 | 해당 없음 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55861) |
| 2025-11-20 | [N053773](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053773) | 기획재정위원회 | 조세소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55844) |
| 2025-11-20 | [N053774](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053774) | 행정안전위원회 | 법안심사제1소위원회 | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55864) |

공개 자료로 조회했고 별도 임시 폴더에 시험용 소스·응답·실행 파일을 두었다. 기존 프로젝트 코드와 운영 설정을 변경하지 않았다.
