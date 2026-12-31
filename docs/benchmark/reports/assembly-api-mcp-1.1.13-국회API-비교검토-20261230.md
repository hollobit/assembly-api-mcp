# assembly-api-mcp 1.1.13 국회 API 비교 검토

2026년 12월 30일 · 개발·자동화 검증 · 동일 기기에서 순차 호출

**의안 검색·심사·표결과 통상적인 회의 조회에 1.1.13을 권한다.** 1.1.12의 기간 안내와 쪽 이동, 제안설명서 문제가 기본 재현 입력에서 모두 해결됐다. 다음 수정은 응답이 길어 일부만 반환될 때의 중복과 첨부 범위가 우선이다. 2024년 위원회 자료에서 69건씩 그대로 이어 붙이면 641행 중 34행이 중복된다. 별도 사본에 수정안을 적용하고 같은 회의 자료를 재생하니 회의 607건과 설명서 89건을 한 번씩 받았다.

## 1. 배포 확인과 지난 문제 재시험

- [GitHub 변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/docs/CHANGELOG.md#L10-L28)과 [npm 1.1.13](https://registry.npmjs.org/assembly-api-mcp/1.1.13)의 기준 커밋은 `2f71fb5da81e00c27bfa5ad9c381e578597ec83c`다. npm 파일의 무결성 값과 내려받은 파일이 일치했다. 독립적으로 빌드한 `dist` 348개 파일도 배포본과 모두 같았다. [상태 확인](https://assembly-api-mcp.fly.dev/health)과 원격 MCP 초기화가 모두 1.1.13을 표시했다. 원격 내부 파일까지 비교한 것은 아니다.
- 별도 복사본에서 `npm ci --ignore-scripts` 후 타입 검사, 빌드, 기존 자동 시험 55개 파일 **1,275건**을 통과했다. 이전 검토에서 보강한 기간 시험 12건도 통과했다. 아래 새 시험은 이번에 추가한 경계 조건이다.

| 확인 항목 | 실제 결과 | 판정 |
|---|---|---|
| [종료일 변경과 저장 결과 재사용](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/lite/meeting-agenda.ts#L236-L284) | 해양수산법안심사소위 2021년 시작, 2024→2025→2026년 말로 연장. 첫 기간은 19건으로 같았고 상태는 OK→TRUNCATED→TRUNCATED. 두 후속 요청의 종료일이 각각 맞았다. 응답은 1,826.42 / 64.55 / 67.65ms | 정상 |
| 역순 기간 변경 | 조세소위 2025→2024→2026년 말 순서로 종료일 변경. 39건 뒤 다음 기간을 안내했다가 2024년 요청에서만 멈췄다 | 정상 |
| 페이지와 기간 동시 전환 | 해양수산법안심사소위 2021-02-01~2025-12-31. 10+9+6=25건. 농해수위 소위 2021-11-02~2025-11-30. 9쪽에서 52+21=73건. 각각 중복 0건 | 정상 |
| [문체위 053838](https://open.assembly.go.kr/portal/openapi/VCONFATTEXPLANLIST?Type=json&pIndex=1&pSize=5&CONF_ID=053838) | 2024-05-09 위원회 목록과 회의 상세에 `include_explanations=true`를 넣으면 동일 [제안설명서](https://record.assembly.go.kr/assembly/mnts/apdix/apdixDownload.do?fileId=1252540) 1건이 붙었다 | 첫 호출 정상 |
| 본회의의 미적용 조건 | 2021~2025년 게임산업진흥 본회의 검색에 넣은 `committee`가 `ignored_filters`에 표시되고 다음 기간 인자에서 제외됐다 | 정상 |
| 2025년 소위원회 | 시작 연도만 넣고 50건씩 7쪽. 310건 모두 고유. 첫 쪽 13,518.56ms, 합계 13,909.20ms | 수량 정상, 긴 첫 호출 주의 |
| 기획재정위 2025-11-30 | 두 회의 318+764=1,082건. [N053823](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=N053823) 상세 4쪽에서 의안 ID 318건이 `VCONFBILLLIST` 4쪽과 순서까지 일치 | 정상 |
| [과방위 소위 55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 국회 안건 54건에서 정보통신 24건, 인공지능 7건, 2212749 1건. 검색 일치 건수 모두 동일. 뒤 두 조건에서 `전체안건수=null`은 전체 미확인이라는 뜻 | 정상 |

**성능 개선의 초점**은 연간 조회의 첫 응답이다. 위 310건의 첫 쪽이 7쪽 합계의 97.2%다. 처음 목록을 만들 때의 상위 API 호출 수, 대기 시간, 응답 크기와 저장 결과 재사용 여부를 분리해 기록하면 지연 원인을 판별하기 쉽다. 이 값은 1회 관측으로 일반적인 연간 조회 속도를 대표하지 않는다.

## 2. 재현된 문제와 우선순위

### 1순위 · 응답이 줄어든 뒤 같은 행을 다시 더하게 되는 문제

[다음 단계 계산](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/shared/next-step.ts#L1-L40)은 문장형 안내에서 ‘다음 페이지’와 ‘같은 범위 다시 받기’를 모두 읽어 `next_args`로 만든다. [응답 크기 처리](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/shared/envelope.ts#L172-L237)는 쪽 시작점이 새 크기로 나누어떨어지지 않으면 같은 범위의 첫 행으로 되돌아간다. 문장은 다시 받으라는 뜻이 분명하지만 자동 수집기는 두 동작을 구별할 전용 값이 없다. [기존 시험](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/tests/unit/paging-after-cut.test.ts#L48-L68)은 이때 부분 응답을 버린다.

| 2024년 위원회 원격 조회 | 요청 횟수 | 반환 행 | 고유 회의 | 설명서 행 | 고유 설명서 URL |
|---|---:|---:|---:|---:|---:|
| 69건씩 시작, `next_args`만 따라 붙임 | 16 | 641 | 607 | 102 | 89 |
| 67건씩 시작, 같은 방식으로 대조 | 10 | 607 | 607 | 89 | 89 |

- 첫 6쪽은 414건이다. 7쪽에서 69건 중 34건만 남아 448번째까지 받았다. 다음 지시 `page=19, page_size=23`은 415번째부터다. 다음 호출의 첫 행도 [054476](https://open.assembly.go.kr/portal/openapi/VCONFDETAIL?Type=json&pIndex=1&pSize=5&CONF_ID=054476)으로 반복됐다. 34건을 한 번 제외하면 대조군과 순서까지 같다. 서버의 `total=607`은 맞다.
- 일반 원자료 도구에서도 확인했다. 국회법 281건을 97건씩 요청한 2쪽은 24건을 주고 73건을 잘랐다. 122번째부터 이어야 하지만 `page=98, page_size=1`로 98번째인 제2211408호가 다시 나왔다.
- **현재 대응**은 ‘같은 범위 다시 받기’일 때 그 쪽을 확정하지 않고 다시 받은 행으로 교체하는 것이다. 고정된 회의 목록에서는 대수와 회의록 ID로 중복을 한 번 더 점검한다. 안건 단위 원자료는 같은 회의에 여러 안건이 있으므로 회의 ID 하나로 지우면 안 된다.
- **수정안**은 `(현재 쪽−1) × 기존 크기 + 실제 보낸 건수`를 다음 위치로 정하고 그 위치를 정확히 나누는 크기를 선택한다. 448건 뒤에는 32건씩 15쪽이 449번째부터 시작한다. 소수인 위치에서는 1건씩 받아야 할 수 있다. 장기적으로 시작 행 번호를 받는 방식 또는 `append`와 `replace`를 구별하는 값이 효율적이다.

### 2순위 · 응답에 남은 회의와 첨부 설명서 범위가 다름

[설명서 선택](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/lite/meeting-related.ts#L73-L82)은 원래 쪽의 회의 ID를 기준으로 한다. 이후 [응답 잘라내기](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/shared/envelope.ts#L172-L190)가 `items`만 줄여 설명서와 `related_scope.explanations.conf_ids`는 처음 99건을 가리켰다. `TRUNCATED` 경고는 있었지만 어떤 설명서가 다른 쪽 소속인지 표시하지 않았다.

| 기간 | 전체 회의 | 첫 쪽에 남은 회의 | 설명서 | 남은 회의 소속 | 다른 쪽 소속 |
|---|---:|---:|---:|---:|---:|
| 2025년 11월 | 142 | 49 | 13 | 4 | 9 |
| 2024년 | 607 | 49 | 23 | 12 | 11 |
| 2025년 | 781 | 49 | 23 | 8 | 15 |

세 경우 모두 처음부터 49건을 요청하니 회의 목록이 정확히 같고 범위 밖 설명서는 없었다. 11월 첫 쪽에 붙은 [N053702 설명서](https://open.assembly.go.kr/portal/openapi/VCONFATTEXPLANLIST?Type=json&pIndex=1&pSize=5&CONF_ID=N053702)는 뒤쪽 회의 소속이다. 3쪽의 설명서 28행 중 URL은 19개였다. **현재 대응**은 최종 `items[].회의록ID`에 속하는 `CONF_ID`만 연결하고 문서는 `CONF_ID + DOWN_URL`로 중복을 거르는 것이다.

### 3순위 · 다음 기간과 회의 상세의 옵션 누락

- [다음 기간](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/lite/meeting-agenda.ts#L274-L284)에서 문체위 ‘게임산업진흥’은 첫 기간에 회의 19건, 설명서 11건이 나왔다. 다음 기간에는 053838 한 건이 나오지만 `include_explanations`가 빠져 설명서 항목 자체가 없다. 같은 요청에 옵션을 복구하면 1건이다. 첫 기간에 회의가 0건인 ‘2125474’ 검색도 같았다. 빈 목록이라도 다음 기간 안내가 있는지 확인해야 한다.
- [회의 상세 다음 쪽](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/lite/session-meeting.ts#L105-L115)의 053838도 2쪽에서 `age=21`과 `include_explanations=true`가 사라졌다. 대수 누락으로 실제 다른 회의가 나온 것은 확인되지 않았다. **현재 대응**은 다음 호출에 원래 옵션을 다시 넣고, 같은 회의에 반복되는 설명서는 한 번만 저장하는 것이다.

### 별도 보완 · 위원회 이름과 명칭 변경

2025년 기획재정위원회 국정감사 회의 10건에서는 `audit_reports=[]`다. 열린국회정보 `AUDITREPORTRESULT`의 같은 연도에 [재정경제기획위원회 보고서](https://likms.assembly.go.kr/inspection/result/2025/pdf/000631587.PDF)가 있다. [지금의 완전 일치 조건](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/lite/meeting-related.ts#L54-L62)은 이름이 다르면 연결하지 않는다. 빈 배열만으로 보고서가 존재하지 않는다고 결론 내릴 수 없다. 명칭 이력과 피감 기관·기간을 확인한 후보만 별도로 안내할 것을 권한다. 이번 수정안에는 포함하지 않았다.

## 3. 성능과 장단점

각 시간은 시험 프로그램이 요청을 보내고 응답을 해석할 때까지의 중앙값이다. 단위는 밀리초(ms)다. 원측정값은 소수점 둘째 자리로 저장했고 중앙값은 셋째 자리에서 반올림했다. 연결 초기화와 반복 측정 전 준비 호출은 제외했다. 총수와 첫 5건은 8개 검색어 중 국회 직접 조회와 일치한 검색어 수다. 첫 5건은 순서에 관계없이 의안번호와 제안일 쌍을 비교했다.

| 경로 | 서로 다른 제목 | 제목 반복 | 상세 반복 | 첫 시도 성공 | 총수 일치 | 첫 5건 일치 |
|---|---:|---:|---:|---:|---:|---:|
| 1.1.13 원격 Full | 239.95 | 45.68 | 45.17 | 24/24 | 8/8 | 8/8 |
| 열린국회정보 직접 | 285.79 | 168.12 | 99.14 | 24/24 | 기준 | 기준 |
| 한국 공공데이터 통합 | 949.55 | 903.46 | 631.31 | 24/24 | 7/8 | 8/8 |
| BillLens | 1,369.11 | 1,378.14 | 1,528.66 | 24/24 | 4/8 | 5/8 |
| 1.1.13 로컬 체험 | 180.97 | 1.13 | 1.21 | 24/24 | 8/8 | 8/8 |

1.1.13 원격은 세 항목의 중앙값이 가장 작았다. 단, 서로 다른 제목을 **제목별로 짝지어** 비교하면 1.1.13과 열린국회정보가 각각 4번씩 더 빨랐다. 반복 제목과 상세는 원격 1.1.13의 중앙값이 국회 직접보다 각각 72.8%, 54.4% 낮았다. 로컬 체험은 인증키 없는 5행 제한과 프로세스 내 재사용 효과가 있어 원격 순위에서 제외했다.

- **[assembly-api-mcp](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/README.md)**는 제안이유, 심사, 표결과 회의록을 의안번호로 연결하기 좋다. 연간 회의와 긴 응답에서는 위의 예외를 처리해야 한다. ‘인공지능기본법’은 약칭으로 0건, 정식명으로 기본 40건, `bill_type="all"`로 위원장 대안까지 42건이다. 결과가 없을 때 정식명 후보와 의원 발의 외 유형을 안내하면 누락을 줄일 수 있다.
- **[열린국회정보](https://open.assembly.go.kr/)**는 공식 필드·날짜와 건수 확인에 적합하다. 원자료는 같은 회의가 안건별로 여러 행에 걸쳐 있다. 회의별로 묶고, 대수와 검색 조건이 실제 적용됐는지 직접 검증해야 한다.
- **[한국 공공데이터 통합 MCP](https://github.com/hjsh200219/korea-public-data-mcp) 6.0.0**은 법령·판례·공시를 함께 찾기 좋다. 국회법은 국회 281건에 비해 279건이다. 첫 5건은 8개 검색 모두 번호와 날짜가 맞았다. 총수 차이가 수집 시차인지 대상 범위 차이인지는 미확인이다.
- **[BillLens](https://github.com/yongkyu4803/NA-bills-mcp) 1.0.0**은 주제별 탐색과 쉬운 요약이 장점이다. 제목 필터는 8개 중 총수 4개, 첫 5건의 번호·날짜 5개가 일치했다. 제[2213849](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)호 제안일은 2025-11-01로 [국회 상세](https://open.assembly.go.kr/portal/openapi/BILLINFODETAIL?Type=json&pIndex=1&pSize=5&BILL_ID=PRC_P2N5L1M0U3U1S1U1S2S2Q4Z5Z3X4Y1)의 2025-10-31보다 하루 늦다. 요약 문장의 정확도와 의미 검색 성능은 별도 평가가 필요하다.
- **[Korean Bill & Debate MCP](https://github.com/epoko77-ai/korean-bill-debate-mcp)**는 회의록의 발언자, 원문 쪽과 앞뒤 문답 확인이 강점이다. [원격 서비스](https://korean-bill-debate-mcp.vercel.app/mcp)는 인증 전 초기화에서 HTTP 401을 반환했다. 원격 순위에서 제외하고 4절에서 공개 코드로 기능을 검증했다.

### 의안과 표결

9개 법률명으로 기본 의원 발의 검색을 별도 실행했다. 국회 `nzmimeepazxkubdpn`과 총수 및 첫 5건의 번호·제안일이 전부 일치했다. 통합 유형 검색 42건의 날짜는 부록 B에 있다. 아래 두 대안은 `bill_detail`의 집계와 국회 `ncocpgfiaoituanbr`의 표결일·투표·찬성·반대·기권이 모두 일치했다.

| 의안 | 표결일 | 투표 | 찬성 | 반대 | 기권 |
|---|---|---:|---:|---:|---:|
| [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I) | 2024-12-26 | 264 | 260 | 1 | 3 |
| [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I) | 2025-12-30 | 225 | 221 | 0 | 4 |

## 4. Korean Bill & Debate MCP와 같은 자료로 비교

1. **회의 분류**. [공개 분류 함수](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/adapters/korea/sources.py#L83-L113)에 국회 상세 29건을 넣었다. 11월 18·19·20일 소위원회 11·6·7건이 1.1.13의 24건과 일치했다. 공개 서버가 독립적으로 24건을 검색할 수 있는지는 미확인이다.
2. **의안번호 검색**. 22대 의원 발의 45건을 임시 데이터베이스에 넣었다. [번호 검색](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/app.py#L363-L390)은 대수를 21대로 지정해도 모두 반환했다. 의안번호와 대수를 함께 검증하는 곳에서는 반환 대수를 추가 확인해야 한다.
3. **발언 근거**. [공개 분석 코드](https://github.com/epoko77-ai/korean-bill-debate-mcp/blob/cdf7f589af6ceb07e071d67f8d401d91c9f61a83/src/kasm/research/transcript_evidence.py#L43-L99)로 기존에 받아 둔 국회 원본 PDF 6개를 문서별 3회 처리했다. 내려받는 시간은 제외했다. 총 179쪽에서 회의 전체 발언 구간 747개가 나왔다. 제2212749호 번호가 있는 5구간은 앞뒤 발언도 확인할 수 있었다. 안건 목록이 섞여 있어 발언 구간 수를 그 의안의 토론 횟수로 해석하면 안 된다.

| PDF | 쪽 | 회의 전체 발언 구간 | 3회 실측 ms | 중앙값 ms |
|---|---:|---:|---|---:|
| [55873](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55873) | 22 | 25 | 140.4, 141.3, 145.6 | 141.3 |
| [55865](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55865) | 19 | 140 | 147.0, 144.4, 142.3 | 144.4 |
| [55839](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839) | 61 | 412 | 303.8, 304.0, 301.6 | 303.8 |
| [55834](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55834) | 26 | 107 | 168.5, 161.2, 164.7 | 164.7 |
| [55909](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55909) | 36 | 42 | 190.7, 191.6, 187.6 | 190.7 |
| [55970](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55970) | 15 | 21 | 138.5, 135.7, 135.4 | 135.7 |

**기능 제안**. 1.1.13에서 회의와 안건을 먼저 고른 뒤, 발언 인용을 요청할 때만 PDF의 해당 쪽, 발언자와 앞뒤 발언을 불러오면 좋다. [과방위 회의](https://record.assembly.go.kr/assembly/viewer/minutes/download/pdf.do?id=55839#page=20)는 한 회의에 안건이 54건이다. 회의 전체 발언과 특정 의안에 대한 실제 질의·답변을 구분하고, 목차·안건 나열과 본문 발언에 서로 다른 표시를 붙이면 근거 확인이 쉬워진다.

## 5. 수정안 검증과 적용 범위

수정안은 별도 사본에서 [기간 이동](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/lite/meeting-agenda.ts#L274-L284), [상세 이동](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/lite/session-meeting.ts#L108-L115), [응답 축소](https://github.com/hollobit/assembly-api-mcp/blob/2f71fb5da81e00c27bfa5ad9c381e578597ec83c/src/tools/shared/envelope.ts#L172-L244) 세 파일만 바꿨다. 원격 서버는 변경하지 않았다.

| 시험 | 공개 1.1.13 | 임시 수정본 |
|---|---:|---:|
| 타입 검사와 빌드 | 통과 | 통과 |
| 저장소 기존 시험 | 1,275/1,275 | 1,275/1,275 |
| 새 경계 시험 | 5/19 | 19/19 |
| 2024년 69건씩, 원격 자료 재생 시 회의 행 / 고유 회의 | 641 / 607 | 607 / 607 |
| 같은 자료의 설명서 행 / 그중 현재 쪽 밖 | 102 / 6 | 89 / 0 |
| 2025년 11월 99건씩, 회의 행 / 고유 회의 | 142 / 142 | 142 / 142 |
| 같은 자료의 설명서 행 / 그중 현재 쪽 밖 | 28 / 9 | 19 / 0 |

새 시험 19건은 기간 전환 9건, 상세 전환 3건, 설명서 범위 3건, 응답 축소 뒤의 위치 4건이다. 14건의 실패는 세 종류의 원인에서 나온다. 별도로, 대조군의 실제 원격 회의·설명서를 보존하고 로컬의 응답 포장·다음 단계 계산 함수에 다시 넣어 검증했다. 수정 후 회의 ID와 설명서 URL을 대조했다. 압축 파일에는 원문 없이 길이와 연결 관계만 보존한 재생 시험도 포함했다. 이 시험에서도 위의 수치를 그대로 재현했다. 원격 재배포, 동시 요청 부하, 수집 중 원자료 변경, 모든 부가 자료 유형의 범위 보정은 검증 범위에서 제외했다.

## 6. 재현 입력

다음은 실제 호출 인자다. `next_args`는 이전 인자에 덧붙이지 않고 객체 전체를 다음 입력으로 사용했다. `TRUNCATED`는 응답 일부가 남았거나 검색 기간이 나뉜 상태를 뜻한다. 다음 인자가 없더라도 경고 사유를 확인해야 한다.

**① 69건씩과 67건씩 비교, 일반 원자료의 같은 범위 재수신**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2024", "page_size": 69, "include_explanations": true}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2024", "page_size": 67, "include_explanations": true}
```

`query_assembly`

```json
{"api_code": "ALLBILLV2", "params": {"ERACO": "제22대", "BILL_NM": "국회법"}, "page_size": 97, "page": 2}
```

**② 화면에 남은 회의와 설명서 범위 비교**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2025-11", "page_size": 99, "include_explanations": true}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2025-11", "page_size": 49, "include_explanations": true}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2024", "page_size": 99, "include_explanations": true}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2025", "page_size": 99, "include_explanations": true}
```

**③ 다음 기간 자동 입력과 옵션 복원, 상세 다음 쪽**

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2020-12-31", "date_to": "2024-05-09", "committee": "문화체육관광위원회", "keyword": "게임산업진흥", "include_explanations": true, "page_size": 50}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "keyword": "게임산업진흥", "committee": "문화체육관광위원회", "page_size": 50, "date_from": "2024-01-01", "date_to": "2024-05-09"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "keyword": "게임산업진흥", "committee": "문화체육관광위원회", "page_size": 50, "date_from": "2024-01-01", "date_to": "2024-05-09", "include_explanations": true}
```

`assembly_session`

```json
{"type": "meeting", "conf_id": "053838", "age": 21, "page_size": 20, "include_explanations": true}
```

`assembly_session`

```json
{"type": "meeting", "conf_id": "053838", "page": 2, "page_size": 20}
```

**④ 기간 안내·연간 조회·같은 날 분류 확인**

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
{"type": "meeting", "meeting_type": "소위원회", "page_size": 50, "date_from": "2021-01-01", "keyword": "해양수산법안심사소위원회", "date_to": "2026-12-31"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 10, "keyword": "해양수산법안심사소위원회", "date_from": "2021-02-01", "date_to": "2025-12-31"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 10, "date_from": "2021-11-02", "date_to": "2025-11-30", "committee": "농림축산식품해양수산위원회"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "page_size": 50, "date_from": "2025"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "위원회", "date_from": "2024-05-09", "include_explanations": true, "committee": "문화체육관광위원회"}
```

`assembly_session`

```json
{"type": "meeting", "meeting_type": "소위원회", "date_from": "2025-11-18", "date_to": "2025-11-20", "page_size": 50}
```


## 부록 A. 성능 측정 방법과 원자료

- 측정 순서는 매 회차 경로를 한 칸씩 바꿨다. 각 경로에서 제목 8종, 같은 제목 8회, 같은 상세 8회로 24회다. 반복 조회는 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’과 제2212749호다. 원격 서버의 저장 결과를 강제로 비우지 않았으므로 서로 다른 제목도 완전한 최초 조회라고 가정하지 않았다.
- 국회는 `ALLBILLV2`의 `ERACO=제22대`, `BILL_NM`과 `BILLINFODETAIL`을 썼다. 1.1.13은 Full 프로필의 `assembly_bill`에 `age=22, bill_type="all"`, `bill_detail`에는 `fields=["detail","lifecycle"]`를 썼다. 통합 MCP는 `bill_search_extended` 및 `bill_detail`, BillLens는 `bills_filter`와 `bills_get`을 썼다. BillLens 필터에는 별도의 대수 인자를 넣지 않았다.
- 제목 검색은 첫 쪽 5개 기준이며 성공은 번호·날짜 5쌍을 읽을 수 있는 응답이다. 상세는 번호, 대안반영폐기, 제안일 2025-09-05, 처리일 2025-12-30이 있는지 확인했다. 경로별 부가 정보량, 네트워크와 저장 상태가 다르다. 8회 표본으로 버전 간 개선 폭, 장기 가동률이나 전체 정확도를 추정할 수 없다.

| 22대 검색어 | 국회 | 1.1.13 원격 | 공공데이터 통합 | BillLens |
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
| 1.1.13 원격 Full | 서로 다른 제목 | 692.46, 251.14, 228.60, 227.96, 228.76, 565.97, 197.57, 293.46 |
| 1.1.13 원격 Full | 같은 제목 반복 | 45.71, 44.45, 45.64, 49.09, 58.67, 43.63, 46.86, 45.05 |
| 1.1.13 원격 Full | 같은 의안 상세 반복 | 44.86, 44.41, 44.73, 50.54, 45.63, 44.97, 45.36, 135.80 |
| 열린국회정보 직접 | 서로 다른 제목 | 268.19, 364.92, 303.39, 324.07, 130.26, 221.39, 131.73, 513.18 |
| 열린국회정보 직접 | 같은 제목 반복 | 339.56, 148.69, 209.59, 114.57, 119.19, 187.54, 109.25, 330.11 |
| 열린국회정보 직접 | 같은 의안 상세 반복 | 74.99, 122.49, 200.77, 176.21, 71.89, 72.64, 75.79, 161.68 |
| 한국 공공데이터 통합 | 서로 다른 제목 | 1702.52, 1743.42, 918.09, 935.90, 957.64, 923.89, 1693.28, 941.46 |
| 한국 공공데이터 통합 | 같은 제목 반복 | 984.42, 956.76, 1150.13, 900.91, 887.49, 897.43, 906.01, 896.13 |
| 한국 공공데이터 통합 | 같은 의안 상세 반복 | 589.21, 715.48, 628.75, 633.86, 658.41, 657.88, 611.38, 613.08 |
| BillLens | 서로 다른 제목 | 2520.22, 1220.24, 1478.32, 1343.59, 1002.37, 1019.79, 1471.97, 1394.62 |
| BillLens | 같은 제목 반복 | 1428.15, 1011.81, 1385.89, 1433.27, 1381.04, 986.31, 967.01, 1375.23 |
| BillLens | 같은 의안 상세 반복 | 1715.17, 1349.92, 1332.51, 1365.67, 1312.22, 1712.01, 1691.64, 2105.37 |
| 1.1.13 로컬 체험 | 서로 다른 제목 | 236.45, 350.88, 117.03, 115.68, 219.55, 142.38, 342.68, 107.41 |
| 1.1.13 로컬 체험 | 같은 제목 반복 | 2.32, 1.15, 1.00, 1.10, 1.35, 1.11, 1.78, 1.10 |
| 1.1.13 로컬 체험 | 같은 의안 상세 반복 | 1.06, 0.83, 1.48, 1.24, 1.18, 1.26, 1.24, 0.60 |

2025년 소위원회 시작 연도 단독 입력의 7쪽별 응답 시간(ms)은 13,518.56, 68.59, 66.56, 70.13, 62.00, 74.40, 48.96이다.

의안 42건 대조 중 BillLens의 3쪽은 첫 시도 시간 초과 뒤 재시도 결과를 썼다. 부록 A의 경로별 24회 측정과 별개다.


## 부록 B. 인공지능기본법 42건

제목 검색을 경로별로 15건씩 세 쪽 받았다. 세 경로의 의안번호 집합은 모두 일치했다. 제안일 기준은 종전 국민참여입법센터 대조표를 재사용했다. 서로 다른 날짜가 나온 제2213849호는 이번에 열린국회정보 상세로 확인했다. 각 번호는 국민참여입법센터로 연결된다.

| 의안 | 기준 제안일 | 1.1.13 | 공공데이터 통합 | BillLens |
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

2025년 11월 18~20일 일반 위원회 검색에서 얻은 회의록 ID로 열린국회정보 `VCONFDETAIL`을 개별 호출했다. 소위원회명이 있는 24행이 1.1.13 소위원회 검색과 Korean Bill & Debate 로컬 분류에 모두 포함됐다. 양쪽에 아예 수록되지 않은 회의의 존재 여부까지 판정하지는 않았다.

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
