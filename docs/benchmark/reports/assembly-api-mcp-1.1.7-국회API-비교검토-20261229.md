# 국회 의안·회의록 조회 비교 검토 | assembly-api-mcp 1.1.7

2026년 12월 29일 한국 시간 · 개발 검토 · 열린국회정보와 MCP 4종

**의안 검색·심사·표결에는 1.1.7을 권한다. 대규모 회의의 전체 의안은 원자료를 페이지별로 받아야 한다.** 지난 버전의 검색·통계 오류는 해결됐다. 이번에는 회의 상세가 318건 중 100건만 보여 주면서 성공으로 표시한 사례와 빈 제목이 검색어를 무효화한 사례를 확인했다.

- **의안 검색**은 `assembly_bill`에서 제목을 한 칸에만 넣는다. 위원장 대안까지 포함하려면 `bill_type="all"`을 명시한다. 자동 집계는 응답의 상태와 적용하지 않은 조건을 확인한다.
- **회의에서 다룬 의안 전체**가 필요하면 `query_assembly`에서 `VCONFBILLLIST`를 사용한다. 국회가 제공하는 총건수와 수집한 고유 의안 ID 수를 대조한다.
- **누가 무엇을 말했는지**는 회의록의 실제 발언, 발언자와 쪽을 확인한다. Korean Bill & Debate의 원문 위치와 앞뒤 발언 기능이 유용하다. 안건 목록만으로 특정 법안에 대한 찬반을 추정하지 않는다.

## 1. 배포 확인과 수정 결과

