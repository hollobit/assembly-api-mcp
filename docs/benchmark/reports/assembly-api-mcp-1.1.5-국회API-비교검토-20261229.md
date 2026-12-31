# assembly-api-mcp 1.1.5와 국회 API·MCP 비교
2026년 12월 29일 · 한국시간 · 공개 데이터로 검증 · 개발 검토

**22대 의안 검색과 심사·표결 확인에는 1.1.5를 권한다. 과거 대수별 통계는 계류 표를 분리하고, 정확한 의안번호를 아는 경우에는 `bill_detail`로 대수를 확인하는 것이 안전하다.** 발언을 인용할 때는 Korean Bill & Debate의 문맥 조회와 국회 회의록 원문을 함께 쓰는 편이 좋다.

## 1. 배포와 이전 오류 재검증

[1.1.5 변경 이력](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/docs/CHANGELOG.md#L10-L29) · [npm 버전 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.5) · [공개 서버 상태](https://assembly-api-mcp.fly.dev/health) · [열린국회정보](https://open.assembly.go.kr/)

- GitHub 커밋 `af18ec23806da057c2caf833ca6b71aac82ad2f0`, npm 패키지, 원격 초기화와 상태 응답에서 1.1.5를 확인했다. 처음 npm 조회 시 1.1.4였으나 최종 `latest`도 1.1.5다. 배포 파일 무결성 확인 후 공개 소스 빌드 결과와 npm의 `dist`를 비교해 차이가 없었다.
- 별도 작업 폴더에서 빌드·타입 검사를 마쳤고 46개 파일의 자동 시험 778건이 모두 통과했다. 저장소와 다른 폴더명에서도 통과했다. 아래 실사용 입력은 별도 시험이다.

| 시험 | 1.1.4에서 보인 문제 | 1.1.5 재시험 |
|---|---|---|
| 21대 인공지능기본법 계류안 | 22대 30건이 반환됨 | 위원회 조건 유무 모두 `INVALID_PARAMETER`. 22대는 30건 |
| 22대 의안에 21대를 지정한 표결 | 표결이 빠진 채 성공 | `bill_detail`, `assembly_session`의 표결은 제2206772호·제2215126호 모두 불일치 거절. 간편 조회는 아래 예외 |
| 인증키 없는 체험 모드 | 쪽마다 같은 5건 | `assembly_bill`과 `query_assembly` 모두 2건씩 1~4쪽이 2·2·1·0건, 고유 5건과 `LIMITED` 표시. 원격은 두 경로 모두 고유 8건 |

**추가로 통과한 항목**

- `bill_type="all"`과 `status="pending"`을 함께 주면 기본 모드는 `ignored_filters`에 상태를 표시하고 42건을 돌려준다. `strict=true`는 거절한다. 키워드 추적의 `page=2`도 같은 방식으로 처리한다. 실제 계류안만 찾을 때는 `bill_type="all"`을 빼야 한다.
- 대수 생략 또는 22대 지정 시 두 위원회 대안의 투표 수·찬반·기권이 국회 `ncocpgfiaoituanbr`와 일치했다. [제2206772호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)는 264명 중 찬성 260, 반대 1, 기권 3이다. [제2215126호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)는 225명 중 찬성 221, 반대 0, 기권 4다. 표결이 없는 제2219516호와 제2212749호는 `vote:null`로 확인했다.
- `query_assembly`에서 `ALLBILLV2`, `ERACO="제22대"`, `BILL_NM="인공지능"`으로 첫 쪽 50건 요청 시 25건으로 줄어들었다. 25건씩 2~4쪽을 더 받아 비교하니 20건씩 5쪽을 받은 대조군과 100개 번호의 순서까지 일치했다. 다른 제목으로 4쪽 다음에 5쪽을 안내하는 것도 재확인했다.
- 원격에서 `BPMBILLSUMMARY`와 `bill_detail`의 제안이유 4건을 공백을 제외하고 비교했다. 2212749·2206772·2215126·2213849 모두 일치했다. 키워드 추적은 7건 중 5건만 이력을 읽었음을 표시했다.

## 2. 응답 시간과 결과 일치도

표의 시간은 밀리초 단위의 중앙값이다. 낮을수록 빨랐다. 총건수와 첫 5개는 서로 다른 법률명 8개를 국회 `ALLBILLV2`와 비교했다. 각 제목의 첫 5개 의안번호와 제안일 조합이 순서와 무관하게 전부 같아야 한 번 일치한 것으로 셌다.

| 경로 | 다른 제목 8개 | 같은 제목 반복 | 같은 상세 반복 | 총건수 일치 | 첫 5개 일치 |
|---|---:|---:|---:|---:|---:|
| 1.1.5 원격 | 267.98 | 46.76 | 45.37 | 8/8 | 8/8 |
| 국회 직접 | 159.68 | 155.07 | 120.25 | 기준 | 기준 |
| 공공데이터 통합 | 941.36 | 968.24 | 621.00 | 7/8 | 8/8 |
| BillLens | 1,834.28 | 1,216.78 | 1,566.24 | 4/8 | 5/8 |
| 1.1.5 로컬 체험 | 132.57 | 1.60 | 1.44 | 8/8 | 8/8 |

- 원격 MCP 3종 중 1.1.5가 세 항목 모두 가장 빨랐다. 서로 다른 제목의 중앙값은 공공데이터 통합의 약 28%, BillLens의 약 15%였다. 국회 직접 조회는 서로 다른 제목에서 1.1.5보다 약 108ms 빨랐다. 원격 Korean Bill & Debate는 인증 전 HTTP 401을 확인해 속도 순위에서 제외했다.
- 사용자가 실제 기다리는 시간을 비교했다. 연결 초기화 후 같은 기기에서 한 번에 하나씩 경로 순서를 돌렸다. 5경로 × 3항목 × 8회 총 120회 모두 필요한 자료를 받았다. 반복 항목마다 준비 호출 1회씩 총 10회는 통계에서 제외했다. 매회 연결을 새로 만들지는 않았다. 본시험 외 세부 통계 첫 요청 중 한 차례는 부분 실패했고 재조회로 확인했다.
- 원격 서버의 이전 사용 이력, 통신 거리, 반환 내용은 다르다. 다른 제목도 서버에 이미 저장돼 있었을 수 있다. [의안 한 건의 기본 캐시 시간](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/src/config.ts#L200-L205)은 300초다. 반복 속도만으로 새 데이터 반영 속도나 장기 가동률을 추정할 수 없다. 로컬 체험은 앞 5건 제한 때문에 원격 순위에서 제외했다.
- 전회 1.1.4 원격의 같은 항목 중앙값은 312·48·47ms였다. 서로 다른 시점에 측정했으므로 이번 수치 차이를 버전 효과로 단정하지 않는다. 별도 로컬에서 Full 연결 20개를 유지하고 도구 목록을 읽은 후 메모리를 정리해 측정한 자바스크립트 힙 중앙값은 1.1.4가 32.31 MiB, 1.1.5가 32.35 MiB였다. 버전별 3회로 차이는 0.04 MiB에 그쳤다. 전체 프로세스 메모리나 동시 부하 한도를 뜻하지 않는다.

### 같은 조건을 재현하는 방법

대상은 22대다. 다른 제목은 아래 표 순서대로 검색했다. 반복 제목은 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’이다. 매번 처음 5건을 요청했다. 상세는 [제2212749호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I)의 번호, 제안일 2025-09-05, 처리일 2025-12-30, 대안반영폐기를 확인했다. 상세 응답의 부가 항목은 제품마다 다르다.

| 경로 | 목록 입력 | 상세 입력 |
|---|---|---|
| [1.1.5](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/README.md) | `assembly_bill`에 `bill_type="all", age=22, bill_name=제목, page_size=5, page=1` | `bill_detail`에 내부 ID와 `fields=["detail","lifecycle"]` |
| [국회](https://open.assembly.go.kr/) | `ALLBILLV2`에 `ERACO="제22대", BILL_NM=제목, pSize=5, pIndex=1` | `BILLINFODETAIL`에 `BILL_ID` |
| [공공데이터 통합](https://github.com/hjsh200219/korea-public-data-mcp) | `assembly`에 `action="bill_search_extended", age="22", bill_name=제목, size=5, page=1` | `action="bill_detail"`에 내부 ID |
| [BillLens](https://github.com/yongkyu4803/NA-bills-mcp) | `bills_filter`에 `keyword=제목, limit=5, offset=0` | `bills_get`에 `bill_no="2212749"` |

내부 ID는 `PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8`다. 원격 주소는 `https://assembly-api-mcp.fly.dev/mcp?profile=full`, `https://open.assembly.go.kr/portal/openapi/`, `https://public-data.up.railway.app/mcp`, `https://korea-bills-mcp.vercel.app/api/mcp`다.

### 제목별 총건수

| 법률명 | 국회 | 1.1.5 원격 | 공공데이터 통합 | BillLens | 첫 5개가 국회와 다른 원격 MCP |
|---|---:|---:|---:|---:|---|
| 소득세법 | 220 | 220 | 220 | 220 | 없음 |
| 도로교통법 | 167 | 167 | 167 | 167 | 없음 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 | 없음 |
| 국회법 | 281 | 281 | 279 | 279 | 없음 |
| 근로기준법 | 184 | 184 | 184 | 183 | BillLens |
| 건축법 | 66 | 66 | 66 | 65 | BillLens |
| 국가공무원법 | 94 | 94 | 94 | 94 | 없음 |
| 산업안전보건법 | 155 | 155 | 155 | 154 | BillLens |

일치도는 이 표본에서의 결과다. 집계 범위·갱신 시각이 다른지 또는 자료가 빠진 것인지는 차이만으로 판단하지 않았다.

## 3. 무엇을 어디에 맡길 것인가

- **assembly-api-mcp 1.1.5**는 번호로 의안을 찾고 심사·표결·회의록 링크를 이어 보는 데 유리하다. 총건수도 국회와 같았다. 기본 검색은 의원 발의 중심이다. 위원장 대안까지 포함하려면 통합 검색이 필요하며, 일부 조회 방식에서 조건 확인이 빠진다.
- **열린국회정보 직접 조회**는 원래 항목과 집계를 확인하고 서로 다른 제목을 빠르게 대조하기 좋다. 개발자가 API별 허용 조건, 번호와 내부 ID 연결, 페이지·오류를 직접 처리해야 한다. 대수 조건이 모든 API에 적용되는 것은 아니다.
- **한국 공공데이터 통합 MCP**는 법령·판례·기업 공시까지 함께 비교하기 좋다. 처음 5건은 전부 일치했지만 국회법은 총 279건으로 국회보다 두 건 적었다. 전체 수집은 총건수와 ID를 별도로 대조하는 편이 좋다.
- **BillLens**는 22대 법안을 쉬운 요약과 의미 검색으로 탐색하기 좋다. 이번에는 제목 필터만 측정했다. 제2213849호 제안일이 하루 늦었고 검색 총건수도 4개 제목에서 달랐다. 날짜 인용 전 원문 대조가 필요하다.
- **[Korean Bill & Debate MCP](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/README.md)**는 검토보고서와 회의록에서 발언자, 원문 위치, 앞뒤 발언을 묶어 보는 데 유리하다. 자료를 준비하고 안건 연결을 검토하는 비용이 든다. 원격 검색 속도, 검토보고서 추출 정확도, 의미 검색 품질은 미확인이다.

### Korean Bill & Debate 1.1.3 로컬 확인

`https://korean-bill-debate-mcp.vercel.app/mcp`의 인증 전 초기화는 HTTP 401이었다. 같은 공개 소스의 로컬 처리 기능을 검증했고, 원격 검색 시간과 구분했다.

1. 위 8개 제목과 인공지능기본법에 대해 열린국회정보 의원발의 API `nzmimeepazxkubdpn`의 첫 5건씩을 읽었다. 1.1.5의 기본 검색과 9개 제목 모두 번호·제안일이 일치했다. Korean Bill & Debate가 변환한 45건의 번호·명칭·대수·제안일이 원자료와 같았다. 임시 메모리 DB에서 번호 검색 45건이 성공했고 가상 번호는 0건이었다.
2. [로컬 번호 검색](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)은 숫자를 받으면 일반 검색의 대수 필터에 도달하기 전에 반환한다. 22대 45건에 `assembly_term=21`을 줘도 45건을 얻었다. 두 제품 모두 의안번호와 대수를 교차 검증할 필요가 있다. 이 동작을 인증 후 원격 서비스에서 확인하지는 않았다.
3. 제2212749호에 1.1.5가 연결한 국회 회의록 4개를 [공개 발언 추출 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)로 읽었다. 같은 공개 PDF를 기기에서 3회씩 분석했다. 다운로드와 검색 시간은 제외했다.

| 국회 회의록 | 쪽 | 전체 발언 | 번호 2212749가 들어간 발언 | PDF 읽기·발언 추출 중앙값 |
|---|---:|---:|---:|---:|
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 0 | 157.5ms |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 3 | 285.7ms |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 2 | 136.0ms |
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 0 | 135.5ms |

128쪽에 걸친 회의 전체 발언 684개에 유효한 범위의 쪽 위치가 있었다. 번호가 직접 들어간 5개는 앞뒤 발언을 하나씩 모두 가져올 수 있었다. 예를 들어 55839의 171번째 발언은 19~21쪽에 걸쳐 있고 문맥 조회는 170~172번을 반환했다. 안건 목록에 번호가 등장할 수도 있고 토론 중 번호를 생략할 수도 있다. 따라서 5개도 684개도 해당 법안의 실질 토론 수가 아니다.

## 4. 개선 우선순위와 통과 기준

### 최우선 1 · 과거 대수의 통계에 다른 범위의 표가 들어감

`assembly_bill`에 아래 입력을 주고 `age`만 22로 바꿔 비교한다.

```json
{"mode":"stats","age":21,"stats_detail":true}
```

| 대수 | 총괄 접수 | 총괄 계류 | 위원회별 계류 표의 계 | 최종 상태 |
|---|---:|---:|---:|---|
| 21 | 26,707 | 0 | 17,273 | OK |
| 22 | 24,481 | 17,241 | 17,273 | OK |

[통계 구현](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/src/tools/lite/assembly-bill.ts#L349-L391)은 총괄에는 대수를 보내고 `BILLCNTRSVT`에는 크기만 보낸다. [목록 정의](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/src/api/catalog.generated.ts#L419-L427)에서도 후자는 검색 조건이 비어 있다. 원격 `query_assembly`에서 `api_code="BILLCNTRSVT"`에 `ERACO`를 제21대와 제22대로 따로 넣어도 합계 포함 25행이 전부 같았다. 국회 직접 호출에서도 첫 5행이 서로 같았다. 대수만 추가해 전송하는 수정은 충분하지 않다. 22대 두 집계의 32건 차이는 집계 단위와 시점이 확인되기 전에는 오류로 단정할 수 없다.

**권고와 통과 기준** · 과거 대수에서는 해당 표를 빼고 미제공 사유를 명시한다. 별도로 제공한다면 실제 자료 범위·출처·조회 시각을 표마다 표시한다. 21대 총괄의 0건은 유지하고 대수 미확인 표가 21대 수치로 집계되지 않아야 한다. 현재는 과거 통계에 `stats_detail=false`를 쓰고 총괄만 읽는다.

### 최우선 2 · 의안번호 상세 경로마다 대수 검사가 다름

```json
{"bill_id":"2206772","age":21,"strict":true}
```

[간편 조회](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/src/tools/lite/assembly-bill.ts#L489-L504)의 `assembly_bill`은 2206772·2215126·2212749 세 번호 모두 22대 자료를 `OK`로 반환했다. 대수와 엄격 검사 옵션을 상세 처리기에 넘기지 않는다. 반면 [상세 조회](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/src/tools/full/bill-detail.ts#L83-L88)와 [표결](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/src/tools/lite/session-vote.ts)은 실제 대수를 대조한다.

**권고와 통과 기준** · 의안 식별 직후 공통 대수 검사 함수를 사용한다. 21대를 주면 충돌을 거절하고, 대수를 생략하거나 22대로 주면 동일한 22대 결과를 내야 한다. 번호와 내부 ID, 엄격 검사 켜짐·꺼짐 모두 검사한다. 현재는 `bill_detail`에 실제 대수를 지정하거나 간편 조회에서 응답의 ‘대수’를 직접 비교한다.

### 다음 · 적용되지 않은 검색 조건을 모든 모드에서 표시

```json
{"mode":"stats","age":22,"bill_name":"시험용존재하지않는법률987654","strict":true}
```

[모드별 분기](https://github.com/hollobit/assembly-api-mcp/blob/af18ec23806da057c2caf833ca6b71aac82ad2f0/src/tools/lite/assembly-bill.ts#L496-L525)에서 통계와 번호 상세는 일부 입력을 확인하지 않는다. 위 가상 제목을 넣어도 22대 전체 접수 24,481건과 같은 총괄 표가 반환됐다. 또 `bill_id="2206772"`와 `bill_name="소득세법"`을 같이 주면 인공지능기본법 안건을 정상 반환했다. 간편 검색의 엄격 검사만으로 모든 조건이 적용됐다고 볼 수 없다.

**권고와 통과 기준** · 모드별 허용 인자를 한곳에서 관리해 실행 전에 비교한다. 지원하지 않는 조건은 `strict=true`에서 조회 전 거절하고 기본 모드에서는 `ignored_filters`에 명시한다. 가상 제목이 포함된 요청을 전 법안 통계로 오인할 수 없어야 한다.

### 기능 확장 · 발언 근거를 선택적으로 연결

기본 상세의 속도를 유지하면서 회의록 링크별로 발언자·원문 쪽·앞뒤 문답·안건과 연결한 근거를 요청 시 제공한다. 번호의 단순 등장, 안건 상정, 실질 발언을 구분하고 근거가 없으면 ‘관련성 미확인’으로 표시한다. 55839와 55865에 대해 쪽과 인접 발언을 재현하고, 나머지 두 회의록의 모든 발언이 개별 의안에 자동 귀속되지 않는지 확인한다.

## 부록 A. 시간 원자료

한 줄에 본시험 8회씩, 단위는 ms다. 제목 순서는 2절과 같다.

| 경로 | 유형 | 개별 응답 시간 | 최댓값 |
|---|---|---|---:|
| 1.1.5 원격 | 다른 제목 | 814.48, 265.86, 376.39, 218.59, 198.13, 668.72, 230.17, 270.10 | 814.48 |
| 1.1.5 원격 | 반복 제목 | 74.09, 47.09, 46.43, 45.85, 48.27, 45.14, 53.18, 45.25 | 74.09 |
| 1.1.5 원격 | 반복 상세 | 46.87, 44.72, 45.37, 64.06, 45.37, 44.37, 44.54, 45.78 | 64.06 |
| 국회 직접 | 다른 제목 | 282.47, 238.55, 213.29, 150.72, 148.85, 131.89, 144.66, 168.63 | 282.47 |
| 국회 직접 | 반복 제목 | 121.18, 126.39, 234.74, 149.24, 270.71, 109.26, 160.91, 220.69 | 270.71 |
| 국회 직접 | 반복 상세 | 103.47, 71.40, 146.99, 130.20, 152.20, 110.31, 71.90, 152.85 | 152.85 |
| 공공데이터 통합 | 다른 제목 | 2032.36, 1775.89, 898.85, 948.39, 903.35, 934.33, 1758.10, 925.25 | 2032.36 |
| 공공데이터 통합 | 반복 제목 | 948.45, 937.31, 1027.95, 970.52, 965.96, 1235.37, 936.44, 1001.23 | 1235.37 |
| 공공데이터 통합 | 반복 상세 | 624.24, 620.87, 612.35, 615.62, 636.84, 621.12, 617.18, 649.72 | 649.72 |
| BillLens | 다른 제목 | 2958.68, 2198.04, 1406.45, 1894.09, 1758.49, 1549.79, 2166.90, 1774.48 | 2958.68 |
| BillLens | 반복 제목 | 1414.46, 970.74, 2125.15, 1037.79, 1395.77, 1028.35, 1406.85, 1023.47 | 2125.15 |
| BillLens | 반복 상세 | 1322.63, 1458.06, 1674.41, 1750.58, 1738.27, 1713.71, 1323.31, 1371.40 | 1750.58 |
| 1.1.5 로컬 체험 | 다른 제목 | 397.63, 160.62, 117.31, 115.62, 203.28, 106.19, 147.83, 100.74 | 397.63 |
| 1.1.5 로컬 체험 | 반복 제목 | 1.66, 1.54, 2.41, 1.34, 1.69, 1.12, 1.29, 2.09 | 2.41 |
| 1.1.5 로컬 체험 | 반복 상세 | 1.41, 1.63, 1.48, 1.41, 1.08, 1.12, 2.14, 1.61 | 2.14 |

## 부록 B. 인공지능기본법 관련 42건

세 원격 MCP에서 정식 법률명으로 15건씩 3쪽을 읽었다. 의안번호 집합은 모두 같았다. 같은 날 앞서 국민참여입법센터와 대조한 기준표를 사용했다. 이번에는 불일치한 제2213849호의 제안일을 공식 페이지에서 다시 확인했다. 42건 모두 제안일이 맞은 1.1.5와 공공데이터 통합은 같은 열로 표시했다.

| 공식 기록 | 기준 제안일 | 1.1.5·통합 | BillLens |
|---|---|---|---|
| [2224068](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2224068/detailRP?yType=I) | 2026-12-17 | 2026-12-17 | 2026-12-17 |
| [2224027](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2224027/detailRP?yType=I) | 2026-12-16 | 2026-12-16 | 2026-12-16 |
| [2220998](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220998/detailRP?yType=I) | 2026-09-01 | 2026-09-01 | 2026-09-01 |
| [2220395](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220395/detailRP?yType=I) | 2026-08-03 | 2026-08-03 | 2026-08-03 |
| [2220174](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220174/detailRP?yType=I) | 2026-07-27 | 2026-07-27 | 2026-07-27 |
| [2220070](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220070/detailRP?yType=I) | 2026-07-21 | 2026-07-21 | 2026-07-21 |
| [2220058](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220058/detailRP?yType=I) | 2026-07-21 | 2026-07-21 | 2026-07-21 |
| [2220043](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220043/detailRP?yType=I) | 2026-07-20 | 2026-07-20 | 2026-07-20 |
| [2219835](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219835/detailRP?yType=I) | 2026-07-08 | 2026-07-08 | 2026-07-08 |
| [2219563](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219563/detailRP?yType=I) | 2026-06-26 | 2026-06-26 | 2026-06-26 |
| [2219516](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219516/detailRP?yType=I) | 2026-06-25 | 2026-06-25 | 2026-06-25 |
| [2219406](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219406/detailRP?yType=I) | 2026-06-22 | 2026-06-22 | 2026-06-22 |
| [2218933](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218933/detailRP?yType=I) | 2026-05-12 | 2026-05-12 | 2026-05-12 |
| [2218919](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218919/detailRP?yType=I) | 2026-05-11 | 2026-05-11 | 2026-05-11 |
| [2218268](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218268/detailRP?yType=I) | 2026-04-13 | 2026-04-13 | 2026-04-13 |
| [2218002](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218002/detailRP?yType=I) | 2026-03-31 | 2026-03-31 | 2026-03-31 |
| [2217784](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2217784/detailRP?yType=I) | 2026-03-26 | 2026-03-26 | 2026-03-26 |
| [2216804](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216804/detailRP?yType=I) | 2026-02-12 | 2026-02-12 | 2026-02-12 |
| [2216516](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216516/detailRP?yType=I) | 2026-02-03 | 2026-02-03 | 2026-02-03 |
| [2216221](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216221/detailRP?yType=I) | 2026-01-22 | 2026-01-22 | 2026-01-22 |
| [2215967](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215967/detailRP?yType=I) | 2026-01-12 | 2026-01-12 | 2026-01-12 |
| [2215322](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215322/detailRP?yType=I) | 2025-12-17 | 2025-12-17 | 2025-12-17 |
| [2215298](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215298/detailRP?yType=I) | 2025-12-16 | 2025-12-16 | 2025-12-16 |
| [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I) | 2025-12-10 | 2025-12-10 | 2025-12-10 |
| [2213849](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I) | 2025-10-31 | 2025-10-31 | **2025-11-01** |
| [2213598](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213598/detailRP?yType=I) | 2025-10-15 | 2025-10-15 | 2025-10-15 |
| [2213297](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213297/detailRP?yType=I) | 2025-09-25 | 2025-09-25 | 2025-09-25 |
| [2213094](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213094/detailRP?yType=I) | 2025-09-18 | 2025-09-18 | 2025-09-18 |
| [2212749](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I) | 2025-09-05 | 2025-09-05 | 2025-09-05 |
| [2212675](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212675/detailRP?yType=I) | 2025-09-03 | 2025-09-03 | 2025-09-03 |
| [2211795](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211795/detailRP?yType=I) | 2025-07-29 | 2025-07-29 | 2025-07-29 |
| [2211775](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211775/detailRP?yType=I) | 2025-07-28 | 2025-07-28 | 2025-07-28 |
| [2211766](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211766/detailRP?yType=I) | 2025-07-28 | 2025-07-28 | 2025-07-28 |
| [2211720](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211720/detailRP?yType=I) | 2025-07-25 | 2025-07-25 | 2025-07-25 |
| [2210903](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210903/detailRP?yType=I) | 2025-06-17 | 2025-06-17 | 2025-06-17 |
| [2210815](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210815/detailRP?yType=I) | 2025-06-13 | 2025-06-13 | 2025-06-13 |
| [2210633](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210633/detailRP?yType=I) | 2025-05-29 | 2025-05-29 | 2025-05-29 |
| [2210616](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210616/detailRP?yType=I) | 2025-05-28 | 2025-05-28 | 2025-05-28 |
| [2209896](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209896/detailRP?yType=I) | 2025-04-17 | 2025-04-17 | 2025-04-17 |
| [2209732](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209732/detailRP?yType=I) | 2025-04-11 | 2025-04-11 | 2025-04-11 |
| [2208339](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2208339/detailRP?yType=I) | 2025-02-21 | 2025-02-21 | 2025-02-21 |
| [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I) | 2024-12-20 | 2024-12-20 | 2024-12-20 |

공개 자료와 임시 시험 환경을 사용했다. 기존 프로젝트, 원격 배포, 서버 등록, 운영 설정은 변경하지 않았다.
