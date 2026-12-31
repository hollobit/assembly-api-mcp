# assembly-api-mcp 1.1.17 기술 검토와 국회 API 비교

2026년 12월 30일 · 한국 시각 · 공개 배포본과 공개 국회 데이터 · 읽기 전용 검토

**의안·회의 추적에는 1.1.17을 권한다.** 직전 개발 검토의 세 가지 오류는 원래 입력으로 다시 발생하지 않았다. 한 번에 여러 기관의 자료를 받는 자동화라면 **중간 실패 뒤 재시도할 때 해당 기관 자료를 처음부터 다시 받고, 같은 기간의 회의 목록은 수집 시각이 바뀌면 처음부터 다시 받는 방식**을 권한다.

- 국회 직접 조회와 비교한 8개 법률명 모두 총건수와 첫 5건의 번호·제안일 조합이 일치했다. 다른 제목 검색은 국회 직접 조회가, 반복 검색과 반복 상세는 1.1.17 원격이 가장 빨랐다.
- 연구자료 ‘경제’ 656행, 2024년 위원회 607건, 2025년 소위원회 310건을 모두 이어 받았다. 연구자료의 고유 링크는 655개다. 실제 회의 목록에서 쪽 간 중복은 없었다.
- **실서버에서 관찰**한 사항은 제2203072호의 일부 상세 응답이 주는 표결 안내, 검색 기관을 늘렸을 때 이전 위치가 적용되는 동작이다. **로컬 모의시험에서만 재현**한 사항은 기관 장애 뒤 총수 검증이 사라지는 문제와 여러 쪽에 걸쳐 회의 목록이 갱신되는 문제다. 이 둘을 운영 서버의 발생 건수로 해석하면 안 된다.

## 1. 배포와 시험 범위

