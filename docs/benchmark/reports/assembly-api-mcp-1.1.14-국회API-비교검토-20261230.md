# 국회 API와 MCP 비교 검토 · assembly-api-mcp 1.1.14

2026년 12월 30일 한국 시각 · 개발 및 자동 수집 관점

**의안과 회의 수집은 1.1.14로 진행할 만하다. 연구자료는 첫 쪽의 기관별 총수를 기록하고, 실제로 모은 행 수와 비교해야 한다.** 2024년 위원회 회의 607건은 지난 버전에서 34건이 중복됐지만 이번에는 607건 모두 한 번씩 왔다. 한편 ‘경제’ 연구자료는 100건씩 요청해 안내대로 수집하면 656행 중 338행만 왔다. 25건씩 요청한 대조군에서는 656행을 받았다.

- [변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/docs/CHANGELOG.md#L10-L33) · [npm 1.1.14](https://registry.npmjs.org/assembly-api-mcp/1.1.14) · [원격 서버 버전](https://assembly-api-mcp.fly.dev/health)
- 공개 소스 `fac2765fb7d213c0980ae1b2447407038cf69c58`와 npm의 gitHead를 대조했다. 배포 압축 파일의 무결성을 확인하고 원본에서 타입 검사, 빌드, 자동 시험 56개 파일 1,315건을 통과했다. 빌드된 dist 파일 348개가 npm과 같았다. 원격 서버와 MCP 연결 응답도 1.1.14였다. 원격 실행 파일 전체의 바이트 일치는 확인할 수 없다.
- **검증 단위**는 실서버 조회, 국회 공개 자료 대조, 로컬 실행, 모의 응답 재생으로 구분했다. 실제 서비스의 설정과 저장소는 변경하지 않았다. 수정안은 임시 복사본에만 적용했다.

## 1. 무엇을 선택할지

**표의 시간은 요청부터 응답 해석까지 밀리초 중앙값**이다. 항목별 8회이고 같은 제목과 상세는 준비 호출을 뺐다. 총수는 법률명 8개 중 국회와 전체 건수가 일치한 횟수다. 첫 5건은 순서를 무시하고 의안번호와 제안일 5쌍이 모두 같은 검색어의 수다.


| 경로 | 다른 제목 | 제목 반복 | 상세 반복 | 총수 | 첫 5건 | 유효 응답 |
|---|---|---|---|---|---|---|
| 1.1.14 원격 Full | 310.81 | 46.81 | 46.58 | 8/8 | 8/8 | 24/24 |
| 열린국회정보 직접 | 166.26 | 185.81 | 166.09 | 기준 | 기준 | 24/24 |
| 공공데이터 통합 | 1,076.30 | 961.09 | 642.31 | 7/8 | 8/8 | 24/24 |
| BillLens | 1,460.21 | 1,057.47 | 1,338.58 | 4/8 | 5/8 | 24/24 |
| 1.1.14 로컬 | 230.27 | 1.28 | 1.04 | 8/8 | 8/8 | 24/24 |
| Korean Bill & Debate 원격 | 인증 필요 | 미측정 | 미측정 | 미확인 | 미확인 | 제외 |

- **[1.1.14 원격 Full](https://github.com/hollobit/assembly-api-mcp)**은 시험한 원격 MCP 3종 가운데 세 항목의 중앙값이 가장 작았다. 의안번호로 심사 경과·표결·회의록을 이어 보고, 회의와 설명서를 함께 수집할 때 유리하다. 연구자료처럼 한 응답에 여러 목록이 있으면 잘림 표시까지 검사해야 한다. 로컬은 별도 프로세스에서 공개 표본을 조회했다. 반복 조회는 로컬 저장 결과를 이용할 수 있어 원격 순위에서 제외했다.
- **[열린국회정보](https://open.assembly.go.kr/)**는 서로 다른 법률명 검색이 가장 빨랐다. 국회가 제공하는 원래 필드와 기관별 총수를 검증하기 좋다. 서비스마다 검색 조건이 다르고 회의당 여러 안건 행을 직접 묶어야 한다. 예를 들어 [과방위 회의 한 건](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839)은 안건 54행이다.
- **[한국 공공데이터 통합](https://github.com/hjsh200219/korea-public-data-mcp)**은 국회 자료와 법령·판례·공시를 함께 조사할 때 유용하다. 이번에 연결한 6.0.0의 확장 검색은 8개 검색어 모두 첫 5건이 맞았지만 국회법 총수는 279건으로 국회보다 2건 적었다. 차이가 발생한 원인은 확인되지 않았다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp)**는 쉬운 설명과 주제 탐색에 적합하다. 접속 버전 1.0.0의 검색 총수는 4개 제목에서 달랐다. 검색 범위·정렬·갱신 시점 차이를 분리하지 못했으므로 총수 차이를 곧바로 누락으로 해석할 수 없다. 별도로 [제2213849호](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_P2N5L1M0U3U1S1U1S2S2Q4Z5Z3X4Y1)의 제안일은 국회 2025-10-31, BillLens 2025-11-01이었다.
- **[Korean Bill & Debate](https://github.com/epoko77-ai/korean-bill-debate-mcp)**는 발언 단위로 회의록을 탐색하고 앞뒤 문답과 출처 쪽을 추적하는 데 장점이 있다. [원격 서버](https://korean-bill-debate-mcp.vercel.app/mcp)는 인증 전 HTTP 401이었다. 4절의 공개 코드 시험으로 발언 분석과 회의 분류를 검증했다. 인증 후 응답 속도와 독자적인 수집 범위는 미확인이다.

## 2. 지난 지적 사항이 해결됐는지

**실서버에서 매번 서버가 제시한 다음 요청 `next_args`를 그대로 사용했다.** 중간 응답을 버리거나 수작업으로 쪽 번호를 고치지 않았다.

| 사례 | 1.1.13 당시 | 1.1.14 실서버 결과 |
|---|---|---|
| 2024년 위원회, 69건씩 | 641행 중 중복 34행 | 12쪽에서 고유 회의 607건, 설명서 89건, 다른 쪽 설명서 0건 |
| 2025년 11월 위원회, 99건씩 | 첫 쪽에 남은 49건과 무관한 설명서가 9건 | 49·49·44건과 설명서 4·8·7건. 전체 142건과 설명서 19건 모두 한 번씩 수신 |
| 국회법 원자료 97건씩 2쪽 | 이미 받은 구간을 다시 안내 | 98~120번째 23건 수신 후 20건씩 7쪽으로 이동. 121번째 제2209226호부터 이어짐 |
| 기간 이동과 회의 상세 옵션 | 다음 기간에서 설명서 선택이 사라지고 상세에서는 대수도 빠짐 | 기간 전환 후 문화체육관광위원회 [053838 설명서](https://open.assembly.go.kr/portal/openapi/VCONFATTEXPLANLIST?Type=json&pIndex=1&pSize=5&CONF_ID=053838) 1건 확인. 상세 2쪽도 21대와 설명서 옵션 유지 |
| 기획재정위 명칭 변경 | 결과보고서가 빈 배열 | 2025년 회의 10건에서 미연결 이유와 해당 연도 발간 위원회 11곳 제공. 재정경제기획위가 포함되며 자동 연결은 하지 않음 |

2024년 7번째 응답은 34건에서 잘렸다. 앞선 6쪽의 414건을 더하면 448건이다. 다음 안내는 `page=15, page_size=32`로, (15−1)×32 = 448건 다음부터 정확히 이어졌다. [응답 길이 처리 코드](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/src/tools/shared/envelope.ts#L190-L266)를 사용하는 일반 목록에서는 이전의 ‘잘린 쪽 폐기’ 우회책이 필요 없었다.

**인접 기능도 확인했다.**

- 2025년 소위원회는 시작 연도만 지정해 7쪽, 고유 310건이다. 해양수산법안심사소위의 2021년 2월~2025년 말 검색은 10·9·6건으로 고유 25건이다. 종료일을 2024년 말, 2025년 말, 2026년 말로 순차 변경하니 각 요청에 맞게 다음 기간 없음, 2025년까지, 2026년까지로 표시됐다.
- 기재위 회의 `N053823`의 의안 318건은 회의 상세와 `VCONFBILLLIST` 4쪽에서 의안 ID와 순서가 같았다. 2023년 10월 행안위 감사 18건에는 [2023년도 보고서](https://likms.assembly.go.kr/inspection/result/2023/pdf/000627383.PDF) 1건이 연결됐다.
- [과방위 소위](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754)에서 ‘정보통신’ 일치 24건과 전체 54건이 구분됐다. ‘인공지능’과 ‘2212749’의 일치 건수는 7건과 1건이고 전체 수는 `null`이다. 이를 0으로 집계하면 안 된다.
- 별도 기간 시험 12건, 이어받기 시험 19건, 응답 길이 재생 2건을 통과했다. 이전 시험을 옮길 때 설명서 3개 사례가 임의 문구 ‘예시’를 그대로 기대해 실패했다. 1.1.14의 처리 순서에 맞춰 실제 후처리 뒤 남은 식별자와 연결 기준 `CONF_ID`를 검증했다. 원격 응답의 회의별 연결도 별도로 대조했다.

### 원격 장기 조회 기록

아래 시간은 각 경로에서 한 번씩 실행한 합계다. 2025년 소위원회는 같은 해 위원회 조회 뒤 실행해 선행 조회의 영향을 받을 수 있다. 첫 응답이 전체 시간의 대부분을 차지하는 경우가 있어 반복 조회 수치를 연간 수집 시간에 적용하면 안 된다.


| 실서버 조건 | 수신 행 수 순서 | 첫 응답 ms | 각 응답 시간 합계 ms |
|---|---|---|---|
| 2024년 위원회 | 69 + 69 + 69 + 69 + 69 + 69 + 34 + 32 + 32 + 32 + 32 + 31 | 4,517.52 | 5,237.55 |
| 2025년 11월 위원회 | 49 + 49 + 44 | 155.13 | 298.22 |
| 2025년 소위원회 | 50 + 50 + 50 + 50 + 50 + 50 + 10 | 242.17 | 626.20 |
| 해양수산법안심사소위 | 10 + 9 + 6 | 2,321.42 | 3,304.35 |

2025년 위원회를 99건씩 요청한 별도 시험은 첫 쪽에 5,017.95ms가 걸렸다. 49건과 설명서 8건이 남았고, 처음부터 49건을 요청한 결과와 같았다. 2024년에도 49건과 설명서 12건이 해당 대조군과 일치했다.

## 3. 다음 수정 우선순위

### 우선 1. 여러 기관의 연구자료가 일부 잘리면 같은 위치에서 이어받기

원격 Full의 `research_data`에 `{"keyword":"경제","page_size":100}`을 넣고 `next_args`가 없어질 때까지 입력을 그대로 넘겼다. 대조군은 25건으로 시작했다. 기관별 1쪽 총수와 첫 5개 제목은 열린국회정보에 직접 확인했다. 입법조사처와 예산정책처의 26~50번째 제목도 `query_assembly` 개별 조회와 같았다. 모든 행은 기관별 순서로 비교했다. 중복 발간물의 존재를 고려해 고유 문서 수와 구분한다.


| 기관별 국회 조회 | 공식 총수 | 100건씩 수신 | 25건씩 수신 | 100건씩 누락 |
|---|---|---|---|---|
| [국회도서관](https://open.assembly.go.kr/portal/openapi/ALLNANETPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 6 | 6 | 6 | 0 |
| [국회입법조사처](https://open.assembly.go.kr/portal/openapi/ALLNARSPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 126 | 76 | 126 | 50 |
| [국회예산정책처](https://open.assembly.go.kr/portal/openapi/ALLNABOPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 486 | 218 | 486 | 268 |
| [국회사무처 발간물](https://open.assembly.go.kr/portal/openapi/ALLNASPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 4 | 4 | 4 | 0 |
| [국회미래연구원](https://open.assembly.go.kr/portal/openapi/ALLNAFIPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 34 | 34 | 34 | 0 |
| 합계 | 656 | 338 | 656 | 318 |

**100건씩 5쪽에 2.08초, 25건씩 20쪽에 3.83초**가 걸렸다. 첫 방식은 48.5%가 빠져 같은 작업을 마친 시간으로 비교할 수 없다. 5쪽 모두 `status="OK"`였고 `truncated.omitted`에는 빠진 행 수가 있었다. 마지막 응답에서도 43행이 잘렸지만 다음 안내가 없었다.

첫 응답에는 조사처가 50행, 예산정책처가 25행만 남았다. 두 기관 모두 다음 안내는 101번째부터였다. 조사처의 51~100번째와 예산정책처의 26~100번째가 이때 빠졌다. 이후 네 응답에서도 합계 193행이 빠졌다. 25건 기준 목록에서 실제 딱 그 위치를 빼면 각 기관별 100건 기준의 모든 행과 순서까지 같다.

[공통 보정 함수](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/src/tools/shared/envelope.ts#L245-L256)는 최상위 `items`의 잘림을 처리한다. 기관별 `budget.items`와 `research.items`는 이 분기를 통과하지 않는다. [다음 쪽 계산](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/src/tools/shared/hints.ts#L224-L244)은 원래 요청한 크기로 진행한다.

**현재 이용 방법**은 25건 이하로 시작하고 첫 쪽의 기관별 총수를 보존하는 것이다. `truncated.omitted`에 기관별 생략 표시가 있으면 그 구간을 그대로 합치지 말고 해당 기관을 더 작은 크기로 첫 쪽부터 다시 받는다. 자료가 긴 다른 검색에서는 25건도 잘릴 수 있다. 중간에 쪽 크기만 바꾸면 시작 위치가 달라진다.

**수정 제안**은 잘린 기관 중 가장 적게 받은 지점에서 모든 기관이 함께 이어지도록 응답을 맞추고 `TRUNCATED`로 알리는 것이다. 첨부 패치는 기존 이어받기 계산을 재사용한다. 통합 자료 검색의 장기 개선으로 기관마다 다음 시작 위치를 따로 두면 짧게 자른 기관 때문에 다른 기관을 다시 읽는 비용을 줄일 수 있다.


| 원격 쪽 | 명시한 총수 | 도서관 | 조사처 | 예산처 | 사무처 | 미래연구원 | 생략 | 상태 | ms |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 656 | 6 | 50 | 25 | 4 | 34 | 125 | OK | 675.66 |
| 2 | 612 | 0 | 26 | 50 | 0 | 0 | 50 | OK | 332.50 |
| 3 | 486 | 0 | 0 | 50 | 0 | 0 | 50 | OK | 533.05 |
| 4 | 486 | 0 | 0 | 50 | 0 | 0 | 50 | OK | 292.07 |
| 5 | 486 | 0 | 0 | 43 | 0 | 0 | 43 | OK | 248.11 |

**로컬 재생 시험**은 원래 자료의 길이와 순서만 남긴 모의 응답을 사용했다. 번호가 있는 가상 행으로 빠짐과 중복을 검증한다. 원본은 9종 중 5종 실패, 임시 수정본은 9종 모두 통과했다. 원본과 수정본에서 기존 자동 시험 1,315건도 각각 통과했다.


| 범위 | 요청 크기 | 1.1.14 수신/기준 | 쪽 수 | 수정본 수신/기준 | 쪽 수 |
|---|---|---|---|---|---|
| 기본 | 100 | 338/656 | 5 | 656/656 | 20 |
| 기본 | 25 | 656/656 | 20 | 656/656 | 20 |
| all | 97 | 338/656 | 6 | 656/656 | 21 |
| all_integrated | 99 | 336/656 | 5 | 656/656 | 21 |
| budget | 100 | 243/486 | 5 | 486/486 | 10 |
| research | 100 | 126/126 | 2 | 126/126 | 2 |
| future | 100 | 34/34 | 1 | 34/34 | 1 |
| all | 50 | 606/656 | 10 | 656/656 | 20 |
| 기본 | 기본 | 656/656 | 49 | 656/656 | 49 |

수정 후 100건 조건은 첫 쪽에서 공통 크기 25건으로 맞춰 20쪽을 받았다. 수정본 실서버의 응답 시간은 미측정이다. 기관별 요청을 동시에 실행하는 경우, 인증 없이 부분 자료만 제공되는 경우, 수집 중 원자료가 바뀌는 경우를 모두 보장하지 않는다.

### 우선 2. 마지막 쪽에서도 최초 총수를 유지하기

25건씩 수집한 ‘경제’의 `total`이 1쪽 656, 2쪽 646, 3쪽 612, 7쪽부터 486으로 바뀌었다. ‘인공지능’은 1쪽 40행, 2쪽 5행으로 모두 45행을 받았는데 마지막 쪽 `total`은 30이다. 두 번째 사례는 실제 누락이 없고 총수만 다르다.

[합산 부분](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/src/tools/full/research-data.ts#L93-L136)에서 각 기관의 **해당 쪽 응답이 보고한 총수**를 더한다. 이미 끝난 기관은 뒤에서 0으로 잡힌다. 첫 쪽의 총수를 조회 조건과 함께 유지하거나, 복원할 수 없으면 `total`을 미확인으로 두고 현재 쪽에서 확인된 수를 별도 필드로 표시하는 방식을 권한다. 첨부 패치는 우선 1만 수정한다.

### 우선 3. 중복 호출을 합치는 범위를 문서와 맞추기

[변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/docs/CHANGELOG.md#L25-L31)과 [수집 함수](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/src/tools/lite/meeting-agenda.ts#L260-L292)를 비교했다. 모의 데이터로 같은 요청을 세 개 동시에 보냈을 때, 상위 국회 API를 부르는 횟수가 크게 줄었다. 동일한 API 객체를 공유해야 하는 조건이 있다.

| 시험 조건 | 1.1.13 | 1.1.14 |
|---|---:|---:|
| 같은 수집기, 1개 요청 | 61회 | 44회 |
| 같은 수집기, 동시 3개 | 183회 | 44회 |
| 같은 HTTP 클라이언트에 같은 일자 요청 2개 | 1회 | 1회 |
| 다른 HTTP 클라이언트 2개가 캐시를 공유하며 같은 일자 동시 요청 | 2회 | 2회 |

첫 두 행은 2017년 1월 1일~2020년 5월 29일, 월 1,500개 안건을 만든 모의 시험이다. 두 버전 모두 첫 구간에서 24,000행을 800개 회의로 묶었다. 뒤 두 행은 하루짜리 별도의 모의 시험으로 네트워크 전송 직전의 요청 수를 셌다. 네 행 모두 **실제 공개 서버에 부하를 가한 수치가 아니다.**

[HTTP 접속별 서버 생성](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/src/server.ts#L264-L273)과 [API 클라이언트 생성](https://github.com/hollobit/assembly-api-mcp/blob/fac2765fb7d213c0980ae1b2447407038cf69c58/src/api/client.ts#L51-L58) 과정에서 서로 다른 객체가 생긴다. 실행 중인 작업을 API 객체별로 관리하므로, 완료된 응답을 함께 쓰는 것만으로는 별도 접속의 첫 동시 호출을 합치지 못한다. 문서에 적용 범위를 밝히고, 확대한다면 권한·상위 서비스·정규화된 질의 조건이 모두 같은 범위에서만 처리한다. 서로 다른 인증 범위 사이에는 결과가 섞이지 않아야 한다.

## 4. Korean Bill & Debate와의 비교

[공개 소스](https://github.com/epoko77-ai/korean-bill-debate-mcp/tree/cdf7f589af6ceb07e071d67f8d401d91c9f61a83)를 사용했다. 아래 검사는 원격 서버의 검색 속도나 보유 자료 전체를 평가하지 않는다.

1. **회의 분류**. 2025년 11월 18~20일 일반 위원회 29건에서 국회 상세의 소위원회명이 채워진 24건을 기준으로 삼았다. 1.1.14의 소위원회 검색과 [Korean Bill & Debate의 로컬 분류](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/sources.py#L83-L113)는 같은 24건을 골랐다. 회의록별 자료는 부록 C에 있다.
2. **의안번호와 대수**. 열린국회정보 의원발의 9개 제목의 첫 5건씩, 총 45건을 로컬로 변환하니 의안번호·제안일·대수·제목이 모두 맞았다. 22대 자료만 저장하고 `LocalServices.search_bills`에 의안번호와 21대를 함께 주자 45건 모두 그대로 나왔다. 번호 검색 시 대수를 제한해야 한다면 반환값을 재확인해야 한다. 이 결과를 인증 후 원격 서비스에 그대로 적용할 수 없다.
3. **발언 인용**. 제2212749호와 연결된 회의록 6개를 로컬에서 각 3차례 [처리](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)했다. PDF 다운로드를 제외하고 문서에서 쪽별 텍스트와 발언 구간을 뽑았다. 179쪽에서 747개 구간이 나왔다. 이는 회의 전체에 걸친 구간 수다.


| 국회 회의록 PDF | 쪽 | 발언 구간 | 처리 중앙값 ms |
|---|---|---|---|
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 139.4 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 131.7 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 281.6 |
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 153.2 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 36 | 42 | 178.4 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 15 | 21 | 126.7 |

[회의록 55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)에서 번호가 들어간 세 구간은 6~8쪽, 19~21쪽, 24~25쪽이다. 각 구간의 앞뒤 발언도 꺼낼 수 있었다. 번호만 발견한 경우와 실제 심사 발언은 구분해야 한다. 1.1.14도 우선 의안과 회의를 찾고, 인용을 요청할 때만 발언자·원문 쪽·앞뒤 문답을 덧붙이는 방식을 권한다. 매 의안 검색에 PDF 분석 비용을 더할 필요가 없다.

## 5. 의안 검색과 표결의 정확도

- **짧은 이름과 정식명**. `인공지능기본법`은 0건, `인공지능 발전과 신뢰 기반 조성 등에 관한 기본법` 기본값은 40건, `bill_type="all"`은 위원장 대안 두 건까지 42건이다. 검색 결과가 없을 때 정식명으로 다시 검색할 수 있게 제안하고 현재 검색 범위를 함께 표시하는 것이 좋다.
- **의원발의 기본값**. 이 법과 부록 A의 법률명 8개를 합한 9종 모두 국회 의원발의 자료와 총수, 첫 5건의 번호·제안일 조합이 같았다. 전체 발의 유형을 포함한 시험은 별도다.
- **제안일**. 정식명으로 세 서비스가 같은 의안번호 42건을 반환했다. 1.1.14와 공공데이터 통합은 대조표와 42건 모두, BillLens는 41건의 제안일이 같았다. 상세는 부록 B에 있다.
- **표결 대조**. 대안 [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)는 264표 중 찬성 260·반대 1·기권 3, [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)은 225표 중 찬성 221·반대 0·기권 4였다. 각 4개 수치가 [첫 번째 국회 기록](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=22&BILL_ID=PRC_R2V4H1W1T2K5M1O6E4Q9T0V7Q9S0U0) 및 [두 번째 국회 기록](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=22&BILL_ID=PRC_X2K5E1X1J2P1Y1Q7O0W8F1P9L8H5M2)과 일치했다. 의안번호로 심사·회의·표결 경과를 살피는 용도로는 1.1.14가 편리하다.

## 6. 재현 입력

Full 프로필에서 첫 요청 뒤 `next_args`가 있는 동안 그 값을 같은 도구에 넣는다. 끝까지 수집한 뒤 검색 시점의 기준 자료와 비교한다. 검색어가 같은 최신 자료도 시점에 따라 추가될 수 있다. 재현할 때는 고정된 숫자와 함께 각 수집 방식의 차이를 확인한다.


**연구자료의 실제 누락과 총수 표시를 분리**

- `research_data`　`{"keyword":"경제","page_size":100}`
- `research_data`　`{"keyword":"경제","page_size":25,"page":1}`
- `research_data`　`{"keyword":"인공지능","page_size":25,"page":1}`
- `research_data`　`{"keyword":"인공지능","page_size":25,"page":2}`
- `query_assembly`　`{"api_code":"ALLNARSPBLM","params":{"MTR_TTL":"경제"},"page_size":25,"page":2}`
- `query_assembly`　`{"api_code":"ALLNABOPBLM","params":{"MTR_TTL":"경제"},"page_size":25,"page":2}`

**응답 길이 제한과 다음 위치**

- `assembly_session`　`{"type":"meeting","meeting_type":"위원회","date_from":"2024","page_size":69,"include_explanations":true}`
- `assembly_session`　`{"type":"meeting","date_from":"2024","meeting_type":"위원회","include_explanations":true,"page":7,"page_size":69}`
- `assembly_session`　`{"type":"meeting","date_from":"2024","meeting_type":"위원회","include_explanations":true,"page":15,"page_size":32}`
- `assembly_session`　`{"type":"meeting","meeting_type":"위원회","date_from":"2025-11","page_size":99,"include_explanations":true}`
- `query_assembly`　`{"api_code":"ALLBILLV2","params":{"ERACO":"제22대","BILL_NM":"국회법"},"page_size":97,"page":2}`
- `query_assembly`　`{"api_code":"ALLBILLV2","params":{"ERACO":"제22대","BILL_NM":"국회법"},"page":7,"page_size":20}`

**기간·옵션·상세 확인**

- `assembly_session`　`{"type":"meeting","meeting_type":"위원회","date_from":"2020-12-01","date_to":"2024-05-09","keyword":"2125474","committee":"문화체육관광위원회","include_explanations":true,"page_size":10}`
- `assembly_session`　`{"type":"meeting","date_from":"2024-01-01","date_to":"2024-05-09","meeting_type":"위원회","include_explanations":true,"keyword":"2125474","committee":"문화체육관광위원회","page_size":10}`
- `assembly_session`　`{"type":"meeting","conf_id":"053838","age":21,"page_size":20,"include_explanations":true}`
- `assembly_session`　`{"type":"meeting","conf_id":"053838","include_explanations":true,"age":21,"page_size":20,"page":2}`
- `assembly_session`　`{"type":"meeting","meeting_type":"소위원회","page_size":50,"date_from":"2025"}`
- `assembly_session`　`{"type":"meeting","meeting_type":"소위원회","page_size":10,"keyword":"해양수산법안심사소위원회","date_from":"2021-02-01","date_to":"2025-12-31"}`
- `assembly_session`　`{"type":"meeting","conf_id":"N053823","page_size":100}`

**명칭 변경과 안건 수 확인**

- `assembly_session`　`{"type":"meeting","meeting_type":"국정감사","date_from":"2025","committee":"기획재정위원회","page_size":50}`
- `assembly_session`　`{"type":"meeting","meeting_type":"국정감사","date_from":"2023-10","committee":"행정안전위원회","page_size":50}`
- `assembly_session`　`{"type":"meeting","meeting_type":"소위원회","date_from":"2025-11-18","date_to":"2025-11-20","page_size":50,"keyword":"정보통신"}`
- `assembly_session`　`{"type":"meeting","meeting_type":"소위원회","date_from":"2025-11-18","date_to":"2025-11-20","page_size":50,"keyword":"인공지능","committee":"과학기술정보방송통신위원회"}`
- `assembly_session`　`{"type":"meeting","meeting_type":"소위원회","date_from":"2025-11-18","date_to":"2025-11-20","page_size":50,"keyword":"2212749"}`

**의안 상세와 대안 표결**

- `bill_detail`　`{"bill_id":"2212749","fields":["detail","vote","minutes","summary","meetings","lifecycle","proposers"],"page_size":100}`
- `bill_detail`　`{"bill_id":"2206772","fields":["detail","vote"],"age":22}`
- `bill_detail`　`{"bill_id":"2215126","fields":["detail","vote"],"age":22}`

### 25건 대조군의 실제 수신 기록


| 쪽 | 응답 total | 도서관 | 조사처 | 예산처 | 사무처 | 미래연구원 | 시간 ms |
|---|---|---|---|---|---|---|---|
| 1 | 656 | 6 | 25 | 25 | 4 | 25 | 193.88 |
| 2 | 646 | 0 | 25 | 25 | 0 | 9 | 249.53 |
| 3 | 612 | 0 | 25 | 25 | 0 | 0 | 191.30 |
| 4 | 612 | 0 | 25 | 25 | 0 | 0 | 271.43 |
| 5 | 612 | 0 | 25 | 25 | 0 | 0 | 217.27 |
| 6 | 612 | 0 | 1 | 25 | 0 | 0 | 172.88 |
| 7 | 486 | 0 | 0 | 25 | 0 | 0 | 243.10 |
| 8 | 486 | 0 | 0 | 25 | 0 | 0 | 167.03 |
| 9 | 486 | 0 | 0 | 25 | 0 | 0 | 175.59 |
| 10 | 486 | 0 | 0 | 25 | 0 | 0 | 175.83 |
| 11 | 486 | 0 | 0 | 25 | 0 | 0 | 171.45 |
| 12 | 486 | 0 | 0 | 25 | 0 | 0 | 166.87 |
| 13 | 486 | 0 | 0 | 25 | 0 | 0 | 212.27 |
| 14 | 486 | 0 | 0 | 25 | 0 | 0 | 166.89 |
| 15 | 486 | 0 | 0 | 25 | 0 | 0 | 226.70 |
| 16 | 486 | 0 | 0 | 25 | 0 | 0 | 168.91 |
| 17 | 486 | 0 | 0 | 25 | 0 | 0 | 165.22 |
| 18 | 486 | 0 | 0 | 25 | 0 | 0 | 167.29 |
| 19 | 486 | 0 | 0 | 25 | 0 | 0 | 165.32 |
| 20 | 486 | 0 | 0 | 11 | 0 | 0 | 160.21 |

## 부록 A. 응답 시간과 조건
- 측정 순서는 매 회차 경로를 한 칸씩 바꿨다. 각 경로에서 제목 8종, 같은 제목 8회, 같은 상세 8회로 24회다. 반복 조회는 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’과 제2212749호다. 원격 서버의 저장 결과를 강제로 비우지 않았으므로 서로 다른 제목도 완전한 최초 조회라고 가정하지 않았다.
- 국회는 `ALLBILLV2`의 `ERACO=제22대`, `BILL_NM`과 `BILLINFODETAIL`을 썼다. 1.1.14은 Full 프로필의 `assembly_bill`에 `age=22, bill_type="all"`, `bill_detail`에는 `fields=["detail","lifecycle"]`를 썼다. 통합 MCP는 `bill_search_extended` 및 `bill_detail`, BillLens는 `bills_filter`와 `bills_get`을 썼다. BillLens 필터에는 별도의 대수 인자를 넣지 않았다.
- 제목 검색은 첫 쪽 5개 기준이며 성공은 번호·날짜 5쌍을 읽을 수 있는 응답이다. 상세는 번호, 대안반영폐기, 제안일 2025-09-05, 처리일 2025-12-30이 있는지 확인했다. 경로별 부가 정보량, 네트워크와 저장 상태가 다르다. 8회 표본으로 버전 간 개선 폭, 장기 가동률이나 전체 정확도를 추정할 수 없다.

| 22대 검색어 | 국회 | 1.1.14 원격 | 공공데이터 통합 | BillLens |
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
| 1.1.14 원격 Full | 서로 다른 제목 | 974.26, 346.56, 275.05, 239.67, 226.87, 573.22, 228.28, 354.80 |
| 1.1.14 원격 Full | 같은 제목 | 54.34, 46.56, 47.41, 46.29, 48.44, 46.78, 46.84, 44.21 |
| 1.1.14 원격 Full | 같은 상세 | 45.14, 45.72, 46.66, 46.68, 46.51, 45.83, 63.24, 46.69 |
| 열린국회정보 직접 | 서로 다른 제목 | 282.43, 165.30, 244.08, 129.05, 118.20, 167.23, 147.02, 187.00 |
| 열린국회정보 직접 | 같은 제목 | 167.37, 127.88, 204.26, 157.52, 264.78, 245.83, 129.00, 236.18 |
| 열린국회정보 직접 | 같은 상세 | 78.99, 268.09, 170.42, 248.04, 103.68, 93.94, 161.76, 231.99 |
| 공공데이터 통합 | 서로 다른 제목 | 2272.58, 1787.20, 1070.42, 928.42, 998.37, 956.46, 1779.89, 1082.18 |
| 공공데이터 통합 | 같은 제목 | 954.64, 956.11, 1212.09, 925.02, 943.76, 967.11, 966.07, 993.44 |
| 공공데이터 통합 | 같은 상세 | 701.63, 754.98, 627.61, 639.66, 625.36, 694.71, 644.96, 620.13 |
| BillLens | 서로 다른 제목 | 2643.30, 1510.42, 1913.04, 1231.25, 997.54, 1453.16, 1395.23, 1467.26 |
| BillLens | 같은 제목 | 1011.67, 1027.16, 1053.72, 1014.91, 1410.61, 1065.22, 1061.21, 1075.30 |
| BillLens | 같은 상세 | 1319.39, 1767.29, 1342.05, 1334.65, 1335.11, 1719.44, 1394.34, 1317.03 |
| 1.1.14 로컬 | 서로 다른 제목 | 243.19, 230.62, 229.92, 233.25, 201.50, 286.59, 140.97, 121.28 |
| 1.1.14 로컬 | 같은 제목 | 1.39, 1.18, 0.57, 1.42, 1.52, 1.99, 1.07, 0.60 |
| 1.1.14 로컬 | 같은 상세 | 1.06, 1.58, 0.93, 1.17, 1.03, 0.65, 0.96, 1.54 |

## 부록 B. 인공지능기본법 42건

제목 검색을 경로별로 15건씩 세 쪽 받았다. 세 경로의 의안번호 집합은 모두 일치했다. 제안일 기준은 종전 국민참여입법센터 대조표를 재사용했다. 서로 다른 날짜가 나온 제2213849호는 이번에 열린국회정보 상세로 확인했다. 각 번호는 국민참여입법센터로 연결된다.

| 의안 | 기준 제안일 | 1.1.14 | 공공데이터 통합 | BillLens |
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

2025년 11월 18~20일 일반 위원회 검색에서 얻은 회의록 ID로 열린국회정보 `VCONFDETAIL`을 개별 호출했다. 소위원회명이 있는 24행이 1.1.14 소위원회 검색과 Korean Bill & Debate 로컬 분류에 모두 포함됐다. 양쪽에 아예 수록되지 않은 회의의 존재 여부까지 판정하지는 않았다.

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
