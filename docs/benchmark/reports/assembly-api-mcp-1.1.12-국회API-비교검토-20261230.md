# assembly-api-mcp 1.1.12 국회 API 비교 검토

2026년 12월 30일 · 개발 및 자동화 관점 · 원격 비교 4경로, 로컬 보조 시험 2종

**의안 추적과 한 해 단위 회의 수집에 1.1.12를 권한다.** 지난 버전의 연간 집계, 참고 자료 연결, 안건 수 표시 문제가 검토 표본에서 해결됐다. 다만 같은 검색에서 종료 연도를 바꿀 때 이전 요청의 기간 정보가 최대 2분간 재사용될 수 있다. 4년에서 5년으로 늘렸을 때 실제로 2025년 6건을 더 받을 안내가 사라졌다.

**자동 수집 시 권장 방법** · 요청을 연도별로 나눈다. 기간 안에서는 `page_size`를 유지해 마지막 쪽까지 받은 다음 더 남은 기간이 있는지 확인한다. 원래 요청 종료일과 응답 `period`를 비교하고, 수집한 회의록 ID의 중복과 빈 기간을 검사한다. `OK`인데 범위가 짧으면 빠진 기간을 별도 요청한다.

[1.1.12 변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/docs/CHANGELOG.md#L10-L27) · [npm 배포본](https://registry.npmjs.org/assembly-api-mcp/1.1.12) · [원격 상태](https://assembly-api-mcp.fly.dev/health)

- 공개 저장소와 npm의 커밋은 `81acf196e1784ee627358e3b0a87e039d2df4982`였다. 배포 압축 파일의 무결성 값과 소스에서 빌드한 `dist` 344개 파일이 각각 배포 정보 및 npm 파일과 일치했다. 상태 확인과 원격 Full 초기화도 1.1.12였다. 원격에 설치된 파일 전체를 비교한 것은 아니다.
- Node.js v26.12.0에서 원본 타입 검사, 빌드, 기존 시험 54개 파일 1,189건 통과. 추가 시험 12건은 원본에서 3건 통과, 9건 실패. 별도 복사본에 아래 1순위 수정안을 적용하자 타입 검사, 빌드, 기존·추가 시험 55개 파일 1,201건 통과. 프로젝트와 서비스에는 배포하지 않았다.

## 1. 이전 오류 재검증

### 2025년 소위원회 연간 수집 방식 비교

[기간 처리](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/meeting-period.ts#L83-L126)와 [행 수 제한](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/meeting-collect.ts#L20-L38)을 확인했다. `assembly_session`에 `type="meeting"`, `meeting_type="소위원회"`, `page_size=50`을 사용했다. 네 방식에서 반환한 회의록 ID의 집합이 일치했고 각 방식 안에서 중복이 없었다. 1.1.11에서 연도만 지정했을 때 54건이었던 동일한 시험이 이번에는 310건이었다.

| 날짜 입력 | 응답 쪽 | 회의 | 고유 ID | 월별 기준과 다른 ID | 요청 시간 합계 ms |
|---|---:|---:|---:|---:|---:|
| 시작 연도 2025만 | 7 | 310 | 310 | 0 | 473.03 |
| 시작·종료 연도 2025 | 7 | 310 | 310 | 0 | 463.55 |
| 2025-01-01~2025-12-31 | 7 | 310 | 310 | 0 | 518.59 |
| 월별로 따로 조회 | 13 | 310 | 310 | 0 | 19,537.42 |

1~12월별 회의 수는 10, 30, 10, 27, 4, 13, 28, 21, 50, 1, 82, 34건이다. 응답 합계는 대기 간격을 제외한 단일 실행의 합이다. 같은 연간 요청은 서버가 기존 결과를 재사용할 수 있었고, 월별 요청은 각각 조건이 달라 처리 비용을 단순 비교할 수 없다. 이 대조는 기간을 나눠도 결과가 같은지 확인했다. 국회에 존재하는 모든 회의를 확인한 범위는 아니다.

### 참고 자료와 안건 수

[참고 자료 필터](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/meeting-related.ts#L54-L82)를 국회 `AUDITREPORTRESULT`의 연도별 행과 대조했다. 2023년 5건, 2024년 14건에서 해당 위원회만 골랐을 때와 아래 응답이 일치했다.

| 국정감사 입력 | 회의 수 | 연결된 결과보고서 | 판정 |
|---|---:|---|---|
| 2023.11.08 국회운영위원회 | 2 | 0건 | 해당 연도 목록에 일치 자료 없음 |
| 2023.10 행정안전위원회 | 18 | [2023년도 1건](https://likms.assembly.go.kr/inspection/result/2023/pdf/000627383.PDF) | 연도·위원회 일치 |
| 2024.10.07 정무위원회 | 1 | [2024년도 1건](https://likms.assembly.go.kr/inspection/result/2024/pdf/000629220.PDF) | 연도·위원회 일치 |

2024.01.10 법사위 공청회 [053772](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=053772)에 `include_explanations=true`를 주면 설명이 빈 배열이다. [국회 설명 목록](https://open.assembly.go.kr/portal/openapi/VCONFATTEXPLANLIST?Type=json&pIndex=1&pSize=5&CONF_ID=053772)도 일치 항목이 없었다. 이전처럼 관련 없는 설명 5건이 붙지 않았다. 국정조사 보고서는 소스상 대수 기준이므로 개별 회의의 결과로 해석하지 않는다.

[과방위 소위원회 회의록](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) [N053754](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754)를 [1.1.12 안건 집계](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/meeting-agenda.ts#L83-L112)와 국회 `ncwgseseafwbuheph`의 `SUB_NAME` 조건으로 비교했다. 아래 수치는 해당 회의 하나를 골라 계산했다.

| 조건 | 국회 안건명 일치 | 1.1.12 일치안건수 | 1.1.12 전체안건수 |
|---|---:|---:|---:|
| 검색어 없음, 회의 상세 | 전체 54 | 해당 없음 | 54 |
| 정보통신 | 24 | 24 | 54 |
| 인공지능 | 7 | 7 | null |
| 2212749 | 1 | 1 | null |

`null`은 전체 수 미확인을 뜻한다. 안건명으로만 찾은 경우에는 회의 상세에서 `coverage.agenda.total`을 확인하고, 그 값이 없으면 한 쪽에 다 담겼는지 점검한 후 `agenda` 길이를 쓴다. 이 회의는 한 쪽에서 54건을 확인했다.

**기존 자동화의 호환성** · 검색어가 있을 때는 `안건수` 대신 `일치안건수`와 `전체안건수`를 따로 읽는다. 기존 `audit_reports_total`, `investigation_reports_total`, `explanations_total` 대신 해당 쪽의 배열 길이와 `related_scope`를 확인한다. 연도 하나만 입력해도 `period`는 전체 날짜 범위다. [변경 항목](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/docs/CHANGELOG.md#L21-L27)

**이전 회귀 표본** · 2024년 5월 28일~6월 5일 두 대수의 본회의 2건, [의학교육소위](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52186) 1건과 안건 2건, 2025년 11월 30일 기재위 318건과 764건을 다시 확인했다. 종료일만 준 소위원회 요청은 거절됐다. 11월 18~20일 위원회 29건을 국회 상세로 검증했고 소위원회 24건이 모두 맞았다.

## 2. 남은 문제와 수정 우선순위

### 1순위 · 종료일을 바꾸면 다음 기간이 사라지거나 잘못 지정됨

**원격에서 확인** · 같은 연결에서 아래 처음 두 요청을 2분 안에 차례로 보냈다. 첫 요청은 2024년 말까지 19건이다. 둘째 요청은 2025년 말까지이므로 첫 4개 연도 19건에 더해 2025년을 이어 받을 입력이 필요하다. 그러나 두 요청 모두 `OK` 19건이고 둘째에 `next_args`가 없었다. 별도 요청으로 2025년 6건을 찾았고 국회 상세의 날짜 및 소위원회명이 모두 일치했다. 시간이 지난 후 둘째 요청을 다시 보내니 `TRUNCATED`와 2025년을 지정한 `next_args`가 나왔다.

| 회의명 | 요청 종료 연도 순서 | 표시된 다음 기간의 종료 연도 | 문제 |
|---|---|---|---|
| 해양수산법안심사소위원회 | 2024 → 2025 → 2026 | 없음 → 없음 → 없음 | 앞선 4년 응답에 이어 받기 정보가 없었음 |
| 조세소위원회 | 2025 → 2024 → 2026 | 2025 → 2025 → 2025 | 2024년 요청은 범위 밖까지 안내하고 2026년 요청은 2025년까지만 안내 |

별도 2025년 요청에서 확인한 해양수산법안심사소위원회 회의는 아래와 같다.

| 일자 | 국회 상세 | 국회 회의록 |
|---|---|---|
| 2025-02-26 | [054821](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=054821) | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52737) |
| 2025-07-29 | [N053194](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053194) | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55098) |
| 2025-09-29 | [N053427](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053427) | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55446) |
| 2025-10-16 | [N053614](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053614) | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55687) |
| 2025-11-27 | [N053790](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053790) | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55875) |
| 2025-12-16 | [N053874](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053874) | [PDF](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55968) |

**원인** · [기간 계산](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/meeting-period.ts#L94-L101)에서 한 번에 최대 4개 연도를 남긴다. [결과를 120초간 재사용하는 코드](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/meeting-agenda.ts#L223-L237)는 처음 4년이 같으면 원래 종료일과 잘린 이유가 달라도 같은 저장 결과를 반환한다. [다음 기간 계산](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/meeting-agenda.ts#L242-L267)이 이 결과의 이전 종료일을 사용한다. 현재 구간의 회의가 맞아도 응답 상태와 다음 요청이 잘못된다.

**수정안** · 기존 저장 키에 `period.requestedTo`와 `period.cut`을 추가한다. 첫 구간이 같을 때도 요청 기간이 다르면 별도 수집하므로 키 개수와 원자료 조회가 늘 수 있다. 장기적으로는 원자료만 공용으로 보관하고 기간 안내는 현재 요청으로 다시 만들 수 있다. 첨부 변경안은 한 줄 수정과 자동 시험 12건을 포함한다. 실제 캐시를 활성화하고 국회의 응답만 시험용 데이터로 대체했다. 원격에서 재현한 종류는 소위원회다. 위원회와 본회의는 로컬 시험이다.

| 종료 연도 변경 | 원본 통과 | 후보 통과 | 판정 기준 |
|---|---:|---:|---|
| 2024 → 2025 | 0/3 | 3/3 | 다음 기간의 종료일이 2025-12-31 |
| 2025 → 2024 | 0/3 | 3/3 | 다음 기간 없음 |
| 2025 → 2026 | 0/3 | 3/3 | 다음 기간의 종료일이 2026-12-31 |
| 2025 → 2025 | 3/3 | 3/3 | 같은 결과, 캐시 재사용 유지 |

공개 서버는 먼저 들어온 다른 조회와 서버별 저장 상태에 따라 달라질 수 있다. 재현성이 필요한 경우 첨부한 로컬 시험을 사용한다. 9/12는 의도적으로 고른 경계 사례로 실제 사용자 오류율을 뜻하지 않는다.

**재현 1 · 순서대로 호출하고 마지막 요청으로 빠진 회의 확인**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 50, "date_from": "2021-01-01", "keyword": "해양수산법안심사소위원회", "date_to": "2024-12-31"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 50, "date_from": "2021-01-01", "keyword": "해양수산법안심사소위원회", "date_to": "2025-12-31"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 50, "date_from": "2025-01-01", "keyword": "해양수산법안심사소위원회", "date_to": "2025-12-31"}
```

### 2순위 · 다음 쪽과 다음 기간이 동시에 남을 때의 안내

2021.02.01~2025.12.31 해양수산법안심사소위원회를 10건씩 조회했다. 첫 응답은 `TRUNCATED`이며 `total=19`, `returned=10`이었다. 문장형 `next`에는 2쪽 안내가 있는데 [구조화된 next_args](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/meeting-agenda.ts#L255-L266)는 2025년부터 시작한다. 이 값만 따라가면 10+6=16건이 된다. 기존 기간 2쪽도 받으면 10+9+6=25건이다. 첫 구간을 한 쪽 50건으로 받은 결과와 10건씩 나눈 두 쪽의 ID가 동일했다.

- **현재 수집법** · `page×page_size < total`이면 기존 조건 그대로 다음 쪽을 먼저 받는다. 마지막 쪽에서 다음 기간으로 이동하고 `page=1`부터 다시 읽는다. 조회 도중 오류나 기간 공백이 있으면 합계를 확정하지 않는다.
- **개선안** · `next_page_args`와 `next_period_args`를 구분하고 `next_args`에는 당장 실행할 한 단계만 제공한다. 자동 시험 통과 기준은 안내 하나만 반복해 25건을 정확히 한 번씩 수집하는 것이다. 1순위 변경안과 별개다.

**재현 2 · 첫 쪽, 같은 기간 둘째 쪽, 다음 기간 순서**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 10, "keyword": "해양수산법안심사소위원회", "date_from": "2021-02-01", "date_to": "2025-12-31"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 10, "keyword": "해양수산법안심사소위원회", "date_from": "2021-02-01", "date_to": "2025-12-31", "page": 2}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "keyword": "해양수산법안심사소위원회", "page_size": 10, "date_from": "2025-01-01", "date_to": "2025-12-31"}
```

### 3순위 · 제안설명서 옵션의 적용 범위를 설명과 일치시키기

[입력 설명](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/assembly-session.ts#L51-L55)은 회의 모드에서 제안설명서를 포함한다고 안내한다. [분기](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/src/tools/lite/session-meeting.ts#L232-L241)상 일반 위원회와 상세 조회는 공청회 등 회의록 목록과 처리 경로가 다르다. 2024.05.09 문화체육관광위원회 [053838](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=053838)에서 `include_explanations=true`로 조회하니 일반 위원회 목록과 회의 상세 모두 `ignored_filters`에 이 옵션이 있었다. 무시 사실은 응답에 표시됐다.

[국회 원자료](https://open.assembly.go.kr/portal/openapi/VCONFATTEXPLANLIST?Type=json&pIndex=1&pSize=5&CONF_ID=053838)에 제안설명서 1건이 있고, 회의 상세의 `appendix`에서 같은 주소를 확인했다. 이 사례는 자료 손실보다 사용법의 문제다. 목록의 지원 종류와 상세의 대체 필드를 입력 설명에 명시하거나, 해당 모드에서도 `explanations`를 일관되게 제공하는 것이 좋다.

**재현 3 · 일반 위원회, 상세, 원자료 대조**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2024-05-09", "include_explanations": true, "committee": "문화체육관광위원회"}
```

`assembly_session`

```json
{"type": "meeting", "conf_id": "053838", "include_explanations": true}
```

`query_assembly`

```json
{"api_code": "VCONFATTEXPLANLIST", "params": {"CONF_ID": "053838"}, "page_size": 50}
```

**수정 확인용 · 연간 조회, 감사 보고서, 공청회, 안건 검색**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 50, "date_from": "2025"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "국정감사", "date_from": "2023-10", "committee": "행정안전위원회", "page_size": 50}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "공청회", "date_from": "2024-01-10", "include_explanations": true}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025-11-18", "date_to": "2025-11-20", "page_size": 50, "keyword": "정보통신"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025-11-18", "date_to": "2025-11-20", "page_size": 50, "keyword": "인공지능", "committee": "과학기술정보방송통신위원회"}
```

## 3. 성능과 장단점

각 시간은 시험 프로그램이 요청을 보내고 응답을 해석할 때까지의 중앙값이다. 단위는 밀리초(ms)다. 연결 초기화와 반복 측정 전 준비 호출은 제외했다. 총수와 첫 5건은 8개 검색어 중 국회 직접 조회와 일치한 검색어 수다. 첫 5건은 순서에 관계없이 의안번호와 제안일 쌍을 비교했다.

| 경로 | 서로 다른 제목 | 제목 반복 | 상세 반복 | 첫 시도 성공 | 총수 일치 | 첫 5건 일치 |
|---|---:|---:|---:|---:|---:|---:|
| 1.1.12 원격 Full | 273.30 | 47.18 | 46.78 | 24/24 | 8/8 | 8/8 |
| 열린국회정보 직접 | 176.27 | 132.57 | 137.58 | 24/24 | 기준 | 기준 |
| 한국 공공데이터 통합 | 946.63 | 954.98 | 634.03 | 24/24 | 7/8 | 8/8 |
| BillLens | 1,392.91 | 1,049.31 | 1,361.89 | 24/24 | 4/8 | 5/8 |
| 1.1.12 로컬 체험 | 149.51 | 0.89 | 1.14 | 24/24 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 미측정 | 미측정 | 미측정 | 인증 필요 | 미측정 | 미측정 |

각 경로의 응답 길이와 제공 정보가 다르다. 8회 표본이므로 장기 가동률과 버전 간 속도 변화는 판정하지 않았다.

**해석** · 같은 제목과 상세 반복에서는 1.1.12 원격이 국회 직접 조회보다 각각 64.4%, 66.0% 짧았다. 서로 다른 제목 검색은 국회 직접 조회가 약 97ms 짧았다. 1.1.12는 측정한 원격 MCP 3개 중 세 항목에서 모두 가장 빨랐다. 로컬 체험은 원격 통신 구조와 반환 가능 행 수가 달라 순위에서 제외했다.

- **[assembly-api-mcp](https://github.com/hollobit/assembly-api-mcp/blob/81acf196e1784ee627358e3b0a87e039d2df4982/README.md)** · 의안번호부터 제안이유·발의자·심사·표결·회의록까지 연결하기 좋다. 기본 검색은 의원 발의만 포함한다. 정식명으로 찾은 인공지능기본법은 기본 40건, `bill_type="all"` 42건, 계류 30건이었다. 약칭만 쓰면 0건이었다. `all`과 계류를 같이 넣으면 `strict=true`에서 거절했다. 약칭을 정식명으로 확인해 다시 검색하는 선택지를 주면 편하다.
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

1. **같은 입력으로 비교** · [분류 함수](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/sources.py#L83-L113)에 국회 상세 29건을 넣었다. 소위원회 24개를 1.1.12와 동일하게 분류했다. [원문 주소로 병합](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/pipeline.py#L67-L96)하면 위 교육위 상세 두 행도 한 건으로 합쳐졌다. 과방위의 안건 54행을 같은 함수로 묶으면 한 회의 안에 안건 54개가 보존됐다. 같은 자료의 변환 결과이며 해당 서버가 스스로 24개를 검색해 가져온 결과는 아니다.
2. **번호 검색** · 국회의원 발의 45건을 임시 메모리 DB에 넣었다. 의안번호·명칭·대수·제안일이 45개 모두 맞았다. [숫자 검색 경로](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)는 22대 번호에 21대 조건을 명시해도 45건 모두 반환했다. 번호와 대수가 모두 필요한 경우 반환 대수도 확인해야 한다.
3. **발언 근거** · [공개 분석 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)로 기존에 받아 둔 국회 원본 PDF 6개, 총 179쪽을 다시 처리했다. 텍스트 추출부터 발언 구간 구분까지 문서당 3회이고, 원격 다운로드는 제외했다. 앞 4개는 제2212749호와 연결된 회의다. 의안번호가 나온 5구간에서 앞뒤 한 구간씩을 확인할 수 있었다. 목록과 목차도 들어가므로 구간 수를 토론 횟수로 해석하지 않는다.

| PDF | 쪽 | 회의 전체 발언 구간 | 3회 실측 ms | 중앙값 ms |
|---|---:|---:|---|---:|
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 176.1, 134.4, 139.2 | 139.2 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 140.6, 135.9, 135.9 | 135.9 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 293.0, 290.3, 280.3 | 290.3 |
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 162.6, 157.0, 157.0 | 157.0 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 36 | 42 | 176.8, 183.1, 184.4 | 183.1 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 15 | 21 | 135.2, 135.1, 131.6 | 135.1 |

여섯 문서에서 나눈 발언 구간은 총 747개다. 이 수는 회의 전체에 대한 것으로 특정 법안의 논의 횟수나 발언 추출의 정확도를 뜻하지 않는다.

**기능 제안** · 1.1.12의 의안에서 회의록을 먼저 좁힌 뒤 원문 근거를 요청한 경우에만 해당 PDF를 처리한다. [회의록 20쪽](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)처럼 원문 쪽·발언자·앞뒤 문답을 묶고, 의안 목록과 실제 논의 구간을 분리한다. 같은 PDF를 여러 의안이 공유하므로 내려받은 문서 단위로 한 번 처리해 재사용한다. 재처리 때는 문서 변경 여부를 점검한다. 성능 평가는 첫 처리와 기처리 문서 조회를 나눈다.

## 부록 A. 응답 시간과 검색 총수

2026.12.30 같은 기기에서 각 경로를 순환하며 한 번에 한 요청씩 측정했다. 연결을 유지하고 요청 직전부터 응답 해석까지 측정했다. 모든 경로에서 서로 다른 제목은 각 1회, 정식명 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’과 제2212749호 상세는 각각 준비 1회 후 8회다. 의안 상세는 국회 내부 ID를 미리 알고 조회했고 BillLens에는 의안번호를 줬다. 응답에 번호, 발의일, 처리일과 대안반영폐기가 있는지 확인했다. 원격 MCP는 18초, 국회 직접 호출은 16초 제한이었다. 반복 조회 결과에는 서버 캐시 효과가 들어갈 수 있다. 호출 전 캐시 초기화는 하지 않았다.

- 1.1.12 [원격 Full](https://assembly-api-mcp.fly.dev/mcp?profile=full) 및 로컬 체험은 `assembly_bill`의 22대 `bill_type=all`, 1쪽 5건, `bill_detail`의 `detail,lifecycle`을 사용했다. 로컬은 개인 키 없이 실행해 표본 범위가 제한된다.
- [열린국회정보 직접](https://open.assembly.go.kr/portal/openapi/ALLBILLV2?Type=json&pIndex=1&pSize=5&ERACO=제22대&BILL_NM=국회법)는 공개 표본으로 `ALLBILLV2`의 `ERACO=제22대`와 `BILL_NM`, 상세는 `BILLINFODETAIL`의 `BILL_ID`를 썼다.
- [공공데이터 통합](https://public-data.up.railway.app/mcp)은 `assembly`의 `bill_search_extended`와 `bill_detail`, [BillLens](https://korea-bills-mcp.vercel.app/api/mcp)는 `bills_filter`와 `bills_get`을 썼다. [Korean Bill & Debate 원격](https://korean-bill-debate-mcp.vercel.app/mcp)은 인증 응답 시간을 검색 시간에서 제외했다.
- 서로 다른 제목, 반복, 상세 간 응답 크기와 포함 항목이 다르다. 8회로 장기 가동률이나 버전 간 성능 향상을 추정할 수 없다. 총수 차이만으로 특정 법안이 누락됐다고 판단하지 않았다.

| 22대 검색어 | 국회 | 1.1.12 원격 | 공공데이터 통합 | BillLens |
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
| 1.1.12 원격 Full | 서로 다른 제목 | 377.95, 241.16, 317.98, 305.44, 210.79, 311.51, 221.60, 208.52 |
| 1.1.12 원격 Full | 같은 제목 반복 | 45.83, 46.61, 44.82, 51.95, 47.21, 47.45, 48.64, 47.15 |
| 1.1.12 원격 Full | 같은 의안 상세 반복 | 44.99, 55.27, 46.59, 44.97, 50.88, 49.61, 46.35, 46.97 |
| 열린국회정보 직접 | 서로 다른 제목 | 196.07, 156.47, 356.85, 104.38, 110.98, 144.42, 208.10, 275.73 |
| 열린국회정보 직접 | 같은 제목 반복 | 131.06, 130.85, 265.95, 105.56, 134.09, 105.63, 144.28, 211.32 |
| 열린국회정보 직접 | 같은 의안 상세 반복 | 76.25, 75.44, 171.07, 181.04, 187.37, 104.09, 77.28, 178.50 |
| 한국 공공데이터 통합 | 서로 다른 제목 | 877.94, 1775.58, 951.94, 922.11, 987.72, 1100.32, 941.32, 911.51 |
| 한국 공공데이터 통합 | 같은 제목 반복 | 942.20, 912.22, 1135.37, 1504.95, 967.76, 908.15, 996.54, 923.40 |
| 한국 공공데이터 통합 | 같은 의안 상세 반복 | 645.11, 621.83, 652.68, 625.96, 620.82, 623.43, 642.10, 647.41 |
| BillLens | 서로 다른 제목 | 3002.82, 1390.55, 1455.47, 1643.11, 1066.62, 1395.27, 1045.34, 1020.58 |
| BillLens | 같은 제목 반복 | 1478.22, 1046.86, 996.92, 1006.21, 985.07, 1051.76, 1382.61, 1270.99 |
| BillLens | 같은 의안 상세 반복 | 1308.65, 1754.06, 1402.43, 1381.33, 1740.86, 1342.46, 1326.15, 1326.71 |
| 1.1.12 로컬 체험 | 서로 다른 제목 | 212.42, 154.81, 129.96, 146.80, 452.23, 103.76, 152.23, 122.94 |
| 1.1.12 로컬 체험 | 같은 제목 반복 | 1.50, 1.35, 0.67, 0.96, 0.63, 1.37, 0.81, 0.76 |
| 1.1.12 로컬 체험 | 같은 의안 상세 반복 | 1.54, 0.86, 1.49, 1.11, 1.00, 1.20, 1.16, 0.91 |

**연간 회의 수집의 쪽별 응답 시간** · 단위는 ms다. 월별은 1월부터 차례로 정렬했고 11월은 두 쪽이다.

- 시작 연도만 · 74.90, 67.99, 63.92, 71.98, 67.02, 72.45, 54.77
- 시작·종료 연도 지정 · 73.41, 65.18, 65.75, 69.16, 66.41, 73.61, 50.03
- 날짜로 지정 · 71.27, 76.04, 68.25, 110.62, 73.04, 69.67, 49.70
- 월별로 분리 · 1079.35, 2164.06, 813.02, 1517.49, 333.49, 752.57, 2283.05, 1943.28, 2300.15, 495.21, 3349.80, 59.98, 2445.97

## 부록 B. 인공지능기본법 42건

제목 검색을 경로별로 15건씩 세 쪽 받았다. 세 경로의 의안번호 집합은 모두 일치했다. 제안일 기준은 종전 국민참여입법센터 대조표를 재사용했다. 서로 다른 날짜가 나온 제2213849호는 이번에 열린국회정보 상세로 확인했다. 각 번호는 국민참여입법센터로 연결된다.

| 의안 | 기준 제안일 | 1.1.12 | 공공데이터 통합 | BillLens |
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

2025년 11월 18~20일 일반 위원회 검색에서 얻은 회의록 ID로 열린국회정보 `VCONFDETAIL`을 개별 호출했다. 소위원회명이 있는 24행이 1.1.12 소위원회 검색과 Korean Bill & Debate 로컬 분류에 모두 포함됐다. 양쪽에 아예 수록되지 않은 회의의 존재 여부까지 판정하지는 않았다.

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