[변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/docs/CHANGELOG.md#L10-L34) · [npm 1.1.17 메타데이터](https://registry.npmjs.org/assembly-api-mcp/1.1.17) · [원격 상태](https://assembly-api-mcp.fly.dev/health)

| 검증 대상 | 확인 결과 |
|---|---|
| 공개 소스 | 조회 당시 GitHub HEAD와 npm `gitHead`가 모두 `aa45ecb6229e30fe1078c35e5f81f3800cf3764d` |
| npm 파일 | 레지스트리 무결성 값 일치. 위 소스에서 새로 빌드한 `dist` 파일 364개가 배포 파일과 경로·내용 모두 동일 |
| 원격 | 상태 조회와 Full 초기 연결 모두 1.1.17, 도구 11개. 로컬도 같은 버전·개수. 운영 서버 파일 자체의 동일성은 확인하지 않음 |
| 기본 시험 | 별도 임시 사본, Node.js 26.12.0. `npm ci --no-audit --ignore-scripts` 후 `npm run typecheck`, `npm run build`, `npm test` 통과. 60개 시험 파일 1,464건, 시험 실행 10.02초 |
| 추가 재시험 | 직전 지적 18건, 기간 12건, 이어받기 19건, 연구자료 크기 9건, 회의 분할 재생 2건으로 총 60건 통과. 새 경계 실험은 별도 |
| 추가 시험 조정 | 예전 별칭 검사는 예전 출력 구조를 기대해 처음에는 16/18이었다. 현재 후보의 `suggestions[].args`와 안내문을 검사하게 바꾸고, 예전 회의 모형에는 현재 캐시 구현을 연결했다. 시험용 코드만 조정했다. |

이전 버전의 속도 수치를 이번 시험과 합산하지 않았다. 저장소, 운영 설정, 배포 상태는 변경하지 않았다. 공개 소스 사본과 시험 자료를 임시 경로에 만들고 이 보고서를 작성했다.

## 2. 같은 입력으로 비교한 성능과 정확도

같은 Mac에서 호출을 한 번에 하나씩 실행했다. 한 항목을 측정할 때마다 서비스 순서를 한 칸씩 바꾸었다. 연결 초기화와 도구 목록 요청은 제외했다. 요청 직전부터 답을 받고 JSON 또는 텍스트를 읽을 때까지 측정했다. 시간 단위는 ms이며 아래 값은 **8회 중앙값**이다. 상세와 제목 반복은 각각 한 차례 준비 요청을 제외했다.

- 다른 제목 8개는 22대 전체 유형, 제목 일치, 첫 쪽 5건을 목표로 했다. BillLens는 키워드·개수·위치만 주어 검색 대상과 정렬이 다를 수 있다. 모든 경로에서 첫 5개 행이 파싱돼야 성공으로 셌다.
- 반복 제목은 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’, 반복 상세는 제2212749호다. 상세 응답에서 번호와 대안반영폐기, 제안일 2025-09-05, 처리일 2025-12-30 표기를 확인했다. 같은 의안을 각 서비스의 고유 ID 또는 번호로 조회했다.
- 총수 일치와 첫 5건 일치는 별도다. 후자는 순서를 무시한 번호·제안일 쌍의 집합을 대조했다. 표본 8개가 전체 의안의 정확도를 보장하지 않는다.

| 조회 경로 | 다른 제목 | 제목 반복 | 상세 반복 | 성공 | 총수 일치 | 첫 5건 일치 |
| --- | --- | --- | --- | --- | --- | --- |
| 1.1.17 원격 Full | 234.66 | 44.37 | 43.95 | 24/24 | 8/8 | 8/8 |
| 열린국회정보 직접 | 119.73 | 138.38 | 95.69 | 24/24 | 기준 | 기준 |
| 공공데이터 통합 | 910.67 | 897.98 | 656.98 | 24/24 | 7/8 | 8/8 |
| BillLens | 1,425.86 | 1,550.51 | 1,283.46 | 24/24 | 4/8 | 5/8 |
| Korean Bill & Debate 원격 | 미측정 | 미측정 | 미측정 | 인증 필요 | 미확인 | 미확인 |

로컬 1.1.17은 별도로 표본 모드에서 표준 입출력으로 시험했다. 24/24회 응답, 같은 순서로 158.68 / 0.73 / 0.95ms였다. 로컬 반복 수치는 프로세스 내부에 남은 결과를 읽는 시간을 포함한다. 키 없는 국회 직접 조회도 앞 5개 표본과 응답의 총수만 사용했다. 통신 경로, 반환 내용과 크기, 저장된 결과, 연결 유지 여부가 다르고 원격 저장 상태를 강제로 초기화하지 않았다. 서로 다른 제목도 모두 새로 수집한 요청이라고 볼 수 없다. 이 수치는 부하 한도·장기 가동률·버전 간 개선율을 뜻하지 않는다.

### 경로별 장단점과 권장 용도

- **[assembly-api-mcp](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/README.md)** · 의안 검색에서 처리 경과·표결·회의록·연구자료로 연결하기 쉽다. 반복 실행에서 지연이 짧고 다음 입력을 제공한다. 좁은 상세 응답의 안내와 자료 변경 중 이어받기는 아래 방어가 필요하다.
- **[열린국회정보](https://open.assembly.go.kr/)** · 원자료 필드와 다른 제목 조회에 유리하다. 키 없는 표본에는 제한이 있다. 회의별 묶음, 국회 대수별 조회, 자료 간 연결은 직접 처리해야 한다.
- **[한국 공공데이터 통합](https://github.com/hjsh200219/korea-public-data-mcp)** · 원격 6.0.0, 도구 20개. 법령·판례·공시까지 같이 조사하기 좋다. 첫 5건은 8개 모두 맞았지만 국회법 총수는 279건으로 기준보다 2건 적었다. 이 차이만으로 어떤 자료가 누락됐는지는 확정할 수 없다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp)** · 원격 1.0.0, 도구 7개. 쉬운 요약·주제 탐색이 장점이다. 같은 키워드의 총수 일치가 4/8이고 제안일 하루 차이를 확인했다. 인용 전 원자료 확인을 권한다.
- **[Korean Bill & Debate](https://github.com/epoko77-ai/korean-bill-debate-mcp)** · 대표 의안 연결, 발언자·원문 쪽 및 앞뒤 문답 확인에 유리하다. 원격 초기 요청은 인증 전 HTTP 401이었다. 로컬 결과는 직접 공급한 문서와 데이터에 한정되며 원격 속도와 검색 범위는 미확인이다.

### 제목별 검색 총수

법률명 링크는 국회 원자료를 연다. 국회 API는 이후 갱신될 수 있다.

| 22대 법률명 | 국회 | 1.1.17 | 통합 | BillLens |
| --- | --- | --- | --- | --- |
| [소득세법](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%86%8C%EB%93%9D%EC%84%B8%EB%B2%95) | 221 | 221 | 221 | 221 |
| [도로교통법](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EB%8F%84%EB%A1%9C%EA%B5%90%ED%86%B5%EB%B2%95) | 167 | 167 | 167 | 167 |
| [개인정보 보호법](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4+%EB%B3%B4%ED%98%B8%EB%B2%95) | 105 | 105 | 105 | 105 |
| [국회법](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EA%B5%AD%ED%9A%8C%EB%B2%95) | 281 | 281 | 279 | 279 |
| [근로기준법](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EA%B7%BC%EB%A1%9C%EA%B8%B0%EC%A4%80%EB%B2%95) | 184 | 184 | 184 | 183 |
| [건축법](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EA%B1%B4%EC%B6%95%EB%B2%95) | 67 | 67 | 67 | 66 |
| [국가공무원법](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EA%B5%AD%EA%B0%80%EA%B3%B5%EB%AC%B4%EC%9B%90%EB%B2%95) | 94 | 94 | 94 | 94 |
| [산업안전보건법](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%82%B0%EC%97%85%EC%95%88%EC%A0%84%EB%B3%B4%EA%B1%B4%EB%B2%95) | 155 | 155 | 155 | 154 |

### 42건의 의안 상세와 표결

제목 약칭 ‘AI기본법’은 직접 일치 0건이고 정식명 후보를 받았다. 정식명 기본 검색은 의원발의 40건이다. `bill_type="all"`은 위원장 대안 2건을 포함해 42건이다. 15건씩 3쪽을 받은 원격 세 서비스 모두 번호 집합은 42개로 같았다. 별도로 국회 `BILLINFODETAIL`을 번호에 해당하는 ID로 42번 직접 조회했다. 번호와 제안일은 1.1.17 및 통합 42/42, BillLens 41/42가 일치했다. [제2213849호](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_P2N5L1M0U3U1S1U1S2S2Q4Z5Z3X4Y1)는 국회 2025-10-31, BillLens 2025-11-01이다.

의원발의 전용 검색도 정식명과 위 8개 제목의 총수와 첫 5건을 국회 `nzmimeepazxkubdpn`과 대조해 9/9 일치했다. 본회의 표결은 아래 두 대안에 대해 국회 `ncocpgfiaoituanbr`와 네 항목을 직접 확인했다. 이 값을 대안에 반영돼 폐기된 원안에 옮겨 쓰면 안 된다.

| 국회 표결 원자료 | 표결일 | 투표 | 찬성 | 반대 | 기권 |
| --- | --- | --- | --- | --- | --- |
| [2206772](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=22&BILL_ID=PRC_R2V4H1W1T2K5M1O6E4Q9T0V7Q9S0U0) | 2024-12-26 | 264 | 260 | 1 | 3 |
| [2215126](https://open.assembly.go.kr/portal/openapi/ncocpgfiaoituanbr?Type=json&pIndex=1&pSize=5&AGE=22&BILL_ID=PRC_X2K5E1X1J2P1Y1Q7O0W8F1P9L8H5M2) | 2025-12-30 | 225 | 221 | 0 | 4 |

## 3. 지난 세 가지 오류의 재시험

### 3.1 검색어 변경과 정지한 수집 위치

**원래 문제 해결.** [위치 검증](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/full/research-cursor.ts#L61-L81)과 [연구자료 처리](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/full/research-data.ts#L137-L151)를 확인했다. 원격에서 ‘경제’의 첫 응답을 받은 뒤 `next_args`의 `keyword`만 ‘인공지능’으로 바꿨다. 예전에는 총수 656에 수신 0행으로 되풀이됐다. 현재는 `INVALID_PARAMETER`로 멈추며 다음 요청이 없다. 아래 위치는 이번 실행에서 받은 예시다. 재시험 시에는 첫 응답의 값을 사용한다.

**`research_data`**

```json
{"keyword":"경제","page_size":100}
```

**`research_data`**

```json
{"keyword":"인공지능","page_size":100,"cursor":"library:6/6,research:36/126,budget:36/486,publications:4/4,future:34/34;q=b8888264"}
```

검색어 확인 값이 빠진 이전 형식도 원격에서 거절했다. 새 검색으로 시작하면 ‘인공지능’은 40행과 5행, 두 응답의 총수는 모두 45였다. 기관이 정상적으로 답하는 로컬 시험에서는 첫 총수 26행이 0·19·25·27행으로 바뀌면 오류로 멈췄고 26행이면 마지막 1행을 반환했다. 단, 아래 5절처럼 응답 실패가 중간에 끼면 보호가 약해진다.

**`research_data`**

```json
{"keyword":"인공지능","cursor":"library:6/6,research:36/126,budget:36/486,publications:4/4,future:34/34","page_size":100}
```

**`research_data`**

```json
{"keyword":"인공지능","page_size":25}
```

### 3.2 별칭 재검색에서 국회 대수와 유형 유지

**원래 문제 해결.** [후보를 만드는 부분](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/lite/bill-search.ts#L212-L231)에서 `suggestions[].args`를 그대로 다시 보냈다. 정식명만 바꿔 제안하며 대수·유형과 지정한 위원회가 유지된다. 21대 ‘민식이법’의 첫 후보는 21대 전체 도로교통법 288건이다. 22대 의원발의로 바뀌지 않았다. 100개를 넘을 수 있는 후보는 `at_least=true`로 구분했다.

최초 후보 수는 해당 대수 전체에서 확인한 수다. 아래 마지막 두 행처럼 다른 필터가 있으면 실제 결과 수와 다를 수 있다. 마지막 열 링크는 위원회·유형 필터를 빼고 대수와 제목으로만 검색한 국회 원자료다.

| 검색 | 대수 | 정식명 | 후보 표시 | 조건 유지 결과 | 대조 |
| --- | --- | --- | --- | --- | --- |
| 민식이법 | 21 | 도로교통법 | 100 이상 | 288 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C21%EB%8C%80&BILL_NM=%EB%8F%84%EB%A1%9C%EA%B5%90%ED%86%B5%EB%B2%95) |
| 민식이법 | 21 | 특정범죄 가중처벌 등에 관한 법률 | 39 | 39 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C21%EB%8C%80&BILL_NM=%ED%8A%B9%EC%A0%95%EB%B2%94%EC%A3%84+%EA%B0%80%EC%A4%91%EC%B2%98%EB%B2%8C+%EB%93%B1%EC%97%90+%EA%B4%80%ED%95%9C+%EB%B2%95%EB%A5%A0) |
| 김영란법 | 21 | 부정청탁 및 금품등 수수의 금지에 관한 법률 | 34 | 34 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C21%EB%8C%80&BILL_NM=%EB%B6%80%EC%A0%95%EC%B2%AD%ED%83%81+%EB%B0%8F+%EA%B8%88%ED%92%88%EB%93%B1+%EC%88%98%EC%88%98%EC%9D%98+%EA%B8%88%EC%A7%80%EC%97%90+%EA%B4%80%ED%95%9C+%EB%B2%95%EB%A5%A0) |
| AI기본법 | 22 | 인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 | 42 | 42 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%9D%B8%EA%B3%B5%EC%A7%80%EB%8A%A5+%EB%B0%9C%EC%A0%84%EA%B3%BC+%EC%8B%A0%EB%A2%B0+%EA%B8%B0%EB%B0%98+%EC%A1%B0%EC%84%B1+%EB%93%B1%EC%97%90+%EA%B4%80%ED%95%9C+%EA%B8%B0%EB%B3%B8%EB%B2%95) |
| 데이터3법 | 22 | 개인정보 보호법 | 100 이상 | 105 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4+%EB%B3%B4%ED%98%B8%EB%B2%95) |
| 데이터3법 | 22 | 정보통신망 이용촉진 및 정보보호 등에 관한 법률 | 100 이상 | 209 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%A0%95%EB%B3%B4%ED%86%B5%EC%8B%A0%EB%A7%9D+%EC%9D%B4%EC%9A%A9%EC%B4%89%EC%A7%84+%EB%B0%8F+%EC%A0%95%EB%B3%B4%EB%B3%B4%ED%98%B8+%EB%93%B1%EC%97%90+%EA%B4%80%ED%95%9C+%EB%B2%95%EB%A5%A0) |
| 데이터3법 | 22 | 신용정보의 이용 및 보호에 관한 법률 | 14 | 14 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%8B%A0%EC%9A%A9%EC%A0%95%EB%B3%B4%EC%9D%98+%EC%9D%B4%EC%9A%A9+%EB%B0%8F+%EB%B3%B4%ED%98%B8%EC%97%90+%EA%B4%80%ED%95%9C+%EB%B2%95%EB%A5%A0) |
| 단통법 | 22 | 이동통신단말장치 유통구조 개선에 관한 법률 | 1 | 1 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%9D%B4%EB%8F%99%ED%86%B5%EC%8B%A0%EB%8B%A8%EB%A7%90%EC%9E%A5%EC%B9%98+%EC%9C%A0%ED%86%B5%EA%B5%AC%EC%A1%B0+%EA%B0%9C%EC%84%A0%EC%97%90+%EA%B4%80%ED%95%9C+%EB%B2%95%EB%A5%A0) |
| AI기본법·과방위 대안 | 22 | 인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 | 42 | 2 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%9D%B8%EA%B3%B5%EC%A7%80%EB%8A%A5+%EB%B0%9C%EC%A0%84%EA%B3%BC+%EC%8B%A0%EB%A2%B0+%EA%B8%B0%EB%B0%98+%EC%A1%B0%EC%84%B1+%EB%93%B1%EC%97%90+%EA%B4%80%ED%95%9C+%EA%B8%B0%EB%B3%B8%EB%B2%95) |
| AI기본법·법사위 | 22 | 인공지능 발전과 신뢰 기반 조성 등에 관한 기본법 | 42 | 0 | [국회](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80&BILL_NM=%EC%9D%B8%EA%B3%B5%EC%A7%80%EB%8A%A5+%EB%B0%9C%EC%A0%84%EA%B3%BC+%EC%8B%A0%EB%A2%B0+%EA%B8%B0%EB%B0%98+%EC%A1%B0%EC%84%B1+%EB%93%B1%EC%97%90+%EA%B4%80%ED%95%9C+%EA%B8%B0%EB%B3%B8%EB%B2%95) |

