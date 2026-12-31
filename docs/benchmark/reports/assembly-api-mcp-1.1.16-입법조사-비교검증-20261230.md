# 국회 API 비교 검증  |  assembly-api-mcp 1.1.16
대한민국 국회 · 2026년 12월 30일 · 입법 조사와 원문 인용 관점

**1.1.16의 연구자료 이어받기는 정상 경로에서 누락 없이 작동했다. 가장 먼저 고칠 부분은 정식명으로 다시 찾을 때 국회 대수와 의안 범위가 바뀌는 안내문이다.**

[변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/docs/CHANGELOG.md#L10-L28) · [npm 배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.16) · [원격 버전](https://assembly-api-mcp.fly.dev/health) · [열린국회정보](https://open.assembly.go.kr/)

npm의 소스 커밋과 배포 파일 무결성 값을 확인했다. 원격 초기화와 상태 응답 모두 1.1.16이었다. 수치는 공개 원격 Full 서비스의 관찰값이다. 법안 심사 결과와 공포·시행 여부는 나눠 보았다.

## 1. AI기본법 제정 경위를 찾는 방법

[2024년 11월 26일 과방위 1쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52360#page=1)에 원안 19건과 제20항 위원회 대안이 있다. [5쪽 심사보고](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52360#page=5)에서 19건을 통합 조정한 사실을 확인했다. 이를 기준으로 같은 22대의 제목 검색 결과에서 의안번호를 대조했다.

| 입력 및 범위 | 반환 | 원안 19건 중 발견 | 제정 대안 2206772 |
|---|---:|---:|---|
| AI기본법, 전체 유형 | 0건과 정식명 후보 1개 | 0 | 후보만 제시 |
| 정식명, 기본 유형 | 40건 | 0 | 제외 |
| 정식명, 전체 유형 | 42건 | 0 | 포함 |
| 인공지능 기본법, 전체 유형 | 1건 | 1 | 제외 |
| 인공지능, 전체 유형 | 100건 | 19 | 포함 |

정식명은 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’이다. 처음 발의된 명칭들이 다르므로 정식명 검색의 0/19는 제목 일치 방식의 한계다. ‘인공지능’ 100건은 다른 의안도 포함한다. 19건은 과방위 안건 순번과 번호로 골라야 하며 단어 일치만으로 대안 관계를 추정하면 안 된다.

- 1.1.16·공공데이터 통합 확장 검색·BillLens 모두 넓은 검색의 의안번호 100개가 같고 [국회 제목 검색](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&ERACO=제22대&BILL_NM=인공지능&pIndex=1&pSize=5)의 총수와 맞았다. 정식명 42건은 1.1.16의 원자료 조회로 받은 ALLBILLV2 두 쪽과 대조했고, 국회 직접 응답 첫 5건과 아래 상세 8건을 별도로 확인했다.
- 통합과 1.1.16의 제안일은 넓은 검색에서 100건 모두 일치했다. BillLens는 99건이 맞았다. [제2213849호 국회 자료](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_P2N5L1M0U3U1S1U1S2S2Q4Z5Z3X4Y1)는 2025년 10월 31일, BillLens 목록은 11월 1일이었다. 정식명 42건에서도 차이는 같은 1건이다.
- 통합·BillLens의 제목 검색에서는 ‘AI기본법’, ‘김영란법’, ‘데이터3법’ 모두 0건이었다. 1.1.16은 세 표현에서 정식명 후보를 제시했다. [Korean Bill & Debate의 별칭 처리](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/search/measure_aliases.py#L96-L153)를 로컬에서 실행하자 ‘AI기본법’은 원안 제2203072호와 제정 대안 제2206772호를 바로 제시했다. ‘AI기본법 일부개정’은 이 두 번호로 고정하지 않았다. 이 함수는 대표 사례를 찾는 출발점이며 원안 전체 목록을 주지 않는다.
- **권장 기능**은 별칭에 ‘제정 경위’와 ‘후속 개정안’ 경로를 함께 제공하는 것이다. [원안 제2203072호](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&BILL_ID=PRC_D2C4A0B8I2J1H1I0G2F5F0N5O8M7N4)는 대안반영폐기이고 표결값은 비어 있지만 1.1.16이 의원별 표결을 안내했다. 실제 표결은 [제정 대안](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_R2V4H1W1T2K5M1O6E4Q9T0V7Q9S0U0)에 연결해야 한다. 각 원안의 모든 조항이 채택됐다는 의미는 아니다.

### 제정 대안에 통합된 원안 대조표

| 순번 | 의안번호 | 원안명 | 처리 결과 |
|---:|---|---|---|
| 1 | [2200053](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_F2E4A0X5W3F0E0K9B0A7X3G9F2E2K3) | 인공지능 산업 육성 및 신뢰 확보에 관한 법률안 | 대안반영폐기 |
| 2 | [2200543](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_A2N4R0A6V1M7I1F4B3C7R3D3I3R3H8) | 인공지능 발전과 신뢰 기반 조성 등에 관한 법률안 | 대안반영폐기 |
| 3 | [2200673](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_E2D4Z0A6Y1X8V1E4C0D9C0B4K2L4K6) | 인공지능산업 육성 및 신뢰 확보에 관한 법률안 | 대안반영폐기 |
| 4 | [2200675](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_V2D4D0C6A1B2Z1A4I3I7H1F6G2E2F6) | 인공지능산업 육성 및 신뢰 확보에 관한 법률안 | 대안반영폐기 |
| 5 | [2201158](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_Z2Z4H0H6G1E2F1D8E1Z8A4Z4X2X9W8) | 인공지능기술 기본법안 | 대안반영폐기 |
| 6 | [2201399](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_R2Q4Y0X6W2U6V1R3Q5O4N0V0W8U8T2) | 인공지능 개발 및 이용 등에 관한 법률안 | 대안반영폐기 |
| 7 | [2203072](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_D2C4A0B8I2J1H1I0G2F5F0N5O8M7N4) | 인공지능 기본법안 | 대안반영폐기 |
| 8 | [2203235](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_H2I4G0G8F1F9N1N3M1K9L0J6K0G6G7) | 인공지능책임법안 | 대안반영폐기 |
| 9 | [2203297](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_E2E4A0Z8Z2X3Y1W0X5F9F5E3E4C6B9) | 인공지능 발전 진흥과 사회적 책임에 관한 법률안 | 대안반영폐기 |
| 10 | [2203960](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_J2H4H0F9O0O9M1N6L0M1K5G0H9F1G0) | 인공지능의 발전과 안전성 확보 등에 관한 법률안 | 대안반영폐기 |
| 11 | [2204250](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_V2S4A0Q9M2B3Y1G9F0N0K3R9O5M1T0) | 인공지능산업 진흥 및 신뢰 확보 등에 관한 특별법안 | 대안반영폐기 |
| 12 | [2205013](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_Q2Y4X1V0U0Q9R2P1O4N7V5W9V2T6S4) | 인공지능산업 육성 및 신뢰 기반 조성 등에 관한 법률안 | 대안반영폐기 |
| 13 | [2205189](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_R2Q4Y1X0D0C7K1J1I2I4H0E0C3B9Z4) | 인공지능 발전 및 신뢰성 보장을 위한 법률안 | 대안반영폐기 |
| 14 | [2205457](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_J2K4I1J1H0I5P1Q1P4N1N4L2M8I9I2) | 인공지능산업 진흥 및 인공지능 이용 등에 관한 법률안 | 대안반영폐기 |
| 15 | [2205458](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_H2I4G1E1F0D7E1Z5A0Z2Z3X3W4W3E8) | 인공지능산업 진흥에 관한 법률안 | 대안반영폐기 |
| 16 | [2205569](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_G2G4F1N1N1M1M1K8L5K4F1G2E7F0D8) | 인공지능 산업 육성 및 신뢰 기반 조성 등에 관한 법률안 | 대안반영폐기 |
| 17 | [2205639](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_N2L4M1K1L1J3R1S7Q1R0P1P8O8W3W2) | 인공지능의 안전 및 신뢰 기반 조성에 관한 법률안 | 대안반영폐기 |
| 18 | [2205643](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_J2F4F1E1E1D3D1C7J0K8J3J9H3I4H4) | 인공지능 진흥에 관한 법률안 | 대안반영폐기 |
| 19 | [2205648](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_H2H4P1Q1O0N7N1L1M4U2V1T9T7S8Q8) | 인공지능산업 육성 및 발전 등에 관한 법률안 | 대안반영폐기 |

## 2. 우선 수정할 세 가지와 통과 기준

### ① 원래 검색 범위를 보존한 재조회

[검색 안내 생성부](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/lite/bill-search.ts#L218-L225)가 첫 후보의 제목만 예시에 넣는다. 다음 세 줄은 최초 요청, 안내문 예시, 권장 재조회 순서다.

~~~json
{"bill_name":"김영란법","age":21,"bill_type":"all"}
{"bill_name":"부정청탁 및 금품등 수수의 금지에 관한 법률"}
{"bill_name":"부정청탁 및 금품등 수수의 금지에 관한 법률","age":21,"bill_type":"all"}
~~~

최초 응답은 0건과 후보 34건이다. 예시를 따르면 22대 22건으로 바뀌고, 조건을 유지하면 21대 34건이 나온다. 국회 ALLBILLV2의 대수별 총수와 대조했다. AI기본법도 전체 유형에서 후보 42건을 보고 예시를 따르면 40건으로 바뀌어 위원장 대안 2206772·2215126이 빠진다.

**통과 기준**은 각 후보에 재조회 입력을 함께 주고 대수·유형·상태·위원회 등 호환 조건은 보존하며 쪽만 첫 쪽으로 되돌리는 것이다. 21대 요청에서 22대 번호가 섞이지 않아야 한다.

### ② 연구자료의 이어받기 위치를 검색 조건에 묶기

[연구자료 처리부](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/full/research-data.ts#L76-L110)를 확인했다. 아래는 사용자가 검색어를 바꾸면서 직전 위치를 재사용한 경우다. 정상적으로 다음 요청을 그대로 전달한 시험과 구분한다.

~~~json
{"keyword":"경제","page_size":100}
{"keyword":"인공지능","page_size":100,"cursor":"library:6/6,research:36/126,budget:36/486,publications:4/4,future:34/34"}
{"keyword":"인공지능","page_size":100}
~~~

둘째 요청은 이전 총수 656을 유지한 채 0행과 OK를 반환했다. 반환된 다음 요청도 입력과 같았고 한 차례 더 실행해도 전진하지 않았다. 셋째 요청은 45행이었다. 자동 수집기는 검색 조건이 달라지면 위치를 지우고, 위치가 그대로면 중단해야 한다. 서버도 검색어·기관이 달라질 때 이전 위치를 거절하고, 일시 장애로 재시도가 필요한 경우를 별도 표시하는 것이 좋다.

### ③ 정식명 후보의 숫자에 집계 범위 표시

[법률명 후보 계산](https://github.com/hollobit/assembly-api-mcp/blob/cae687bcee71fe0e080d0b6a15ae6d032a4667ed/src/tools/lite/bill-suggest.ts#L67-L79)은 앞 100행 안에서 법률명이 맞는 행을 센다. 22대 전체 유형에서 ‘데이터3법’을 대조했다.

| 법률 | 후보 숫자 | 국회 제목 검색 총수 | 1.1.16 전체 쪽 고유 번호 |
|---|---:|---:|---:|
| 개인정보 보호법 | 100 | 105 | 105 |
| 정보통신망 이용촉진 및 정보보호 등에 관한 법률 | 100 | 209 | 209 |
| 신용정보의 이용 및 보호에 관한 법률 | 14 | 14 | 14 |

328건의 제목과 번호를 확인했다. 이 숫자는 해당 법률명으로 검색되는 의안 수이며 특정 시기 데이터3법 개정에 직접 참여한 의안 수로 해석하면 안 된다. 민법의 경우 후보 56건과 부분 문자열 검색 60건의 차이는 ‘난민법’ 4건이다. 국회 총수를 무조건 복사하는 방법도 정확하지 않다. **확인한 행 수와 추가 자료 유무를 함께 표시하고** 표본이 꽉 찼을 때 ‘최소 100건 확인’으로 안내하는 편이 좋다.

### 별칭 시험 13개

22대, 전체 유형, 쪽당 5건. 모두 직접 일치 0건이고 다음 후보를 제시했다. 괄호 안은 응답의 후보 숫자다. 41개 전체에 대한 정답률은 아니다.

| 표현 | 제시된 법률명과 후보 수 | 소요 ms |
|---|---|---:|
| 단통법 | 이동통신단말장치 유통구조 개선에 관한 법률 (1) | 662.9 |
| 민식이법 | 도로교통법 (100) · 특정범죄 가중처벌 등에 관한 법률 (16) | 601.1 |
| 데이터3법 | 개인정보 보호법 (100) · 정보통신망 이용촉진 및 정보보호 등에 관한 법률 (100) · 신용정보의 이용 및 보호에 관한 법률 (14) | 621 |
| 김영란법 | 부정청탁 및 금품등 수수의 금지에 관한 법률 (22) | 396.5 |
| 노란봉투법 | 노동조합 및 노동관계조정법 (52) | 447.7 |
| AI기본법 | 인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 (42) | 567.3 |
| 망법 | 정보통신망 이용촉진 및 정보보호 등에 관한 법률 (100) | 237.3 |
| 구하라법 | 민법 (56) | 554.8 |
| 근기법 | 근로기준법 (100) | 634.5 |
| 임대차3법 | 주택임대차보호법 (43) · 부동산 거래신고 등에 관한 법률 (33) | 792.4 |
| 방송3법 | 방송법 (73) · 방송문화진흥회법 (23) · 한국교육방송공사법 (26) | 543.6 |
| 아청법 | 아동·청소년의 성보호에 관한 법률 (73) | 538.4 |
| 윤창호법 | 도로교통법 (100) · 특정범죄 가중처벌 등에 관한 법률 (16) | 197.8 |

**폐지 법률도 별도로 안내할 필요가 있다.** ‘단통법’은 [제2200097호 폐지안](https://likms.assembly.go.kr/bill/billDetail.do?billId=PRC_G2E4S0T5R3Q1P1X0Y3W5V0U5B0A2B5)을 찾을 수 있다. [법률 제20675호](https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=268541)는 2025년 1월 21일 공포, 7월 22일 시행됐다. 폐지 전 위반행위는 부칙 제2조의 경과조치, 이관 사항은 [전기통신사업법 개정문](https://www.law.go.kr/LSW/lsInfoP.do?lsiSeq=268545&viewCls=lsRvsDocInfoR)을 함께 확인해야 한다. 의안이 검색된다는 사실만으로 현행 규제 여부를 판단할 수 없다.

## 3. 연구자료 완전성과 처리 비용

‘경제’는 100건 설정 8회와 25건 설정 20회에서 기관별 내용과 순서가 모두 같았다. 요청 횟수는 60% 줄었다. 순서대로 먼저 실행한 100건 설정은 합계 2.221초, 뒤에 실행한 25건 설정은 1.019초였다. 캐시를 비우지 않았으므로 속도 우열이나 버전 개선 폭으로 일반화할 수 없다. ‘인공지능’은 100건 설정 1회 209.8ms, 25건 설정 2회 570.8ms로 모두 45행이었다.

이전 1.1.14의 338행 수집은 과거 시험 기록이다. 1.1.15의 14회는 변경 기록의 설명으로 두 구버전을 이번에 재측정하지 않았다. 1.1.16은 매번 다음 입력을 그대로 전달했다. 기관별 시작 위치가 이전까지 받은 행 수와 일치했고 매 쪽의 총수도 유지됐다.

| 호출 | 국회도서관 | 입법조사처 | 예산정책처 | 국회사무처 | 미래연구원 | ms |
|---:|---:|---:|---:|---:|---:|---:|
| 1 | 6 | 36 | 36 | 4 | 34 | 435.9 |
| 2 | 0 | 48 | 48 | 0 | 0 | 441.8 |
| 3 | 0 | 42 | 51 | 0 | 0 | 233.5 |
| 4 | 0 | 0 | 76 | 0 | 0 | 322.5 |
| 5 | 0 | 0 | 76 | 0 | 0 | 316.2 |
| 6 | 0 | 0 | 76 | 0 | 0 | 66.6 |
| 7 | 0 | 0 | 78 | 0 | 0 | 350.2 |
| 8 | 0 | 0 | 45 | 0 | 0 | 54.5 |
| 합계 | 6 | 126 | 486 | 4 | 34 | 2221.2 |

열린국회정보에 MTR_TTL을 넣어 ALLNANETPBLM·ALLNARSPBLM·ALLNABOPBLM·ALLNASPBLM·ALLNAFIPBLM의 총수를 각각 대조했다. ‘경제’ 656행에는 링크가 655개다. [입법조사처 원자료](https://open.assembly.go.kr/portal/openapi/ALLNARSPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=한국경제%20활성화와%20구조조정을%20위한%20정책방향과%20과제)에 2014년 2월 5일 같은 제목과 링크가 두 행으로 들어 있다. 수집 누락 검사는 행 수로 하고, 서지 목록에는 링크 기준 중복을 별도 표시하는 것이 좋다.

## 4. 서비스별 사용처와 성능

같은 기기에서 의안 8건의 조회 경로 순서를 번갈아 바꿔 순차 호출한 뒤 제2215126호를 추가 5회 조회했다. 초기 연결은 제외했다. 52회 모두 첫 시도에 요청 번호를 반환했다. 표는 응답 중앙값이며 원문 전체 분석이나 모델의 답변 작성 시간은 포함하지 않는다.

| 경로 | 다른 의안 8건 ms | 반복 5회 ms | 장점과 한계 |
|---|---:|---:|---|
| [열린국회정보](https://open.assembly.go.kr/) | 121.70 | 83.8 | 원자료 대조에 적합. 회의별 묶기와 조건 검사는 직접 해야 한다. |
| [1.1.16](https://github.com/hollobit/assembly-api-mcp) | 209.45 | 45.3 | 심사·표결·회의 연결과 별칭 후보가 유용하다. 재검색에 범위 보존이 필요하다. |
| [공공데이터 통합](https://github.com/hjsh200219/korea-public-data-mcp) | 661.25 | 606.5 | 법령·판례 병행에 유용하다. 과방위 한 회의의 안건 54행을 회의 54건으로 세지 않도록 주의해야 한다. |
| [BillLens](https://github.com/yongkyu4803/NA-bills-mcp) | 2072.70 | 1077.9 | 쉬운 요약과 주제 탐색에 유리하다. 제안일은 공식 자료로 재확인한다. |
| [Korean Bill & Debate](https://github.com/epoko77-ai/korean-bill-debate-mcp) | 미측정 | 미측정 | 대표 의안과 발언 원문을 찾는 데 유용하다. 공개 원격 접속은 인증 전 HTTP 401이었다. |

순서대로 BILLINFODETAIL, bill_detail의 detail·lifecycle, assembly의 bill_detail, bills_get을 이용했다. 의안 ID 또는 번호를 미리 제공했다. 응답량과 캐시 상태가 달라 서비스의 장기 성능을 의미하지 않는다.

### 표결과 회의록

열린국회정보의 본회의 표결 자료와 1.1.16의 투표·찬성·반대·기권이 세 건 모두 일치했다.

| 의안번호 | 표결일 | 결과 | 투표 | 찬성 | 반대 | 기권 |
|---|---|---|---:|---:|---:|---:|
| 2206772 | 2024-12-26 | 원안가결 | 264 | 260 | 1 | 3 |
| 2215126 | 2025-12-30 | 원안가결 | 225 | 221 | 0 | 4 |
| 2218002 | 2026-10-01 | 수정가결 | 228 | 210 | 6 | 12 |

농해수위 소위원회를 2021년 11월 2일부터 2024년 말까지 먼저 검색한 뒤 2025년 11월 30일까지 늘리자 앞 52건에 다음 기간 21건이 더해져 중복 없이 73건이었다. 과거 종료일 변경 누락은 재현되지 않았다.

[Korean Bill & Debate 공개 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)에 보관한 국회 PDF 24개를 넣어 문서마다 3회 처리했다. 1,697쪽에서 발언 구간 16,683개가 나왔다. 문서별 중앙값 범위는 126.6~2,950.7ms, 그 중앙값은 308.95ms였다. 다운로드와 원격 검색 시간은 제외했다. 이는 전체 회의의 구간 수이고 안건 나열도 포함한다. 제2212749호의 번호가 잡힌 세 구간 중 한 곳은 안건 나열이고 [20쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)과 [25쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=25)은 문답이었다. [위원회 회의록 14쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873#page=14)에서 원안 9건 통합 경위를 확인할 수 있다. 대안 제2215126호의 표결 225표를 제2212749호에 옮기면 안 된다.

인증 후 Korean Bill & Debate의 원격 속도·검색률, 장기 가동률은 미확인이다. 공개 자료 조회와 로컬 분석만 수행했고 실제 프로젝트나 운영 설정은 변경하지 않았다.

## 부록 · 측정값과 원문

### 상세 조회별 소요 시간 (ms)

| 의안번호 | 국회 직접 | 1.1.16 | 통합 | BillLens |
|---|---:|---:|---:|---:|
| 2206772 | 167.1 | 155.8 | 1760.1 | 3114.4 |
| 2212749 | 185.5 | 733.4 | 1441.8 | 2993.8 |
| 2215126 | 80 | 405.6 | 628.8 | 1923.3 |
| 2213849 | 78.3 | 204.3 | 693.7 | 2446.9 |
| 2224068 | 79.9 | 196.3 | 614.3 | 1661.7 |
| 2210616 | 232.3 | 185.9 | 615.3 | 2105 |
| 2216221 | 117 | 262.9 | 612.2 | 1656.7 |
| 2208339 | 126.4 | 214.6 | 790.1 | 2040.4 |
| 2215126 반복 1 | 96.6 | 44.4 | 604.4 | 1083.9 |
| 2215126 반복 2 | 94.2 | 45.3 | 606.5 | 1061.2 |
| 2215126 반복 3 | 79.3 | 47.4 | 626.1 | 1080.6 |
| 2215126 반복 4 | 81.6 | 57.3 | 601.9 | 1077.9 |
| 2215126 반복 5 | 83.8 | 44.8 | 611.6 | 1056.4 |

### 2025년 11월 18~20일 국회 원문 대조표

쪽과 발언 구간은 회의 전체 기준이다. 회의록 ID를 누르면 국회 PDF가 열린다.

| 회의록 ID | 11월 | 소위원회 | 쪽 | 발언 구간 | 로컬 3회 (ms) | 중앙값 |
|---|---:|---|---:|---:|---|---:|
| [N053709](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55796) | 18일 | 예산결산특별위원회 예산안등조정소위원회 | 104 | 1444 | 341.2, 321.7, 320.6 | 321.7 |
| [N053726](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55814) | 18일 | 외교통일위원회 예산·결산·기금심사소위원회 | 40 | 350 | 187.7, 188.1, 187.7 | 187.7 |
| [N053744](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55824) | 18일 | 기후에너지환경노동위원회 고용노동법안심사소위원회 | 79 | 772 | 303.9, 299.7, 299.4 | 299.7 |
| [N053748](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55827) | 18일 | 문화체육관광위원회 체육관광법안심사소위원회 | 26 | 348 | 177.0, 171.7, 170.1 | 171.7 |
| [N053751](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55829) | 18일 | 산업통상자원중소벤처기업위원회 중소벤처기업소위원회 | 61 | 658 | 320.0, 322.3, 316.4 | 320.0 |
| [N053752](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55837) | 18일 | 국토교통위원회 예산결산기금심사소위원회 | 5 | 42 | 126.9, 126.6, 126.3 | 126.6 |
| [N053754](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 18일 | 과학기술정보방송통신위원회 정보통신방송법안심사소위원회 | 61 | 412 | 317.2, 324.3, 313.3 | 317.2 |
| [N053755](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55850) | 18일 | 기획재정위원회 조세소위원회 | 147 | 1344 | 1053.1, 1058.1, 1063.2 | 1058.1 |
| [N053756](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55851) | 18일 | 보건복지위원회 법안심사제1소위원회 | 120 | 1155 | 357.1, 354.0, 351.6 | 354.0 |
| [N053758](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55853) | 18일 | 행정안전위원회 예산·결산기금심사소위원회 | 7 | 60 | 130.5, 129.4, 128.7 | 129.4 |
| [N053762](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55840) | 18일 | 행정안전위원회 법안심사제2소위원회 | 81 | 609 | 350.5, 350.2, 350.6 | 350.5 |
| [N053710](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55797) | 19일 | 예산결산특별위원회 예산안등조정소위원회 | 120 | 1710 | 352.0, 361.4, 346.1 | 352.0 |
| [N053753](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55838) | 19일 | 법제사법위원회 법안심사제1소위원회 | 38 | 430 | 192.0, 193.6, 188.2 | 192.0 |
| [N053757](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55852) | 19일 | 보건복지위원회 법안심사제2소위원회 | 69 | 449 | 263.5, 265.9, 266.0 | 265.9 |
| [N053761](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55856) | 19일 | 과학기술정보방송통신위원회 정보통신방송법안심사소위원회 | 37 | 257 | 212.2, 210.8, 212.0 | 212.0 |
| [N053764](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55858) | 19일 | 기획재정위원회 경제재정소위원회 | 39 | 376 | 225.0, 216.9, 220.3 | 220.3 |
| [N053765](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55841) | 19일 | 산업통상자원중소벤처기업위원회 산업통상자원지식재산소위원회 | 91 | 828 | 468.2, 470.9, 459.2 | 468.2 |
| [N053745](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55825) | 20일 | 기후에너지환경노동위원회 환경법안심사소위원회 | 71 | 566 | 369.3, 366.9, 371.8 | 369.3 |
| [N053760](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55855) | 20일 | 문화체육관광위원회 문화예술법안심사소위원회 | 27 | 210 | 179.6, 174.6, 171.6 | 174.6 |
| [N053763](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55857) | 20일 | 예산결산특별위원회 예산안등조정소위원회 | 99 | 1512 | 300.7, 303.9, 299.9 | 300.7 |
| [N053766](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55842) | 20일 | 산업통상자원중소벤처기업위원회 중소벤처기업소위원회 | 64 | 634 | 334.1, 340.5, 338.7 | 338.7 |
| [N053767](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55843) | 20일 | 법제사법위원회 법안심사제1소위원회 | 33 | 148 | 182.8, 182.7, 179.6 | 182.7 |
| [N053773](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55844) | 20일 | 기획재정위원회 조세소위원회 | 190 | 1655 | 2950.7, 2950.1, 2967.8 | 2950.7 |
| [N053774](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55864) | 20일 | 행정안전위원회 법안심사제1소위원회 | 88 | 714 | 390.6, 387.3, 396.1 | 390.6 |
