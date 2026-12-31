# assembly-api-mcp 1.1.10 국회 API 비교 검토

2026년 12월 30일 한국 시간 · 개발 및 자동화 관점 · 공개 자료만 사용

**의안 조회와 심사·표결 추적에는 1.1.10을 권한다. 소위원회 집계에는 날짜와 회의록 ID를 검증하는 단계가 더 필요하다.** 지난번 1건만 반환한 사흘간의 소위원회를 이번에는 24건 모두 찾았다. 별도 사례에서 같은 회의가 두 쪽에 나오거나 다음 기간의 회의가 먼저 섞여 나왔다.

- **배포 검증** · [변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/docs/CHANGELOG.md#L10-L26), [npm 배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.10), [상태 응답](https://assembly-api-mcp.fly.dev/health)과 Full 연결 버전이 모두 1.1.10이었다. 커밋 `e8cae01035112cbf3554090b2d48003052e74a50`을 기준으로 npm 배포 압축 파일의 SHA-512와 레지스트리 값을 대조했다. 별도 폴더에서 타입 검사와 빌드를 통과했고 빌드한 `dist`와 npm 파일도 일치했다. 저장소 시험 52개 파일 954건이 통과했다. 원격 Full 도구는 11개였다.
- **수집 시 권장 조건** · 시작일과 종료일을 명시해 연도별로 나누고, 위원회명에는 `committee`를 쓴다. 범위 밖의 행을 분리하고 대수와 회의록 ID 기준으로 중복을 제거한 뒤 집계한다. 회의록 ID가 없을 때는 원문 URL을 보조 기준으로 쓴다. 안건과 의안은 한 회의에 여러 건일 수 있으므로 별도 보존한다.

## 1. 이전 오류 재검증

| 시험 | 1.1.10에서 확인한 결과 |
|---|---|
| 2025.11.18~20 소위원회 | 일반 위원회 29개를 [국회 상세](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754)로 건별 대조했다. 소위원회명이 있는 24개와 검색 결과가 일치했다. 전용 1개, 일반에서 추출한 24개 중 공통 1개다. 1.1.9의 같은 조회는 1개였다. |
| 날짜와 쪽 크기를 바꿔 재수집 | 하루씩 11·6·7건, 5건씩 5·5·5·5·4건을 반환했다. 세 방법의 회의록 ID 집합이 같았다. |
| 2025.11~12 소위원회 | 11월 82건과 12월 34건의 합집합이 통합 조회 116건과 일치했다. 페이지당 50건으로 마지막 쪽까지 읽었고 중복은 없었다. 전체 국회 회의에 대한 독립적인 전수 검증은 아니다. |
| 2025.11.01~2026.05.31 본회의 인공지능 | 2025.12.30과 2026.05.07 모두 나왔다. 본회의 종료일 단독, 잘못된 문자열, 2025.02.29와 04.31은 모두 거절했다. 소위원회 단독 종료일은 아래 예외가 있다. |
| 과거 대수 | 2024.05.28과 06.05 본회의가 함께 나왔다. 대수 생략 시 21대 표본의 공청회 1건, 국정감사 2건, 인사청문회 1건을 찾았다. |
| 영문 위원회 | [ENCMITINFO](https://open.assembly.go.kr/portal/openapi/ENCMITINFO?Type=json&pIndex=1&pSize=5) 전체 15건을 `query_assembly`로 받고 이름·위원장 쌍을 대조해 모두 일치했다. Education과 Budget은 각 1건이다. 영문·국문 보도자료 첫 5건에는 각각 제목·등록일·링크가 있었다. |

## 2. 먼저 고칠 부분과 통과 기준

### ① 같은 원자료 안에서도 중복을 제거한다

[교육위 2024년 8월 16일 회의록](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52186)과 [053980](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=053980)을 확인했다. PDF는 177쪽짜리 의학교육소위원회 제1차 회의 한 건이다. 1.1.10의 전용 검색은 동일 항목을 2회 반환했다. `page_size=1`에서는 1쪽과 2쪽이 같았다. 일반 위원회 검색과 개별 상세는 각 1건이다.

- `VCONFSUBCCONFLIST` 제22대의 33행에 서로 다른 회의록 ID는 32개다. 053980 두 행은 동일했다. 상세 원자료의 두 행도 같은 PDF를 가리키며 회의 구분 값에 차이가 있다. 이 사례의 응답에는 `dedicated=2, general=1, overlap=2`가 찍혔다.
- [병합 코드](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/session-meeting.ts#L517-L529)에서 전용 배열을 그대로 순회해, 전용과 일반 간의 중복을 제거해도 전용 자체의 복제 행이 남는다. [Korean Bill & Debate의 병합 함수](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/pipeline.py#L67-L96)는 같은 33행을 원문 주소로 묶어 32개로 정리했다.
- **통과 기준** · 두 입력을 각각 회의별로 묶은 후 합집합과 교집합을 계산한다. 위 사례에서 회의 1, 공통 1, 두 번째 쪽 0이어야 한다. 원본 행 수와 고유 회의 수를 분리하고 회의 구분과 안건은 보존한다.

**중복 확인과 일반 목록 대조**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2024-08-16", "committee": "교육위원회"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2024-08-16", "committee": "교육위원회", "page_size": 1, "page": 1}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2024-08-16", "committee": "교육위원회", "page_size": 1, "page": 2}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2024-08-16"}
```

### ② 이어 받는 두 기간이 겹치지 않게 한다

해양수산법안심사소위원회로 2021~2025년을 요청했다. 응답은 `TRUNCATED`, 실제 조회 기간은 2021~2024년이라고 표시됐다. 그런데 2021.06.22, 2023.06.14, 2024.11.20 외에 [2025.11.27](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55875)과 [2025.12.16](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55968)까지 5건을 줬다. 돌려받은 `next_args`를 수정 없이 실행하니 이 두 회의가 또 나왔다. 단순 합계는 7행, 고유 ID는 5개였다. 처음부터 2024년 말로 잘라 요청하면 첫 구간은 3건이다. 이 수치는 해당 검색 결과 안에서의 비교다.

- [일반 목록의 기간 제한](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/meeting-period.ts#L81-L99)과 [전용 목록의 날짜 필터](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/session-meeting.ts#L414-L430)가 [병렬 호출](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/session-meeting.ts#L536-L545)에서 서로 다른 끝 날짜를 쓴다.
- **통과 기준** · 두 경로에 같은 실제 조회 기간을 전달한다. 첫 응답의 모든 회의일이 표시된 기간에 포함돼야 하고, 이어 받은 기간과 겹치는 회의 ID는 0개여야 한다.

**장기 조회, 서버가 준 다음 요청, 수동 분할 첫 구간**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2021-01-01", "date_to": "2025-12-31", "keyword": "해양수산법안심사소위원회", "page_size": 10}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "keyword": "해양수산법안심사소위원회", "page_size": 10, "date_from": "2025-01-01", "date_to": "2025-12-31"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2021-01-01", "date_to": "2024-12-31", "keyword": "해양수산법안심사소위원회", "page_size": 10}
```

### ③ 회의명 검색 조건을 양쪽 목록에 똑같이 적용한다

2025.11.18~20 소위원회에서 검색어가 없는 24건의 `회의명`을 직접 대조했다.

| 검색어 | 회의명에 포함 | `keyword` | `committee` |
|---|---:|---:|---:|
| 정보통신방송법안심사소위원회 | 2 | 0 | 2 |
| 조세소위원회 | 2 | 0 | 2 |
| 행정안전위원회 | 3 | 1 | 3 |

[도구 설명](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/assembly-session.ts#L49-L57)은 키워드로 안건명과 회의명을 찾을 수 있다고 안내한다. [일반 목록](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/session-meeting.ts#L262-L267)은 `SUB_NAME`을 보내 안건을 찾고 [전용 목록](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/session-meeting.ts#L423-L429)은 위원회 이름으로만 거른다. 예컨대 [11월 18일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839)과 [같은 소위원회의 다른 원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55856)의 소위원회명은 해당 기간의 응답에 명시돼 있다.

**통과 기준** · 회의명 일치와 안건명 일치 결과를 합쳐 중복을 제거한다. 표의 세 사례는 각각 2·2·3건이어야 한다. 이름 전용 검색만 지원하려면 별도 인자와 적용 범위를 명시한다.

**같은 소위원회명을 넣은 두 결과**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025-11-18", "date_to": "2025-11-20", "page_size": 50, "keyword": "정보통신방송법안심사소위원회"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025-11-18", "date_to": "2025-11-20", "page_size": 50, "committee": "정보통신방송법안심사소위원회"}
```

### ④ 소위원회도 종료일만 주면 명확히 처리한다

[인자 설명](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/assembly-session.ts#L49-L52)과 달리 [시작일이 없는 소위원회 분기](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/src/tools/lite/session-meeting.ts#L594-L598)는 종료일만 주면 `OK`로 전용 목록 13행을 준다. 전용 목록만 조회했다는 주의 문구는 있다. 13행의 고유 ID는 12개이고 11월 18~20일에 해당하는 것은 1개뿐이다. 같은 사흘에 양쪽 날짜를 지정하면 24개다. 종료일이 무시됐다는 뜻은 아니다. 조회 범위와 출처가 바뀌는 동작이 문제다.

**통과 기준** · 본회의·위원회와 동일하게 `INVALID_PARAMETER`를 반환하거나, 허용할 경우 제공 범위와 부분 결과 상태를 명시한다.

**종료일만 준 사례와 두 날짜를 지정한 사례**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_to": "2025-11-20", "page_size": 50}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025-11-18", "date_to": "2025-11-20", "page_size": 50}
```

## 3. 성능과 장단점

각 시간은 사용자가 요청을 보내고 결과를 읽을 때까지의 중앙값이다. 단위는 밀리초(ms)다. 연결 초기화와 반복 측정 전 준비 호출은 제외했다. 총수와 첫 5건은 8개 검색어 중 국회 직접 조회와 일치한 검색어 수다. 첫 5건은 순서에 관계없이 의안번호와 제안일 쌍을 비교했다.

| 경로 | 서로 다른 제목 | 제목 반복 | 상세 반복 | 첫 시도 성공 | 총수 일치 | 첫 5건 일치 |
|---|---:|---:|---:|---:|---:|---:|
| 1.1.10 원격 Full | 254.91 | 48.45 | 46.03 | 24/24 | 8/8 | 8/8 |
| 열린국회정보 직접 | 190.97 | 113.75 | 78.16 | 24/24 | 기준 | 기준 |
| 한국 공공데이터 통합 | 890.55 | 909.69 | 610.03 | 24/24 | 7/8 | 8/8 |
| BillLens | 1,365.60 | 1,029.99 | 1,338.42 | 23/24 | 4/8 | 5/8 |
| 1.1.10 로컬 체험 | 144.82 | 1.18 | 0.59 | 24/24 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 미측정 | 미측정 | 미측정 | 인증 필요 | 미측정 | 미측정 |

**해석** · 같은 제목과 상세 반복에서는 1.1.10 원격이 국회 직접 조회보다 각각 57.4%, 41.1% 짧았다. 서로 다른 제목 검색은 국회 직접 조회가 약 64ms 짧았다. 1.1.10은 측정한 원격 MCP 3개 중 세 항목에서 모두 가장 빨랐다. 로컬 체험은 원격 통신 구조와 반환 가능 행 수가 달라 순위에서 제외했다.

- **[assembly-api-mcp](https://github.com/hollobit/assembly-api-mcp/blob/e8cae01035112cbf3554090b2d48003052e74a50/README.md)** · 의안번호부터 제안이유·발의자·심사·표결·회의록까지 연결하기 좋다. 기본 검색은 의원 발의만 포함한다. 정식명으로 찾은 인공지능기본법은 기본 40건, `bill_type="all"` 42건, 계류 30건이었다. 약칭만 쓰면 0건이었다. `all`과 계류를 같이 넣으면 `strict=true`에서 거절했다. 약칭을 정식명으로 확인해 다시 검색하는 선택지를 주면 편하다.
- **[열린국회정보](https://open.assembly.go.kr/)** · 가공 전 필드와 조건을 확인하기 좋고 이번 서로 다른 제목 검색이 가장 빨랐다. 안건을 회의별로 합치고, 일부 API가 무시하는 조건을 검증하는 작업은 이용자가 맡는다. 실제로 `VCONFSUBCCONFLIST`에 `CONF_ID=053980`을 추가해도 총수 33건으로 첫 5건은 다른 ID였다.
- **[한국 공공데이터 통합 MCP](https://github.com/hjsh200219/korea-public-data-mcp) 6.0.0** · 법령·판례·공시를 같이 찾기 편하고 첫 5건은 8개 모두 일치했다. 확장 검색의 국회법은 279건으로 원자료 281건과 2건 차이가 났다. 같은 이름이 일부 포함된 법안이나 의안 종류 등 모집단 차이의 원인은 미확인이다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp) 1.0.0** · 쉬운 요약과 주제별 탐색을 제공한다. 제목 필터 총수는 4개, 첫 5건은 5개가 일치했다. 소득세법 첫 요청이 3,450.09ms 뒤 서버의 질의 시간 초과로 실패했다. 1,711.47ms 뒤 응답한 재시도는 정확도에만 넣었다. 속도는 성공한 첫 시도 7건으로 계산했다. 제[2213849](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)호의 날짜는 이번에도 2025.11.01로 표시됐다. 국민참여입법센터를 다시 확인한 값은 2025.10.31이다. 자동 요약의 정확도와 의미 검색은 평가하지 않았다.
- **[Korean Bill & Debate](https://github.com/epoko77-ai/korean-bill-debate-mcp)** · 회의록 단위 정리, 발언자와 원문 위치, 앞뒤 발언 조회에 강하다. 공개 원격 주소는 인증 전 초기화에서 HTTP 401이었다. 다음 절은 같은 공개 자료를 로컬 코드에 넣은 결과이며 원격 검색 속도와 자체 자료 보유율은 미확인이다.

### 의안·표결 검증

9개 법률명의 기본 의원 발의 검색은 국회 `nzmimeepazxkubdpn`과 총수 및 첫 5개의 번호·날짜가 전부 일치했다. 인공지능기본법 통합 검색의 개별 날짜 42건은 부록 B에서 확인할 수 있다. [2212749](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I) 상세에서는 회의록 4개가 연결됐고, 이 중 [N053754](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754)에는 안건 54개와 의안 54개가 있어 회의 전체 발언을 한 의안에 귀속하면 안 된다. 아래는 국회 `ncocpgfiaoituanbr`와 투표 수·찬반·기권·날짜를 대조한 결과다.

| 의안 | 표결일 | 투표 | 찬성 | 반대 | 기권 |
|---|---|---:|---:|---:|---:|
| [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I) | 2024-12-26 | 264 | 260 | 1 | 3 |
| [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I) | 2025-12-30 | 225 | 221 | 0 | 4 |

## 4. Korean Bill & Debate의 강점과 보완점

1. **같은 입력으로 비교** · [분류 함수](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/sources.py#L83-L113)에 국회 상세 29건을 넣었다. 소위원회 24개를 1.1.10과 동일하게 분류했다. [원문 주소로 병합](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/pipeline.py#L67-L96)하면 위 교육위 상세 두 행도 한 건으로 합쳐졌다. 같은 자료의 변환 결과이며 해당 서버가 스스로 24개를 검색해 가져온 결과는 아니다.
2. **번호 검색** · 국회 의원 발의 45건을 임시 메모리 DB에 넣었다. 의안번호·명칭·대수·제안일이 45개 모두 맞았다. [숫자 검색 경로](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)는 22대 번호에 21대 조건을 명시해도 45건 모두 반환했다. 번호와 대수가 모두 필요한 경우 반환 대수도 확인해야 한다.
3. **발언 근거** · [공개 분석 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)로 기존에 받아 둔 국회 원본 PDF 6개, 총 179쪽을 다시 처리했다. 텍스트 추출부터 발언 구간 구분까지 문서당 3회이고, 원격 다운로드는 제외했다. 앞 4개는 제2212749호와 연결된 회의다. 의안번호가 나온 5구간에서 앞뒤 한 구간씩을 확인할 수 있었다. 목록과 목차도 들어가므로 구간 수를 토론 횟수로 해석하지 않는다.

| PDF | 쪽 | 회의 전체 발언 구간 | 3회 실측 ms | 중앙값 ms |
|---|---:|---:|---|---:|
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 145.9, 132.7, 133.3 | 133.3 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 134.1, 130.5, 130.0 | 130.5 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 275.7, 280.3, 278.5 | 278.5 |
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 151.8, 148.6, 149.2 | 149.2 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 36 | 42 | 173.5, 178.7, 174.7 | 174.7 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 15 | 21 | 126.2, 123.7, 122.9 | 123.7 |

**기능 제안** · 1.1.10의 의안에서 회의록을 먼저 좁힌 뒤 원문 근거를 요청한 경우에만 해당 PDF를 처리한다. [회의록 20쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)처럼 원문 쪽·발언자·앞뒤 문답을 묶고, 의안 목록과 실제 논의 구간을 분리한다. 같은 PDF를 여러 의안이 공유하므로 내려받은 문서 단위로 한 번 처리해 재사용한다. 재처리 때는 문서 변경 여부를 점검한다. 성능 평가는 첫 처리와 기처리 문서 조회를 나눈다.

## 부록 A. 응답 시간과 검색 총수

2026.12.30 같은 기기에서 각 경로를 순환하며 한 번에 한 요청씩 측정했다. 연결을 유지하고 요청 직전부터 응답 해석까지 측정했다. 모든 경로에서 서로 다른 제목은 각 1회, 정식명 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’과 제2212749호 상세는 각각 준비 1회 후 8회다. 의안 상세는 국회 내부 ID를 미리 알고 조회했고 BillLens에는 의안번호를 줬다. 응답에 번호, 발의일, 처리일과 대안반영폐기가 있는지 확인했다. 원격 MCP는 18초, 국회 직접 호출은 16초 제한이었다. 반복 조회 결과에는 서버 캐시 효과가 들어갈 수 있다. 호출 전 캐시 초기화는 하지 않았다.

- 1.1.10 [원격 Full](https://assembly-api-mcp.fly.dev/mcp?profile=full) 및 로컬 체험은 `assembly_bill`의 22대 `bill_type=all`, 1쪽 5건, `bill_detail`의 `detail,lifecycle`을 사용했다. 로컬은 개인 키 없이 실행해 표본 범위가 제한된다.
- [열린국회정보 직접](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=제22대&BILL_NM=국회법)는 공개 표본으로 `ALLBILLV2`의 `ERACO=제22대`와 `BILL_NM`, 상세는 `BILLINFODETAIL`의 `BILL_ID`를 썼다.
- [공공데이터 통합](https://public-data.up.railway.app/mcp)은 `assembly`의 `bill_search_extended`와 `bill_detail`, [BillLens](https://korea-bills-mcp.vercel.app/api/mcp)는 `bills_filter`와 `bills_get`을 썼다. [Korean Bill & Debate 원격](https://korean-bill-debate-mcp.vercel.app/mcp)은 인증 응답 시간을 검색 시간에서 제외했다.
- 서로 다른 제목, 반복, 상세 간 응답 크기와 포함 항목이 다르다. 8회로 장기 가동률이나 버전 간 성능 향상을 추정할 수 없다. 총수 차이만으로 특정 법안이 누락됐다고 판단하지 않았다.

| 22대 검색어 | 국회 | 1.1.10 원격 | 공공데이터 통합 | BillLens |
|---|---:|---:|---:|---:|
| 소득세법 | 220 | 220 | 220 | 220 |
| 도로교통법 | 167 | 167 | 167 | 167 |
| 개인정보 보호법 | 105 | 105 | 105 | 105 |
| 국회법 | 281 | 281 | 279 | 279 |
| 근로기준법 | 184 | 184 | 184 | 183 |
| 건축법 | 66 | 66 | 66 | 65 |
| 국가공무원법 | 94 | 94 | 94 | 94 |
| 산업안전보건법 | 155 | 155 | 155 | 154 |

| 경로 | 측정 | 최초 시도 ms, 검색어는 위 표 순서 |
|---|---|---|
| 1.1.10 원격 Full | 서로 다른 제목 | 402.86, 305.94, 301.70, 351.18, 208.12, 207.37, 203.72, 201.13 |
| 1.1.10 원격 Full | 같은 제목 반복 | 45.37, 48.95, 48.87, 46.96, 48.03, 48.93, 45.21, 51.90 |
| 1.1.10 원격 Full | 같은 의안 상세 반복 | 55.04, 52.81, 44.56, 47.90, 43.85, 44.75, 45.09, 46.96 |
| 열린국회정보 직접 | 서로 다른 제목 | 185.25, 270.25, 196.69, 113.65, 101.30, 113.34, 213.61, 229.32 |
| 열린국회정보 직접 | 같은 제목 반복 | 139.44, 107.51, 220.28, 110.48, 112.05, 115.55, 115.46, 105.08 |
| 열린국회정보 직접 | 같은 의안 상세 반복 | 74.79, 73.73, 182.49, 73.69, 70.39, 85.23, 81.53, 160.36 |
| 한국 공공데이터 통합 | 서로 다른 제목 | 891.00, 886.73, 890.10, 1099.97, 887.77, 894.93, 888.38, 900.67 |
| 한국 공공데이터 통합 | 같은 제목 반복 | 905.61, 913.77, 984.85, 1298.95, 895.47, 934.66, 884.19, 895.53 |
| 한국 공공데이터 통합 | 같은 의안 상세 반복 | 611.71, 607.67, 613.38, 601.51, 599.54, 619.37, 608.35, 624.46 |
| BillLens | 서로 다른 제목 | 3450.09 실패, 2025.52, 1365.60, 1387.23, 978.56, 946.10, 1007.50, 1380.01 |
| BillLens | 같은 제목 반복 | 1350.64, 1373.92, 1002.61, 1027.27, 1019.72, 1057.96, 1000.45, 1032.70 |
| BillLens | 같은 의안 상세 반복 | 1350.24, 1336.83, 1376.79, 1296.43, 1340.01, 1326.25, 1309.13, 1699.59 |
| 1.1.10 로컬 체험 | 서로 다른 제목 | 248.38, 316.82, 170.59, 112.74, 230.05, 107.46, 119.05, 111.92 |
| 1.1.10 로컬 체험 | 같은 제목 반복 | 2.12, 1.92, 1.10, 1.31, 1.21, 1.15, 0.72, 0.61 |
| 1.1.10 로컬 체험 | 같은 의안 상세 반복 | 0.62, 0.57, 0.67, 0.69, 0.54, 0.56, 0.62, 0.54 |

## 부록 B. 인공지능기본법 42건

제목 검색을 경로별로 15건씩 세 쪽 받았다. 세 경로의 의안번호 집합은 모두 일치했다. 기준일은 앞선 국민참여입법센터 공식 기록 대조표를 재사용했고 날짜가 다른 제2213849호는 원문을 다시 열었다. 각 번호는 국민참여입법센터로 연결된다.

| 의안 | 기준 제안일 | 1.1.10 | 공공데이터 통합 | BillLens |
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

2025년 11월 18~20일 일반 위원회 검색에서 얻은 회의록 ID로 열린국회정보 `VCONFDETAIL`을 개별 호출했다. 소위원회명이 있는 24행이 1.1.10 소위원회 검색과 Korean Bill & Debate 로컬 분류에 모두 포함됐다. 양쪽에 아예 수록되지 않은 회의의 존재 여부까지 판정하지는 않았다.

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