아래 입력을 순서대로 시험할 수 있다. 첫 번째 후보를 다시 보낼 때는 `suggestions[0].args`를 통째로 사용한다. 정식명에 다른 표현을 쓴 제정 원안은 별도로 찾아야 한다. `strict=true`이고 처리 조건을 지원하지 않는 조합 및 의안번호와 대수가 맞지 않는 입력은 각각 `INVALID_PARAMETER`였다.

**`assembly_bill`**

```json
{"age":21,"bill_type":"all","bill_name":"민식이법"}
```

**`assembly_bill`**

```json
{"bill_name":"도로교통법","age":21,"bill_type":"all"}
```

**`assembly_bill`**

```json
{"age":21,"bill_type":"all","bill_name":"김영란법"}
```

**`assembly_bill`**

```json
{"age":22,"bill_type":"all","bill_name":"AI기본법"}
```

**`assembly_bill`**

```json
{"age":22,"bill_type":"all","bill_name":"데이터3법"}
```

**`assembly_bill`**

```json
{"age":22,"bill_type":"all","bill_name":"단통법"}
```

**`assembly_bill`**

```json
{"age":22,"committee":"과학기술정보방송통신위원회","bill_type":"alternative","bill_name":"AI기본법","page_size":5}
```

**`assembly_bill`**

```json
{"age":22,"bill_type":"all","committee":"법제사법위원회","bill_name":"AI기본법","strict":true}
```

**`assembly_bill`**

```json
{"age":22,"bill_type":"all","status":"processed","bill_name":"AI기본법","strict":true}
```

**`bill_detail`**

```json
{"bill_id":"2212749","age":21,"fields":["detail"]}
```

### 3.3 인증키 없는 로컬 표본의 시작 위치

**원래 문제 해결.** [원자료를 자르는 처리](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/full/research-cursor.ts)를 인증키 없는 로컬 서버로 확인했다. `budget:2/486`과 `budget:2`는 첫 5행 중 3~5번째 3행과 같았다. 처음 2행을 다시 내지 않았다. 5행에 도달하면 표본에서 더 보여줄 행이 없고 `LIMITED`다. 이 응답으로 원자료 전체 수집을 마쳤다고 판단하면 안 된다.

**`research_data`**

```json
{"keyword":"경제","source":"budget","page_size":5}
```

**`research_data`**

```json
{"keyword":"경제","source":"budget","page_size":5,"cursor":"budget:2/486"}
```

## 4. 목록 끝까지 검증한 결과

### 연구자료

기관별 순서를 유지하고 제목·구분·작성일·링크 네 필드를 대조했다. `research_data` 100건 설정과 25건 설정이 전부 같았다. 기관별 API를 `query_assembly`로 40행씩 따로 받은 20회 결과와도 656행이 순서대로 맞았다. 이 대조는 같은 서버를 경유하므로 독립적인 전수 검증과 구분했다. 따로 국회 API에서 직접 각 기관의 총수와 첫 5개 이내 제목을 확인했다.

