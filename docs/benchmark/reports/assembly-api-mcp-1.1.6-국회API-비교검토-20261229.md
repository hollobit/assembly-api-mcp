# assembly-api-mcp 1.1.6과 국회 의안 조회 서비스 비교

2026년 12월 29일 한국 시각 · 공개 의안과 국회 회의록으로 시험 · 프로젝트 및 운영 설정 변경 없음

**의안명·번호로 찾고 심사 경과와 표결을 확인할 때는 1.1.6을 권한다.** 1.1.5에서 지적한 세 가지가 고쳐졌다. 다만 위원회별 처리 건수와 영문 최신 의안은 `strict=true`에서도 검색 조건이 빠졌다. 이 두 집계는 3절의 `query_assembly` 입력으로 대조하는 것이 안전하다. 발언 인용에는 Korean Bill & Debate의 쪽별 근거와 문맥 조회를 함께 쓰는 것이 좋다.

## 1. 배포와 회귀 시험

[배포 변경 내역](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/docs/CHANGELOG.md#L10-L23) · [npm 1.1.6](https://registry.npmjs.org/assembly-api-mcp/1.1.6) · [공개 서버 상태](https://assembly-api-mcp.fly.dev/health)

- GitHub 기준 커밋 `37bba8c`, npm `gitHead`, 원격 서버 상태와 MCP 연결 응답을 확인했다. 처음 조회했을 때 npm에는 1.1.5가 보였으나 이후 1.1.6을 내려받아 배포 파일 무결성과 빌드 결과 `dist`의 일치를 확인했다. 원격은 버전 응답과 동작 기준이다.
- 별도 작업 폴더의 공개 소스에서 타입 검사 및 47개 파일의 자동 시험 796건을 통과했다. 아래는 실제 서버와 별도 시험을 추가한 결과다.

| 1.1.5에서 보고한 문제 | 1.1.6 실제 결과 | 판정 |
|---|---|---|
| 21대 통계에 현 대수의 위원회별 계류 표가 포함 | `mode="stats",age=21,stats_detail=true`에서 총괄 계류 0건. `pending_stats=null`과 제외 사유를 받음 | 해결 |
| 간편 상세의 대수 불일치 | 제2206772·2215126·2212749호와 제2212749호 내부 ID에 21대를 지정하면 `INVALID_PARAMETER`. 제2206772호는 로컬에서 엄격 모드를 끈 채로도 구판은 통과, 신판은 거절 | 해결 |
| 통계·상세에 적용할 수 없는 제목 조건 | `strict=true`에서 거절. 일반 모드는 `ignored_filters`와 설명에 `bill_name`을 표시 | 해결 |

**통계 범위.** 22대 총괄은 접수 24,481건, 처리 7,240건, 계류 17,241건이었다. 위원회별 계류 표의 합계는 17,273건으로 32건 차이가 난다. 원자료 `BILLCNTRSVT`는 21대와 22대를 넣어도 같은 합계다. 1.1.6은 이 표를 현 대수에만 싣고 범위와 출처를 명시한다. 두 표의 차이가 생긴 구체적 이유는 미확인이다. 19·20대 역대 표는 각각 해당 대수 1행으로 18,735건·24,996건이었다. 20대는 국회 직접 응답과 행 전체가 같았다.

**이전 버전에서 고친 기능의 유지 여부**

- 인공지능기본법 정식명으로 22대 기본 검색 40건, `bill_type="all"` 42건, `bill_type="alternative"` 2건을 확인했다. 대안은 [제2206772호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)와 [제2215126호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)다. 계류 검색은 22대 30건, 21대는 거절했다. 통합 검색과 계류 조건을 함께 지정하면 일반 모드는 `status`를 무시했다고 알리고 42건을, 엄격 모드는 오류를 반환했다.
- 두 대안의 투표 수와 찬성·반대·기권 수는 각각 264명(260·1·3)과 225명(221·0·4)으로 국회 `ncocpgfiaoituanbr`과 일치했다. 대수를 생략하거나 22대를 지정해도 같았다. 제2212749·2219516호는 `vote=null`이었다. 제2212749·2206772·2215126·2213849호의 제안이유는 공백과 줄바꿈을 제외하고 `BPMBILLSUMMARY`와 모두 일치했다.
- 4쪽 다음에 5쪽을 안내했다. `ALLBILLV2`의 ‘인공지능’ 50건 요청에서 25건으로 줄어든 뒤 안내대로 25건씩 받은 100건이 같은 서버의 20건씩 5쪽과 순서까지 일치했다. 로컬 체험 모드는 2건씩 네 쪽에 2·2·1·0건을 줬다. 이 모드로 전수 수집할 수는 없다.
- 추적 7건 중 이력을 받은 5건과 미조회 2건을 구분했다. 제2212749호에서 2건씩 요청했을 때 발의자 10명·위원회 회의 13건·회의록 4건 중 각각 2건을 담았다고 표시했다.

## 2. 같은 질의로 잰 응답 시간과 결과 일치도

각 칸은 8회 중앙값이다. 단위는 밀리초(ms)이며 작을수록 빠르다. 첫 5건은 의안번호·제안일 쌍의 집합이 국회와 같을 때만 일치로 셌다.

| 경로 | 다른 제목 8개 | 같은 제목 반복 | 같은 의안 상세 반복 | 총건수 일치 | 첫 5건 일치 |
|---|---:|---:|---:|---:|---:|
| 1.1.6 원격 | 369.96 | 48.26 | 47.40 | 8/8 | 8/8 |
| 열린국회정보 직접 | 214.37 | 135.38 | 105.12 | 기준 | 기준 |
| 공공데이터 통합 | 914.80 | 911.75 | 615.89 | 7/8 | 8/8 |
| BillLens | 2,136.64 | 1,759.17 | 2,549.83 | 4/8 | 5/8 |
| 1.1.6 로컬 체험 | 194.49 | 1.52 | 1.39 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 인증 필요 | 미측정 | 미측정 | 미측정 | 미측정 |

원격 MCP 3종 중 1.1.6이 세 항목 모두 가장 빨랐다. 국회 직접 조회는 서로 다른 제목을 검색할 때 1.1.6보다 약 156ms 빨랐다. 같은 제목이나 상세는 1.1.6에서 더 빨랐다. [설정상 개별 의안 응답을 재사용하는 시간](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/config.ts#L200-L205)은 300초다. 측정 당시 개별 요청의 캐시 적중 여부와 공개 서버의 설정값은 확인할 수 없었다.

이전 1.1.5 원격은 267.98·46.76·45.37ms였다. 이번에 다른 제목 검색이 약 102ms 늘었지만 같은 기간 국회 직접 조회도 159.68ms에서 214.37ms로 늘었다. 네트워크와 서버 상태가 달라 코드가 느려졌다고 단정하기 어렵다.

### 측정 조건

- 같은 기기에서 서비스 순서를 한 칸씩 돌려 가며 한 번에 한 요청을 보냈다. 초기 연결과 목록 탐색은 제외했다. 다른 제목 8개는 각 1회, 동일 제목·상세는 준비 1회 후 각각 8회 측정했다. 제목 8개는 각기 다른 질의이며 서버 캐시를 비우지 않았다. 각 경로 본시험 24회, 총 120회가 아래 내용 검사를 통과했다. 부가 시험은 이 집계에 넣지 않았다.
- 제목은 22대, 첫 5건 기준이다. 반복 제목은 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’이다. 상세는 [제2212749호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I)로 번호·제안일(2025-09-05)·처리일(2025-12-30)·대안반영폐기 표시를 확인했다. 내부 ID를 받는 경로에는 `PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8`을 주었다.
- 1.1.6은 `assembly_bill(bill_type="all")`과 `bill_detail(fields=["detail","lifecycle"])`을 썼다. [공개 서버](https://assembly-api-mcp.fly.dev/mcp?profile=full)의 Full 도구 11개를 확인했다. 별도 로컬 수치는 Node.js 26.12.0에서 빌드한 체험판의 표준 입출력 통신이다. 공개 서버 순위에서 제외했다.
- [열린국회정보](https://open.assembly.go.kr/)는 `ALLBILLV2(ERACO="제22대",BILL_NM=검색어)`와 `BILLINFODETAIL`, [한국 공공데이터 통합](https://github.com/hjsh200219/korea-public-data-mcp) 6.0.0은 `assembly`의 `bill_search_extended`와 `bill_detail`, [BillLens](https://github.com/yongkyu4803/NA-bills-mcp) 1.0.0은 `bills_filter(keyword=검색어)`와 `bills_get(bill_no="2212749")`을 썼다. 서버 버전은 연결 응답 기준이다.
- 각 경로의 정렬, 제공 자료, 응답량, 갱신 시각이 다르다. 총건수 차이를 곧바로 누락으로 해석할 수 없다. 첫 5건 일치는 전체 일치를 보장하지 않는다. 이번 소표본으로 장기 가동률·동시 처리량·최악의 지연은 평가하지 않았다.

### 제목별 검색 총건수

| 제목 | 국회 직접 | 1.1.6 원격 | 통합 | BillLens | BillLens 첫 5건 중 국회와 같은 번호·날짜 |
|---|---:|---:|---:|---:|---:|
| 소득세법 | 220 | 220 | 220 | 220 | 5/5 |
| 도로교통법 | 167 | 167 | 167 | 167 | 5/5 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 | 5/5 |
| 국회법 | 281 | 281 | 279 | 279 | 5/5 |
| 근로기준법 | 184 | 184 | 184 | 183 | 4/5 |
| 건축법 | 66 | 66 | 66 | 65 | 4/5 |
| 국가공무원법 | 94 | 94 | 94 | 94 | 5/5 |
| 산업안전보건법 | 155 | 155 | 155 | 154 | 4/5 |

## 3. 다음 버전에서 우선 수정할 부분

### 1순위 · 처리 완료 및 최근 본회의 검색의 위원회 조건

`assembly_bill`에 아래 입력을 주면 교육위원회를 지정해도 모든 위원회를 합친 87건이 `OK`로 나왔다. 첫 의안 제2223414호의 소관위는 재정경제기획위원회다. 위원회를 생략하거나 기획재정위원회로 바꿔도 첫 화면은 똑같다. `ignored_filters`와 경고도 없었다.

```json
{"age":22,"bill_name":"소득세법","status":"processed","committee":"교육위원회","strict":true,"page_size":5}
```

| 검색 상태 | 위원회 | 1.1.6 간편 검색 | 국회 직접 | 1.1.6 원자료 도구 |
|---|---|---:|---:|---:|
| 처리 완료 | 교육위원회 | 87 | 0 | 0 |
| 처리 완료 | 기획재정위원회 | 87 | 49 | 49 |
| 최근 본회의 | 교육위원회 | 4 | 0 | 0 |
| 최근 본회의 | 기획재정위원회 | 4 | 2 | 2 |

[조회 조건 생성부](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/tools/lite/assembly-bill.ts#L101-L115)가 일반 의원발의 검색에 맞춰 `COMMITTEE`를 사용한다. [처리 완료](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/api/catalog.generated.ts#L7509-L7522)와 [최근 본회의](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/api/catalog.generated.ts#L7671-L7684)에는 `CURR_COMMITTEE`가 필요하다. 국회에 잘못된 이름을 직접 보내도 87건·4건이 재현됐다. 일반 의원발의 검색은 교육위원회 0건, 기획재정위원회 46건, 위원회 생략 215건으로 정상이므로 일괄 치환하면 안 된다.

**지금 쓸 수 있는 방법.** `query_assembly`에 아래 입력을 쓴다. 최근 본회의는 `api_code`만 `nxjuyqnxadtotdrbw`로 바꾼다. 국회의 자료 없음 코드 `INFO-200`은 이 경로에서 `NOT_FOUND`와 0건이 된다.

```json
{"api_code":"nzpltgfqabtcpsmai","params":{"AGE":22,"BILL_NAME":"소득세법","CURR_COMMITTEE":"교육위원회"},"page_size":5}
```

**통과 기준.** 처리 완료와 최근 본회의 모두 원자료의 건수와 반환 행의 소관위가 맞아야 한다. 기본·계류·통합 검색이 각각 쓰는 위원회 조건을 그대로 보존한다. 위원회별 합계를 만들 때는 응답 행도 요청 조건과 대조한다.

### 2순위 · 영문 제목과 처리상태

```json
{"lang":"en","status":"recent","bill_name":"NonexistentBillZZ987654","age":22,"strict":true,"page_size":5}
```

- 가상 제목과 `Spec` 모두 1,485건이었다. 21대·22대 지정과 제목 없는 응답의 첫 다섯 링크도 같았다. `Spec`에서 대수를 빼도 같았다. 1.1.5와 1.1.6 로컬 체험판에서도 같은 총건수가 나왔다. 위원회 검색 오류와 영문 제목 오류는 두 버전에서 모두 확인했다.
- [영문 API 전환부](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/tools/lite/assembly-bill.ts#L288-L295)가 국문 인자 `BILL_NAME`과 `AGE`를 그대로 재사용한다. [영문 명세](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/api/catalog.generated.ts#L293-L333)에서 지원하는 검색 조건은 `BILL_NM`이다. 같은 서버의 `query_assembly`에서 아래 입력은 164건, 가상 제목은 0건으로 국회 직접 응답과 같았다. **이 수치는 대수를 한정하지 않은 결과다.**
- [공통 표시 코드](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/tools/lite/assembly-bill.ts#L50-L72)는 처리 결과 열이 없으면 계류로 채운다. 영문 첫 5행은 국회 원자료에 본회의 의결일이 있었지만 5개 모두 계류로 표시됐다. 날짜만으로 가결·부결도 단정할 수 없다. 영문 `MSESS_RSLN_DT`와 `CMIT_NM`을 그대로 표시하고, 결과 필드가 없으면 ‘결과 미제공’으로 둔다.

```json
{"api_code":"ENBCONFBILL","params":{"BILL_NM":"Spec"},"page_size":5}
```

**통과 기준.** 최종 API를 먼저 고르고 [인자 검사](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/tools/lite/bill-args.ts#L47-L66)와 변환이 동일한 조건표를 참조하도록 한다. 영문에서 명시한 대수·위원회 등 미지원 조건은 엄격 모드에서 거절하고, 일반 모드에서는 무시 목록에 넣는다. 적용 가능한 제목만 보낼 때 `Spec`과 가상 제목이 원자료와 같아야 한다.

### 3순위 · 통계 요청의 일부 실패 알림

**실제 관측.** 이번 원격 19~22대 세부 통계는 응답했다. 별도 인증키 없는 로컬 시험에서는 20대·22대 일부 기본 표가 10초 만에 시간 초과했고 `INCOMPLETE`로 표시됐다. 이 결과는 2절의 검색·상세 시간 집계와 별개다.

**로컬 모의 시험.** npm 배포본의 도구 실행기에 정상 표를 제공하고, 한 API씩 통신 예외를 발생시켰다. 실제 원격 서비스에 장애를 유발하지 않았다.

| 조건 | 호출 결과 | 확인한 차이 |
|---|---|---|
| 22대 정상 | OK | 위원회별 계류 표 있음 |
| 22대 `BILLCNTCMIT` 실패 | INCOMPLETE | 일부 실패 안내 있음 |
| 22대 `BILLCNTRSVT` 실패 | OK | 계류 표가 빠지고 실패 안내 없음 |
| 20대 정상 | OK | 역대 통계 있음 |
| 20대 `nzivskufaliivfhpb` 실패 | OK | 역대 통계가 빠지고 실패 안내 없음 |

[통계 조회부](https://github.com/hollobit/assembly-api-mcp/blob/37bba8cbd3b1c07abe5736b4732358e6d2bdbf29/src/tools/lite/bill-stats.ts#L45-L87)에서 기본 표는 오류를 보존하지만 두 보조 표는 예외와 빈 응답을 모두 `undefined`로 처리한다. 성공한 표는 그대로 제공하고, 조회 실패일 때만 `INCOMPLETE`와 실패 표 이름·재시도 안내를 넣는다. 과거 대수의 계류 표처럼 애초 대상이 아닌 경우와 정상 조회 후 자료가 없는 경우는 각각 별도 사유를 남긴다.

## 4. 서비스별 선택 기준과 장단점

- **assembly-api-mcp 1.1.6**은 의안번호로 심사·제안이유·표결·회의록 링크를 이어 보는 데 적합하다. 반복 응답이 빨랐고 부분 조회 범위를 알려준다. 기본 검색은 의원발의에 한정된다. 위원회와 영문 조건은 3절의 원자료 경로로 대조해야 한다.
- **열린국회정보**는 새 검색어와 원자료 대조에 유리하다. 개발 측에서 API별 조건명, 번호와 내부 ID 변환, 빈 결과와 오류 처리까지 관리해야 한다. 잘못된 조건명으로도 정상 목록이 올 수 있다.
- **한국 공공데이터 통합 MCP**는 현행 법령·판례와 공시를 한 곳에서 이어 찾기 좋다. 8개 검색어의 첫 5건이 국회와 모두 같았지만 국회법 총건수는 2건 적었다. 범위 차이의 원인은 미확인이다.
- **BillLens**는 22대 법안의 쉬운 요약과 주제 탐색이 장점이다. 이번에는 공개 제목 필터와 상세만 시험했다. 의미 검색 품질과 요약 정확도는 미평가다. [제2213849호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)의 제안일을 다시 확인하니 공식 기록은 2025-10-31, BillLens 목록은 2025-11-01이었다.
- **[Korean Bill & Debate MCP](https://github.com/epoko77-ai/korean-bill-debate-mcp)**는 회의록 발언, 쪽과 전후 문맥을 찾는 데 강하다. 원격 초기 연결에서 HTTP 401이 반환돼 인증 후 검색 속도나 전체 자료 범위는 확인하지 못했다. 아래는 공개 소스 1.1.3의 로컬 처리 시험이다. 원격 성능과 합산하지 않았다.

### Korean Bill & Debate로 발언 근거 확인

국회 의원발의 API에서 인공지능기본법과 비교 제목 8개에 대해 5건씩, 서로 다른 45건을 가져왔다. 1.1.6 기본 검색 첫 5건의 번호·날짜는 9개 제목 모두 일치했다. Korean Bill & Debate의 로컬 변환 결과도 번호·제목·대수·날짜가 45건 모두 맞았다. 다만 [숫자 검색 분기](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)는 대수 필터를 적용하기 전에 반환한다. 22대 의안 45건을 번호로 찾으면서 21대를 지정해도 모두 반환했다. 이 검사는 로컬 함수에 한정된다.

제2212749호에서 1.1.6이 연결한 국회 회의록 4개와 동일한 ID의 기존 공개 PDF 사본을 [발언 추출 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)로 각각 세 번 처리했다. 다운로드 시간을 뺐고 PDF 본문 읽기부터 발언과 쪽 위치 추출까지 측정했다.

| 회의일과 원문 | 쪽 | 회의 전체 발언 구간 | 의안번호가 들어간 구간 | 3회 처리 시간(ms) | 중앙값(ms) |
|---|---:|---:|---:|---|---:|
| [2025-11-17](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 0 | 158.2 · 159.2 · 157.4 | 158.2 |
| [2025-11-18](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 3 | 283.9 · 282.6 · 299.9 | 283.9 |
| [2025-11-21](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 2 | 128.7 · 127.0 · 129.5 | 128.7 |
| [2025-11-24](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 0 | 157.4 · 135.2 · 131.1 | 135.2 |

**인용에 쓸 때의 차이.** 128쪽에서 회의 전체 발언 구간 684개가 추출됐고 쪽 표시는 모두 문서 범위 안에 있었다. 발언 구간 5개에 `2212749`가 들어 있었고, 모두 앞뒤 한 구간씩을 조회할 수 있었다. 5곳을 PDF로 대조한 결과 아래처럼 나뉘었다.

- [11월 18일 회의록](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) 20쪽에서는 위원회 명칭·구성 변경 설명을, 25쪽에서는 명칭 변경에 대한 논의를 확인했다. 해당 번호가 있는 6쪽은 안건 열거 부분이다.
- [11월 21일 회의록](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) 3쪽과 18쪽은 목차나 안건 표기다. 추출된 5개 중 3개는 번호 근처의 문장만으로 특정인의 의견을 인용하기에 부적절했다. 이는 해당 의안에 관한 모든 논의 횟수나 검색 재현율을 뜻하지 않는다.

**기능 제안.** `bill_detail`의 회의록 링크에 선택적으로 문서 ID, 발언자, 쪽, 앞뒤 발언, 의안 연결 근거를 붙인다. 번호가 나타난 위치를 ‘목차·안건명’과 ‘발언 본문’으로 나누고, 여러 의안이 함께 논의된 경우에는 확인이 필요하다고 표시한다. 기본 조회는 기존대로 두고 요청한 회의록에만 추출을 수행한다.

## 부록 A. 측정 원자료

숫자는 호출 순서별 밀리초다. 다른 제목은 2절 표의 순서다. 최대는 성공한 8회 중 관측값으로 장기 성능 보장은 아니다.

| 경로 | 조건 | 측정 8회 | 중앙값 | 최대 |
|---|---|---|---:|---:|
| 1.1.6 원격 | 다른 제목 | 592.60 · 398.19 · 663.28 · 210.57 · 292.39 · 429.04 · 271.90 · 341.72 | 369.96 | 663.28 |
| 1.1.6 원격 | 동일 제목 | 45.30 · 48.83 · 46.62 · 50.12 · 48.78 · 47.74 · 49.20 · 44.33 | 48.26 | 50.12 |
| 1.1.6 원격 | 동일 상세 | 45.65 · 47.57 · 47.20 · 53.86 · 50.12 · 47.23 · 44.40 · 49.54 | 47.40 | 53.86 |
| 열린국회정보 직접 | 다른 제목 | 222.31 · 1399.11 · 253.71 · 102.75 · 135.55 · 367.99 · 150.44 · 206.43 | 214.37 | 1399.11 |
| 열린국회정보 직접 | 동일 제목 | 112.86 · 109.55 · 221.66 · 123.74 · 184.17 · 103.85 · 147.01 · 203.21 | 135.38 | 221.66 |
| 열린국회정보 직접 | 동일 상세 | 142.69 · 102.44 · 154.97 · 69.72 · 99.34 · 70.06 · 107.79 · 240.86 | 105.12 | 240.86 |
| 공공데이터 통합 | 다른 제목 | 1970.03 · 1734.03 · 911.32 · 901.10 · 918.28 · 898.67 · 1744.37 · 909.93 | 914.80 | 1970.03 |
| 공공데이터 통합 | 동일 제목 | 911.75 · 908.90 · 907.69 · 927.27 · 913.86 · 937.32 · 903.11 · 911.75 | 911.75 | 937.32 |
| 공공데이터 통합 | 동일 상세 | 626.41 · 618.11 · 6375.44 · 612.82 · 602.68 · 609.64 · 1475.19 · 613.68 | 615.89 | 6375.44 |
| BillLens | 다른 제목 | 4028.07 · 3698.81 · 2123.32 · 2530.46 · 1516.24 · 1399.23 · 1599.73 · 2149.97 | 2136.64 | 4028.07 |
| BillLens | 동일 제목 | 1750.69 · 1527.71 · 1767.65 · 1799.99 · 1376.82 · 1786.70 · 973.81 · 1835.24 | 1759.17 | 1835.24 |
| BillLens | 동일 상세 | 1394.08 · 1688.30 · 3793.61 · 2876.52 · 3253.94 · 3664.44 · 2223.14 · 1341.23 | 2549.83 | 3793.61 |
| 1.1.6 로컬 체험 | 다른 제목 | 1306.22 · 1176.72 · 197.13 · 116.30 · 191.85 · 113.59 · 126.92 · 197.74 | 194.49 | 1306.22 |
| 1.1.6 로컬 체험 | 동일 제목 | 0.72 · 1.16 · 1.53 · 1.65 · 1.33 · 1.84 · 2.49 · 1.52 | 1.52 | 2.49 |
| 1.1.6 로컬 체험 | 동일 상세 | 1.52 · 0.95 · 1.23 · 2.35 · 1.65 · 1.26 · 1.22 · 1.87 | 1.39 | 2.35 |

## 부록 B. 인공지능기본법 42건 대조

기준은 같은 날 앞서 국민참여입법센터에서 대조한 기록이다. 이번에는 세 원격 MCP에서 15건씩 세 쪽으로 전체 번호와 제안일을 다시 수집하고, 날짜가 달랐던 제2213849호는 공식 페이지에서 재확인했다. 모든 공식 페이지를 새로 조회한 것은 아니다. 의안번호를 누르면 해당 기록이 열린다.

| 의안번호 | 공식 기록 기준 | 1.1.6 | 통합 | BillLens |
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
