# 국회 의안·회의 조회 비교 검토 | assembly-api-mcp 1.1.9

2026년 12월 30일 · 개발·시험 관점 · 공개 자료만 사용

**의안 검색과 표결 확인은 1.1.9를 권한다. 소위원회 목록은 일반 위원회 조회와 합쳐야 한다.** 2025년 11월 18~20일 국회 상세 기록에서 확인한 소위원회 24건 중 전용 검색은 1건만 반환했다. 누락된 23건을 포함한 근거는 부록 C에서 열 수 있다.

- **수정 검증** · 직전 버전에서 확인한 임기 경계, 다음 쪽 안내, 대량 안건 집계는 모두 통과했다. 측정한 원격 MCP 3종 가운데 1.1.9의 응답 시간 중앙값이 세 항목 모두 가장 짧았다. 서로 다른 8개 제목은 국회 직접 요청이 더 빨랐다.
- **우선순위** · 소위원회 목록 병합, 날짜 조건과 실제 조회 범위 검증, 영문 위원회명 변환 순이다. 과거 공청회 등은 현재 기본값인 22대를 적용하므로 대수를 명시한다.
- **검증 범위** · [변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/docs/CHANGELOG.md#L10-L33), [npm 1.1.9](https://registry.npmjs.org/assembly-api-mcp/1.1.9) 및 공개 Full 서버의 버전이 일치했다. 소스 기준 커밋은 `3cf4219673ff8cfb82660527ae1053e32b1250cf`다. npm 파일의 SHA-512를 배포 정보와 대조했다. 임시 폴더에서 타입 검사와 빌드를 마친 뒤 배포판과 직접 빌드한 `dist`가 동일함을 확인했다. 자동 시험 51개 파일 900건이 통과했고 공개 Full 서버에서 도구 11개를 확인했다.
- **해석 한계** · 국회 직접 요청도 키 없이 가능한 공개 범위에서 진행했다. 전체 목록 확인에는 공개 원격의 원자료 조회 기능과 국회 개별 상세 응답을 병용했다. 사용자 저장소·서비스 설정은 변경하지 않았다.

## 1. 1.1.8에서 발견했던 문제의 재시험

| 시험 | 1.1.8 관측 | 1.1.9 원격 관측 |
|---|---|---|
| 본회의 2024-05-28~06-05 | 5월 28일 1건 | [21대 5월 28일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=48064) 25개 안건과 [22대 6월 5일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=52038) 5개 안건. 대수 지정 시 각각 1건 |
| 기재위 N053823에서 50건씩 안내를 따라 수집 | 268/318 | 318/318. 다음 호출 인자 `next_args`에 쪽 크기 유지 |
| 2025-11-30 기재위 회의별 안건 집계 | 318+182건 | 318+764건으로 국회 1,082건 일치 |

[회의 상세 처리](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/session-meeting.ts#L163-L205)의 `next_args`를 그대로 다음 요청으로 사용했다. 아래는 실제 순차 호출 시간의 합계로, 별도 대기 시간은 제외했다. 의안과 안건의 수가 다를 수 있어 두 목록을 따로 확인했다.

| 국회 회의록 | 위원회 | 쪽 크기 | 호출 수 | 의안 | 안건 | 회의 내 중복 의안 ID | 호출 합계(ms) |
|---|---|---|---|---|---|---|---|
| [N053823](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 기획재정위원회 | 50 | 7 | 318 | 318 | 0 | 428.4 |
| [N053822](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55908) | 기획재정위원회 | 100 | 8 | 764 | 764 | 0 | 1973.3 |
| [N053876](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 행정안전위원회 | 50 | 3 | 113 | 114 | 0 | 947.5 |

세 회의 모두 국회에서 받은 총건수와 첫 5행이 맞았고 마지막 쪽에서 남은 수가 0이었다. N053823·N053876은 `query_assembly`의 `VCONFBILLLIST`와 `VCONFBLLLIST`에 `CONF_ID`를 넣어 전 쪽의 의안 ID와 안건명을 순서대로 대조했다. 부가 검증 도중 원자료 요청 4회가 호출 한도에 걸려, 간격을 늘려 20쪽 모두 확인했다. N053822는 총수·첫 5행·중복과 연속성만 검증했다.

한 쪽만 보면 마지막 쪽도 `TRUNCATED`로 표시될 수 있다. `coverage`에서 목록별 `remaining`을 확인하고 `next_args`가 없으면 종료한다. 자동화에서는 조회 오류가 없고 모은 고유 의안 ID 수가 전체 수와 같은지도 확인한다.

**50건씩 이어받는 첫 요청** · `assembly_session`

```json
{
  "type": "meeting",
  "conf_id": "N053823",
  "page_size": 50
}
```

## 2. 남은 문제와 수정 후 통과 기준

### 2.1. 최우선 | 소위원회 24건 중 23건 누락

같은 3일을 같은 쪽 크기로 시험했다. [국회 위원회 API](https://open.assembly.go.kr/portal/openapi/ncwgseseafwbuheph?Type=json&pIndex=1&pSize=5&DAE_NUM=22&CONF_DATE=2025-11-18) 기반의 일반 위원회 검색으로 회의 29건을 구했다. 각 ID를 국회 `VCONFDETAIL`에 개별 요청해 반환 ID와 회의 날짜 29쌍을 확인했다. `SB_CMIT_NM`에 값이 있는 회의가 24개였다. 이 29건을 기준으로 누락을 셌다. 일반 목록 외의 회의까지 전수 조사한 것은 아니다.

| 11월 | 일반 목록 | 국회 상세에서 소위원회 확인 | Korean Bill & Debate 로컬 분류 | 날짜별 전용 검색 | 3일 통합 전용 검색에 포함 |
|---|---|---|---|---|---|
| 18일 | 14 | 11 | 11 | 11 | 0 |
| 19일 | 7 | 6 | 6 | 6 | 0 |
| 20일 | 8 | 7 | 7 | 1 | 1 |
| 합계 | 29 | 24 | 24 | 18 | 1 |

세 날짜를 한 번에 지정한 소위원회 검색은 `OK`와 [11월 20일 N053774](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55864) 1건을 반환했다. [11월 18일 N053754](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)는 안건이 54건인데 빠졌다. 날짜별로 나누어도 20일에 6건이 빠진다.

[전용 목록](https://open.assembly.go.kr/portal/openapi/VCONFSUBCCONFLIST?Type=json&pIndex=1&pSize=5&ERACO=%EC%A0%9C22%EB%8C%80)은 조사 당시 제22대 33행 중 2025년 11월이 20일과 27일 2행뿐이었다. [분기 조건](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/session-meeting.ts#L564-L570)이 전용 검색이 0건일 때만 [일반 목록 보완](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/session-meeting.ts#L521-L548)을 실행한다. 20일 한 건이 들어오면 앞의 이틀까지 보완을 건너뛴다.

- **현재 수집법** · 아래 두 요청의 모든 쪽을 수집한다. 일반 목록은 `회의명`·`위원회`에서 소위원회 후보를 찾고 `conf_id` 상세의 `detail.소위원회`로 확인한다. 전용 목록과 합쳐 `회의록ID`로 중복을 제거한다. 이 표본에서는 24건을 모두 얻었다.
- **수정안** · 날짜를 지정하면 전용 목록 건수와 관계없이 두 출처를 합친 후 정렬·쪽 나누기를 한다. 출처별 수집 한도나 오류도 표시한다. [Korean Bill & Debate의 주제별 회의 수집 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/live.py#L2251-L2289)도 두 출처를 모아 중복을 거르는 구조다. 이 경로의 원격 완전성은 미확인이다.
- **통과 기준** · 동일 자료에서 3일 통합 ID 집합과 일별 합집합이 같아야 한다. 18일의 ID가 18~20일 요청에서도 유지돼야 한다. 전용 목록에 0건, 일부, 전부가 있는 세 경우를 따로 시험한다.

**누락 재현** · `assembly_session`

```json
{
  "type": "meeting",
  "meeting_type": "소위원회",
  "date_from": "2025-11-18",
  "date_to": "2025-11-20",
  "page_size": 50
}
```

**함께 수집할 일반 목록** · `assembly_session`

```json
{
  "type": "meeting",
  "meeting_type": "위원회",
  "date_from": "2025-11-18",
  "date_to": "2025-11-20",
  "page_size": 50
}
```

### 2.2. 높음 | 종료일 단독 요청과 연도 경계

- **시작일 누락** · 본회의에서 종료일을 2024-06-05로 두고 ‘인공지능’을 요청했더니 2026-05-07과 10-01이 나왔다. 날짜 생략 및 잘못된 종료일 `garbage`도 같은 2건이다. [입력 설명](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/assembly-session.ts#L47-L50)은 두 날짜를 함께 쓰도록 안내하지만, [구현](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/session-meeting.ts#L258-L279)은 시작일이 없으면 종료일 검증과 적용을 건너뛴다. 무시한 조건 안내도 없었다.
- **달력 검사** · 2025-02-29는 `NOT_FOUND`, 2025-04-31~05-02는 `OK`와 5월 1일 회의 1건이었다. 현재 정규식은 달마다 다른 마지막 날을 확인하지 않는다. 2025-13-33과 역순 입력은 거절했다.
- **긴 기간** · ‘인공지능’ 본회의를 2025-11-01~2026-05-31로 찾으면 [12월 30일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=56071) 한 건만 반환했다. 첫해만 조회했다는 `notice`가 있지만 `status=OK`이고 요청 전체 기간이 표시된다. 두 구간으로 나누면 [2026년 5월 7일](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=56653)도 나온다. 두 회의 모두 국회 본회의 API로 ID를 대조했다. [기간 계산](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/session-meeting.ts#L291-L304)과 [상태 표시](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/session-meeting.ts#L348-L377)를 함께 수정하는 것이 좋다.
- **현재 수집법** · 두 날짜를 모두 명시하고, 연도별로 나눈 뒤 달력 기준 6개월 이내로 조회한다. `notice`가 있으면 집계 전에 확인한다.
- **통과 기준** · 단독 종료일과 존재하지 않는 날짜는 `INVALID_PARAMETER`로 거절하거나, 지원하는 단독 종료일이면 결과가 종료일을 넘지 않아야 한다. 장기 검색은 두 ID를 모두 돌려주거나 `TRUNCATED`와 실제 조회 기간, 이어받을 날짜를 제공한다.

**종료일 단독 입력** · `assembly_session`

```json
{
  "type": "meeting",
  "meeting_type": "본회의",
  "date_to": "2024-06-05",
  "keyword": "인공지능"
}
```

**7개월 통합 입력** · `assembly_session`

```json
{
  "type": "meeting",
  "meeting_type": "본회의",
  "date_from": "2025-11-01",
  "date_to": "2026-05-31",
  "keyword": "인공지능"
}
```

**과거 회의 조회 팁** · [공청회·국정감사 등 목록](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/session-meeting.ts#L434-L455)은 날짜만 넣어도 기본 22대를 쓴다. 현재 기본값에 따른 동작이지만 본회의의 날짜별 자동 추론과 달라 혼동하기 쉽다. `age=21`을 명시하자 [2024-01-10 공청회](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=47937)는 0→1건, [2023-11-08 국정감사](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=45039)는 0→2건, [2024-05-17 인사청문회](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=48055)는 0→1건으로 바뀌었다. 적용 대수를 결과에 표시하거나 날짜에서 일관되게 추론하는 개선을 권한다.

### 2.3. 높음 | 영문 위원회명과 위원장 누락

[국회 영문 위원회 원자료](https://open.assembly.go.kr/portal/openapi/ENCMITINFO?Type=json&pIndex=1&pSize=5)에서 총 15건과 첫 5행을 직접 확인하고 원자료 15행을 조회했다. 전 행에 위원회명과 위원장이 있었다. `assembly_org`는 15건 모두 이름과 위원장을 빈 문자열로 반환했다. `Education`과 `Budget` 검색은 각각 `NOT_FOUND`였고 한국어 교육위원회·예산결산특별위원회는 각각 1건이었다.

[검색](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/assembly-org.ts#L109-L125)과 [출력](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/src/tools/lite/assembly-org.ts#L149-L164)에서 한국어 응답 항목 `COMMITTEE_NAME`·`HG_NM`만 읽는다. 영문은 `CMIT_NM`·`CRMN_NM`을 공통 형식으로 바꾼 다음 검색해야 한다. 분류·인원 필드의 의미도 언어별로 확인한다. 통과 기준은 이름·위원장 15행 일치, 두 영문 부분 검색 각각 1건, 가상 이름 0건이다.

**영문 위원회 검색 재현** · `assembly_org`

```json
{
  "type": "committee",
  "lang": "en",
  "committee_name": "Education"
}
```

**원자료를 받은 뒤 CMIT_NM으로 검색** · `query_assembly`

```json
{
  "api_code": "ENCMITINFO",
  "page_size": 20
}
```

## 3. 성능과 용도별 장단점

**응답 시간 중앙값, 밀리초(ms)** · 2026년 12월 30일 한국 시간, 한 기기에서 경로별 24회씩 측정했다. 전체 120회가 응답 내용 검사까지 통과했다. 반복 조회 전 준비 호출과 추가 검증은 제외했다. 일치율은 서로 다른 제목 8개의 국회 직접 조회와 비교한 값이다. 첫 5건은 순서와 무관하게 의안번호·제안일 쌍이 모두 같아야 일치로 셌다.

| 조회 경로 | 다른 제목 8개 | 같은 제목 반복 | 같은 상세 반복 | 성공 | 총건수 일치 | 첫 5건 일치 |
|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.9 원격 | 213.09 | 45.70 | 44.55 | 24/24 | 8/8 | 8/8 |
| 열린국회정보 직접 | 152.56 | 113.77 | 78.70 | 24/24 | 기준 | 기준 |
| 한국 공공데이터 통합 MCP | 886.25 | 885.13 | 618.89 | 24/24 | 7/8 | 8/8 |
| BillLens | 1,658.27 | 1,043.18 | 1,718.57 | 24/24 | 4/8 | 5/8 |
| 1.1.9 로컬 체험판 | 126.69 | 1.02 | 0.83 | 24/24 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 인증 필요 | 미측정 | 미측정 | 미측정 | 미측정 | 미측정 |

- **측정 결과** · 원격 MCP 세 곳 중 1.1.9가 세 항목에서 가장 빨랐다. 서로 다른 제목은 국회 직접 호출이 1.1.9 원격보다 약 61ms 빨랐다. 1.1.9 원격의 같은 제목 반복은 국회 직접 호출보다 약 60% 짧았다. 이 표본에서는 같은 요청을 반복할 때 이점이 컸다.
- **직전 버전** · 지난 1.1.8 별도 측정은 340·47·45ms였다. 이번 측정은 제목을 바꾼 경우 차이가 크고 반복 조회는 비슷했다. 서버 캐시를 비우지 않았고 시각·외부 응답 시간이 달라 버전 변경만으로 빨라졌다고 판단하기 어렵다. 로컬 체험판은 결과 범위가 제한되어 원격 순위에서 제외했다.
- **운영 참고** · 부가 점검에서 요청 한도에 걸린 4회는 위 성능 표본 밖이다. 대량 수집은 재시도 간격을 두고, 성공한 쪽과 실패한 쪽을 기록해 마지막 미수집 구간부터 재개한다.

### 서비스 선택

- **[assembly-api-mcp 1.1.9](https://github.com/hollobit/assembly-api-mcp/blob/3cf4219673ff8cfb82660527ae1053e32b1250cf/README.md)** · 의안번호와 국회 내부 ID를 연결하고 제안이유부터 회의록·표결까지 추적하기 쉽다. 위원장 대안까지 보려면 `bill_type="all"`을 쓴다. 회의 목록은 `OK`여도 기간과 출처가 충분한지 확인해야 한다.
- **[열린국회정보](https://open.assembly.go.kr/)** · 여러 법률명을 바꿔 가며 찾거나 총건수·원문 필드를 확인할 때 유리하다. 의안번호와 내부 ID 변환, 데이터마다 다른 검색 조건, 여러 쪽 이어받기는 직접 처리해야 한다. 소위원회는 한 API만으로 목록을 확정하기 어렵다.
- **[한국 공공데이터 통합 MCP](https://github.com/hjsh200219/korea-public-data-mcp)** · 6.0.0. 법령·판례·기업공시까지 함께 조사하기 편하다. 국회법에서 279건으로 국회 281건과 달랐다. 첫 5건과 인공지능기본법 42건의 번호·제안일은 모두 일치했다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp)** · 1.0.0. 22대 법안을 주제로 찾고 쉬운 요약을 읽기 좋다. 비교 측정은 제목 검색과 번호 조회로 한정했다. 의미 검색·요약 품질은 미평가다. 인공지능기본법 42개 번호는 일치했지만 [제2213849호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)가 국회 2025-10-31, BillLens 2025-11-01이었다. 다른 제목의 총수 차이는 수록 범위·갱신 시점·검색 방식 중 어느 원인인지 미확인이다.
- **[Korean Bill & Debate MCP](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/README.md)** · 발언자·원문 쪽과 앞뒤 문답을 따라가는 조사에 적합하다. 회의 분류와 원문 처리는 로컬에서 검증했다. 전체 서비스의 회의 검색 누락률이나 속도를 이 결과로 추정할 수 없다.

### 법률명별 조회 총수


| 법률명 | 국회 직접 | 1.1.9 원격 | 통합 MCP | BillLens | BillLens 첫 5건 일치 여부 |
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

**의안 검색** · 국회 의원 발의 API `nzmimeepazxkubdpn`에서 법률명 9개에 대해 5건씩 가져왔다. 1.1.9 기본 검색도 9개 제목의 첫 5건이 의안번호와 제안일 기준으로 모두 일치했다. Korean Bill & Debate에 같은 45건을 메모리 데이터베이스로 넣자 번호·법안명·대수·제안일이 45건 모두 유지됐다. 번호 검색도 모두 성공했다. 이는 제한된 원자료로 변환과 검색 동작을 시험한 결과다.

[숫자 검색 경로](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)는 번호를 찾으면 대수 조건을 적용하기 전에 반환한다. 22대 의안번호 45개에 `assembly_term=21`을 넣어도 모두 돌아왔다. 반면 21대 제목 검색 ‘소득세법’은 같은 표본에서 0건이었다. 대수별 조사는 반환된 대수를 한 번 더 대조한다. 이번 1.1.9은 제2206772호와 제2215126호에 21대를 지정한 요청을 거절했다.

**국회 회의록** · 1.1.9에서 연결한 공식 PDF를 로컬에서 읽고 [발언 구간과 쪽을 추출](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)했다. 다운로드와 서버 검색 시간은 제외했다. 문서마다 PDF 텍스트 해석과 발언 분리까지 세 번 실행했다. 발언 구간 수는 회의 전체 기준이며 특정 법안에 대한 찬반 발언 수가 아니다.


| 국회 PDF | 회의일 | 쪽 | 발언 구간 | 처리 시간 3회(ms) | 중앙값(ms) |
|---|---|---|---|---|---|
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 2025-11-17 | 26 | 107 | 168.7, 160.2, 158.6 | 160.2 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 2025-11-18 | 61 | 412 | 292.7, 290.2, 296.5 | 292.7 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 2025-11-21 | 19 | 140 | 137.6, 138.1, 138.8 | 138.1 |
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 2025-11-24 | 22 | 25 | 181.3, 140.6, 138.9 | 140.6 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 2025-11-30 | 36 | 42 | 172.8, 176.5, 177.1 | 176.5 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 2025-12-16 | 15 | 21 | 122.8, 121.6, 121.0 | 121.6 |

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
- 상세는 제2212749호, 국회 내부 ID `PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8`이다. 각 응답에서 번호·제안일·처리일·대안반영폐기를 확인했다. 이 시험에서 1.1.9은 기본정보와 처리 경과만 요청했다. 표결이나 PDF 처리까지 포함한 시간은 아니다.
- 국회 원자료는 `https://open.assembly.go.kr/portal/openapi/`의 `ALLBILLV2`에 `ERACO=제22대`와 `BILL_NM`, `BILLINFODETAIL`에 `BILL_ID`를 보냈다.
- 1.1.9은 `https://assembly-api-mcp.fly.dev/mcp?profile=full`과 배포판과 빌드 결과가 같은 로컬 표준 입출력에서 `assembly_bill`의 `age=22, bill_type="all", bill_name` 및 `bill_detail`의 `bill_id, fields=["detail","lifecycle"]`를 사용했다.
- 통합 MCP는 `https://public-data.up.railway.app/mcp`에 `assembly`의 `bill_search_extended`와 `bill_detail`을 요청했다. BillLens는 `https://korea-bills-mcp.vercel.app/api/mcp`에 `bills_filter`의 `keyword`, `bills_get`의 `bill_no`를 사용했다.
- 한 시점의 표본이다. 장기 가동률, 동시 접속 성능, 정식 키를 넣은 로컬 처리량, Korean Bill & Debate의 인증 후 원격 지연은 미확인이다.

### 제목 8개 · ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최장 성공 |
|---|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.9 원격 | 690.35 | 197.09 | 218.78 | 208.35 | 202.81 | 547.86 | 217.83 | 205.65 | 213.09 | 690.35 |
| 열린국회정보 직접 | 233.96 | 188.12 | 217.37 | 123.73 | 136.56 | 116.13 | 113.63 | 168.55 | 152.56 | 233.96 |
| 한국 공공데이터 통합 MCP | 2580.28 | 1690.38 | 891.96 | 887.65 | 874.98 | 884.84 | 879.23 | 867.71 | 886.25 | 2580.28 |
| BillLens | 4137.48 | 2431.72 | 1841.26 | 1475.28 | 1886.96 | 1053.11 | 1410.83 | 1039.64 | 1658.27 | 4137.48 |
| 1.1.9 로컬 체험판 | 216.09 | 135.76 | 143.86 | 117.28 | 198.22 | 117.63 | 112.87 | 101.48 | 126.69 | 216.09 |

### 같은 제목 · ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최장 성공 |
|---|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.9 원격 | 47.14 | 43.64 | 43.67 | 48.82 | 45.60 | 45.80 | 45.28 | 46.88 | 45.70 | 48.82 |
| 열린국회정보 직접 | 165.47 | 126.50 | 192.46 | 112.15 | 105.35 | 102.36 | 112.01 | 115.38 | 113.77 | 192.46 |
| 한국 공공데이터 통합 MCP | 886.10 | 885.58 | 894.04 | 875.07 | 866.43 | 884.68 | 871.92 | 889.93 | 885.13 | 894.04 |
| BillLens | 1401.89 | 1003.23 | 1062.83 | 1023.53 | 1431.05 | 1076.64 | 1010.10 | 1011.02 | 1043.18 | 1431.05 |
| 1.1.9 로컬 체험판 | 1.93 | 0.66 | 0.96 | 1.00 | 1.05 | 1.26 | 0.86 | 1.09 | 1.02 | 1.93 |

### 같은 상세 · ms

| 경로 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 중앙값 | 최장 성공 |
|---|---|---|---|---|---|---|---|---|---|---|
| assembly-api-mcp 1.1.9 원격 | 43.67 | 50.22 | 44.36 | 44.75 | 43.66 | 43.64 | 45.28 | 44.89 | 44.55 | 50.22 |
| 열린국회정보 직접 | 70.35 | 71.14 | 162.49 | 71.24 | 85.68 | 91.91 | 71.72 | 175.84 | 78.70 | 175.84 |
| 한국 공공데이터 통합 MCP | 637.04 | 624.64 | 613.14 | 1068.67 | 609.98 | 605.85 | 1829.41 | 608.62 | 618.89 | 1829.41 |
| BillLens | 1729.20 | 1747.37 | 1722.85 | 1432.02 | 1319.04 | 1757.10 | 1714.29 | 1387.87 | 1718.57 | 1757.10 |
| 1.1.9 로컬 체험판 | 1.73 | 0.82 | 0.67 | 0.74 | 1.03 | 0.85 | 0.72 | 0.93 | 0.83 | 1.73 |

## 부록 B. 인공지능기본법 42건의 의안번호와 제안일

12월 29일 국민참여입법센터 기준으로 작성한 대조표와 이번 1.1.9 `query_assembly`의 `ALLBILLV2` 42행이 일치했다. 아래는 각 제품의 제목 검색 결과다. 번호는 3종 모두 일치했다. 날짜가 달랐던 [제2213849호의 공식 기록](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)은 이번에 다시 열어 2025년 10월 31일을 확인했다. 다른 41건은 기존 공식 대조표를 사용했다. 개별 의안번호를 누르면 해당 공식 기록을 볼 수 있다.

| 공식 의안 | 기존 공식 대조표 | 1.1.9 | 통합 MCP | BillLens |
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

## 부록 C. 소위원회 검색을 검증한 국회 회의 29건

2025년 11월 18~20일, 일반 위원회 목록의 ID를 [국회 회의록 상세](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053754)에 하나씩 넣었다. 소위원회명은 국회 `SB_CMIT_NM`, 링크는 `DOWN_URL`이다. ‘전용 검색’은 1.1.9로 3일을 한 번에 조회했을 때의 결과다. ‘일반’은 소위원회 필드가 비어 있어 누락 집계에서 제외한 회의다.

Korean Bill & Debate의 [분류 함수](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/sources.py#L83-L113)에 이 상세 행을 그대로 전달했다. 소위원회로 분류한 24건의 ID 집합이 국회 소위원회명 보유 24건과 같았다. 이 함수는 소위원회명 자체도 참조하므로 같은 필드의 해석을 검증한 결과다. 일반 목록의 위원회명에서 ‘소위’를 찾은 결과도 이 표본에서는 같은 24건이다.

검산에 유용한 반례로 같은 3일에 `committee="과학기술정보방송통신위원회"`를 넣으면 N053754와 N053761 두 건이 나온다. 이 조건을 빼고 범위를 넓히면 두 건 모두 사라진다.

| 회의일 | 회의록 원문 | 위원회 | 국회 소위원회명 | 전용 검색 |
|---|---|---|---|---|
| 2025-11-18 | [N053709](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55796) | 예산결산특별위원회 | 예산안등조정소위원회 | 누락 |
| 2025-11-18 | [N053726](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55814) | 외교통일위원회 | 예산·결산·기금심사소위원회 | 누락 |
| 2025-11-18 | [N053744](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55824) | 기후에너지환경노동위원회 | 고용노동법안심사소위원회 | 누락 |
| 2025-11-18 | [N053748](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55827) | 문화체육관광위원회 | 체육관광법안심사소위원회 | 누락 |
| 2025-11-18 | [N053749](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55828) | 국회운영위원회 | 일반 | 집계 제외 |
| 2025-11-18 | [N053750](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55836) | 국토교통위원회 | 일반 | 집계 제외 |
| 2025-11-18 | [N053751](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55829) | 산업통상자원중소벤처기업위원회 | 중소벤처기업소위원회 | 누락 |
| 2025-11-18 | [N053752](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55837) | 국토교통위원회 | 예산결산기금심사소위원회 | 누락 |
| 2025-11-18 | [N053754](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 과학기술정보방송통신위원회 | 정보통신방송법안심사소위원회 | 누락 |
| 2025-11-18 | [N053755](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55850) | 기획재정위원회 | 조세소위원회 | 누락 |
| 2025-11-18 | [N053756](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55851) | 보건복지위원회 | 법안심사제1소위원회 | 누락 |
| 2025-11-18 | [N053758](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55853) | 행정안전위원회 | 예산·결산기금심사소위원회 | 누락 |
| 2025-11-18 | [N053759](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55854) | 행정안전위원회 | 일반 | 집계 제외 |
| 2025-11-18 | [N053762](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55840) | 행정안전위원회 | 법안심사제2소위원회 | 누락 |
| 2025-11-19 | [N053710](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55797) | 예산결산특별위원회 | 예산안등조정소위원회 | 누락 |
| 2025-11-19 | [N053727](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55815) | 외교통일위원회 | 일반 | 집계 제외 |
| 2025-11-19 | [N053753](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55838) | 법제사법위원회 | 법안심사제1소위원회 | 누락 |
| 2025-11-19 | [N053757](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55852) | 보건복지위원회 | 법안심사제2소위원회 | 누락 |
| 2025-11-19 | [N053761](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55856) | 과학기술정보방송통신위원회 | 정보통신방송법안심사소위원회 | 누락 |
| 2025-11-19 | [N053764](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55858) | 기획재정위원회 | 경제재정소위원회 | 누락 |
| 2025-11-19 | [N053765](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55841) | 산업통상자원중소벤처기업위원회 | 산업통상자원지식재산소위원회 | 누락 |
| 2025-11-20 | [N053745](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55825) | 기후에너지환경노동위원회 | 환경법안심사소위원회 | 누락 |
| 2025-11-20 | [N053760](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55855) | 문화체육관광위원회 | 문화예술법안심사소위원회 | 누락 |
| 2025-11-20 | [N053763](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55857) | 예산결산특별위원회 | 예산안등조정소위원회 | 누락 |
| 2025-11-20 | [N053766](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55842) | 산업통상자원중소벤처기업위원회 | 중소벤처기업소위원회 | 누락 |
| 2025-11-20 | [N053767](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55843) | 법제사법위원회 | 법안심사제1소위원회 | 누락 |
| 2025-11-20 | [N053770](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55861) | 보건복지위원회 | 일반 | 집계 제외 |
| 2025-11-20 | [N053773](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55844) | 기획재정위원회 | 조세소위원회 | 누락 |
| 2025-11-20 | [N053774](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55864) | 행정안전위원회 | 법안심사제1소위원회 | 포함 |