[변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/docs/CHANGELOG.md#L10-L24) · [npm 배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.7) · [공개 소스](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/package.json) · [원격 서버 상태](https://assembly-api-mcp.fly.dev/health)

- GitHub와 npm의 커밋은 `3df098afc36939ffacca95c85a2edd1acc29a84f`로 일치했다. 배포 파일 무결성을 대조했고 소스에서 새로 빌드한 `dist`와 npm의 `dist`에 차이가 없었다. 형식 검사와 저장소 테스트 48개 파일, 827건이 모두 통과했다.
- 공개 서버 상태와 MCP 초기화 응답 모두 1.1.7이다. Full 모드에서 도구 11개를 확인했다. 서버가 실제로 실행 중인 모든 파일의 바이트 단위 비교는 로컬 빌드와 달리 할 수 없다.
- 1.1.6도 로컬에서 비교했다. 새 버전의 [검색 조건표](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/bill-search.ts#L46-L98)를 입력 검사와 국회 요청 생성에 함께 쓰는 변경이 이번 오류를 줄였다. 아래 국회 0건은 정상 무자료 코드 `INFO-200`을 확인한 경우다.

| 시험 | 1.1.6 로컬 | 1.1.7 원격 | 열린국회정보 |
|---|---|---|---|
| 소득세법 · 교육위원회 · 처리 완료 | 87 | 0 | 0 |
| 소득세법 · 교육위원회 · 최근 본회의 | 4 | 0 | 0 |
| 소득세법 · 기획재정위원회 · 처리 완료 | 미측정 | 49 | 49 |
| 소득세법 · 기획재정위원회 · 최근 본회의 | 미측정 | 2 | 2 |
| 영문 `Spec` | 1,485 | 164 | 164 |
| 영문 `NonexistentBillZZ987654` | 1,485 | 0 | 0 |

- 국내 검색은 `age=22`, `strict=true`, `page_size=5`에 `bill_name`, `committee`와 `status="processed"` 또는 `"recent"`를 넣었다. 국회 API `nzpltgfqabtcpsmai`와 `nxjuyqnxadtotdrbw`에 `AGE`, `BILL_NAME`, `CURR_COMMITTEE`를 사용했다. 기획재정위원회는 반환된 첫 페이지의 번호도 일치했다.
- 영문은 `status="recent", lang="en"`에 제목을 넣었다. 1.1.6에는 무시됐던 `age=22`를 함께 줬다. 1.1.7에서 이 조합은 엄격 모드로 거절됐고 대수를 빼면 `ENBCONFBILL`의 `BILL_NM` 조회와 맞았다. 일반 모드에서 대수·위원회·제안자를 함께 지정하면 미적용 목록에 올랐다. 영문 결과의 [상태 표시](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/bill-search.ts#L166-L180)도 ‘결과 미제공’으로 바뀌었다.
- [통계](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/bill-stats.ts#L114-L144)는 배포본의 네트워크 응답을 로컬에서 모의했다. 22대 `BILLCNTCMIT`, `BILLCNTRSVT`와 20대 `nzivskufaliivfhpb`를 하나씩 실패시키자 3회 모두 `INCOMPLETE`와 오류가 나왔다. 정상 대조군 2회는 `OK`였다. 실제 원격 21대에는 현재 계류 표가 빠진 사유가 표시됐고, 22대에서만 17,273건이 나왔다.

## 2. 성능과 검색 결과

총 130회 중 준비 호출 10회를 빼고 120회를 집계했다. 모든 측정 호출이 아래 유효성 검사를 통과했다. 시간은 밀리초 단위 중앙값이다. ‘첫 5건’은 제목별로 첫 페이지의 의안번호와 제안일 쌍을 순서와 관계없이 비교한 결과다.

| 경로 | 제목 8개 | 같은 제목 반복 | 같은 상세 반복 | 총건수 일치 | 첫 5건 일치 |
|---|---|---|---|---|---|
| assembly-api-mcp 1.1.7 원격 | 239.84 | 48.53 | 46.92 | 8/8 | 8/8 |
| 열린국회정보 직접 | 188.82 | 118.39 | 108.70 | 기준 | 기준 |
| 한국 공공데이터 통합 MCP | 899.38 | 919.62 | 625.45 | 7/8 | 8/8 |
| BillLens | 1,482.74 | 1,213.61 | 1,907.95 | 4/8 | 5/8 |
| 1.1.7 로컬 체험판 | 141.38 | 1.31 | 0.79 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 인증 필요 | 미측정 | 미측정 | 미측정 | 미측정 |

서로 다른 제목은 국회 직접 조회가 가장 빨랐다. 반복 검색과 상세는 응답이 확인된 원격 MCP 3종 중 1.1.7이 가장 빨랐다. 1.1.6의 이전 원격 실측 370·48·47ms와 비교하면 제목 8개는 이번에 더 짧고 반복 조회는 비슷했다. 시각·캐시·네트워크 상태가 달라 버전 변경 자체의 효과로 단정할 수 없다. 로컬은 인증키 없는 체험 모드로 처음 5행만 볼 수 있어 순위에서 제외했다.

### 제목별 총건수

| 법률명 | 열린국회정보 | 1.1.7 원격 | 통합 MCP | BillLens |
|---|---|---|---|---|
| 소득세법 | 220 | 220 | 220 | 220 |
| 도로교통법 | 167 | 167 | 167 | 167 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 |
| 국회법 | 281 | 281 | 279 | 279 |
| 근로기준법 | 184 | 184 | 184 | 183 |
| 건축법 | 66 | 66 | 66 | 65 |
| 국가공무원법 | 94 | 94 | 94 | 94 |
| 산업안전보건법 | 155 | 155 | 155 | 154 |

통합 MCP는 국회법이 2건 적었다. BillLens는 국회법·근로기준법·건축법·산업안전보건법에서 차이가 났다. 수록 범위·검색 규칙·갱신 시점별 원인은 확정하지 않았다. 총건수나 첫 페이지가 같아도 전체가 같다는 보장은 없다.

### 각 경로의 장단점

- **[assembly-api-mcp](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/README.md)**는 번호를 기준으로 제안이유·심사 경과·표결·회의록 링크까지 한 흐름으로 연결한다. 반복 조회가 빠르고 결과 누락을 알려 주는 기능이 있다. 회의 상세의 100건 제한과 빈 입력 처리는 아래와 같이 별도 보완이 필요하다. [캐시 설정](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/config.ts#L202-L204)의 단건 기본 유효기간은 300초다. 원격의 실제 설정은 확인하지 않았다.
- **[열린국회정보](https://open.assembly.go.kr/)**는 원래 필드와 총건수를 대조하기 좋고 서로 다른 제목에서 가장 빨랐다. API마다 조건명과 대수 표기, 의안번호·내부 ID가 달라 변환이 필요하다. 실제로 잘못된 위원회 인자명을 줬을 때 오류 없이 모든 위원회 결과가 나왔다.
- **[한국 공공데이터 통합 MCP](https://github.com/hjsh200219/korea-public-data-mcp)**는 의안과 법령·판례·기업공시를 함께 조사하기 좋다. 확장 검색의 첫 5건은 8개 제목 모두 맞았지만 국회법 총건수 차이가 있었고 반복 조회도 약 0.9초였다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp)**는 22대 법안을 쉬운 요약과 주제 검색으로 둘러보기에 좋다. 제목 필터와 상세를 실측했다. 의미 검색과 자동 요약 정확도는 미평가다. [제2213849호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)는 공식 페이지를 다시 확인한 결과 2025년 10월 31일이고 목록에는 11월 1일로 나왔다.
- **[Korean Bill & Debate](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/README.md)**는 회의록에서 발언의 쪽과 앞뒤 문답을 연결하고 검토보고서까지 추적하는 데 적합하다. 원격은 인증이 필요하며 로컬은 문서 준비·분석 비용이 든다. 이번 시험은 공개 코드의 처리 범위와 실제 PDF에 한정했다. 자료가 적재된 원격 검색의 속도와 포괄성은 미확인이다.

## 3. 다음 수정 우선순위와 재현 방법

### 1순위 | 회의 상세가 100건에서 멈춰도 성공으로 표시

[회의록 상세 처리](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/session-meeting.ts#L81-L115)는 의안·안건·부록을 각각 `pSize=100`으로 한 번 요청하고 행만 남긴다. [회의록 ID 처리](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/session-meeting.ts#L360-L374)가 목록 쪽 계산보다 먼저 끝난다. 회의 자체는 한 건이라 `total=1`로 보인다. 아래 두 회의 모두 `status=OK`였고 각 하위 목록의 전체 수나 잘림 경고는 없었다. `page=2, page_size=100`을 주고 받은 결과도 첫 응답과 모든 항목이 같았다.

| 회의 | 의안 반환 / 전체 | 안건 반환 / 전체 | 빠진 의안 | 빠진 안건 |
|---|---|---|---|---|
| [2025.11.30 기획재정위](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) `N053823` | 100 / 318 | 100 / 318 | 218 | 218 |
| [2025.12.16 행정안전위](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) `N053876` | 100 / 113 | 100 / 114 | 13 | 14 |

**재현** · `assembly_session`에 넣을 값

```json
{"type":"meeting","conf_id":"N053823","page":2,"page_size":100}
```

**전체 의안 수집** · `query_assembly`에 넣을 값

```json
{"api_code":"VCONFBILLLIST","params":{"CONF_ID":"N053823"},"page_size":50,"page":1}
```

1. `page`만 1부터 7까지 바꾼다. 50건씩 6회와 18건 1회로 고유 `BILL_ID` 318개가 모였다. `N053876`은 3쪽으로 113개였다. 각 목록의 첫 100개 ID와 회의 상세의 ID가 순서까지 같았다.
2. 안건 목록은 철자가 비슷한 `VCONFBLLLIST`를 사용한다. 각각 318행과 114행이 나왔다. 의안과 안건은 정렬과 개수가 다를 수 있다. 두 표를 행 번호로 합치면 안 된다.
3. 두 회의 모두 국회 직접 조회의 총건수, MCP 원자료 조회의 총건수, 실제로 모은 행 수가 같았다. 318건 의안 수집에 걸린 순수 호출 시간 합계는 약 1.98초였다. 한 번의 회의 상세는 약 0.26초였지만 100건까지였다. 이는 각각 한 번의 사례다.

**수정안** · 기본 응답에는 `bill_detail`이 쓰는 `coverage` 형식으로 의안·안건·부록별 전체와 반환량을 표시한다. 일부만 받았으면 `TRUNCATED`와 다음 호출을 안내한다. 하위 자료 조회 실패는 `INCOMPLETE`를 유지한다. 자동 시험은 99·100·101·318행, 의안과 안건 수가 다른 회의, 부록만 실패한 회의를 포함한다. 2쪽은 새 항목을 주거나 지원하지 않는다고 알려야 한다.

**관련 확인** · `assembly_session(type="meeting",conf_id="N053754",age=21)`은 22대 회의를 `OK`로 반환했다. 회의 ID를 우선하더라도 의안 상세처럼 대수 충돌을 거절하거나 적용하지 않은 조건으로 안내할 필요가 있다.

### 2순위 | 제목이 빈 문자열이면 엄격 모드에서도 검색어 소실

아래 두 요청은 모두 `assembly_bill`이다. `keyword`는 `bill_name`의 다른 이름으로 안내된다.

```json
{"age":22,"keyword":"소득세법","strict":true,"page_size":5}
```

```json
{"age":22,"keyword":"소득세법","bill_name":"","strict":true,"page_size":5}
```

- 첫 요청은 215건이다. 두 번째는 22대 의원 발의 전체 22,297건을 `OK`로 반환한다. 공백 한 칸도 같다. 가상 검색어 `NonexistentBillZZ987654`도 0건에서 22,297건으로 변했다. 국회 `nzmimeepazxkubdpn`에 `AGE=22`와 `BILL_NAME`을 넣거나 빼 대조했다. 1.1.6과 1.1.7 로컬에서도 재현됐다.
- [검사 단계](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/bill-args.ts#L40-L65)는 빈 문자열을 미입력으로 취급한다. [제목 선택](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/assembly-bill.ts#L250-L267)은 값이 null이거나 정의되지 않았을 때만 별칭을 택한다. [국회 요청 생성](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/bill-search.ts#L118-L135)에서 빈 문자열을 제거하면 제목 조건이 남지 않는다.
- **당장 쓸 방법**은 공백을 제거하고 값이 있는 한 칸만 전송하는 것이다. 구현에서는 검사·조회·다음 안내가 동일하게 정규화한 제목을 사용한다. 두 값이 다르고 모두 유효하면 지금처럼 엄격 모드에서 거절한다. 빈 값과 공백은 215건 또는 명시적 입력 오류만 허용한다.

### 3순위 | 발의자 명단 조회 실패와 실제 빈 명단을 구별

[간편 상세](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/lite/assembly-bill.ts#L76-L123)는 제안이유 실패를 알리지만 발의자 조회 예외는 무시한다. npm 배포본에서 캐시를 끄고 `BILLINFOPPSR`만 통신 오류로 모의했다. 의안번호와 국회 내부 ID 두 입력 모두 `assembly_bill`은 명단과 총수가 빠진 채 `OK`였다. 같은 조건에서 `bill_detail`은 두 번 모두 `INCOMPLETE`였다. 제안이유만 실패한 대조군은 양쪽 모두 `INCOMPLETE`였다. 운영 서버에 장애를 일으키는 시험은 하지 않았다.

- 간편 상세에서 `section_errors.proposers`를 남기고, 기본정보는 유지한다. 정상 0건과 조회 실패는 별도 시험한다.
- 공동 발의자 확인은 당분간 `bill_detail`에서 `fields=["detail","proposers"]`로 요청하고 응답 상태를 검사한다.

### 후속 개선 | 검색 안내의 조건 유지와 날짜 검증

- [확장 검색 안내](https://github.com/hollobit/assembly-api-mcp/blob/3df098afc36939ffacca95c85a2edd1acc29a84f/src/tools/shared/hints.ts#L100-L116)를 따라 21대 소득세법 검색을 넓히면 대수 인자가 빠진다. 의원안 202건에서 21대 전체 212건을 기대했지만 안내대로 호출하면 기본 22대 220건이다. 영문 `Spec` 164건에도 같은 한글 통합 검색을 제안해 0건이 됐다. 호환되는 대수·제목은 유지하고 영문에서는 이 안내를 빼는 것이 좋다.
- 영문 `Spec` 첫 5건 중 3건은 국회가 제공한 제안일보다 본회의의결일이 이르다. 국회와 1.1.7의 두 필드는 일치했다. 원자료의 날짜 의미나 정정 여부는 미확인이다. 임의로 바꾸지 말고 기간 계산에서 보류한다.

| 국회 영문 항목 | 제안일 | 본회의의결일 |
|---|---|---|
| [기록 1](https://korea.assembly.go.kr:447/portalEn/bbs/B0000149/view.do?menuNo=1500100&nttId=2494143) | FEB 24, 2023 | FEB 17, 2023 |
| [기록 2](https://korea.assembly.go.kr:447/portalEn/bbs/B0000149/view.do?menuNo=1500100&nttId=2494013) | APR 29, 2020 | APR 27, 2020 |
| [기록 3](https://korea.assembly.go.kr:447/portalEn/bbs/B0000149/view.do?menuNo=1500100&nttId=2494004) | MAR 05, 2020 | MAR 04, 2020 |

## 4. Korean Bill & Debate와 같은 문서 비교

[공개판 1.1.3](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/README.md) · [발언 추출 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99) · [번호 검색 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)

`https://korean-bill-debate-mcp.vercel.app/mcp` 초기화 요청에는 인증 전 HTTP 401이 돌아왔다. 원격 성능은 순위에서 제외했다. 대신 공개 코드의 의안 변환·검색과 회의록 발언 추출을 로컬에서 실행했다. 아래 수치는 네트워크를 제외한 PDF 읽기와 발언 구간 추출의 문서당 3회 중앙값이다.

### 같은 의안 검색

열린국회정보의 의원 발의 API에서 9개 제목별 5건씩 45건을 받아 변환한 뒤 메모리 내 데이터베이스에 적재했다. 의안번호·명칭·대수·제안일이 45건 모두 일치했다. 1.1.7 기본 검색의 첫 5건도 9개 제목 모두 국회와 의안번호·제안일이 맞았다.

- Korean Bill & Debate에서 45개 번호를 각각 검색하니 45건 모두 정확히 찾았고 적재하지 않은 번호는 0건이었다. 이 검사는 공개 서버의 보유량을 평가하지 않는다.
- 번호 검색에 `assembly_term=21`을 추가하면 22대 의안 45건이 그대로 반환됐다. 숫자만 입력한 경우 대수 필터 적용 전에 번호로 반환하기 때문이다. 같은 데이터에서 제목 ‘소득세법’에 21대 조건을 주면 0건이다. 수집 후 대수를 별도로 검증해야 한다.

### 회의록 6개에서 확인한 차이

| 2025년 회의 | 원문 쪽수 | 분리된 발언 구간 | 처리 중앙값(ms) | 확인한 내용 |
|---|---|---|---|---|
| [11월 17일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 152.6 | 제2212749호 연결 회의 |
| [11월 18일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20) | 61 | 412 | 293.7 | 해당 번호 포함 구간 3개 |
| [11월 21일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 139.4 | 해당 번호 포함 구간 2개 |
| [11월 24일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 138.6 | 제2212749호 연결 회의 |
| [11월 30일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909#page=3) | 36 | 42 | 180.5 | 회의 상세에서 빠진 218개 의안 대조 |
| [12월 16일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970#page=3) | 15 | 21 | 133.5 | 회의 상세에서 빠진 13개 의안 대조 |

**발언 근거** · [제2212749호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I)에서 1.1.7이 연결한 앞의 네 PDF는 기존에 받은 국회 공개 파일로 다시 처리했다. 총 128쪽, 684개 발언 구간에서 원문 위치를 얻었다. 번호가 들어간 5구간은 앞뒤 발언도 찾을 수 있었다. 앞선 원문 대조에서 3곳은 목차·안건 나열이었고 [11월 18일 20쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)과 [25쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=25)에는 설명과 관련 질의가 있었다. 발언 구간 684개는 회의 전체를 뜻한다.

**누락 검증** · 마지막 두 PDF는 이번에 국회에서 내려받았다. 의안 431건 중 418건은 제목에 의안번호가 있었다. 이 번호 418개 모두 PDF의 전체 텍스트에서 일치했다. 상세 응답에서 빠진 231건 중 번호가 표시된 217건과 12건도 전부 찾았다. 나머지 2건은 제목에 번호가 없는 대안이다. 예를 들어 [11월 30일 3쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909#page=3)의 101번 안건은 제2207750호다. [12월 16일 3쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970#page=3)의 102번 안건은 제2213340호다. 두 의안 모두 회의 상세의 첫 100건에는 없다.

**기능 제안** · 마지막 두 문서에서 발언 본문만 검색하면 위 418개 번호와 정확히 일치하는 번호는 0개였다. 안건 목록과 발언 본문이 분리되는 만큼 이 결과만으로 논의가 없었다고 판단할 수 없다. 의안 ID와 안건 번호로 회의를 먼저 찾고, 발언자·발언 순번·쪽·앞뒤 문답을 선택 조회하게 하는 조합이 유용하다. 목록에만 있는 근거와 토론 중의 직접 언급, 추정한 문맥을 구분해 표시한다. 기본 검색에서는 PDF를 매번 읽을 필요가 없다.

## 5. 이전 버전의 오류 재발 여부

- **검색 범위** · 인공지능기본법 정식명 기본 검색은 40건, 통합 검색은 42건, 22대 계류는 30건이었다. 21대 계류 검색은 거절했다. 통합 검색과 계류를 함께 요청하면 엄격 모드에서는 거절하고 일반 모드에서는 무시된 `status` 조건을 알려 준다. 자동 보고에는 엄격 모드를 권한다.
- **대수와 표결** · [제2206772호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)는 투표 264명 중 찬성 260·반대 1·기권 3명, [제2215126호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)는 225명 중 찬성 221·반대 0·기권 4명이다. 두 건 모두 `bill_detail`에서 대수를 생략하거나 22대로 주면 국회 `ncocpgfiaoituanbr`과 일치했다. 21대로 바꾸면 간편·상세·표결 조회에서 거절했다.
- **부분 조회** · 제2212749호 상세를 2건으로 제한하면 발의자 10명 중 2명, 위원회 회의 13건 중 2건, 회의록 4건 중 2건이 표시됐다. 키워드 추적은 7건 중 이력을 조회한 5건과 미조회 2건의 번호를 구분했다.
- **페이지 연결** · 국회식 `pIndex=4,pSize=5`의 다음 안내는 5쪽이었다. ‘인공지능’ 자료를 50건 요청해 25건으로 잘린 뒤 안내대로 25건씩 3회 더 받았다. 20건씩 5회 조회한 100건과 의안번호·순서가 모두 맞았다. 로컬 체험판은 2건씩 네 쪽에서 2·2·1·0건을 받았고 공개 원격은 2건씩 8건이 서로 달랐다.
- **제안이유** · 제2212749호·제2206772호·제2215126호·제2213849호 4건에서 공백과 줄바꿈을 제외하고 국회 `BPMBILLSUMMARY`와 일치했다.

## 부록 A. 측정 방법과 원자료

같은 기기에서 각 경로를 한 번에 하나씩 호출하고 매 회차 시작 순서를 바꿨다. 초기 연결·도구 나열은 제외했다. 서로 다른 법률명은 2절의 순서로 한 번씩 조회했다. 같은 제목과 같은 상세는 각각 한 번 준비 호출 뒤 8회씩 측정했다. 캐시를 강제로 비우지 않았으며 측정 시점의 연결·네트워크·응답량을 포함한다. 동시 요청 처리량, 장기 가동률, 개발 언어별 속도에 대한 시험은 아니다.

- 22대 통합 검색 첫 5건을 요청했다. 반복 제목은 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’이다. 검색 유효성은 5행 여부와 반복 시 총 42건을 검사했다. 상세는 번호 2212749, 제안일 2025-09-05, 처리일 2025-12-30, 대안반영폐기를 포함하는지 검사했다.
- 1.1.7 Full `https://assembly-api-mcp.fly.dev/mcp?profile=full`과 로컬 체험판은 `assembly_bill`의 `bill_type="all"`, `age=22`와 `bill_detail`의 `fields=["detail","lifecycle"]`를 사용했다.
- [열린국회정보](https://open.assembly.go.kr/)는 `ALLBILLV2`의 `ERACO="제22대"`, `BILL_NM`과 `BILLINFODETAIL`을 직접 조회했다. 상세에서 국회 내부 ID를 요구하는 곳에는 `PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8`을 넣었다. 번호를 내부 ID로 변환하는 별도 호출은 시간에 포함하지 않았다.
- 통합 MCP 6.0.0 `https://public-data.up.railway.app/mcp`의 `assembly`에서 `bill_search_extended`와 `bill_detail`을 호출했다. BillLens 1.0.0 `https://korea-bills-mcp.vercel.app/api/mcp`에서 `bills_filter`의 `keyword`와 `bills_get`의 `bill_no`를 사용했다. 제공하는 요약과 상세 항목이 달라 같은 작업의 체감 응답 시간으로만 비교한다.

### 제목 8개 · 단위 ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 |
|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.7 원격 | 505.07 | 229.02 | 227.03 | 281.21 | 203.41 | 518.45 | 250.67 | 212.47 | 239.84 |
| 열린국회정보 직접 | 228.37 | 208.27 | 304.79 | 114.78 | 150.58 | 192.74 | 107.04 | 184.90 | 188.82 |
| 한국 공공데이터 통합 MCP | 6984.83 | 1717.28 | 896.75 | 893.50 | 892.98 | 902.00 | 1738.37 | 894.30 | 899.38 |
| BillLens | 4089.54 | 1507.26 | 1222.20 | 1788.34 | 1850.11 | 1458.23 | 1446.32 | 1387.43 | 1482.74 |
| 1.1.7 로컬 체험판 | 234.84 | 139.02 | 122.61 | 155.69 | 255.34 | 143.75 | 103.20 | 111.60 | 141.38 |

### 같은 제목 · 단위 ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 |
|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.7 원격 | 52.84 | 52.39 | 48.27 | 46.65 | 48.80 | 49.65 | 46.76 | 47.84 | 48.53 |
| 열린국회정보 직접 | 137.62 | 116.03 | 199.69 | 113.51 | 116.60 | 108.56 | 120.18 | 198.14 | 118.39 |
| 한국 공공데이터 통합 MCP | 921.92 | 938.95 | 904.85 | 901.22 | 901.79 | 1331.32 | 1022.07 | 917.31 | 919.62 |
| BillLens | 1430.66 | 1034.79 | 1440.60 | 1751.96 | 1016.04 | 1048.45 | 1378.76 | 1005.63 | 1213.61 |
| 1.1.7 로컬 체험판 | 1.51 | 2.01 | 1.90 | 1.26 | 1.34 | 1.29 | 0.55 | 1.28 | 1.31 |

### 같은 상세 · 단위 ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 |
|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.7 원격 | 46.68 | 47.39 | 46.50 | 51.99 | 47.99 | 46.98 | 46.86 | 45.21 | 46.92 |
| 열린국회정보 직접 | 146.77 | 92.11 | 122.06 | 74.30 | 83.31 | 220.66 | 95.35 | 182.23 | 108.70 |
| 한국 공공데이터 통합 MCP | 620.85 | 600.97 | 607.74 | 630.05 | 613.27 | 1854.46 | 1485.03 | 669.49 | 625.45 |
| BillLens | 1306.59 | 1312.73 | 1315.55 | 1309.61 | 3990.86 | 3350.17 | 2500.34 | 2728.89 | 1907.95 |
| 1.1.7 로컬 체험판 | 0.71 | 0.87 | 0.56 | 0.62 | 0.94 | 1.10 | 0.96 | 0.66 | 0.79 |

## 부록 B. 인공지능기본법 42건 대조

이번에 세 원격 MCP에서 15건씩 3쪽을 수집했다. 세 곳 모두 42개 의안번호가 같았다. 제안일은 같은 날에 작성한 1.1.4 검토의 국민참여입법센터 대조표와 비교했다. 차이가 있는 제2213849호는 이번에 원문을 다시 확인했다. 나머지 41개 공식 페이지를 다시 열람하지는 않았다.

| 공식 의안 | 공식 대조표 | 1.1.7 | 통합 MCP | BillLens |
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

공개 자료와 임시 시험 환경으로 검토했다. 사용자 프로젝트 코드, 서버 등록, 운영 설정은 변경하지 않았다.