| 기관 | 국회 API | 원자료 행 | 고유 링크 | 100건 설정으로 받은 행 | 25건 설정으로 받은 행 |
| --- | --- | --- | --- | --- | --- |
| 국회도서관 | [ALLNANETPBLM](https://open.assembly.go.kr/portal/openapi/ALLNANETPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 6 | 6 | 6 | 6 |
| 국회입법조사처 | [ALLNARSPBLM](https://open.assembly.go.kr/portal/openapi/ALLNARSPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 126 | 125 | 126 | 126 |
| 국회예산정책처 | [ALLNABOPBLM](https://open.assembly.go.kr/portal/openapi/ALLNABOPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 486 | 486 | 486 | 486 |
| 국회사무처 | [ALLNASPBLM](https://open.assembly.go.kr/portal/openapi/ALLNASPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 4 | 4 | 4 | 4 |
| 국회미래연구원 | [ALLNAFIPBLM](https://open.assembly.go.kr/portal/openapi/ALLNAFIPBLM?Type=json&pIndex=1&pSize=5&MTR_TTL=%EA%B2%BD%EC%A0%9C) | 34 | 34 | 34 | 34 |

‘경제’는 100건 설정으로 8회 합계 2,426.33ms, 25건 설정으로 20회 합계 4,030.50ms였다. **호출 수는 60% 감소**했다. 응답 길이를 맞추느라 실제 반환 행 수는 설정값과 다를 수 있다. 실행 순서와 중간 저장 상태가 통제되지 않아 1회씩의 시간 차이를 일반화할 수 없다. 두 방식 모두 모든 응답의 총수는 656으로 유지됐다. 국회입법조사처 원자료 79·80번째는 동일해 고유 링크는 전체 655개다. 원자료 보존 용도라면 행을 그대로 두고 고유 자료 수를 따로 세는 것이 안전하다.

| 요청한 쪽 크기 | 회차별 수신 행 합계 | 회차별 응답 시간(ms) |
| --- | --- | --- |
| 100 | 116 · 96 · 93 · 76 · 76 · 76 · 78 · 45 | 442.49 · 536.07 · 281.43 · 409.62 · 305.76 · 67.73 · 323.97 · 59.26 |
| 25 | 85 · 59 · 50 · 50 · 50 · 26 · 25 · 25 · 25 · 25 · 25 · 25 · 25 · 25 · 25 · 25 · 25 · 25 · 25 · 11 | 357.5 · 198.66 · 225.95 · 236.82 · 204.17 · 202.31 · 204.5 · 198.04 · 203.92 · 160.49 · 165.88 · 186.29 · 267.62 · 167.82 · 170.16 · 162.86 · 350.68 · 159.85 · 160.61 · 46.37 |

**`research_data`**

```json
{"keyword":"경제","page_size":25}
```

### 회의와 개별 의안

첫 요청 뒤 서버가 제공한 `next_args`만 사용했다. 자동으로 페이지가 줄어들거나 새 기간으로 넘어가는 경우도 포함한다. 아래 시간은 각 요청의 경과시간을 합한 값이다. 607건·310건 전체를 국회에서 직접 별도로 센 것은 아니다. 두 집계의 중복·누락 여부는 응답의 총수와 고유 ID로 검사했고 국회 개별 상세는 아래 29건에 한해 전수로 대조했다.

| 조회 | 회차별 행 | 고유 ID | 첫 응답(ms) | 합계(ms) | 마지막 상태 |
| --- | --- | --- | --- | --- | --- |
| 2024 위원회 | 69 · 69 · 69 · 69 · 69 · 69 · 63 · 53 · 53 · 24 | 607 | 78.04 | 671.45 | OK |
| 2025년 11월 위원회 | 57 · 57 · 28 | 142 | 81.82 | 196.39 | OK |
| 2025 소위원회 | 50 · 50 · 50 · 50 · 50 · 50 · 10 | 310 | 3887.72 | 4,278.24 | OK |
| 2021~2025 해양수산법안심사소위 | 10 · 9 · 6 | 25 | 1797.83 | 2,730.80 | OK |
| 회의 N053823 의안 | 100 · 100 · 100 · 18 | 318 | 320.72 | 1,159.25 | OK |

- 2024년과 2025년 11월 위원회의 제안설명서 89건과 19건은 모두 같은 쪽의 회의 ID와 일치했다. 각 기간 안에서 `collection.collected_at`도 끝까지 동일했다.
- 2024년 첫 응답은 저장된 자료를 썼을 때 `hit` 78.04ms였다. 같은 조건에서 다시 수집한 `miss`는 3944.99ms였다. `hit`일 때 보이는 상위 요청 수는 목록이 만들어질 때의 기록이다. 이를 매 쪽의 국회 호출량으로 더하면 과대 집계된다.
- 2025년 소위원회 첫 응답은 `miss`였다. 국회 요청 28회, 안건 22,792행이 기록됐고 전체 소요 시간의 90.9%가 첫 쪽에서 발생했다. 같은 조건을 동시에 모의 요청했을 때 800개 회의의 국회 호출 수는 한 요청과 세 요청 모두 44회였다. 동일 캐시·동일 키를 공유한 두 클라이언트도 같은 하루 조회에서 한 번만 호출했다. 서로 다른 운영 인스턴스의 공유는 확인하지 않았다.
- 회의 N053823의 의안 ID 순서와 고유 건수 318개는 `query_assembly`로 별도 조회한 `VCONFBILLLIST` 네 쪽과 일치했다.
- 2025년 11월 18~20일 위원회 29건의 날짜·회의록 ID·주소가 모두 국회 `VCONFDETAIL`과 같았다. 소위명 필드가 채워진 24건을 기준으로 전용 검색과 Korean Bill & Debate 로컬 분류가 각각 같은 24건을 골랐다. 날짜순 11·6·7건이다. 두 서비스가 독립적으로 같은 회의를 모두 발견했다는 의미는 아니다.
- 국정감사 부가 자료도 살폈다. 2023년 10월 행안위 18회에는 보고서 1건이 연결됐다. 2025년 기획재정위 10회에는 같은 이름으로 일치한 보고서가 없고 `unmatched`에 표시됐다. 이름 불일치를 보고서 미발간으로 단정하면 안 된다.

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"위원회","date_from":"2024","page_size":69,"include_explanations":true}
```

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"소위원회","page_size":50,"date_from":"2025"}
```

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"위원회","date_from":"2025-11","page_size":99,"include_explanations":true}
```

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"소위원회","page_size":10,"keyword":"해양수산법안심사소위원회","date_from":"2021-02-01","date_to":"2025-12-31"}
```

**`assembly_session`**

```json
{"type":"meeting","conf_id":"N053823","page_size":100}
```

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"위원회","date_from":"2025-11-18","date_to":"2025-11-20","page_size":50}
```

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"소위원회","date_from":"2025-11-18","date_to":"2025-11-20","page_size":50}
```

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"국정감사","date_from":"2023-10","committee":"행정안전위원회","page_size":50}
```

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"국정감사","date_from":"2025","committee":"기획재정위원회","page_size":50}
```

## 5. 남은 문제와 권장 수정 순서

### 1순위 · 부분 장애 후 재시도에서도 직전 총수 보존

**로컬 재현.** [실패한 기관의 결과 생성](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/full/research-data.ts#L215-L226)과 [다음 위치 계산](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/full/research-data.ts#L137-L151)에서 직전 총수가 사라진다. 기관마다 독립적으로 성공하거나 실패할 수 있는 점이 중요하다.

1. `research_data`로 아래 입력을 보낸다. 가상 예산정책처에 순서가 있는 26개 자료를 둔다. 다른 네 기관은 각각 3행이다.
2. 첫 응답에는 `budget:25/26`이 있다. 그다음 요청에서 예산정책처만 `ERROR-337`을 돌려주도록 한다.
3. `INCOMPLETE`의 `retry_cursor`에는 `budget:25`만 남는다. 다른 기관에 아직 읽을 행이 있으면 `next_args.cursor`에서도 같은 현상이 나타난다. 예산정책처가 회복한 뒤 첫 행을 빼거나 맨 앞에 새 행을 넣는다.

```json
{"keyword":"경제","source":"all","page_size":25}
```

| 복구 시 예산정책처 | 정상 연속 조회 | 장애 뒤 이어받기 | 문제 |
| --- | --- | --- | --- |
| 25행 · 첫 행 삭제 | 조건 오류로 중단 | OK · 0행 | 삭제된 첫 행을 보유하고 마지막 26번을 놓침 |
| 26행 · 그대로 | 26번 1개 | OK · 26번 1개 | 정상 대조군 |
| 27행 · 0번 삽입 | 조건 오류로 중단 | OK · 25번과 26번 | 27행이지만 고유 26개. 0번 누락, 25번 중복 |

**개선** · 실패한 기관은 마지막으로 확인한 총수와 위치를 함께 계승하고 복구 시 총수가 바뀌면 해당 기관의 재시작을 안내한다. 다른 기관의 총합과 아직 확인하지 못한 기관을 구분한다. **지금은** 부분 실패 시 해당 기관의 기존 수집분을 분리하고 처음부터 다시 받아 검증한 뒤 교체한다. 총수만으로 같은 건수의 재정렬을 검출할 수 없으므로 마지막 행 식별자 또는 자료 기준 시각도 비교한다.

### 2순위 · 같은 기간의 회의 목록을 한 시점으로 고정

**로컬 재현.** [회의 목록 재사용·백그라운드 갱신](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/lite/meeting-agenda.ts#L285-L303)과 [쪽 분할](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/lite/meeting-list.ts#L91-L100)을 함께 시험했다. 모의 목록 ABCD를 쪽 크기 2로 먼저 조회한다. 최근 회의 기준 121초, 과거 회의 기준 6시간 1초가 지난 조건을 가상 시계로 각각 만든다. 같은 1쪽을 다시 요청하면 이전 목록의 AB를 먼저 준다. 그 사이 새 목록을 가져온 뒤 서버의 `next_args`로 2쪽부터 읽는다. 모든 쪽이 `OK`였다.

| 갱신된 목록 | 앞에서부터 받은 결과 | 관찰 |
| --- | --- | --- |
| ABCD | AB · CD | 정상 대조군 |
| XABCD | AB · BC · D | X 누락, B 중복 |
| XABC | AB · BC | 총수 4 그대로인데 X 누락, B 중복. 이전 D가 새 목록에서 제외됨 |
| BCD | AB · D | C 누락, 삭제된 A 포함 |

**개선** · 같은 기간을 넘기는 동안 목록 버전을 고정하거나 `next_args`에 이전 수집 시각을 넣고 달라지면 재시작을 요구한다. **지금은** 요청 기간이 같을 때만 `collection.collected_at`을 비교하고 달라지면 해당 기간 첫 쪽부터 다시 받는다. 날짜 구간 자체가 바뀐 경우에는 새로운 목록일 수 있다. 회의 ID 중복을 지우는 것만으로 빠진 자료가 돌아오지는 않는다.

**`assembly_session`**

```json
{"type":"meeting","meeting_type":"위원회","date_from":"2024","page_size":69,"include_explanations":true}
```

### 3순위 · 대안반영폐기 원안에서 상세 필드에 따라 달라지는 안내

**원격 재현.** [표결 안내 판단](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/shared/hints.ts#L205-L219)은 반환한 `detail`이나 `lifecycle`에서만 처리 상태를 읽는다. 제2203072호에서 `lifecycle`을 포함하면 대안의 표결을 확인하라고 안내하지만 `vote`·`summary`·`minutes` 각각만 요청하면 원안의 의원별 표결을 안내한다. 안내가 어긋난 것이며 다른 의안의 투표 수치를 실제로 반환한 사례는 아니다.

**`bill_detail`**

```json
{"bill_id":"2203072","fields":["vote"]}
```

**`bill_detail`**

```json
{"bill_id":"2203072","fields":["summary"]}
```

**`bill_detail`**

```json
{"bill_id":"2203072","fields":["minutes"]}
```

**`bill_detail`**

```json
{"bill_id":"2203072","fields":["lifecycle"]}
```

**`bill_detail`**

```json
{"bill_id":"2203072","fields":["detail","lifecycle"]}
```

**개선** · 응답 필드를 줄이기 전의 처리 상태로 안내를 결정하고, 상태를 모르면 처리 경과를 먼저 보도록 안내한다. **지금은** `fields`에 `lifecycle`을 넣는다. 제정 대안 제2206772호의 표결 264표와 원안은 구분한다. [관련 회의록 5쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52360#page=5)과 위 표결 자료를 함께 확인할 수 있다.

### 4순위 · 기관 범위를 바꿨을 때의 이어받기 정책

**원격 경계 사례.** [위치 문자열의 검사](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/full/research-cursor.ts#L61-L81)와 [기관 선택](https://github.com/hollobit/assembly-api-mcp/blob/aa45ecb6229e30fe1078c35e5f81f3800cf3764d/src/tools/full/research-data.ts#L183-L199)에서 검색어를 확인하지만 이전 기관 집합의 일부만 포함한 위치도 허용한다. 예산정책처 25행을 받은 뒤 같은 위치를 두고 전체 기관으로 늘리거나 기관을 생략하면 둘 다 `OK`, 총 656행으로 표시했다. 예산정책처는 26번째부터 시작했다. 반대로 전체에서 예산정책처만으로 좁히면 `INVALID_PARAMETER`다.

**`research_data`**

```json
{"source":"budget","keyword":"경제","page_size":25}
```

**`research_data`**

```json
{"keyword":"경제","source":"all","page_size":25,"cursor":"budget:25/486;q=b8888264"}
```

**`research_data`**

```json
{"keyword":"경제","page_size":25,"cursor":"budget:25/486;q=b8888264"}
```

**`research_data`**

```json
{"keyword":"경제","page_size":100,"cursor":"library:6/6,research:36/126,budget:36/486,publications:4/4,future:34/34;q=b8888264","source":"budget"}
```

**판단과 개선** · 앞선 25행을 보관한 이어받기라면 예상 가능한 동작이다. 전체 기관의 새 검색으로 이해하면 첫 25행을 놓친다. 동일 조건에서만 재사용할 수 있게 하거나 부분 재개를 명시하는 옵션과 이전 범위를 표시한다. **지금은** `keyword` 또는 `source` 변경 시 `cursor`와 `page`를 모두 빼고 시작한다.

### 추가 개선 · 후보 수와 실제 일치 수 구분

과방위 대안 후보에는 42건, 실제 결과에는 2건이 나온다. 법사위 조건도 후보 42건, 실제 0건이다. 원래 입력이 보존됐고 현재 안내에도 범위가 설명돼 있어 기능 오류로 분류하지 않았다. 자동 집계를 위해 `bills`의 적용 조건과 필터 후 총수를 구별하면 좋다. 성능 측면에서는 의안 반복 조회보다 수집 시각을 보존하면서 연간 회의 첫 응답의 지연을 줄이는 과제가 우선이다.

## 6. Korean Bill & Debate MCP 별도 검증

**원격** · `https://korean-bill-debate-mcp.vercel.app/mcp`에 인증 없이 초기 연결을 요청했을 때 HTTP 401이었다. 인증 후의 응답시간, 검색 색인 범위, 원격 데이터 갱신 상태와 운영 버전은 확인하지 못했다. 인증 실패 시간을 조회 지연에 넣지 않았다.

**로컬** · [공개 코드 cdf7f58](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)를 사용했다. 국회 파일을 미리 내려받고 각 PDF의 바이트를 읽어 둔 다음 본문 추출, 페이지별 구간 구성, 발언 근거 추출까지 각각 3회 측정했다. 다운로드·로컬 DB 저장·문답 조회는 시간에서 제외했다. 회의별 시간은 다른 원격 서비스의 제목 조회 시간과 비교할 수 없다.

| 국회 PDF | 쪽 | 발언 구간 | 1회(ms) | 2회 | 3회 | 중앙값 |
| --- | --- | --- | --- | --- | --- | --- |
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 174.0 | 142.0 | 142.0 | 142.0 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 142.3 | 145.3 | 138.1 | 142.3 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 299.3 | 305.4 | 298.5 | 299.3 |
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 165.3 | 163.0 | 163.3 | 163.3 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 36 | 42 | 190.6 | 189.2 | 186.7 | 189.2 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 15 | 21 | 133.6 | 132.1 | 132.5 | 132.5 |

- PDF 6개 179쪽에서 회의 전체 발언 구간 747개가 나왔다. 제2212749호만의 발언 수로 해석할 수 없다. [회의 55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839)에서는 번호가 들어간 구간이 6~8쪽, 19~21쪽, 24~25쪽이었다. 해당 순번 2·171·188에 대해 이전과 다음 발언 각 하나를 불러왔다. [20쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)과 [25쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=25)처럼 발언을 직접 확인하면 안건 목록과 토론을 구분하는 데 도움이 된다. 전체 발언자의 정확도와 발언 누락률은 별도로 채점하지 않았다.
- [로컬 별칭 함수](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/search/measure_aliases.py#L96-L153)에서 ‘AI기본법’은 제2203072호와 제2206772호를 제시했다. ‘민식이법’, ‘김영란법’, ‘데이터3법’, ‘단통법’, ‘인공지능기본법’은 이 함수에서 후보가 없었다. 다른 검색 경로에 자료가 있는지는 별개다.
- 의원발의 9개 제목의 국회 표본 45행을 로컬 메모리 DB에 넣었다. 의안번호·의안명·제안일·대수 변환은 45/45였다. [번호 검색](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L380)에서 22대 데이터에 `assembly_term=21`을 줘도 45개 모두 반환했다. 같은 22대 의안번호에 21대를 준 1.1.17은 오류를 반환했다. 대수 조건을 엄격히 적용하는 서비스에서는 번호 앞 두 자리와 대수를 함께 확인하는 편이 좋다.

**권장 조합** · 1.1.17에서 대수·유형·의안을 먼저 정하고, 필요한 경우에만 Korean Bill & Debate에서 발언의 앞뒤 맥락을 찾는다. 인용에는 회의록 ID와 PDF 쪽을 붙인다. 이 방식을 제품에 도입하면 목록 검색은 가볍게 유지하면서 인용 근거를 보강할 수 있다.

## 부록 A. 측정 원자료와 요청 조건

원격 Full은 `https://assembly-api-mcp.fly.dev/mcp?profile=full`, 통합은 `https://public-data.up.railway.app/mcp`, BillLens는 `https://korea-bills-mcp.vercel.app/api/mcp`에 연결했다. 국회 직접 조회는 `https://open.assembly.go.kr/portal/openapi/` 아래 API 코드에 `Type=json`을 썼다. 1.1.17 로컬은 표준 입출력으로 연결했다. 반복 전 준비 호출을 제외한 5개 경로 120건이다. 국회 직접 요청은 16초, MCP 호출은 50초를 제한으로 설정했다. 단위는 ms다.

| 경로 | 항목 | 중앙값 | 최댓값 | 1~8회 측정값 |
| --- | --- | --- | --- | --- |
| 1.1.17 원격 Full | 다른 제목 | 234.66 | 851.99 | 851.99 · 210.64 · 206.95 · 213.79 · 255.53 · 210.78 · 352.56 · 257.49 |
| 1.1.17 원격 Full | 같은 제목 | 44.37 | 47.59 | 46.33 · 44.50 · 44.84 · 43.01 · 42.97 · 44.24 · 47.59 · 44.19 |
| 1.1.17 원격 Full | 같은 상세 | 43.95 | 46.31 | 43.39 · 45.44 · 43.48 · 44.78 · 46.31 · 44.21 · 43.68 · 43.17 |
| 열린국회정보 직접 | 다른 제목 | 119.73 | 214.05 | 214.05 · 105.62 · 195.77 · 100.64 · 100.46 · 115.65 · 123.81 · 177.52 |
| 열린국회정보 직접 | 같은 제목 | 138.38 | 242.14 | 129.45 · 152.02 · 189.32 · 105.22 · 147.30 · 108.27 · 108.39 · 242.14 |
| 열린국회정보 직접 | 같은 상세 | 95.69 | 192.82 | 91.21 · 163.66 · 71.54 · 74.23 · 98.66 · 121.62 · 92.73 · 192.82 |
| 공공데이터 통합 | 다른 제목 | 910.67 | 1986.26 | 1986.26 · 1705.58 · 980.33 · 896.79 · 906.78 · 914.57 · 893.87 · 891.46 |
| 공공데이터 통합 | 같은 제목 | 897.98 | 945.17 | 897.91 · 891.97 · 893.28 · 912.11 · 945.17 · 898.06 · 914.73 · 894.69 |
| 공공데이터 통합 | 같은 상세 | 656.98 | 762.54 | 664.32 · 660.01 · 619.17 · 652.36 · 633.42 · 762.54 · 665.06 · 653.95 |
| BillLens | 다른 제목 | 1425.86 | 2444.38 | 2444.38 · 1722.65 · 1083.79 · 1849.40 · 1482.32 · 985.42 · 1048.81 · 1369.39 |
| BillLens | 같은 제목 | 1550.51 | 2231.99 | 992.45 · 2231.99 · 1043.78 · 1431.86 · 1716.97 · 1669.16 · 2065.40 · 1357.80 |
| BillLens | 같은 상세 | 1283.46 | 2585.42 | 1281.83 · 1245.94 · 1241.43 · 1369.04 · 1285.10 · 2171.73 · 1279.05 · 2585.42 |
| 1.1.17 로컬 표본 | 다른 제목 | 158.68 | 1266.53 | 243.24 · 142.28 · 130.39 · 163.76 · 1266.53 · 320.75 · 107.11 · 153.59 |
| 1.1.17 로컬 표본 | 같은 제목 | 0.73 | 1.73 | 1.09 · 0.65 · 0.57 · 0.81 · 0.67 · 0.78 · 0.65 · 1.73 |
| 1.1.17 로컬 표본 | 같은 상세 | 0.95 | 1.48 | 0.62 · 0.85 · 0.66 · 0.69 · 1.06 · 1.09 · 1.48 · 1.04 |

### 실제 입력

서로 다른 제목의 첫 요청을 예로 실었다. 다른 7개는 제목만 바꾼다. 국내 서비스들이 같은 이름의 입력 필드를 쓰지는 않으므로 실제 요청을 그대로 구분했다. 국회 기본 쪽 번호는 1이다.

**1.1.17 원격 Full**

```json
{
  "다른 제목": {
    "assembly_bill": {
      "bill_name": "소득세법",
      "age": 22,
      "bill_type": "all",
      "page_size": 5,
      "page": 1
    }
  },
  "같은 제목": {
    "assembly_bill": {
      "bill_name": "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법",
      "age": 22,
      "bill_type": "all",
      "page_size": 5,
      "page": 1
    }
  },
  "같은 상세": {
    "bill_detail": {
      "bill_id": "PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8",
      "fields": [
        "detail",
        "lifecycle"
      ]
    }
  }
}
```

**열린국회정보 직접**

```json
{
  "다른 제목": {
    "ALLBILLV2": {
      "ERACO": "제22대",
      "BILL_NM": "소득세법",
      "pSize": 5,
      "pIndex": 1
    }
  },
  "같은 제목": {
    "ALLBILLV2": {
      "ERACO": "제22대",
      "BILL_NM": "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법",
      "pSize": 5,
      "pIndex": 1
    }
  },
  "같은 상세": {
    "BILLINFODETAIL": {
      "BILL_ID": "PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8",
      "pSize": 1
    }
  }
}
```

**공공데이터 통합**

```json
{
  "다른 제목": {
    "assembly": {
      "action": "bill_search_extended",
      "age": "22",
      "bill_name": "소득세법",
      "size": 5,
      "page": 1
    }
  },
  "같은 제목": {
    "assembly": {
      "action": "bill_search_extended",
      "age": "22",
      "bill_name": "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법",
      "size": 5,
      "page": 1
    }
  },
  "같은 상세": {
    "assembly": {
      "action": "bill_detail",
      "bill_id": "PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8"
    }
  }
}
```

**BillLens**

```json
{
  "다른 제목": {
    "bills_filter": {
      "keyword": "소득세법",
      "limit": 5,
      "offset": 0,
      "response_format": "json"
    }
  },
  "같은 제목": {
    "bills_filter": {
      "keyword": "인공지능 발전과 신뢰 기반 조성 등에 관한 기본법",
      "limit": 5,
      "offset": 0,
      "response_format": "json"
    }
  },
  "같은 상세": {
    "bills_get": {
      "bill_no": "2212749",
      "response_format": "json"
    }
  }
}
```

### 첫 5건 대조용 번호

각 행은 서비스가 반환한 순서다. 앞 표의 일치 판정에는 날짜도 포함했다.

| 법률명 | 국회 | 1.1.17 | 통합 | BillLens |
| --- | --- | --- | --- | --- |
| 소득세법 | 2224486 · 2224119 · 2223960 · 2223505 · 2223414 | 2224486 · 2224119 · 2223960 · 2223505 · 2223414 | 2224486 · 2224119 · 2223960 · 2223505 · 2223414 | 2224486 · 2224119 · 2223960 · 2223505 · 2223414 |
| 도로교통법 | 2224255 · 2223218 · 2223215 · 2222978 · 2222936 | 2224255 · 2223218 · 2223215 · 2222978 · 2222936 | 2224255 · 2223218 · 2223215 · 2222978 · 2222936 | 2224255 · 2223215 · 2223218 · 2222978 · 2222936 |
| 개인정보 보호법 | 2224449 · 2223916 · 2223650 · 2223620 · 2223606 | 2224449 · 2223916 · 2223650 · 2223620 · 2223606 | 2224449 · 2223916 · 2223650 · 2223620 · 2223606 | 2224449 · 2223916 · 2223650 · 2223620 · 2223606 |
| 국회법 | 2223938 · 2223853 · 2223694 · 2222985 · 2222600 | 2223938 · 2223853 · 2223694 · 2222985 · 2222600 | 2223938 · 2223853 · 2223694 · 2222985 · 2222600 | 2223938 · 2223853 · 2223694 · 2222985 · 2222600 |
| 근로기준법 | 2223965 · 2223665 · 2223433 · 2223132 · 2222911 | 2223965 · 2223665 · 2223433 · 2223132 · 2222911 | 2223965 · 2223665 · 2223433 · 2223132 · 2222911 | 2223965 · 2223665 · 2223132 · 2222911 · 2222635 |
| 건축법 | 2224545 · 2224310 · 2223961 · 2223576 · 2223454 | 2224545 · 2224310 · 2223961 · 2223576 · 2223454 | 2224545 · 2224310 · 2223961 · 2223576 · 2223454 | 2224545 · 2224310 · 2223961 · 2223576 · 2222939 |
| 국가공무원법 | 2224210 · 2224182 · 2223946 · 2223934 · 2223734 | 2224210 · 2224182 · 2223946 · 2223934 · 2223734 | 2224210 · 2224182 · 2223946 · 2223934 · 2223734 | 2224210 · 2224182 · 2223946 · 2223934 · 2223734 |
| 산업안전보건법 | 2224447 · 2224038 · 2223963 · 2223511 · 2223446 | 2224447 · 2224038 · 2223963 · 2223511 · 2223446 | 2224447 · 2224038 · 2223963 · 2223511 · 2223446 | 2224447 · 2224038 · 2223963 · 2223511 · 2223393 |

### 연구자료와 대형 회의의 원자료 비교 입력

아래 두 요청은 `query_assembly`의 첫 쪽이다. 연구자료는 앞에서 제시한 5개 기관 코드 각각에 대해 끝까지 요청했고, 한 회의에 속한 의안은 100건씩 4쪽을 받았다.

```json
{"api_code":"ALLNARSPBLM","params":{"MTR_TTL":"경제"},"page_size":40,"page":1}
```

```json
{"api_code":"VCONFBILLLIST","params":{"CONF_ID":"N053823"},"page_size":100}
```

## 부록 B. 인공지능기본법 정식명 42건의 제안일

번호를 선택하면 국회 상세 조회로 이동한다. 세 서비스의 해당 의안번호가 모두 확인된 행이다.

| 의안번호 | 국회 | 1.1.17 | 통합 | BillLens |
| --- | --- | --- | --- | --- |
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

## 부록 C. 국회 회의 29건

국회 상세와 1.1.17의 ID·날짜·원문 주소가 일치한 목록이다. 소위 여부는 공식 소위원회명 유무 기준이다. 전용 검색과 로컬 분류가 모두 같은 집합을 반환했다.

| 국회 상세 | 일자 | 국회 위원회 | 소위원회명 | 회의록 |
| --- | --- | --- | --- | --- |
| [N053709](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053709) | 2025-11-18 | 예산결산특별위원회 | 예산안등조정소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55796) |
| [N053726](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053726) | 2025-11-18 | 외교통일위원회 | 예산·결산·기금심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55814) |
| [N053744](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053744) | 2025-11-18 | 기후에너지환경노동위원회 | 고용노동법안심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55824) |
| [N053748](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053748) | 2025-11-18 | 문화체육관광위원회 | 체육관광법안심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55827) |
| [N053749](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053749) | 2025-11-18 | 국회운영위원회 | 해당 없음 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55828) |
| [N053750](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053750) | 2025-11-18 | 국토교통위원회 | 해당 없음 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55836) |
| [N053751](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053751) | 2025-11-18 | 산업통상자원중소벤처기업위원회 | 중소벤처기업소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55829) |
| [N053752](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053752) | 2025-11-18 | 국토교통위원회 | 예산결산기금심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55837) |
| [N053754](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754) | 2025-11-18 | 과학기술정보방송통신위원회 | 정보통신방송법안심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) |
| [N053755](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053755) | 2025-11-18 | 기획재정위원회 | 조세소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55850) |
| [N053756](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053756) | 2025-11-18 | 보건복지위원회 | 법안심사제1소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55851) |
| [N053758](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053758) | 2025-11-18 | 행정안전위원회 | 예산·결산기금심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55853) |
| [N053759](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053759) | 2025-11-18 | 행정안전위원회 | 해당 없음 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55854) |
| [N053762](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053762) | 2025-11-18 | 행정안전위원회 | 법안심사제2소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55840) |
| [N053710](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053710) | 2025-11-19 | 예산결산특별위원회 | 예산안등조정소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55797) |
| [N053727](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053727) | 2025-11-19 | 외교통일위원회 | 해당 없음 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55815) |
| [N053753](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053753) | 2025-11-19 | 법제사법위원회 | 법안심사제1소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55838) |
| [N053757](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053757) | 2025-11-19 | 보건복지위원회 | 법안심사제2소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55852) |
| [N053761](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053761) | 2025-11-19 | 과학기술정보방송통신위원회 | 정보통신방송법안심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55856) |
| [N053764](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053764) | 2025-11-19 | 기획재정위원회 | 경제재정소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55858) |
| [N053765](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053765) | 2025-11-19 | 산업통상자원중소벤처기업위원회 | 산업통상자원지식재산소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55841) |
| [N053745](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053745) | 2025-11-20 | 기후에너지환경노동위원회 | 환경법안심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55825) |
| [N053760](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053760) | 2025-11-20 | 문화체육관광위원회 | 문화예술법안심사소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55855) |
| [N053763](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053763) | 2025-11-20 | 예산결산특별위원회 | 예산안등조정소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55857) |
| [N053766](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053766) | 2025-11-20 | 산업통상자원중소벤처기업위원회 | 중소벤처기업소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55842) |
| [N053767](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053767) | 2025-11-20 | 법제사법위원회 | 법안심사제1소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55843) |
| [N053770](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053770) | 2025-11-20 | 보건복지위원회 | 해당 없음 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55861) |
| [N053773](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053773) | 2025-11-20 | 기획재정위원회 | 조세소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55844) |
| [N053774](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053774) | 2025-11-20 | 행정안전위원회 | 법안심사제1소위원회 | [원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55864) |

