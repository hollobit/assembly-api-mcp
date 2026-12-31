# 국회 의안과 회의록 검색 비교 · assembly-api-mcp 1.1.8

2026년 12월 30일 한국 시간 | 열린국회정보 직접 조회와 MCP 4종

**의안 검색과 표결 확인에는 1.1.8을 권한다. 회의록을 모을 때는 회의 ID별로 쪽 크기를 고정하고, 검색 기간을 국회 대수별로 나눠야 한다.** 날짜별 회의 목록에 보이는 안건 수는 일부만 센 값일 수 있다. 발언을 인용할 때는 Korean Bill & Debate의 발언 구간과 국회 PDF를 대조하는 방법이 유용하다.

- [변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/docs/CHANGELOG.md#L10-L24)과 [npm 배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.8)의 커밋은 `ef6c13c4dee25a95fcaf5ca47eff238a073649d0`이다. 배포 파일의 무결성을 검증하고 같은 소스로 다시 빌드한 `dist`와 대조했다. 차이가 없었다.
- 원격 Full 연결에서 1.1.8, 도구 11개를 확인했다. 별도 임시 작업 공간에서 타입 검사와 빌드가 성공했고 자동 시험 49개 파일, 844건이 통과했다.
- 기능 시험, 실제 원격 호출 시간, 로컬 모의 장애, 내려받아 둔 국회 회의록 분석을 구분했다. 프로젝트와 운영 설정은 변경하지 않았다.

## 1. 1.1.7에서 지적한 문제는 어떻게 바뀌었나

| 검증 항목 | 1.1.7에서 관찰한 문제 | 1.1.8 재시험 결과 |
|---|---|---|
| 회의 상세 | 100건에서 잘리고 2쪽도 같은 의안 | 원격에서 기본 100건씩 3개 회의의 의안 1,195행을 모두 수집했다. 각 회의 안에서 의안 ID 중복이 없었다. 일부만 담은 쪽은 `TRUNCATED`와 `coverage`를 반환했다. |
| 제목 빈칸 | `keyword`가 빈 `bill_name`에 가려져 22,297건 | `keyword="소득세법"`에 제목을 생략하거나 빈 문자열·공백으로 줘도 세 경우 모두 215건. 가상 검색어 0건. 실제 제목이 서로 충돌하면 엄격 모드에서 거절했다. |
| 발의자 명단 통신 실패 | 간편 조회에 명단이 빠져도 `OK` | 로컬에서 `BILLINFOPPSR`만 실패시키자 번호·내부 ID 두 경로 모두 `INCOMPLETE`와 `section_errors.proposers`를 반환했다. [처리 코드](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/src/tools/lite/assembly-bill.ts#L112-L138) |
| 검색 범위 확대 | 21대 검색 후 안내에서 대수 누락 | 소득세법 21대 의원 발의 202건에서 안내를 따라 통합 검색한 212건이 국회 21대와 일치했다. 22대는 220건이다. 영문 `Spec` 결과에 한글 확장 안내도 없었다. |
| 회의 대수 | 22대 회의 ID로 21대 요청 가능 | `N053754`에 21대를 지정하자 `INVALID_PARAMETER`를 반환했다. 22대와 대수 생략은 성공했다. |

회의별 원격 상세의 첫 쪽과 후속 쪽을 합쳤다. 마지막 쪽도 `TRUNCATED`일 수 있다. 최상위 `total=1`은 회의 1건을 의미한다. 하위 목록의 전체 수는 `coverage.bills.total`과 `coverage.agenda.total`을 따로 본다.

| 회의와 원문 | 의안 수집 | 안건 수집 | 호출 수 | 호출 시간 합계 |
|---|---|---|---:|---:|
| [기재위 N053823](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) · 2025-11-30 | 100+100+100+18 = 318 | 318 | 4 | 278.81ms |
| [기재위 N053822](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55908) · 2025-11-30 | 100×7+64 = 764 | 764 | 8 | 2,346.79ms |
| [행안위 N053876](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) · 2025-12-16 | 100+13 = 113 | 100+14 = 114 | 2 | 110.11ms |

세 회의 모두 국회 직접 조회 총수와 비교했다. N053823·N053876은 `query_assembly`로 별도 수집한 의안 ID 431개와 안건명 432개가 상세와 순서까지 일치했다. N053822는 반환 범위와 중복, 원자료 총수를 확인했다. 합계 시간은 각 쪽 한 번씩의 응답 시간만 더했다. 캐시 상태가 다르므로 처리량 추정에는 쓰지 않는다. 의안을 회의 간 합산한 1,195행은 관계 건수다. 하나의 의안이 여러 회의에 등장할 수 있다.

## 2. 실제 사용 중 결과를 바꾸는 문제

### 우선 1 · 국회 대수가 바뀌는 구간의 회의 누락

[회의 조회 코드](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/src/tools/lite/session-meeting.ts#L256-L284)는 조회 첫 날짜로 대수를 정해 전 기간에 쓴다. [대수 계산](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/src/tools/shared/terms.ts#L19-L33)은 월 단위 입력에서 그달 말일을 기준으로 한다. 사용자가 대수를 지정하지 않았을 때 아래 차이가 두 번 재현됐다.

```json
{"type":"meeting","meeting_type":"본회의","date_from":"2024-05-28","date_to":"2024-06-05"}
```

- 위 `assembly_session` 요청은 `OK`로 [5월 28일 제21대 본회의](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=48064) 1건만 반환했다. [6월 5일 제22대 본회의](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52038)가 빠졌다. 국회 `nzbyfwhwaoanttzje`에는 두 날짜에 각각 안건 25행과 5행이 있었다.
- 5월 28~29일은 `age=21`, 5월 30일~6월 5일은 `age=22`로 나누면 두 회의 `053844`와 `053846`이 모두 나온다. `date_from="2024-05"`도 자동 추정은 0건, 21대 지정은 [5월 2일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=48063)과 28일 2건이다.
- **수정 제안** · 대수 미지정 시 조회 구간을 임기 경계로 나누고 각 구간을 따로 조회한다. 회의 ID로 합친 다음 날짜순 정렬과 페이지 처리를 한다. 대수를 명시한 경우 그 범위를 유지한다. 월·연도 입력도 중간에 임기가 바뀌는지 검사한다.

### 우선 2 · 다음 쪽 안내가 50건을 건너뛰는 경우

[안내 생성](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/src/tools/lite/session-meeting.ts#L118-L146)은 다음 쪽의 `page`만 넣고 `page_size`를 생략한다. 첫 쪽을 50건으로 받은 뒤 안내문을 그대로 새 요청에 쓰면 기본값 100으로 돌아간다.

```json
{"type":"meeting","conf_id":"N053823","page":1,"page_size":50}
```

두 번째 요청에서는 아래처럼 쪽 크기를 명시해야 한다.

```json
{"type":"meeting","conf_id":"N053823","page":2,"page_size":50}
```

| 회의 | 안내대로 2쪽부터 크기 생략 | 50건을 유지한 2쪽 | 빠진 의안의 예 |
|---|---|---|---|
| N053823 | 1~50, 101~318로 268건 | 51~100 | [제2205195호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2205195/detailRP?yType=I) |
| N053876 | 1~50, 101~113으로 63건 | 51~100 | [제2209838호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209838/detailRP?yType=I) |

두 경우 모두 실제 1쪽과 안내가 가리킨 2쪽 이후의 응답을 합쳐 확인했다. 2쪽에 50을 명시하면 첫 100건이 원자료와 일치한다. 기본 100건을 처음부터 유지해도 된다.

- **원자료 안내도 수정 필요** · 자동 안내가 `VCONFBILLLIST·VCONFBLLLIST`를 한 개의 `api_code`로 제시한다. 그대로 호출하면 `INVALID_PARAMETER`가 나온다. 아래 `query_assembly` 입력을 한 번에 하나씩 사용한다. 첫 번째는 의안, 두 번째는 안건이다.

```json
{"api_code":"VCONFBILLLIST","params":{"CONF_ID":"N053823"},"page":1,"page_size":50}
```

```json
{"api_code":"VCONFBLLLIST","params":{"CONF_ID":"N053823"},"page":1,"page_size":50}
```

- **수정 제안** · 실제 적용된 `page_size`와 `page`, 회의 ID를 구조화된 다음 호출 인자에 넣고 원자료 호출을 목록별로 분리한다. 첫 쪽의 반환 수가 50이면 다음 시작은 51이어야 한다. 마지막 쪽은 다음 요청이 없음을 표시한다. 체험 모드에서는 5건만 받은 뒤 안내된 2쪽이 0건이므로 전체 수집 안내 대신 한도를 표시한다.

### 우선 3 · 하루 500건을 넘는 안건의 부분 집계

```json
{"type":"meeting","meeting_type":"위원회","committee":"기획재정위원회","date_from":"2025-11-30"}
```

[회의 목록](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/src/tools/lite/session-meeting.ts#L265-L305)은 국회 `ncwgseseafwbuheph`의 총 1,082행 중 500행을 가져와 회의별로 묶고 `OK`와 일부 조회 안내문을 함께 반환했다. N053823은 318건으로 맞았으나 N053822는 실제 764건 중 182건만 집계됐다. 회의 목록을 1개씩 나눠 2쪽을 받아도 182건이었다. 하루로 좁혀도 582건 차이가 남는다.

**지금 쓸 방법** · 회의 ID별로 상세를 받아 `coverage.agenda.total`과 실제 행 수를 대조한다. 누락된 회의가 있는지도 확인하려면 원자료를 끝까지 읽어야 한다. **수정 제안** · 안건 원자료의 다음 쪽을 먼저 읽고 회의별로 묶는다. 상한을 둔다면 `TRUNCATED`와 원자료 전체·조회 수를 함께 내보내고, 회의별 안건 수가 부분 집계임을 표시한다.

### 우선 4 · 소위원회 전용 목록의 빈 결과

```json
{"type":"meeting","meeting_type":"소위원회","date_from":"2025-11-18","committee":"과학기술정보방송통신위원회","age":22}
```

원격 결과는 `NOT_FOUND`였다. 같은 날짜에 `meeting_type="위원회"`로 조회하면 안건 54건의 [정보통신방송법안심사소위원회](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839)가 나온다. 회의 ID `N053754`를 지정해도 소위원회명이 확인된다. [전용 조회](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/src/tools/lite/session-meeting.ts#L26-L36)에서 쓰는 국회 `VCONFSUBCCONFLIST`의 제22대 33행을 모두 확인했으며 서로 다른 회의 ID는 32개였다. 여기에 해당 회의가 없다. 1.1.8이 국회 전용 목록에 있는 행을 자체적으로 누락했다는 증거는 없다.

**수정 제안** · 전용 결과가 비면 일반 위원회 목록에서 같은 날짜와 소위원회명을 확인하고, 상세의 `SB_CMIT_NM`을 대조한 뒤 출처와 함께 표시한다. 0건의 적용 범위를 응답에 명시한다.

## 3. 같은 질의로 비교한 응답 시간과 일치도

시간은 성공한 응답의 중앙값이며 단위는 ms다. 1,000ms가 1초다. 첫 5건은 의안번호와 제안일을 묶은 다섯 쌍이 순서와 무관하게 모두 일치한 검색어 수다.


| 조회 경로 | 다른 제목 8개 | 같은 제목 반복 | 같은 상세 반복 | 성공 | 총건수 일치 | 첫 5건 일치 |
|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.8 원격 | 339.92 | 46.65 | 45.17 | 24/24 | 8/8 | 8/8 |
| 열린국회정보 직접 | 185.83 | 185.36 | 100.66 | 24/24 | 기준 | 기준 |
| 한국 공공데이터 통합 MCP | 908.49 | 896.14 | 638.43 | 24/24 | 7/8 | 8/8 |
| BillLens | 1,609.39 | 1,489.47 | 1,337.45 | 23/24 | 4/8 | 5/8 |
| 1.1.8 로컬 체험판 | 151.70 | 1.44 | 1.33 | 24/24 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 인증 필요 | 미측정 | 미측정 | 미측정 | 미측정 | 미측정 |

**해석** · 서로 다른 제목은 국회 직접 조회가 가장 빨랐고, 같은 제목과 상세 반복은 1.1.8 원격이 가장 빨랐다. 원격 MCP끼리 비교하면 측정한 세 항목 모두 1.1.8이 가장 빨랐다. 로컬 체험판은 네트워크 왕복과 제공 범위가 달라 순위에서 뺐다. 인증 전 401은 검색 오류로 집계하지 않았다.

[1.1.7 소스](https://github.com/hollobit/assembly-api-mcp/tree/3df098afc36939ffacca95c85a2edd1acc29a84f) 기준으로 12월 29일에 별도 측정한 원격 중앙값은 제목 8개 240ms, 같은 제목 49ms, 상세 47ms였다. 이번에는 각각 약 340ms, 47ms, 45ms였다. 서로 다른 제목의 시간이 약 100ms 늘었지만 두 버전을 동시에 번갈아 측정한 실험은 아니다. [의안 캐시 기본값은 300초](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/src/config.ts#L202-L204)이며 서버 캐시 상태·접속 경로·부하를 통제하지 않았다. 이 차이만으로 성능 저하나 개선의 원인을 특정할 수 없다.

### 서비스별 장단점과 선택

- **[assembly-api-mcp 1.1.8](https://github.com/hollobit/assembly-api-mcp/blob/ef6c13c4dee25a95fcaf5ca47eff238a073649d0/README.md)** · 의안번호나 내부 ID로 제안이유, 처리 경과, 표결과 회의록을 이어 보기 좋다. 여러 쪽의 회의를 모으거나 대수가 바뀌는 시기를 조회할 때는 2절의 확인이 필요하다. 기본 검색은 의원 발의 중심이다. 위원장 대안도 포함하려면 `bill_type="all"`을 명시한다.
- **[열린국회정보](https://open.assembly.go.kr/)** · 국회가 제공하는 총건수와 원래 항목을 확인하기 가장 좋다. 데이터별로 다른 매개변수와 페이지, 의안 ID 연결을 직접 처리해야 한다. 이번 무인증 직접 조회는 첫 5행과 총건수 중심이다. 전체 42건은 원격 MCP에서 별도 원자료 조회를 거쳐 기존 대조표와 비교했다.
- **[한국 공공데이터 통합 MCP](https://github.com/hjsh200219/korea-public-data-mcp)** · 6.0.0. 법령·판례·기업공시까지 함께 조사하는 업무에 맞는다. 8개 제목의 첫 5건은 모두 맞았지만 국회법은 279건으로 국회 281건과 달랐다. 원인이 자료 갱신 시점인지 검색 범위인지는 미확인이다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp)** · 1.0.0. 제22대 법안의 쉬운 요약과 주제 검색을 지원한다. 정식명 대신 개념으로 자료를 찾는 출발점에 유용하다. 이번에는 제목·번호 검색만 시험했다. 의미 검색 품질과 요약의 사실 정확도는 별도 평가가 필요하다. 첫 소득세법 검색은 3,874.18ms 후 서버가 질의 시간 초과를 반환했다. 별도 재시도에서 2,204.04ms로 220건을 확인했다. 재시도는 일치도에만 썼다.
- **[Korean Bill & Debate MCP](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/README.md)** · 법안과 검토보고서, 회의록 발언, 질의응답의 근거를 연결하는 데 강점이 있다. 원격은 [인증 절차](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/docs/mcp-clients.md)가 필요하다. 공개 코드의 로컬 시험 범위와 주의점은 4절에 적었다.

### 법률명별 조회 총수


| 법률명 | 국회 직접 | 1.1.8 원격 | 통합 MCP | BillLens | BillLens 첫 5건 일치 여부 |
|---|---|---|---|---|---|
| 소득세법 | 220 | 220 | 220 | 220 | 일치 |
| 도로교통법 | 167 | 167 | 167 | 167 | 일치 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 | 일치 |
| 국회법 | 281 | 281 | 279 | 279 | 일치 |
| 근로기준법 | 184 | 184 | 184 | 183 | 다름 |
| 건축법 | 66 | 66 | 66 | 65 | 다름 |
| 국가공무원법 | 94 | 94 | 94 | 94 | 일치 |
| 산업안전보건법 | 155 | 155 | 155 | 154 | 다름 |

## 4. Korean Bill & Debate와 회의록 근거 대조

공개 원격 `https://korean-bill-debate-mcp.vercel.app/mcp`에서 인증 전 초기화 요청에 HTTP 401이 왔다. [공개 코드 1.1.3](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/pyproject.toml)로 시험했다. 공개 서버의 검색 속도·전체 수록 범위·인증 후 동작은 미확인이다.

**의안 검색** · 국회 의원 발의 API `nzmimeepazxkubdpn`에서 법률명 9개에 대해 5건씩 가져왔다. 1.1.8 기본 검색도 9개 제목의 첫 5건이 의안번호와 제안일 기준으로 모두 일치했다. Korean Bill & Debate에 같은 45건을 메모리 데이터베이스로 넣자 번호·법안명·대수·제안일이 45건 모두 유지됐다. 번호 검색도 모두 성공했다. 이는 제한된 원자료로 변환과 검색 동작을 시험한 결과다.

[숫자 검색 경로](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)는 번호를 찾으면 대수 조건을 적용하기 전에 반환한다. 22대 의안번호 45개에 `assembly_term=21`을 넣어도 모두 돌아왔다. 반면 21대 제목 검색 ‘소득세법’은 같은 표본에서 0건이었다. 대수별 조사는 반환된 대수를 한 번 더 대조한다. 이번 1.1.8은 제2206772호와 제2215126호에 21대를 지정한 요청을 거절했다.

**국회 회의록** · 1.1.8에서 연결한 공식 PDF를 로컬에서 읽고 [발언 구간과 쪽을 추출](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)했다. 다운로드와 서버 검색 시간은 제외했다. 문서마다 PDF 텍스트 해석과 발언 분리까지 세 번 실행했다. 발언 구간 수는 회의 전체 기준이며 특정 법안에 대한 찬반 발언 수가 아니다.


| 국회 PDF | 회의일 | 쪽 | 발언 구간 | 처리 시간 3회(ms) | 중앙값(ms) |
|---|---|---|---|---|---|
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 2025-11-17 | 26 | 107 | 171.7, 169.6, 184.6 | 171.7 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 2025-11-18 | 61 | 412 | 300.7, 301.7, 293.3 | 300.7 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 2025-11-21 | 19 | 140 | 141.7, 153.7, 148.6 | 148.6 |
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 2025-11-24 | 22 | 25 | 157.9, 143.9, 144.4 | 144.4 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 2025-11-30 | 36 | 42 | 181.8, 181.7, 186.2 | 181.8 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 2025-12-16 | 15 | 21 | 137.0, 133.8, 130.1 | 133.8 |

- **179쪽과 발언 구간 747개** · [제2212749호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I)에 연결된 첫 네 문서는 128쪽, 발언 구간 684개다. 추출 구간의 텍스트에 의안번호가 나온 5곳에서 앞뒤 구간을 확인했다. 3곳은 안건 나열·목차·일괄 처리 문맥이다. [11월 18일 20쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)과 [25쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=25)에서 위원회 명칭 변경에 관한 설명과 의견을 확인할 수 있다. PDF 전체에서 이 번호가 나온 횟수와 발언 구간 수는 다르다.
- **회의와 의안을 먼저 연결해야 하는 이유** · 마지막 두 PDF에 대응하는 원자료 의안 318행과 113행에서 ‘의안번호’ 뒤에 22로 시작하는 7자리 숫자가 적힌 서로 다른 번호 309개와 109개를 추렸다. PDF 전체 텍스트에는 각각 309개와 109개가 전부 있었으나 발언 본문만 검색하면 해당 번호가 하나도 없었다. 발언에서 번호가 안 잡혀도 안건 목록에 올라 있을 수 있다.
- **기능 제안** · 기본 검색은 지금처럼 빠르게 유지한다. 요청 시에만 의안 ID로 회의와 안건을 연결하고, 발언자·발언 순번·원문 쪽·앞뒤 문답을 붙인다. 안건 등재, 발언 중 번호의 직접 언급, 문맥으로 추정한 관련성을 구분한다. 번호만으로 개별 의안과 발언을 자동 연결하지 않는다.

## 5. 기존 조회 기능 추가 검증

- **의안 범위** · ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’은 의원 발의 40건, 위원장 대안 [제2206772호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)와 [제2215126호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)까지 합쳐 42건이었다. 계류 검색은 22대 30건, 21대는 입력을 거절했다. `bill_type="all"`과 `status="pending"`을 함께 전달하면 엄격 모드는 거절하고 일반 모드는 `ignored_filters`에 상태를 표시하며 42건을 반환했다. 자동 집계에서는 엄격 모드가 적합하다.
- **표결** · 국회 `ncocpgfiaoituanbr`의 투표·찬성·반대·기권 수와 일치했다. 제2206772호는 264명 중 260·1·3명, 제2215126호는 225명 중 221·0·4명이다. 대수를 맞추거나 생략했을 때 결과가 같았다.
- **제안이유와 이력** · 제2212749호·제2206772호·제2215126호·제2213849호의 제안이유는 공백을 제외하고 국회 `BPMBILLSUMMARY` 원문과 일치했다. 7건의 추적 요청에서 이력을 조회한 5건과 미조회 2건을 구분했다. 회의 13건 중 2건만 반환한 상세 응답도 부분 조회로 표시했다.
- **기존 검색 오류** · 소득세법 처리안은 교육위원회 0건, 기획재정위원회 49건이었다. 영문 `Spec`은 164건으로 국회와 같았다. 로컬 모의 통계 오류 세 경우는 모두 `INCOMPLETE`였다.
- **수집 한도** · 원격에서 ‘인공지능’ 원자료의 앞 100건은 두 가지 쪽 크기로 수집한 의안번호 순서가 같았고 중복이 없었다. 로컬 무인증 일반 검색은 2건씩 4쪽을 요청해 2·2·1·0건을 받았다. 원격은 2·2·2·2건이었다.

## 부록 A. 성능 시험을 다시 하는 방법

한 기기에서 5개 경로를 한 번에 하나씩 호출하고 매회 시작 경로를 바꿨다. 연결 초기화와 도구 목록 조회를 제외하고, 요청 직전부터 응답을 받아 해석할 때까지 측정했다. 경로별로 제목 8개, 같은 법률명 8회, 같은 의안 상세 8회를 측정했다. 반복 두 항목의 준비 호출 각 1회를 포함해 총 130회, 본측정은 120회다. 측정 항목에 따라 응답량이 달라 순수 서버 계산 시간을 뜻하지 않는다.

- 첫 항목은 위 법률명별 표의 순서대로 22대 통합 검색을 했다. 반복 제목은 인공지능기본법 정식명이다. 제목 조회는 첫 5행을 요청했다. 전체 42건 검증은 별도로 15건씩 세 쪽을 수집했다.
- 상세는 제2212749호, 국회 내부 ID `PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8`이다. 각 응답에서 번호·제안일·처리일·대안반영폐기를 확인했다. 이 시험에서 1.1.8은 기본정보와 처리 경과만 요청했다. 표결이나 PDF 처리까지 포함한 시간은 아니다.
- 국회 원자료는 `https://open.assembly.go.kr/portal/openapi/`의 `ALLBILLV2`에 `ERACO=제22대`와 `BILL_NM`, `BILLINFODETAIL`에 `BILL_ID`를 보냈다.
- 1.1.8은 `https://assembly-api-mcp.fly.dev/mcp?profile=full`과 npm 배포판 로컬 표준 입출력에서 `assembly_bill`의 `age=22, bill_type="all", bill_name` 및 `bill_detail`의 `bill_id, fields=["detail","lifecycle"]`를 사용했다.
- 통합 MCP는 `https://public-data.up.railway.app/mcp`에 `assembly`의 `bill_search_extended`와 `bill_detail`을 요청했다. BillLens는 `https://korea-bills-mcp.vercel.app/api/mcp`에 `bills_filter`의 `keyword`, `bills_get`의 `bill_no`를 사용했다.
- 한 시점의 표본이다. 장기 가동률, 동시 접속 성능, 정식 키를 넣은 로컬 처리량, Korean Bill & Debate의 인증 후 원격 지연은 미확인이다.

### 제목 8개 · ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최장 성공 |
|---|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.8 원격 | 575.16 | 253.95 | 300.28 | 324.87 | 519.18 | 540.42 | 354.97 | 273.67 | 339.92 | 575.16 |
| 열린국회정보 직접 | 244.10 | 261.35 | 246.96 | 117.67 | 125.43 | 171.70 | 116.38 | 199.97 | 185.83 | 261.35 |
| 한국 공공데이터 통합 MCP | 2048.09 | 1644.37 | 894.02 | 922.96 | 829.08 | 880.77 | 1633.99 | 874.02 | 908.49 | 2048.09 |
| BillLens | 시간 초과 3,874.18 | 3048.65 | 1895.65 | 1609.39 | 1352.59 | 1062.41 | 2174.80 | 1358.22 | 1609.39 | 3048.65 |
| 1.1.8 로컬 체험판 | 358.85 | 148.35 | 125.76 | 136.62 | 321.63 | 155.05 | 185.76 | 102.49 | 151.70 | 358.85 |

### 같은 제목 · ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최장 성공 |
|---|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.8 원격 | 44.35 | 47.85 | 45.45 | 44.03 | 43.71 | 48.61 | 50.72 | 163.02 | 46.65 | 163.02 |
| 열린국회정보 직접 | 235.93 | 158.81 | 213.34 | 137.44 | 157.20 | 104.91 | 211.90 | 220.00 | 185.36 | 235.93 |
| 한국 공공데이터 통합 MCP | 939.09 | 895.10 | 936.89 | 851.47 | 897.19 | 885.02 | 944.73 | 892.26 | 896.14 | 944.73 |
| BillLens | 1450.42 | 1407.44 | 2204.48 | 2424.11 | 1813.47 | 978.04 | 992.12 | 1528.51 | 1489.47 | 2424.11 |
| 1.1.8 로컬 체험판 | 1.73 | 1.49 | 1.67 | 1.47 | 1.24 | 1.36 | 1.42 | 1.18 | 1.44 | 1.73 |

### 같은 상세 · ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최장 성공 |
|---|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.8 원격 | 43.85 | 44.13 | 45.93 | 107.59 | 50.49 | 44.08 | 44.41 | 47.36 | 45.17 | 107.59 |
| 열린국회정보 직접 | 78.79 | 70.36 | 414.78 | 115.20 | 133.67 | 82.12 | 86.11 | 158.38 | 100.66 | 414.78 |
| 한국 공공데이터 통합 MCP | 598.40 | 598.37 | 724.57 | 664.62 | 650.47 | 586.34 | 684.66 | 626.40 | 638.43 | 724.57 |
| BillLens | 1337.22 | 1325.41 | 1272.10 | 1342.12 | 1372.33 | 1337.69 | 1356.97 | 1306.89 | 1337.45 | 1372.33 |
| 1.1.8 로컬 체험판 | 1.34 | 1.43 | 1.31 | 2.07 | 0.88 | 0.69 | 1.00 | 1.39 | 1.33 | 2.07 |

## 부록 B. 인공지능기본법 42건의 의안번호와 제안일

12월 29일 국민참여입법센터 기준으로 작성한 대조표와 이번 1.1.8 `query_assembly`의 `ALLBILLV2` 42행이 일치했다. 아래는 각 제품의 제목 검색 결과다. 번호는 3종 모두 일치했다. 날짜가 달랐던 [제2213849호의 공식 기록](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)은 이번에 다시 열어 2025년 10월 31일을 확인했다. 다른 41건은 기존 공식 대조표를 사용했다. 개별 의안번호를 누르면 해당 공식 기록을 볼 수 있다.

| 공식 의안 | 기존 공식 대조표 | 1.1.8 | 통합 MCP | BillLens |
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

