# 국회 의안 검색과 회의록 근거 검토
## assembly-api-mcp 1.1.4와 국회 데이터 조회 경로 4종

2026년 12월 29일 · 한국 시간 · 공개 국회 자료 · 읽기 전용 검토

**22대 의안의 검색·처리 경과·표결은 1.1.4를 기본으로 권한다.** 여러 대수를 비교할 때는 계류안의 실제 대수를 확인하고, 의안별 표결은 대수 입력을 생략한다. 회의록에서 근거 문구가 필요하면 Korean Bill & Debate로 발언 위치를 좁힌 뒤 국회 PDF의 안건과 앞뒤 질의를 확인한다.

- **확인된 개선**　다음 쪽 안내와 부분 조회 표시가 정확해졌다. 20개 연결을 유지한 로컬 시험에서 자바스크립트 객체가 사용하는 메모리가 94.72에서 32.31 MiB로 줄었다.
- **가장 큰 잔여 위험**　21대를 지정해도 22대 계류안 30건이 정상으로 표시됐다. 또 22대 의안에 21대를 넣으면 실제 표결이 빠지면서 정상으로 표시됐다. 둘 다 1.1.3에서도 재현됐다.
- **권장 설정**　위원장 대안·정부 제출안을 포함할 때는 `bill_type="all"`을 쓴다. 계류 여부만 보려면 이 옵션을 빼고 `status="pending"`을 쓴다. 조건 무시, 결과 축약, 체험 모드 경고가 있으면 자동으로 전체 건수를 확정하지 않는다.

### 1. 성능과 정확도

각 칸은 호출 8회의 중앙값이다. 단위는 밀리초다. 동작을 확인한 원격 MCP 3종 중 1.1.4가 세 항목에서 가장 빨랐다. 원자료를 직접 요청하는 경로는 서로 다른 제목을 찾을 때 가장 빨랐다.

| 경로 | 다른 제목 8개 | 같은 제목 반복 | 같은 의안 상세 반복 | 총건수 일치 | 첫 5건 번호 일치 |
|---|---:|---:|---:|---:|---:|
| 1.1.4 원격 Full | 311.61 | 48.06 | 46.80 | 8/8 | 8/8 |
| 열린국회정보 직접 | 144.13 | 160.68 | 153.21 | 기준 | 기준 |
| 공공데이터 통합 | 1319.95 | 942.66 | 675.30 | 7/8 | 8/8 |
| BillLens | 2129.49 | 1363.66 | 1533.72 | 4/8 | 5/8 |
| 1.1.4 로컬 체험 | 212.57 | 1.33 | 1.14 | 8/8 | 8/8 |
| Korean Bill & Debate | 인증 필요 | 미측정 | 미측정 | 미측정 | 미측정 |