## 부록 D. 네트워크 없이 재현하는 두 가지 시험

[해당 소스 묶음](https://github.com/hollobit/assembly-api-mcp/archive/aa45ecb6229e30fe1078c35e5f81f3800cf3764d.tar.gz)을 별도 임시 경로에 풀고 프로젝트 루트에서 아래와 같이 준비한다. 의존성 설치에는 인터넷이 필요할 수 있다. 다음 두 실험 자체는 국회 API를 호출하지 않는다. 아래 각 코드 블록을 표시한 파일명으로 임시 사본에 저장한 뒤 실행한다. 첫 실험은 모의 응답, 두 번째는 프로세스 내부 가상 시간과 모의 목록을 사용한다. 실제 운영 파일을 바꿀 필요가 없다.

```sh
npm ci --ignore-scripts --no-audit
npm run build
node retry-repro.mjs ./dist
node page-repro.mjs ./dist
```

### retry-repro.mjs

확인할 값은 `initial`의 `budget:25/26`, `retry`의 `budget:25`, 복구 27행에서 `collected=27`과 `distinct=26`이다. `unit-test-only`는 외부 호출이 없는 모의시험용 가상 문자열이다.

```js
// 오프라인으로 동일한 검색의 두 요청 사이에 총수를 바꾼다. 실제 서버·인증 불필요.
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load = p=>import(pathToFileURL(resolve(process.argv[2] || 'dist','tools',p+'.js')));
const {registerResearchDataTool}=await load('full/research-data');
const orig=globalThis.fetch;
let total, keyless, shape, parallel;
globalThis.fetch=async input=>{
 const u=new URL(String(input)),code=u.pathname.split('/').pop(),budget=code==='ALLNABOPBLM';
 const size=Number(u.searchParams.get('pSize')),start=(Number(u.searchParams.get('pIndex'))-1)*size;
 const n=budget?total:parallel && code==='ALLNARSPBLM'?54:3;
 const data=Array.from({length:n},(_,i)=>({MTR_TTL:'경제'+(i+1+(budget?26-n:0))}));
 const row=keyless ? data.slice(0,5) : data.slice(start,start+size);
 const answer=budget&&shape==='fail'?{RESULT:{CODE:'ERROR-337',MESSAGE:'limit'}}:
 row.length?{[code]:[{head:[{list_total_count:n},{RESULT:{CODE:'INFO-000',MESSAGE:'ok'}}]},{row}]}:{RESULT:{CODE:'INFO-200',MESSAGE:'empty'}};
 return new Response(JSON.stringify(answer));
};
function client(sample=false){
 let run;
 keyless=sample;shape='normal';
 registerResearchDataTool({registerTool(name,spec,handler){run=handler}},{
  apiKeys:sample?{assemblyApiKey:''}:{assemblyApiKey:'unit-test-only'},server:{transport:'stdio'},
  cache:{enabled:false,ttlStatic:86400,ttlDynamic:3600},
  apiResponse:{defaultType:'json',defaultPageSize:20,maxPageSize:100},profile:'full'});
 return async args=>JSON.parse((await run(args,{})).content[0].text);
}
try{
 for(parallel of [false,true]) for(const after of [25,26,27]){
  const go=client();total=26;
  let first=await go({source:'all',keyword:'경제',page_size:25});
  shape='fail';let failure=await go(first.next_args);shape='normal';total=after;
  const cursor=failure.retry_cursor??failure.next_args.cursor;
  let last=await go(failure.next_args??{keyword:'경제',source:'all',page_size:25,cursor});
  const together=[...first.budget.items,...(last.budget?.items??[])].map(x=>x.제목)
  console.log({after,route:parallel?'next_args':'retry_cursor',initial:first.next_args.cursor,retry:cursor,errorStatus:failure.status,end:last.code??last.status,lastCount:last.budget?.total,tail:last.budget?.items.map(r=>r.제목),collected:together.length,distinct:new Set(together).size})
 }
}finally{globalThis.fetch=orig}
```

### page-repro.mjs

각 쪽의 저장 상태, 응답 상태, 총수와 ID를 출력한다. XABC에서 `stale / OK / 4 / AB` 뒤에 `hit / OK / 4 / BC`가 나오는지 확인한다.

```js
// Node.js, node page-repro.mjs ./dist
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const read = name=>import(pathToFileURL(resolve(process.argv[2]||'dist',name+'.js')));
const {createCache}=await read('api/cache');
const {handleMeeting}=await read('tools/lite/session-meeting');
const {withNextStep}=await read('tools/shared/next-step');
const {wrapSuccess}=await read('tools/shared/envelope');
const {hintsFor}=await read('tools/shared/hints');
const real=Date.now;
try{
 for(const recent of [true,false])for(const replacement of ['ABCD','XABCD','XABC','BCD']){
  let clock=real(), revision='ABCD';
  const day=recent?new Date(clock-86400000).toISOString().slice(0,10):'2025-01-10';
  Date.now=()=>clock;
  let calls=0;
  const api={keyless:false,cache:createCache({enabled:true,ttlDynamic:3600,ttlStatic:86400}),
   async fetchOpenAssembly(code,p){
    if(!p.CONF_DATE)return {rows:[],totalCount:0};
    calls++;
    const rows=[...revision].map(id=>({CONF_ID:id,CONF_DATE:day,COMM_NAME:'위원회',SUB_NAME:'안건'}));
    return {rows,totalCount:rows.length};
   }};
  const run=async p=>{
    const v=await handleMeeting(api,p,{defaultPageSize:20,maxPageSize:100});
    return withNextStep(wrapSuccess(v,{
      keyless:false,truncated:false,hints:hintsFor('assembly_session',p,v,'full'),
      paging:{page:p.page,pageSize:p.page_size}
    }),p);
  };
  const initial={type:'meeting',meeting_type:'위원회',date_from:day,date_to:day,page_size:2};
  const stored=await run(initial);
  clock+=recent?121000:21601000;
  revision=replacement;
  let pages=[],args=initial;
  for(let i=0;args&&i<4;i++){
   const page=await run(args);
   pages.push([page.collection?.cache,page.status,page.total,page.items.map(x=>x.회의록ID).join('')]);
   args=page.next_args;
   await new Promise(ok=>setImmediate(ok));
  }
  console.log(recent?'121초':'6시간 1초','ABCD →',replacement,'상위 호출',calls,JSON.stringify(pages));
 }
}finally{Date.now=real}
```

## 검토 한계

이 기록은 측정한 시점과 입력에만 해당한다. 운영 서버에 장애를 유발하거나 자료를 바꾸지 않았다. 로컬 모형에서 드러난 데이터 변동 시의 결과는 실제 운영 발생률을 알려주지 않는다. 운영 서버 내부 구성과 실사용자 부하, 인증된 Korean Bill & Debate 원격 결과 및 과거 배포판 대비 속도 차이는 미확인이다.
