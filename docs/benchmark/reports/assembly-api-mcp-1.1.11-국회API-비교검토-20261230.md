# assembly-api-mcp 1.1.11 국회 API 비교 검토

2026년 12월 30일 한국 시간 · 개발 및 자동화 관점

**의안 조사와 소위원회 검색에 1.1.11을 권한다. 연간 소위원회 집계는 시작·종료 연도를 모두 지정하고, 감사보고서와 첨부 설명은 회의와의 연결을 확인한 뒤 사용한다.**

지난 검토의 소위원회 오류 4가지는 재현되지 않았다. 같은 2025년을 시작 연도만 주면 일부인 54건, 종료 연도까지 주면 310건으로 반환했다. 이번 시험에서 12개월을 개별 조회한 결과도 310건이었다. 원격 MCP 중 제목 검색과 상세 조회는 1.1.11이 가장 빨랐다. 발언자·원문 쪽과 앞뒤 문답은 Korean Bill & Debate의 공개 코드로 직접 검증했다.

## 1. 수정 검증과 배포 일치 여부

[변경 내역](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/docs/CHANGELOG.md#L10-L32) · [npm 배포 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.11) · [원격 상태](https://assembly-api-mcp.fly.dev/health)

- 공개 소스와 npm의 `gitHead`가 `8ad2cbb9f3e3f5aff192cb1639133e60351c97cd`로 일치했다. 내려받은 압축 파일이 npm의 SHA-512와 맞았고, 소스에서 빌드한 `dist`와 배포본의 336개 파일을 비교해 차이가 없었다. 원격 상태 및 MCP 연결 응답도 1.1.11이었다.
- 임시 복사본에서 `npm ci --ignore-scripts` 후 타입 검사와 빌드, 단위 시험 53개 파일 1,095건이 통과했다. 별도 키가 필요한 저장소의 `check:live` 대신 아래 공개 조회를 독립 실행했다. 운영 환경, 연결 설정과 프로젝트 파일은 변경하지 않았다.
- [회의 공통 처리](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-list.ts#L47-L108)가 회의록 ID를 기준으로 같은 회의를 합친다. [소위원회 병합](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-subcommittee.ts#L34-L46)은 전용·일반 목록 안의 중복부터 제거하고, [기간 처리](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-subcommittee.ts#L69-L80)는 두 출처에 같은 조회 기간을 적용한다.

| 이전 문제 | 1.1.11에서 재시험한 결과 | 판정 |
|---|---|---|
| 교육위 의학교육소위 중복 | [2024.08.16 국회 상세](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=053980) 두 행과 일반 목록이 [같은 원문](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52186)을 가리킨다. 한 쪽 1건으로 1쪽 1건, 2쪽 0건이다. 원자료 2행, 전용 1건, 일반 1건, 양쪽 공통 1건으로 표시했다. | 통과 |
| 다음 기간 중복 | 해양수산법안심사소위원회 2021~2025 검색에서 첫 구간에 2021~2024년 19건이 나왔다. 10건과 9건으로 쪽을 나눠도 19건이 같았다. `next_args`로 2025년 6건을 얻었다. 두 구간의 교집합은 0건이다. | 통과 |
| 회의명으로 찾으면 누락 | 2025.11.18~20 `keyword`와 `committee` 각각 조세소위원회 2건, 정보통신방송법안심사소위원회 2건, 행정안전위원회 3건, 과학기술정보방송통신위원회 2건이다. 각 짝의 회의록 ID가 일치했다. | 통과 |
| 종료일만 입력 | 소위원회와 본회의 모두 `INVALID_PARAMETER`로 거절했다. 2월 29일이 없는 해의 2월 29일과 4월 31일도 거절했다. | 통과 |

**반복 검증** · 11월 18~20일 일반 위원회 29건의 국회 상세에서 소위원회명 값이 있는 24건을 확인했다. 사흘 통합, 날짜별 11·6·7건, 5건씩 5쪽 결과가 모두 같았다. 11월 82건과 12월 34건을 합친 116건도 두 달 통합 검색과 일치했다. 22대 [영문 위원회](https://open.assembly.go.kr/portal/openapi/ENCMITINFO?Type=json&pIndex=1&pSize=5)의 15개 명칭과 위원장도 원자료와 일치했다. 부록 C에는 회의별 국회 원문을 연결했다.

**재현 1 · 중복·기간·검색어 검증**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2024-08-16", "committee": "교육위원회", "page_size": 1, "page": 1}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2021-01-01", "date_to": "2025-12-31", "keyword": "해양수산법안심사소위원회", "page_size": 10}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025-11-18", "date_to": "2025-11-20", "page_size": 50, "keyword": "조세소위원회"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_to": "2025-11-20", "page_size": 50}
```

## 2. 개선 우선순위와 통과 기준

### 우선 1 · 같은 연도 입력에 같은 수집 범위 보장

두 방식 모두 2025년 소위원회, 쪽당 50건이다. 한 번에 받은 회의 수와 원자료 안건 행 수를 구분했다. 310건은 이번에 교차 검증한 고유 회의 수이며 국회가 공개하는 전체 회의 수를 독립적으로 확정한 수치는 아니다.

| 입력 | 상태 | 전 쪽 회의 수 | 쪽 수 | 개별 호출 시간 합계 |
|---|---|---:|---:|---:|
| 시작 연도만 2025 | TRUNCATED | 54 | 2 | 2.80초 |
| 시작·종료 모두 2025 | OK | 310 | 7 | 11.10초 |
| 1~12월 따로 조회 | OK | 310 | 13 | 7.45초 |

시작 연도만 준 54건은 모두 310건에 포함됐다. 256건이 적다. 응답에 일부 조회 경고는 정확히 있었다. 그러나 다음 쪽까지 따라가도 두 번째 쪽에서 끝나며 빠진 기간을 이어 받을 입력은 없다. 시작·종료를 지정한 경우와 월별 결과는 310개 ID가 전부 같았다. 위원회명 ‘정보통신방송법안심사소위원회’로 한정하면 양쪽 연도 표기 모두 같은 13건을 반환했다. 시간은 쪽별 단일 관측값을 더했고, 대기시간은 제외했다. 캐시 상태가 다르므로 두 방식의 절대 속도 순위로 쓰지 않는다.

| 2025년 | 시작 연도만 | 시작·종료 지정 | 각 월 별도 조회 |
|---|---:|---:|---:|
| 1월 | 1 | 10 | 10 |
| 2월 | 0 | 30 | 30 |
| 3월 | 0 | 10 | 10 |
| 4월 | 0 | 27 | 27 |
| 5월 | 2 | 4 | 4 |
| 6월 | 0 | 13 | 13 |
| 7월 | 2 | 28 | 28 |
| 8월 | 0 | 21 | 21 |
| 9월 | 1 | 50 | 50 |
| 10월 | 0 | 1 | 1 |
| 11월 | 14 | 82 | 82 |
| 12월 | 34 | 34 | 34 |

[국회 위원회 안건 API](https://open.assembly.go.kr/portal/openapi/ncwgseseafwbuheph?Type=json&pIndex=1&pSize=5&DAE_NUM=22&CONF_DATE=2025)의 2025년 안건은 22,792행이다. [기간 구성](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-period.ts#L81-L119)은 종료일을 생략하면 연도 단위 1회분으로, 같은 종료 연도를 명시하면 12개월로 나눈다. [연도 조회 상한](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-agenda.ts#L13-L21)은 5,000행이고 월별 상한은 각각 10,000행이다. 한도를 넘는 경우 `coverage.agenda_rows`가 실제 수집량을 알려 준다.

**개선안** · 단일 연도도 같은 달력 범위로 변환한다. 한도 초과 시 월·일 단위로 좁히되 원자료 요청 수를 제한하고, 당장 수집을 마치기 어렵다면 아직 조회하지 않은 기간을 기계가 읽을 수 있는 입력으로 제공한다. 같은 조건의 2쪽 이후에는 이미 병합한 ID 목록을 짧게 재사용할 수 있다. 시간 측정과 별도로 원자료 호출 횟수와 데이터 재사용 여부를 기록해야 효과를 판단할 수 있다.

**통과 기준** · 동일한 원자료에서 두 연도 표기와 월별 합집합이 일치해야 한다. 한도에 걸렸을 때는 부분 결과와 다시 조회할 구간을 제공하고, 그 지시를 따르면 같은 집합을 복원해야 한다. 자동 수집기는 `TRUNCATED`, `INCOMPLETE`를 만나면 합계를 확정하지 않는다.

**재현 2 · 첫 입력은 일부 조회, 둘째 입력으로 1~7쪽을 수집**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025", "page_size": 50}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025", "date_to": "2025", "page_size": 50}
```

### 우선 2 · 참고 보고서와 회의에 속한 첨부 구분

- [2023.11.08 국회운영위](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=45039) 2건과 [2024.10.07 정무위](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=51890) 1건의 회의 자체는 조건에 맞았다. 두 응답의 `audit_reports`는 모두 [국회 전체 목록](https://open.assembly.go.kr/portal/openapi/AUDITREPORTRESULT?Type=json&pIndex=1&pSize=5) 358건의 첫 5건과 같고 전부 2025년 자료다. [2024년으로 제한한 결과](https://open.assembly.go.kr/portal/openapi/AUDITREPORTRESULT?Type=json&pIndex=1&pSize=5&RPT_YR=2024) 14건에서 `CMIT_NM`으로 거르면 [정무위 보고서](https://likms.assembly.go.kr/inspection/result/2024/pdf/000629220.PDF) 한 건이 확인된다. 이는 위원회 연간 보고서다.
- [2024.01.10 공청회](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=47937) 한 건에 `include_explanations=true`를 넣자 설명 382건 중 5건이 붙었고, 다섯 건 모두 `CONF_ID`가 053772와 달랐다. [정확한 회의 번호](https://open.assembly.go.kr/portal/openapi/VCONFATTEXPLANLIST?Type=json&pIndex=1&pSize=5&CONF_ID=053772)를 넣은 직접 조회는 `INFO-200`, 통합 조회는 0건이었다. 응답에 있던 [다른 회의 053838](https://open.assembly.go.kr/portal/openapi/VCONFATTEXPLANLIST?Type=json&pIndex=1&pSize=5&CONF_ID=053838)은 1건이었다.
- [부가 목록 코드](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-records.ts#L40-L64)와 [호출 조건](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-records.ts#L120-L130)을 보면 감사보고서는 건수만, 설명은 대수와 건수만 넣은 별도 참고 목록이다. 설계한 대로 동작하더라도 결과에는 그 범위가 명시되지 않는다. 위 두 응답 모두 `OK`다.

**개선안과 통과 기준** · 개별 설명은 `CONF_ID`, 연간 보고서는 `RPT_YR`과 위원회명으로 연결한다. 관련 자료가 없을 때는 빈 배열을 허용한다. 전체 참고용 결과를 남길 경우 검색 범위를 별도 항목으로 표시한다. 두 연도 사례에 2025년 보고서가 연결되지 않고 053772의 관련 설명은 0건이어야 한다.

**재현 3 · 국정감사 두 회의군과 대체 조회. 마지막 결과에서 위원회명으로 한 번 더 선택**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "국정감사", "date_from": "2023-11-08", "committee": "국회운영위원회"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "국정감사", "date_from": "2024-10-07", "committee": "정무위원회"}
```

`query_assembly`

```json
{"api_code": "AUDITREPORTRESULT", "params": {"RPT_YR": "2024"}, "page_size": 50}
```

**재현 4 · 공청회와 회의 번호로 한정한 대체 조회**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "공청회", "date_from": "2024-01-10", "include_explanations": true}
```

`query_assembly`

```json
{"api_code": "VCONFATTEXPLANLIST", "params": {"CONF_ID": "053772"}, "page_size": 50}
```

### 우선 3 · 일치한 안건과 전체 안건에 다른 이름 사용

[11월 18일 과방위 소위원회](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839)의 국회 원자료 54행에서 안건 제목을 직접 세고, 국회 `SUB_NAME` 조건으로 조회한 건수까지 대조했다. 한 회의의 결과다.

| 검색어 | 회의명 일치 | 안건 제목 일치 수 | 1.1.11의 `안건수` | 회의 전체 |
|---|---|---:|---:|---:|
| 생략 | 해당 없음 | 전체 | 54 | 54 |
| 인공지능 | 아니요 | 7 | 7 | 54 |
| 2212749 | 아니요 | 1 | 1 | 54 |
| 정보통신 | 예 | 24 | 54 | 54 |

[검색 결합 코드](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-agenda.ts#L138-L149)가 회의명과 안건 양쪽에 맞는 경우 중복을 막으려고 회의 전체를 택한다. [집계](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/src/tools/lite/meeting-agenda.ts#L38-L57)는 전달된 행 수를 센다. `검색어일치`는 어느 쪽이 일치했는지 알려 주지만 숫자의 의미는 달라진다. **‘정보통신’에 맞는 안건은 24건**이다. 54건을 그대로 검색어 통계에 넣으면 30건이 더해진다.

**개선안과 통과 기준** · `일치안건수`와 `전체안건수`를 분리한다. 안건 필터 결과만 받은 경우 확인하지 않은 전체 수는 비워 두고 상세 조회를 안내한다. ‘정보통신’은 24와 54, ‘인공지능’은 7과 54로 확인할 수 있어야 한다. 현재는 전체 수를 `conf_id` 상세에서, 일치 수를 국회 안건명 조건으로 구한다.

**재현 5 · 양쪽에 맞는 검색어, 전체 수, 안건명만 일치하는 수**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025-11-18", "date_to": "2025-11-20", "page_size": 50, "keyword": "정보통신"}
```

`assembly_session`

```json
{"type": "meeting", "conf_id": "N053754"}
```

`ncwgseseafwbuheph`

```json
{"DAE_NUM": 22, "CONF_DATE": "2025-11-18", "COMM_NAME": "정보통신방송법안심사소위원회", "SUB_NAME": "정보통신"}
```

마지막 입력은 열린국회정보 직접 요청의 조건이다. `query_assembly`에서는 같은 조건을 `params`에 넣고 `api_code`에 `ncwgseseafwbuheph`를 지정한다.

## 3. 성능과 장단점

각 시간은 시험 프로그램이 요청을 보내고 응답을 해석할 때까지의 중앙값이다. 단위는 밀리초(ms)다. 연결 초기화와 반복 측정 전 준비 호출은 제외했다. 총수와 첫 5건은 8개 검색어 중 국회 직접 조회와 일치한 검색어 수다. 첫 5건은 순서에 관계없이 의안번호와 제안일 쌍을 비교했다.

| 경로 | 서로 다른 제목 | 제목 반복 | 상세 반복 | 첫 시도 성공 | 총수 일치 | 첫 5건 일치 |
|---|---:|---:|---:|---:|---:|---:|
| 1.1.11 원격 Full | 258.72 | 47.55 | 50.00 | 24/24 | 8/8 | 8/8 |
| 열린국회정보 직접 | 124.50 | 129.81 | 81.58 | 24/24 | 기준 | 기준 |
| 한국 공공데이터 통합 | 920.27 | 910.75 | 626.66 | 24/24 | 7/8 | 8/8 |
| BillLens | 2,153.39 | 1,389.41 | 1,721.33 | 24/24 | 4/8 | 5/8 |
| 1.1.11 로컬 체험 | 147.86 | 1.42 | 1.44 | 24/24 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 미측정 | 미측정 | 미측정 | 인증 필요 | 미측정 | 미측정 |

**해석** · 같은 제목과 상세 반복에서는 1.1.11 원격이 국회 직접 조회보다 각각 63.4%, 38.7% 짧았다. 서로 다른 제목 검색은 국회 직접 조회가 약 134ms 짧았다. 1.1.11은 측정한 원격 MCP 3개 중 세 항목에서 모두 가장 빨랐다. 로컬 체험은 원격 통신 구조와 반환 가능 행 수가 달라 순위에서 제외했다.

- **[assembly-api-mcp](https://github.com/hollobit/assembly-api-mcp/blob/8ad2cbb9f3e3f5aff192cb1639133e60351c97cd/README.md)** · 의안번호부터 제안이유·발의자·심사·표결·회의록까지 연결하기 좋다. 기본 검색은 의원 발의만 포함한다. 정식명으로 찾은 인공지능기본법은 기본 40건, `bill_type="all"` 42건, 계류 30건이었다. 약칭만 쓰면 0건이었다. `all`과 계류를 같이 넣으면 `strict=true`에서 거절했다. 약칭을 정식명으로 확인해 다시 검색하는 선택지를 주면 편하다.
- **[열린국회정보](https://open.assembly.go.kr/)** · 가공 전 필드와 조건을 확인하기 좋고 이번 서로 다른 제목 검색이 가장 빨랐다. 안건을 회의별로 합치고, 일부 API가 무시하는 조건을 검증하는 작업은 이용자가 맡는다. 실제로 `VCONFSUBCCONFLIST`에 `CONF_ID=053980`을 추가해도 총수 33건으로 첫 5건은 다른 ID였다.
- **[한국 공공데이터 통합 MCP](https://github.com/hjsh200219/korea-public-data-mcp) 6.0.0** · 법령·판례·공시를 같이 찾기 편하고 첫 5건은 8개 모두 일치했다. 확장 검색의 국회법은 279건으로 원자료 281건과 2건 차이가 났다. 같은 이름이 일부 포함된 법안이나 의안 종류 등 모집단 차이의 원인은 미확인이다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp) 1.0.0** · 쉬운 요약과 주제별 탐색을 제공한다. 제목 필터 총수는 4개, 첫 5건은 5개가 일치했다. 제[2213849](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)호의 날짜는 이번에도 2025.11.01로 표시됐다. [열린국회정보 상세](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_P2N5L1M0U3U1S1U1S2S2Q4Z5Z3X4Y1)에서 다시 확인한 값은 2025.10.31이다. 자동 요약의 정확도와 의미 검색은 평가하지 않았다.
- **[Korean Bill & Debate](https://github.com/epoko77-ai/korean-bill-debate-mcp)** · 회의록 단위 정리, 발언자와 원문 위치, 앞뒤 발언 조회에 강하다. 공개 원격 주소는 인증 전 초기화에서 HTTP 401이었다. 다음 절은 같은 공개 자료를 로컬 코드에 넣은 결과이며 원격 검색 속도와 자체 자료 보유율은 미확인이다.

### 의안·표결 검증

9개 법률명의 기본 의원 발의 검색은 국회 `nzmimeepazxkubdpn`과 총수 및 첫 5개의 번호·날짜가 전부 일치했다. 인공지능기본법 통합 검색의 개별 날짜 42건은 부록 B에서 확인할 수 있다. [2212749](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I) 상세에서는 회의록 4개가 연결됐고, 이 중 [N053754](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754)에는 안건 54개와 의안 54개가 있어 회의 전체 발언을 한 의안에 귀속하면 안 된다. 아래는 국회 `ncocpgfiaoituanbr`와 투표 수·찬반·기권·날짜를 대조한 결과다.

| 의안 | 표결일 | 투표 | 찬성 | 반대 | 기권 |
|---|---|---:|---:|---:|---:|
| [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I) | 2024-12-26 | 264 | 260 | 1 | 3 |
| [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I) | 2025-12-30 | 225 | 221 | 0 | 4 |

## 4. Korean Bill & Debate의 강점과 보완점

1. **같은 입력으로 비교** · [분류 함수](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/sources.py#L83-L113)에 국회 상세 29건을 넣었다. 소위원회 24개를 1.1.11과 동일하게 분류했다. [원문 주소로 병합](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/pipeline.py#L67-L96)하면 위 교육위 상세 두 행도 한 건으로 합쳐졌다. 과방위의 안건 54행을 같은 함수로 묶으면 한 회의 안에 안건 54개가 보존됐다. 같은 자료의 변환 결과이며 해당 서버가 스스로 24개를 검색해 가져온 결과는 아니다.
2. **번호 검색** · 국회 의원 발의 45건을 임시 메모리 DB에 넣었다. 의안번호·명칭·대수·제안일이 45개 모두 맞았다. [숫자 검색 경로](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)는 22대 번호에 21대 조건을 명시해도 45건 모두 반환했다. 번호와 대수가 모두 필요한 경우 반환 대수도 확인해야 한다.
3. **발언 근거** · [공개 분석 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)로 기존에 받아 둔 국회 원본 PDF 6개, 총 179쪽을 다시 처리했다. 텍스트 추출부터 발언 구간 구분까지 문서당 3회이고, 원격 다운로드는 제외했다. 앞 4개는 제2212749호와 연결된 회의다. 의안번호가 나온 5구간에서 앞뒤 한 구간씩을 확인할 수 있었다. 목록과 목차도 들어가므로 구간 수를 토론 횟수로 해석하지 않는다.

| PDF | 쪽 | 회의 전체 발언 구간 | 3회 실측 ms | 중앙값 ms |
|---|---:|---:|---|---:|
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 161.1, 131.1, 130.8 | 131.1 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 131.8, 128.9, 130.9 | 130.9 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 280.9, 279.9, 279.0 | 279.9 |
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 150.3, 150.2, 150.7 | 150.3 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 36 | 42 | 180.5, 179.6, 175.9 | 179.6 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 15 | 21 | 126.0, 125.7, 124.8 | 125.7 |

**기능 제안** · 1.1.11의 의안에서 회의록을 먼저 좁힌 뒤 원문 근거를 요청한 경우에만 해당 PDF를 처리한다. [회의록 20쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)처럼 원문 쪽·발언자·앞뒤 문답을 묶고, 의안 목록과 실제 논의 구간을 분리한다. 같은 PDF를 여러 의안이 공유하므로 내려받은 문서 단위로 한 번 처리해 재사용한다. 재처리 때는 문서 변경 여부를 점검한다. 성능 평가는 첫 처리와 기처리 문서 조회를 나눈다.

## 부록 A. 응답 시간과 검색 총수

2026.12.30 같은 기기에서 각 경로를 순환하며 한 번에 한 요청씩 측정했다. 연결을 유지하고 요청 직전부터 응답 해석까지 측정했다. 모든 경로에서 서로 다른 제목은 각 1회, 정식명 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’과 제2212749호 상세는 각각 준비 1회 후 8회다. 의안 상세는 국회 내부 ID를 미리 알고 조회했고 BillLens에는 의안번호를 줬다. 응답에 번호, 발의일, 처리일과 대안반영폐기가 있는지 확인했다. 원격 MCP는 18초, 국회 직접 호출은 16초 제한이었다. 반복 조회 결과에는 서버 캐시 효과가 들어갈 수 있다. 호출 전 캐시 초기화는 하지 않았다.

- 1.1.11 [원격 Full](https://assembly-api-mcp.fly.dev/mcp?profile=full) 및 로컬 체험은 `assembly_bill`의 22대 `bill_type=all`, 1쪽 5건, `bill_detail`의 `detail,lifecycle`을 사용했다. 로컬은 개인 키 없이 실행해 표본 범위가 제한된다.
- [열린국회정보 직접](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=제22대&BILL_NM=국회법)는 공개 표본으로 `ALLBILLV2`의 `ERACO=제22대`와 `BILL_NM`, 상세는 `BILLINFODETAIL`의 `BILL_ID`를 썼다.
- [공공데이터 통합](https://public-data.up.railway.app/mcp)은 `assembly`의 `bill_search_extended`와 `bill_detail`, [BillLens](https://korea-bills-mcp.vercel.app/api/mcp)는 `bills_filter`와 `bills_get`을 썼다. [Korean Bill & Debate 원격](https://korean-bill-debate-mcp.vercel.app/mcp)은 인증 응답 시간을 검색 시간에서 제외했다.
- 서로 다른 제목, 반복, 상세 간 응답 크기와 포함 항목이 다르다. 8회로 장기 가동률이나 버전 간 성능 향상을 추정할 수 없다. 총수 차이만으로 특정 법안이 누락됐다고 판단하지 않았다.

| 22대 검색어 | 국회 | 1.1.11 원격 | 공공데이터 통합 | BillLens |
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
| 1.1.11 원격 Full | 서로 다른 제목 | 556.59, 271.56, 389.18, 222.75, 245.88, 276.29, 179.64, 220.08 |
| 1.1.11 원격 Full | 같은 제목 반복 | 46.68, 46.09, 47.90, 47.00, 47.98, 47.20, 54.13, 51.06 |
| 1.1.11 원격 Full | 같은 의안 상세 반복 | 54.08, 60.25, 45.93, 54.55, 46.41, 48.41, 48.03, 51.60 |
| 열린국회정보 직접 | 서로 다른 제목 | 203.29, 110.18, 210.61, 103.80, 108.47, 121.82, 127.17, 197.99 |
| 열린국회정보 직접 | 같은 제목 반복 | 135.52, 124.10, 257.73, 106.93, 112.70, 117.32, 294.31, 187.10 |
| 열린국회정보 직접 | 같은 의안 상세 반복 | 75.69, 74.99, 166.70, 83.93, 75.50, 85.49, 79.22, 183.23 |
| 한국 공공데이터 통합 | 서로 다른 제목 | 1968.39, 1762.39, 907.50, 914.72, 919.02, 921.53, 1730.73, 901.07 |
| 한국 공공데이터 통합 | 같은 제목 반복 | 935.78, 917.12, 919.05, 904.08, 904.37, 937.28, 901.79, 896.64 |
| 한국 공공데이터 통합 | 같은 의안 상세 반복 | 636.04, 1817.46, 618.43, 629.24, 639.90, 619.81, 621.79, 624.09 |
| BillLens | 서로 다른 제목 | 2641.00, 2302.21, 2267.51, 2156.18, 1841.14, 2150.61, 983.22, 1728.58 |
| BillLens | 같은 제목 반복 | 1382.78, 1382.95, 1377.18, 1395.87, 2195.42, 1418.73, 1333.12, 1736.06 |
| BillLens | 같은 의안 상세 반복 | 2893.12, 1751.77, 1363.07, 2108.07, 2101.39, 1690.89, 1376.67, 1353.11 |
| 1.1.11 로컬 체험 | 서로 다른 제목 | 235.44, 114.83, 249.29, 157.21, 192.47, 111.29, 117.98, 138.51 |
| 1.1.11 로컬 체험 | 같은 제목 반복 | 2.18, 1.31, 0.61, 1.33, 1.50, 1.02, 2.29, 1.66 |
| 1.1.11 로컬 체험 | 같은 의안 상세 반복 | 1.46, 0.83, 1.42, 2.02, 1.90, 0.57, 1.16, 1.53 |

**연간 회의 수집의 쪽별 응답 시간** · 단위는 ms다. 월별은 1월부터 차례로 정렬했고 11월은 두 쪽이다.

- 시작 연도만 · 2731.26, 72.58
- 시작·종료 연도 지정 · 2550.15, 1985.41, 699.87, 770.68, 1820.74, 820.03, 2450.86
- 월별로 분리 · 1021.25, 98.07, 664.20, 911.56, 316.40, 743.73, 1070.27, 1092.51, 965.48, 365.18, 71.25, 70.39, 60.60

## 부록 B. 인공지능기본법 42건

제목 검색을 경로별로 15건씩 세 쪽 받았다. 세 경로의 의안번호 집합은 모두 일치했다. 제안일 기준은 종전 국민참여입법센터 대조표를 재사용했다. 서로 다른 날짜가 나온 제2213849호는 이번에 열린국회정보 상세로 확인했다. 각 번호는 국민참여입법센터로 연결된다.

| 의안 | 기준 제안일 | 1.1.11 | 공공데이터 통합 | BillLens |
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

2025년 11월 18~20일 일반 위원회 검색에서 얻은 회의록 ID로 열린국회정보 `VCONFDETAIL`을 개별 호출했다. 소위원회명이 있는 24행이 1.1.11 소위원회 검색과 Korean Bill & Debate 로컬 분류에 모두 포함됐다. 양쪽에 아예 수록되지 않은 회의의 존재 여부까지 판정하지는 않았다.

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