**해석 범위**　원격 MCP 3종과 국회 직접 조회 96회, 로컬 24회에 오류 응답은 없었다. 로컬 체험 모드는 첫 5건만 확인할 수 있어 별도 참고치다. 시간에는 통신과 응답 해석이 포함되며 연결 초기화는 제외했다. 같은 조건의 응답을 재사용할 수 있고 서버 위치·반환량과 설명의 길이도 다르다. 장기 가동률, 최대 처리량 또는 버전별 속도 차이로 일반화할 수 없다. 서로 다른 제목 시험도 서버 캐시를 비우지 않았다. [1.1.4 의안 캐시 기본값](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/config.ts#L202-L204)은 300초다.

**방법**　같은 기기와 네트워크에서 호출을 한 번씩 순서대로 실행하고 매 회차에 첫 번째 경로를 바꿨다. 반복 시험은 직전 준비 호출 1회씩을 집계에서 제외했다. 서로 다른 제목은 22대 통합 검색으로 첫 5건을 받았다. 동일 제목은 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’, 상세는 [제2212749호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I)를 사용했다. 다섯 실행 경로의 상세 응답에서 모두 의안번호·제안일 2025-09-05·본회의 의결일 2025-12-30·대안반영폐기를 확인했다. 내부 ID를 받는 경로에는 미리 확인한 ID를 넣었다. 별도 번호 변환 시간은 들어 있지 않다.

| 검색어 | 국회 총건수 | 1.1.4 원격 | 공공데이터 통합 | BillLens | BillLens 첫 5건 중 국회와 공통 |
|---|---:|---:|---:|---:|---:|
| 소득세법 | 220 | 220 | 220 | 220 | 5/5 |
| 도로교통법 | 167 | 167 | 167 | 167 | 5/5 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 | 5/5 |
| 국회법 | 281 | 281 | 279 | 279 | 5/5 |
| 근로기준법 | 184 | 184 | 184 | 183 | 4/5 |
| 건축법 | 66 | 66 | 66 | 65 | 4/5 |
| 국가공무원법 | 94 | 94 | 94 | 94 | 5/5 |
| 산업안전보건법 | 155 | 155 | 155 | 154 | 4/5 |

- 1.1.4와 통합 MCP는 첫 5건의 의안번호와 제안일 쌍이 8개 제목에서 모두 일치했다. 순서는 무관하다. 국회법은 통합 MCP와 BillLens 모두 2건 적었다.
- BillLens의 첫 5건에서 국회 목록과 달랐던 번호는 근로기준법 2223433, 건축법 2223454, 산업안전보건법 2223446이다. 검색 방식·정렬·수집 시점에 따라 차이가 날 수 있어 자료가 없다고 단정할 수 없다.
- 인공지능기본법 통합 검색은 별도로 15건씩 3쪽을 모두 읽었다. 3종의 고유 번호가 당일 공식 기록 대조표 42건과 일치했다. 제안일은 1.1.4와 통합 MCP 42/42, BillLens 41/42였다. [제2213849호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I) 공식 제안일은 2025-10-31이며 BillLens 목록은 2025-11-01이었다. 기존 대조표를 기준으로 재검사했으며 이번에 42개 웹페이지를 다시 읽은 것은 아니다.

### 2. 용도별 선택과 장단점

1. **[assembly-api-mcp 1.1.4](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/README.md)**　의안번호만 알아도 처리 경과, 회의, 제안이유, 표결을 골라 볼 수 있다. Full 프로필에는 임의의 국회 API를 부를 수 있는 `query_assembly`도 있다. 기본 검색은 의원 발의 중심이다. 정식명으로 40건, 통합 검색으로 42건이었고 차이는 위원장 대안 [제2206772호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)와 [제2215126호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)였다. 회의록 링크는 발언 단위의 직접 인용 근거와 구별해야 한다.
2. **[열린국회정보 Open API](https://open.assembly.go.kr/)**　원래 항목명과 총건수, 표결 숫자를 직접 대조하기 알맞다. 데이터셋별로 받는 대수·이름·식별자 필드가 다르다. 무인증 상태에서는 페이지 조건을 무시하고 같은 5행을 줄 수 있다. 페이지 전환과 결과 검증은 호출자가 책임진다.
3. **[한국 공공데이터 통합 MCP](https://github.com/hjsh200219/korea-public-data-mcp)**　의안과 현행 법령, 판례, 공시를 한 곳에서 찾기 편하다. 이번에는 국회 조회만 시험했다. 확장 검색의 첫 5건은 안정적이었지만 전체 건수에는 차이가 있었다. 단건은 국회 내부 ID로 조회했다.
4. **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp)**　22대 의안의 쉬운 설명과 제안이유, 의미 기반 탐색이 장점이다. 제목 필터 검색은 다른 경로보다 오래 걸렸고 일부 날짜와 총건수가 달랐다. 자동 요약의 정확도와 의미 검색의 순위 품질은 시험하지 않았다.
5. **[Korean Bill & Debate MCP](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/README.md#L313-L344)**　특정 회의의 발언, 전후 질의와 답변, 전문위원 검토보고서에 초점이 있다. 문서에 따르면 기본 8개 도구에 장기 조사용 서버를 갖추면 5개가 추가된다. 조사 진행 상태와 근거 목록을 이어 읽을 수 있다. 인증이 필요한 공개 서버의 운영 구성과 속도는 미확인이다. 발언을 해석할 때는 안건 일치 여부를 따로 봐야 한다.

#### Korean Bill & Debate의 공개 코드 실험

공개 주소의 인증 없는 초기화 요청이 HTTP 401로 끝났다. 이 응답 시간은 의안 검색에 포함하지 않았다. 대신 공개된 1.1.3 코드로 다음 두 단계만 로컬 검증했다. 두 패키지의 버전 번호는 서로 독립적이다.

- **의안 변환**　국회 의원 발의 데이터 `nzmimeepazxkubdpn`에서 위 8개 법률명과 인공지능기본법 정식명을 각각 5건씩 조회했다. [의안 변환 함수](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/bills.py#L70-L110)에서 서로 다른 45건의 의안번호·법안명·대수·제안일을 원자료와 모두 같게 변환했다. 이는 원격 검색의 누락률을 검증한 수치가 아니다.
- **발언 추출**　1.1.4에서 제2212749호로 연결된 국회 공식 회의록 PDF 4개를 내려받은 뒤 [발언 추출 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)로 문서별 3회 처리했다. PDF 읽기와 발언 분리를 측정했다. 다운로드·인증·검색 서버의 처리 시간은 제외했다.

| 국회 PDF | 쪽 | 회의 전체 발언 | 쪽 위치가 붙은 발언 | 번호 2212749가 본문에 등장한 발언 | 3회 측정값(ms) | 중앙값(ms) |
|---|---:|---:|---:|---:|---|---:|
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 107 | 0 | 153.47, 150.81, 151.88 | 151.88 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 412 | 3 | 278.77, 279.45, 282.39 | 279.45 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 140 | 2 | 130.65, 134.5, 133.01 | 133.01 |
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 25 | 0 | 133.74, 134.58, 133.22 | 133.74 |

128쪽에서 분리한 발언 684개에 모두 원문 위치가 있었다. 이 중 의안번호 문자열이 본문에 들어간 발언은 5개였다. 번호를 읽지 않고 논의한 발언도 있으므로 관련 발언이 5개뿐이라는 뜻은 아니다. 684개 전체를 그 의안에 관한 발언으로 인용해서도 안 된다. 각 쪽과 발언자, 관련성을 사람이 전수 검토하지 않았다.

### 3. 1.1.4에서 확인한 변경

[변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/docs/CHANGELOG.md#L10-L32)과 [npm 배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.4)를 확인했다. GitHub 커밋 `515f1c7cc07e64845d621f132fe2ea2502911664`과 npm의 gitHead가 일치했다. npm 압축 파일의 무결성을 확인하고 소스에서 다시 빌드한 dist와 비교해 차이가 없었다. 원격 Full 초기화에서 버전 1.1.4와 도구 11개를 확인했다. 비교 후 상태 확인에서도 1.1.4가 정상 응답했다.

| 재시험 | 결과 |
|---|---|
| 원래 API의 페이지 입력 | `ALLBILLV2`에 `params.pIndex=4, pSize=5`를 넣으면 4쪽 첫 번호가 2218002이고 다음 안내는 5쪽이다. 실제 5쪽은 2215967로 시작했다. 9쪽까지 고유 번호와 제안일이 42건 모두 일치하고 마지막 쪽에는 다음 안내가 없었다. 상충하는 중복 입력은 거부했다. |
| 응답 크기에 따른 축약 | ‘인공지능’ 100건에서 50건을 요청하자 25건과 다음 위치를 받았다. 안내에 따라 25건씩 이어 받은 결과가 20건씩 5회 받은 목록과 순서까지 같았다. |
| 키워드 이력 범위 | 인공지능기본법 7건 중 5건을 조회하고 나머지 2220070과 2220058을 `coverage.histories.not_loaded`에 표시했다. 5건 각각의 이력 17개 항목이 국회 응답과 일치했다. 공백과 빈 값은 동일하게 처리했다. |
| 상세 조회 범위 | 제2212749호의 제안자·회의·회의록에 `page_size=2`를 주면 2/10, 2/13, 2/4가 표시되고 `TRUNCATED`가 된다. 13건을 요청하면 세 그룹 모두 채워졌다. |
| 제안이유 | 2212749, 2206772, 2215126, 2213849, 2224068의 제안이유를 `BPMBILLSUMMARY` 원문과 공백·줄바꿈을 제외하고 대조해 5/5 일치했다. |
| 체험 모드 키워드 추적 | `keywords`와 `page_size=2` 조합에서 2개만 담았다. 아래 일반 제목 검색에는 같은 제한이 적용되지 않았다. |

#### 메모리 개선

같은 기기에서 버전별로 새 Node.js 프로세스를 3회씩 교대로 시작했다. 로컬 HTTP Full에 연결을 유지하면서 각 세션에서 초기화와 도구 목록 읽기를 실행했다. 각 시점에 가비지 컬렉션을 두 번 요청한 후 JS 힙 사용량의 중앙값을 기록했다. 단위는 MiB다.

| 버전 | 연결 전 | 1개 | 5개 | 10개 | 15개 | 20개 | 20개일 때 프로세스 상주 메모리 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1.1.3 | 21.96 | 26.91 | 41.99 | 59.70 | 77.25 | 94.72 | 186.40 |
| 1.1.4 | 21.94 | 26.90 | 28.85 | 30.13 | 31.23 | 32.31 | 134.75 |

20개 세션의 힙 사용량은 **65.9% 감소**했다. 각 실행에서 1개부터 20개까지의 증가분을 19로 나눈 값은 1.1.3에서 3.5692, 3.5958, 3.5687 MiB였고 1.1.4에서 세 차례 모두 0.2846 MiB였다. 세션당 증가량 중앙값이 약 92% 줄어 [도구 입력 형식을 세션 간 공유하는 수정](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/tools/shared/register.ts#L98-L109)의 효과를 확인했다. 프로세스 전체 상주 메모리와 구분해야 하며 실제 의안 동시 조회 부하나 운영 서버의 장시간 안정성은 측정하지 않았다.

### 4. 다음 수정 순서와 통과 기준

#### 1순위 · 계류안의 국회 대수를 검증

아래 입력을 `assembly_bill`에 전달했다.

```json
{"age":21,"status":"pending","bill_name":"인공지능 발전과 신뢰 기반 조성 등에 관한 기본법","page_size":50}
```

- **관측**　원격 응답은 `OK`였고 30건 모두 22대였다. 22대를 지정한 결과와 번호·순서가 같았다. 과학기술정보방송통신위원회를 추가해도 같았다. 21대 통합 검색은 0건이었다. 국회 계류 데이터 `nwbqublzajtcqpdae`에 직접 `AGE=21`을 붙여도 총 30건, 첫 5건 모두 22대였다.
- **원인과 조치**　[계류 상태의 대수 제외](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/tools/lite/assembly-bill.ts#L32-L39)와 [위원회 전용 경로](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/tools/lite/assembly-bill.ts#L282-L299)를 모두 보완한다. 현 대수 전용이면 다른 대수를 명시한 요청을 거절하고 지원 대수를 알린다. 국회에 대수 값을 보내기만 해서는 해결되지 않는다.
- **통과 기준**　21대 요청은 22대 자료를 정상으로 반환하지 않는다. 22대와 대수 생략은 정상 동작한다. 위원회 유무를 각기 시험한다. 과거 특정 시점의 계류 여부는 당시의 이력 자료를 바탕으로 별도로 계산한다.
- **연관 조건**　22대 계류 30건과 처리 12건의 합집합은 통합 42건과 같았다. 그러나 `bill_type="all"`과 `status="pending"`을 같이 쓰면 42건, `OK`, `ignored_filters=["status"]`로 돌아온다. [이미 경고는 제공한다](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/tools/lite/assembly-bill.ts#L161-L184). 자동 집계용으로 조건이 적용되지 않으면 거절하는 선택지를 권한다.

#### 2순위 · 의안과 입력 대수가 다르면 표결 누락을 차단

`bill_detail`에서 다음 입력의 `age`를 생략하거나 22와 21로 각각 바꿨다.

```json
{"bill_id":"2206772","fields":["detail","vote"],"age":21}
```

| 의안 | 대수 생략 또는 22 입력, 국회 직접 조회와 일치 | 21 입력 |
|---|---|---|
| 2206772 | 투표 264, 찬성 260, 반대 1, 기권 3 | 상세 대수는 22, 표결 필드 없음, 상태 OK |
| 2215126 | 투표 225, 찬성 221, 반대 0, 기권 4 | 상세 대수는 22, 표결 필드 없음, 상태 OK |

[입력한 대수를 우선하는 코드](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/tools/full/bill-detail.ts#L83-L86)와 [빈 표결 응답 처리](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/tools/full/bill-detail.ts#L213-L225)가 겹친다. 의안 조회로 얻은 대수와 명시값을 비교해 충돌 시 `INVALID_PARAMETER`로 반환하는 편이 안전하다. 표결 자체가 없는 경우와 조회 실패도 구분한다. 두 의안 모두 올바른 입력에서 수치가 유지되고 충돌 입력에 성공을 반환하지 않아야 한다.

#### 3순위 · 체험 모드에서 같은 페이지를 반복 수집하지 않도록 처리

로컬에서 인증키 없이 `assembly_bill`의 `bill_name`에 정식명, `bill_type="all"`, `age=22`를 넣고 `page_size=2`로 1·2·3쪽을 요청했다. 매번 같은 첫 5건을 받았다. `LIMITED` 안내가 있다. 원격 1.1.4는 2건씩 서로 다른 3쪽을 줬다. 열린국회정보 무인증 직접 요청도 같은 첫 5건을 반복했다.

[체험 모드 감지](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/api/client.ts#L100-L107) 후 첫 쪽의 반환량을 요청 크기로 제한하고, 원자료가 다음 쪽을 지원하지 않으면 명시적으로 중단한다. 통과 기준은 2건 요청 시 최대 2건, 다음 요청은 정확한 다음 2건 또는 지원 불가 안내다. `query_assembly`에도 적용한다. 자동 수집기는 답에 포함된 의안번호 집합이 반복되면 멈추도록 한다.

#### 후속 개선 · 긴 조사와 발언 인용

- 세 키워드 ‘소득세법,국회법,도로교통법’을 `page_size=100, bill_type="all", include_history=true`로 추적해 통합 후보 299개 중 149개를 돌려받았다. `TRUNCATED` 안내는 있었다. 키워드별 상위 결과를 합한 수치라 세 법률 전체 건수가 아니다. 원래 검색 조건을 포함한 다음 요청값이나 조사 결과를 고정한 이어읽기 위치를 제공하면 재수집이 쉬워진다.
- 회의록 본문은 필요할 때만 조회하는 보조 기능으로 분리한다. 발언자, 원문 쪽, 앞뒤 문답, 해당 안건으로 분류한 근거를 함께 반환하고 일괄 상정 안건은 별도 표시한다. 기본 의안 조회에 PDF 처리 비용을 더하지 않는 방법이다.
- **테스트 재현성**　Node.js 26.12.0에서 형 검사와 빌드는 통과했다. 같은 내용의 별도 임시 복사본을 `src114`라는 폴더에서 시험하면 757/758, `assembly-api-mcp`에서 시험하면 45개 파일 758/758이었다. [설치 시험의 문자열 검사](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/tests/unit/setup-run.test.ts#L98-L102)가 [복제 폴더의 절대 경로](https://github.com/hollobit/assembly-api-mcp/blob/515f1c7cc07e64845d621f132fe2ea2502911664/src/setup.ts#L28-L36)에 기대고 있다. 임의 이름의 복제 폴더에서도 등록된 명령과 실행 파일 경로를 직접 비교하는 시험을 권한다.

### 부록 A · 측정값과 재현 조건

각 행은 집계에 사용한 순서대로 적었다. 단위는 밀리초다.

| 실행 경로 | 시험 | 8회 측정값 | 준비 호출, 집계 제외 |
|---|---|---|---:|
| 1.1.4 원격 | 다른 제목 | 637.17, 357.24, 462.24, 235.29, 246.82, 514.41, 265.97, 244.34 | 없음 |
| 1.1.4 원격 | 반복 제목 | 45.59, 45.75, 46.97, 54.11, 50.26, 47.87, 48.26, 54.23 | 48.46 |
| 1.1.4 원격 | 반복 상세 | 46.11, 46.91, 57.1, 53.49, 44.81, 45.94, 49.42, 46.68 | 48.15 |
| 국회 직접 | 다른 제목 | 309.31, 148.88, 466.11, 113.4, 95.7, 139.39, 114.61, 177.88 | 없음 |
| 국회 직접 | 반복 제목 | 165.9, 131.08, 320.12, 174.25, 114.87, 155.45, 118.68, 224.63 | 125.81 |
| 국회 직접 | 반복 상세 | 129.39, 74.75, 157.36, 74.77, 211.97, 170.99, 149.05, 194.22 | 73.15 |
| 공공데이터 통합 | 다른 제목 | 1754.82, 1715.74, 1694.63, 902.38, 879.41, 945.26, 1771.26, 933.82 | 없음 |
| 공공데이터 통합 | 반복 제목 | 933.54, 933.58, 948.57, 997.92, 979.82, 936.75, 982.29, 916.81 | 929.71 |
| 공공데이터 통합 | 반복 상세 | 646.72, 691.55, 659.05, 652.59, 1415.69, 1611.13, 1424, 631.51 | 625.48 |
| BillLens | 다른 제목 | 2506.58, 1483.74, 3957.28, 2644.48, 2127.2, 2097.72, 2131.78, 1719.68 | 없음 |
| BillLens | 반복 제목 | 1444.25, 1543.29, 1001.14, 1419.19, 1065.56, 1364.1, 993.69, 1363.23 | 2164.72 |
| BillLens | 반복 상세 | 1660.5, 1312.29, 1331.21, 3780.88, 4215.09, 2979.73, 1406.95, 1381.63 | 2116.86 |
| 1.1.4 로컬 체험 | 다른 제목 | 557.28, 181.98, 355.81, 119.74, 318.91, 111.54, 243.17, 145.76 | 없음 |
| 1.1.4 로컬 체험 | 반복 제목 | 1.84, 1.33, 1.51, 1.32, 1.76, 0.65, 0.58, 0.78 | 318.18 |
| 1.1.4 로컬 체험 | 반복 상세 | 0.8, 1.46, 1.43, 1.14, 1.14, 1.07, 1.83, 1.07 | 174.72 |

- 국회 직접은 `ALLBILLV2(ERACO="제22대", BILL_NM=법률명, pIndex=1, pSize=5)`와 `BILLINFODETAIL(BILL_ID=내부ID)`를 썼다.
- 원격 `https://assembly-api-mcp.fly.dev/mcp?profile=full`과 로컬 Full은 `assembly_bill(age=22, bill_type="all", bill_name=법률명, page_size=5, page=1)` 및 `bill_detail(bill_id=내부ID, fields=["detail","lifecycle"])`를 썼다.
- 공공데이터 통합은 `assembly`의 `bill_search_extended` 및 `bill_detail`을, BillLens는 `bills_filter(keyword=법률명, limit=5, offset=0)`와 `bills_get(bill_no="2212749")`를 썼다.
- 원격 Korean Bill & Debate 주소는 `https://korean-bill-debate-mcp.vercel.app/mcp`다. [인증 방식](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/README.md#L219-L279)에 따라 인증 후 원격 검색·발언 조회를 별도로 측정해야 한다.

### 부록 B · 42건 대조 목록

국민참여입법센터의 개별 기록 링크다. 각 행의 번호와 제안일은 1.1.4와 공공데이터 통합에서 일치했다.

| 의안번호 | 기준 제안일 | BillLens 제안일 |
|---|---|---|
| [2224068](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2224068/detailRP?yType=I) | 2026-12-17 | 2026-12-17 |
| [2224027](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2224027/detailRP?yType=I) | 2026-12-16 | 2026-12-16 |
| [2220998](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220998/detailRP?yType=I) | 2026-09-01 | 2026-09-01 |
| [2220395](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220395/detailRP?yType=I) | 2026-08-03 | 2026-08-03 |
| [2220174](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220174/detailRP?yType=I) | 2026-07-27 | 2026-07-27 |
| [2220070](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220070/detailRP?yType=I) | 2026-07-21 | 2026-07-21 |
| [2220058](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220058/detailRP?yType=I) | 2026-07-21 | 2026-07-21 |
| [2220043](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220043/detailRP?yType=I) | 2026-07-20 | 2026-07-20 |
| [2219835](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219835/detailRP?yType=I) | 2026-07-08 | 2026-07-08 |
| [2219563](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219563/detailRP?yType=I) | 2026-06-26 | 2026-06-26 |
| [2219516](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219516/detailRP?yType=I) | 2026-06-25 | 2026-06-25 |
| [2219406](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219406/detailRP?yType=I) | 2026-06-22 | 2026-06-22 |
| [2218933](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218933/detailRP?yType=I) | 2026-05-12 | 2026-05-12 |
| [2218919](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218919/detailRP?yType=I) | 2026-05-11 | 2026-05-11 |
| [2218268](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218268/detailRP?yType=I) | 2026-04-13 | 2026-04-13 |
| [2218002](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218002/detailRP?yType=I) | 2026-03-31 | 2026-03-31 |
| [2217784](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2217784/detailRP?yType=I) | 2026-03-26 | 2026-03-26 |
| [2216804](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216804/detailRP?yType=I) | 2026-02-12 | 2026-02-12 |
| [2216516](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216516/detailRP?yType=I) | 2026-02-03 | 2026-02-03 |
| [2216221](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216221/detailRP?yType=I) | 2026-01-22 | 2026-01-22 |
| [2215967](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215967/detailRP?yType=I) | 2026-01-12 | 2026-01-12 |
| [2215322](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215322/detailRP?yType=I) | 2025-12-17 | 2025-12-17 |
| [2215298](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215298/detailRP?yType=I) | 2025-12-16 | 2025-12-16 |
| [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I) | 2025-12-10 | 2025-12-10 |
| [2213849](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I) | 2025-10-31 | **2025-11-01** |
| [2213598](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213598/detailRP?yType=I) | 2025-10-15 | 2025-10-15 |
| [2213297](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213297/detailRP?yType=I) | 2025-09-25 | 2025-09-25 |
| [2213094](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213094/detailRP?yType=I) | 2025-09-18 | 2025-09-18 |
| [2212749](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I) | 2025-09-05 | 2025-09-05 |
| [2212675](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212675/detailRP?yType=I) | 2025-09-03 | 2025-09-03 |
| [2211795](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211795/detailRP?yType=I) | 2025-07-29 | 2025-07-29 |
| [2211775](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211775/detailRP?yType=I) | 2025-07-28 | 2025-07-28 |
| [2211766](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211766/detailRP?yType=I) | 2025-07-28 | 2025-07-28 |
| [2211720](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211720/detailRP?yType=I) | 2025-07-25 | 2025-07-25 |
| [2210903](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210903/detailRP?yType=I) | 2025-06-17 | 2025-06-17 |
| [2210815](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210815/detailRP?yType=I) | 2025-06-13 | 2025-06-13 |
| [2210633](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210633/detailRP?yType=I) | 2025-05-29 | 2025-05-29 |
| [2210616](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210616/detailRP?yType=I) | 2025-05-28 | 2025-05-28 |
| [2209896](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209896/detailRP?yType=I) | 2025-04-17 | 2025-04-17 |
| [2209732](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209732/detailRP?yType=I) | 2025-04-11 | 2025-04-11 |
| [2208339](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2208339/detailRP?yType=I) | 2025-02-21 | 2025-02-21 |
| [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I) | 2024-12-20 | 2024-12-20 |

검토를 위해 임시 복사본과 공개 데이터로만 실행했다. 대상 프로젝트, 서버 설정, 상시 연결과 인증정보는 변경하지 않았다.
