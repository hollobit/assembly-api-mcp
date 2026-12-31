# assembly-api-mcp 1.1.2 국회 의안 조회 비교·검토

2026년 12월 29일 · 한국 시간 · 개발 검토용 · 공개 원격 서비스 실측

**정상 응답 시 검색과 의안별 상세 조회는 권장한다. 다음 패치의 첫 작업은 키워드 추적에서 다른 의안의 심사 이력이 붙지 않게 막는 것이다.** 반복 검색은 빠르고 공식 기록과도 잘 맞았다. 아래 성능표는 서버가 응답한 시간대의 값이다. 이후 접속 지연은 4절에 따로 기록했다. 추적 이력의 정확성은 검색 정확도와 별개로 봐야 한다.

## 1. 같은 일을 시켰을 때

시간은 밀리초 단위 중앙값으로 반올림했다. 짧을수록 빠르다. 마지막 두 칸은 법률명 8개에 대해 열린국회정보가 반환한 총건수, 첫 5개 의안번호 집합과 일치한 검색 수다. 첫 5건의 순서는 무시했다.

| 조회 경로 | 다른 제목 8개 (ms) | 같은 제목 반복 (ms) | 같은 의안 상세 반복 (ms) | 총건수 일치 | 첫 5건 일치 |
|---|---:|---:|---:|---:|---:|
| assembly-api-mcp 1.1.2 | 492 | 62 | 368 | 8/8 | 8/8 |
| 열린국회정보 직접 호출 | 302 | 253 | 174 | 8/8 | 8/8 |
| 한국 공공데이터 통합 MCP 6.0.0 | 1,023 | 1,175 | 678 | 7/8 | 8/8 |
| BillLens 1.0.0 | 1,447 | 1,079 | 1,380 | 4/8 | 5/8 |

- **반복 조회**에서는 1.1.2가 가장 빨랐다. **서로 다른 제목**과 **국회 내부 ID를 쓴 상세**에서는 국회 직접 호출이 가장 빨랐고, MCP 세 가지 중에는 1.1.2가 가장 빨랐다. 다른 제목도 이미 서버에 저장돼 있을 수 있다. 캐시를 비운 시험은 아니다.
- **같은 의안을 번호로 조회하면 더 빨랐다.** 제2212749호에 대해 1.1.2의 `bill_detail`에 같은 필드를 지정하고 번호와 내부 ID를 번갈아 6회씩 넣었다. 각각 첫 회를 제외한 중앙값은 번호 49.3ms, 내부 ID 197.4ms였다. 두 경로 모두 같은 번호와 본회의 처리 결과를 반환했다. 이 보조 시험은 위 표와 별도다.
- 번호는 `ALLBILL`, 내부 ID는 `BILLINFODETAIL`을 호출한다. 서버가 `BILL_ID`를 포함한 요청을 캐시에서 제외하므로 호출 경로와 캐시 효과가 함께 작용한다. 두 경로의 필드가 항상 같다고 가정하지 말고, 번호와 ID를 연결한 뒤 같은 항목에 짧은 유효기간을 부여해 재측정하는 편이 좋다. 진행 중 의안에는 조회 시각과 새로고침 수단을 제공한다. [상세 조회 분기](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/shared/bill-lookup.ts#L46-L60) · [캐시 기준](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/api/client.ts#L51-L75)

### 정확도와 범위

제22대 ‘인공지능 발전과 신뢰 기반 조성 등에 관한 기본법’ 검색 결과를 15건씩 세 쪽으로 나눠 확인했다. 세 MCP 모두 같은 의안번호 42개를 중복 없이 반환했다. 같은 날 국민참여입법센터와 대조해 둔 42건의 제안일과 비교하면 1.1.2와 통합 MCP는 각 42건, BillLens는 41건이 일치했다. [제2213849호 공식 제안일](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I)은 2025년 10월 31일이며 BillLens 목록·상세에는 11월 1일로 나왔다.

- 1.1.2 기본 검색은 의원 발의 40건이다. `bill_type="all"`은 [제2206772호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I)와 [제2215126호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I)를 더해 42건이다. 두 대안의 공포번호는 각각 20676, 21311이다.
- **이전 오류 수정 확인.** `bill_type="alternative"`에 ‘인공지능’을 넣으면 국회 직접 호출과 같은 4건(2223723, 2218836, 2215126, 2206772)이 나왔다. 정식 법률명으로 좁히면 2건, 국방위원회 조건을 더하면 0건이었다. 위원장 제안에는 대안과 위원회안이 함께 포함될 수 있다. ‘소득세법’의 정부안은 3건이었다. [검색 구현](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/lite/assembly-bill.ts#L211-L259)
- [제2212749호](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I)는 네 경로 모두 제안일 2025년 9월 5일과 12월 30일 본회의 대안반영폐기를 반환했다. 단일 상세 사례이므로 다른 의안까지 일반화할 수 없다.
- 42건 기준표는 앞선 같은 날의 공식 대조 결과를 재사용했다. 이번에 국민참여입법센터에서 위 네 의안의 기록을 다시 열어 확인했다. 부록에 기준표의 번호·날짜와 링크를 실었다.

## 2. 기능 차이와 용도

| 서비스 | 용도와 차이 | 이번 확인 범위 |
|---|---|---|
| [assembly-api-mcp](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/README.md) | 제안 주체별 검색부터 심사 경과·표결·위원회·회의까지 한 연결에서 처리. 원시 API도 지정 가능 | Lite 6개·Full 11개 도구 확인. 제2206772호의 표결 집계(찬성 260, 반대 1, 기권 3), 과방위 구성원 19명, 2025년 12월 30일 본회의 목록을 조회. 집계와 인원은 이 서버 응답 기준 |
| [열린국회정보](https://open.assembly.go.kr/) | 직접 호출하면 중간 변환 비용이 적고 원래 필드를 볼 수 있음. 입력 인자와 페이징, 오류 처리를 호출자가 관리 | 공개 체험 범위에서 통합 목록 첫 5건과 총건수, 의안 상세·심사정보·제안이유 등 대조 |
| [한국 공공데이터 통합 MCP](https://github.com/hjsh200219/korea-public-data-mcp) | 한 서버에서 국회 외 다른 공공데이터와 법령으로 조사 범위 확장. 국회 단일 도구 아래 25개 동작 | 확장 검색의 정식명 42건과 날짜 일치. 확장 검색에 제22대 조건에 실제·가상 번호를 각각 넣었을 때 똑같은 23,884건과 첫 3건이 나왔다. 단건은 내부 ID를 받는 상세 기능 사용 권장 |
| [BillLens](https://github.com/yongkyu4803/NA-bills-mcp) | 22대 법안의 쉬운 요약, 제안이유 원문과 분야별 검색에 강함. 의미 검색은 문서에서 확인 | 조건 검색·번호 상세 실측. 제안이유 포함을 확인했다. 의미 검색과 자동 요약의 내용 정확도는 평가하지 않았다 |
| [AssemblyMCP](https://github.com/StatPan/AssemblyMCP) | 의안 처리 과정을 시간순으로 정리하고 인용을 검증하는 기능이 참고할 만함 | 공개 문서만 검토. 성능 비교 제외 |
| [open-assembly-mcp](https://github.com/kyusik-yang/open-assembly-mcp) | 상세·심사·발의자·위원회회의를 병렬로 묶어 한 번에 조회하는 방식 참고 | 공개 문서만 검토. 성능 비교 제외 |

## 3. 다음 패치에서 고칠 순서

### P0 · 다른 의안의 심사 이력을 연결하는 오류

**재현** Lite와 Full의 `assembly_bill`에서 다음과 같이 조회한다. Full에서는 `keywords`로 추적 모드를 자동 선택했다. Lite에서는 검색어만 ‘소득세법’으로 바꾼 경우도 시험했다.

```json
{"mode":"track","age":22,"keywords":"인공지능 발전과 신뢰 기반 조성 등에 관한 기본법","include_history":true,"page_size":2}
```

| 대상 | 응답의 의안번호 | 대상과 일치하는 이력 행 | 붙어 온 첫 행 |
|---|---|---:|---|
| 인공지능기본법 | 2224068, 2224027 | 각 0/20 | 21대 2113022 |
| 소득세법 | 2224119, 2223960 | 각 0/20 | 21대 2113022 |

네 건 모두 응답은 `OK`였다. 각 20행은 모두 21대 자료였고 첫 행은 전기통신금융사기 관련 법안이었다. **실제 심사 이력이 0건이라는 뜻이 아니다.** 같은 행이 여러 의안에 중복됐으므로 서로 다른 오답 80건으로 세지 않는다.

- **원인** [이력 결합 코드](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/lite/assembly-bill.ts#L432-L455)는 `BILLJUDGE`에 법안명 `BILL_NM`만 보내고 결과를 대상 번호 밑에 그대로 붙인다. 프로젝트 카탈로그에 명시된 이 API의 입력은 대수 `ERACO`뿐이다. 국회 API에 해당 법안명만 직접 주니 총 37,240건이 표시되고 같은 21대 의안이 먼저 나왔다.
- **단순히 필터 이름만 바꿔도 해결되지 않는다.** 국회 `BILLJUDGE`에 제22대 조건과 제2212749호의 번호 또는 내부 ID를 각각 넣어도 양쪽 모두 총 5,933건과 같은 첫 5건이 나왔다. 반면 `BILLINFODETAIL`은 이 의안 1건, `BILLJUDGECONF`는 총 13건과 해당 의안의 첫 5행을 돌려줬다. 프로젝트 [상세 조회 모듈](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/full/bill-detail.ts#L1-L10)에도 이 필터 제약이 기록돼 있다.
- **즉시 대응** 추적에서는 `include_history`를 끄고 개별 `bill_detail`의 `detail`과 `lifecycle`로 처리 경과를 확인한다. 위원회 회의는 `BILLJUDGECONF`처럼 의안 ID를 받는 경로로 조회한다. 개별 처리 경과는 전체 이력 원문과 범위가 다르다.
- **수정안** [기존 resolveBill](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/shared/bill-lookup.ts#L46-L60)을 재사용해 대상의 대수·번호·ID를 확정한다. 일치하는 자료만 붙이고, 지원하지 않는 조건이나 식별 불가 응답은 `INCOMPLETE`와 해당 영역의 오류로 돌려준다. 대수별 첫 페이지만 필터링하고 결과가 없다고 단정해선 안 된다.
- **통과 기준** 서로 다른 대수, 동명 법안, 관계없는 첫 페이지, 진짜 무자료, 상위 API 장애를 구분한다. 다른 의안 행의 혼입은 0건이어야 하며 정상적인 검증용 이력은 보존해야 한다. 테스트 데이터의 이력을 전부 버리는 구현은 실패로 처리한다.

### P1 · 추적 모드에서 소관위원회 회의 정보가 빈 항목으로 바뀜

[추적의 회의 변환](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/lite/assembly-bill.ts#L458-L470)은 `CONF_DT`, `MEETTING_DATE` 등을 찾는다. 실제 [호출 대상](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/api/codes.ts#L28-L44)인 `BILLJUDGECONF`의 제2212749호 첫 5행은 `JRCMIT_CONF_NM`, `JRCMIT_CONF_DT`, `JRCMIT_CONF_RSLT`를 모두 담고 있었다. 첫 행은 2025년 11월 17일 상정이다. 이 5행에 추적 변환식만 따로 적용하고 JSON으로 출력하면 5행 모두 `{}`가 됐다. 원격 추적 화면의 직접 관찰과 구분되는 **실제 원자료 기반 변환 시험**이다.

**수정안** [Full 상세 조회의 변환](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/full/bill-detail.ts#L143-L164)을 공통 함수로 분리한다. 동일 ID에 대한 양쪽 회의명·일자·결과가 같고, 회의명이 위원회명으로 잘못 표기되지 않는지 검사한다. 이력 조회와 두 회의 조회도 서로 의존하지 않는 부분만 동시 요청 수를 제한해 병렬화하면 지연을 줄일 여지가 있다. 속도 개선 폭은 수정 후 측정해야 한다.

### P1 · 긴 목록을 줄인 뒤 다음 페이지가 건너뛰는 오류

```json
{"api_code":"ALLBILLV2","params":{"ERACO":"제22대","BILL_NM":"인공지능"},"page_size":50,"page":1}
```

`query_assembly` 결과는 총 100건이었다. 1쪽과 2쪽 모두 25건만 반환하고 25건을 뺐다고 알렸다. 1쪽의 `next`는 곧바로 2쪽을 가리켰고, 2쪽에는 다음 안내가 없었다. 정식 법률명 42건도 한 쪽에 50건을 요청하면 21건만 남고 다음 안내가 없었다. **경고는 있지만 정상 상태와 다음 페이지 안내만 믿고 수집하면 누락된다.**

**임시 사용법** 가공된 목록인 `assembly_bill`에서 `bill_type="all"`을 지정한다. 이 경로에서는 ‘인공지능’ 100건이 한 번에 반환됐고, 정식명은 15건 단위로 15·15·12건을 중복 없이 확인했다. 원시 응답을 써야 하면 `truncated`가 있는 결과는 확정하지 말고 작은 크기로 처음부터 다시 수집해 의안번호 고유 개수와 `total`을 대조한다. 원격 접속 지연으로 원시 응답 20건 단위의 5쪽 완주 여부는 미확인이다.

[응답 축소](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/shared/envelope.ts#L135-L191) 전에 [다음 쪽 안내](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/shared/hints.ts#L27-L36)를 계산한다. 잘린 응답은 부분 결과임을 명시하고 기존 다음 쪽 안내를 제거한다. 실제 반환 행의 끝부터 재개할 위치 또는 같은 범위를 더 작은 단위로 다시 받는 인자를 제공한다. 다음 쪽 번호만 유지한 채 크기만 바꾸면 시작점이 달라진다.

**통과 기준** 42건·100건 각각에서 반환된 안내만 따라가도 누락과 중복이 0건이어야 한다. 마지막 쪽이 짧은 경우, 중간 쪽이 잘린 경우도 포함한다.

### P1 · 제안이유 안내와 카탈로그 보완

[상세 화면의 안내문](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/shared/bill-lookup.ts#L105-L118)은 제안이유와 주요내용을 Open API가 제공하지 않는다고 설명한다. 실제로는 **지금 배포된 서버에서 다음 입력으로 조회할 수 있다.** 도구는 `query_assembly`다.

```json
{"api_code":"BPMBILLSUMMARY","params":{"BILL_NO":"2212749"},"page_size":1}
```

- 2212749, 2206772, 2213849, 2224068의 `SUMMARY`가 공백을 정리한 후 모두 국회 직접 응답과 일치했다. `BILL_ID`만 쓰면 필수 인자 누락이 발생했다. **제안이유는 조문 전문과 구분해야 한다.**
- `discover_apis`에서 `BPMBILLSUMMARY`와 `ALLBILLV2`를 코드로 조회하면 둘 다 `NOT_FOUND`였지만 직접 호출은 성공했다. 카탈로그의 코드·인자·예시를 보완하고 `bill_detail`에서 제안이유를 선택 항목으로 제공하면 별도 검색을 줄일 수 있다. 의안번호를 대조하고 실제 빈 값·오류·미조회를 구분한다.

### P2 · 조건과 범위가 바뀔 때 사용자가 알 수 있게 하기

- `keywords`를 지정하면 [추적 모드가 우선](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/lite/assembly-bill.ts#L162-L173)한다. `bill_type="all"`과 `page_size=5`를 줘도 [의원 발의 첫 묶음만 조회](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/lite/assembly-bill.ts#L406-L420)하며 `page=1`과 `page=2`의 번호가 같았다. [total은 합친 목록 길이](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/src/tools/lite/assembly-bill.ts#L529-L540)인 5였다. 문서상 페이지는 검색 모드 전용이다. 추적 모드에서는 지원하지 않는 값을 거절하거나 범위, 표본 수, 추가 결과 여부를 분리해 표시한다.
- `bill_type="all"`과 `status="pending"`을 함께 주면 상태 조건이 빠진다는 안내가 나오고 전체 42건을 반환했다. 실제 반환 행 중 ‘계류’는 30건이었다. 계류만 묻는 자동화가 잘못 집계하지 않도록 `applied_filters`와 `ignored_filters`를 나누거나 호환되지 않는 조합을 거절한다. `page=0`도 정상 처리돼 양의 정수 검증이 필요하다.
- 약칭 ‘인공지능기본법’은 0건이었다. 0건이면 정식명 후보를 제시하되 확장 검색 여부와 사용한 표현을 명시한다. 원격 연결에서 프로필을 생략하면 실측 11개, 명시한 Lite는 6개, Full은 11개였다. [문서의 기본 프로필](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/README.md#L60-L66)과 실제 운영 기본값을 맞추거나 구분해 표기한다.


## 4. 측정 조건과 원자료

- [GitHub 1.1.2 변경 기록](https://github.com/hollobit/assembly-api-mcp/blob/72a3725f44e1a62021c9554951d69a7095f637e4/docs/CHANGELOG.md#L10-L34), [npm 버전 정보](https://registry.npmjs.org/assembly-api-mcp/1.1.2), [공개 서버 상태](https://assembly-api-mcp.fly.dev/health)를 확인했다. npm 1.1.2 등록 시각은 14시 21분 40초다. 일반 배포 주소가 처음에는 404였으나 14시 25분 재확인 시 200이었다. 압축 파일의 무결성 값과 npm 등록값, 패키지 버전, 등록된 GitHub 커밋 `72a3725`를 확인했다. 1.1.2의 브라우저 연결 사전 요청은 204였다. 위원회 대안 검색 수정은 1.1.0부터 포함됐다.
- 14시 21분부터 22분까지 반복 시험 72회, 이어 다른 법률명 시험 32회를 수행했다. 같은 컴퓨터의 Node.js 26에서 한 요청씩 순서를 순환했다. 각 요청부터 응답 본문을 다 읽고 바깥 응답 형식을 해석할 때까지 측정했다. MCP 초기화·알림, 결과 비교, 대기 시간은 제외했다. 공개 원격 MCP는 개인 키를 제공하지 않았고 국회 직접 호출은 무인증 범위였다. 로컬 설치형의 성능이나 정식 키 직접 조회 성능으로 해석할 수 없다.
- 반복 목록은 정식 법률명, 22대, 첫 5건이다. 총 42건 표시와 대상 제목 5개를 검사했고 네 경로가 매번 같은 첫 5개 의안번호를 반환했다. 상세는 제2212749호의 의안번호·정식 법률명·발의일을 확인했다. 각 경로에서 두 종류를 9회씩 호출하고 첫 번째 측정값을 따로 적었다. 서버가 이미 동작 중이었으므로 첫 측정값도 초기 기동 시간이 아니다.
- 다른 제목은 8개를 각 1회씩 요청했다. **104회 모두 해당 시험에서 응답을 받았다.** 이는 결과의 일치율이나 장기 가동률을 뜻하지 않는다. 응답의 내용과 길이, 망 경로, 원천 API, 공유 캐시와 각 서비스의 수집 범위가 다르다. 동시 접속 처리량, 장시간 안정성, 일일 한도 및 갱신 주기는 측정하지 않았다.
- **가용성 별도 관찰** 비교 측정 이후 14시 24분대부터 진행한 보충 시험에서 1.1.2의 연속 11회 호출이 각각 18초 제한을 넘었다. 중간의 `/health` 조회도 7초, 12초 제한을 넘었고 14시 29분 마지막 확인에서도 14초 안에 응답이 없었다. 해당 네트워크에서의 관찰로, 서버 전체 장애나 원인은 미확인이다. 104회 비교 표본에 이 실패를 섞지 않았다. 운영 측에서는 같은 시간대의 요청 처리 시간, 실행 인스턴스 상태, 외부 API 대기와 오류율을 분리해 확인하는 것이 좋다. 자동 조회는 제한시간을 두고 일시적 오류에만 제한적으로 재시도하며 실패 시 ‘미확인’으로 표시한다.

### 호출 경로

| 경로 | 제목 검색 | 상세 조회 |
|---|---|---|
| `https://assembly-api-mcp.fly.dev/mcp?profile=full` | `assembly_bill`에 age 22, bill_type all, bill_name | `bill_detail`에 국회 내부 ID와 detail, lifecycle |
| `https://open.assembly.go.kr/portal/openapi/` | `ALLBILLV2`에 ERACO 제22대, BILL_NM | `BILLINFODETAIL`에 BILL_ID |
| `https://public-data.up.railway.app/mcp` | `assembly`의 bill_search_extended에 age 22, bill_name | 같은 도구의 bill_detail에 국회 내부 ID |
| `https://korea-bills-mcp.vercel.app/api/mcp` | `bills_filter`에 keyword, JSON 형식 | `bills_get`에 의안번호, JSON 형식 |

상세 조회용 제2212749호의 국회 내부 ID는 `PRC_E2D5D0B9C0K1K0J8H1I8G2H5D5D0B8`다. BillLens의 상세에는 요약과 제안이유 등이 들어간다. 통신량 비교를 위해 응답 본문 크기도 실었다.

### 제목을 바꾼 시험

각 칸의 앞 숫자는 응답 시간(ms), 뒤 숫자는 서비스가 표시한 총건수다.

| 검색어 | 1.1.2 | 국회 직접 | 통합 MCP | BillLens |
|---|---:|---:|---:|---:|
| 소득세법 | 866 / 220 | 304.9 / 220 | 2,412.6 / 220 | 1,435.7 / 220 |
| 도로교통법 | 843.7 / 167 | 164.1 / 167 | 938.3 / 167 | 1,459 / 167 |
| 개인정보 보호법 | 372.5 / 105 | 324 / 105 | 1,950.9 / 105 | 1,469.4 / 105 |
| 국회법 | 489.2 / 281 | 176.1 / 281 | 971.4 / 279 | 2,202 / 279 |
| 근로기준법 | 694.7 / 184 | 507.9 / 184 | 1,003.5 / 184 | 1,377.6 / 183 |
| 건축법 | 495.2 / 66 | 299.3 / 66 | 994.9 / 66 | 1,367.1 / 65 |
| 국가공무원법 | 415.1 / 94 | 538.6 / 94 | 2,721.2 / 94 | 1,414.1 / 94 |
| 산업안전보건법 | 245.2 / 155 | 243.8 / 155 | 1,042 / 155 | 2,197.5 / 154 |

총건수가 다른 경우는 검색 조건, 자료 수집 범위와 갱신 시점의 차이일 수 있다. 첫 쪽만 대조한 이 시험에서 전체 법안의 누락률이나 원인을 확정하지 않았다. BillLens의 첫 5건에 없었던 근로기준법 2223433, 건축법 2223454, 산업안전보건법 2223446은 국회 `ALLBILL`에서 모두 2026년 12월 1일 의원 발의로 나왔다. BillLens 번호 상세에서도 세 건을 찾지 못했다.

### 반복 시험

단위는 ms다. 마지막 열은 첫 회를 뺀 응답 본문 크기의 중앙값이다. MCP의 전송 포맷을 포함한 디코딩 후 바이트로, 실제 전송망의 압축 바이트와 다르다.

| 경로 | 구분 | 첫 회 | 후속 8회 순서대로 | 중앙값 | 본문(B) |
|---|---|---:|---|---:|---:|
| assembly-api-mcp | 제목 | 810.8 | 78.8 · 72.8 · 64.2 · 98.2 · 55 · 59 · 50.6 · 57.1 | 61.6 | 2,906 |
| assembly-api-mcp | 상세 | 477.5 | 579.1 · 370 · 170.1 · 606.9 · 365.1 · 159.1 · 270.3 · 738.5 | 367.55 | 1,595 |
| 열린국회정보 직접 호출 | 제목 | 329 | 250.2 · 165.8 · 288.7 · 376.3 · 124.1 · 113.3 · 255.5 · 883.3 | 252.85 | 5,365 |
| 열린국회정보 직접 호출 | 상세 | 216.2 | 194.8 · 135 · 183.8 · 77.6 · 91.8 · 198.5 · 215.5 · 164 | 173.9 | 840 |
| 한국 공공데이터 통합 MCP | 제목 | 1,753.7 | 1006.5 · 1820.1 · 1646.9 · 1028.8 · 983.2 · 1054.4 · 1294.7 · 1451.1 | 1,174.55 | 1,909 |
| 한국 공공데이터 통합 MCP | 상세 | 1,656.5 | 896.8 · 795.8 · 639 · 629.3 · 674.8 · 680.4 · 782.9 · 638.9 | 677.6 | 885 |
| BillLens | 제목 | 3,325.5 | 1505.3 · 1013.2 · 1431.8 · 1026.8 · 1446.6 · 1004.2 · 1116.5 · 1042.1 | 1,079.3 | 5,034 |
| BillLens | 상세 | 2,715.5 | 2159.3 · 1333.6 · 2251.2 · 2141.4 · 1333.2 · 1328.5 · 1347.6 · 1411.4 | 1,379.5 | 7,540 |

## 부록 · 인공지능기본법 42건의 제안일 대조

의안번호를 누르면 국민참여입법센터 해당 기록이 열린다. 세 MCP의 검색 결과에서 의안번호 집합은 같았다. 제안일이 기준표와 다른 행만 마지막 열에 적었다.

| 의안번호 | 공식 제안일 | 검색 결과의 차이 |
|---|---|---|
| [2224068](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2224068/detailRP?yType=I) | 2026-12-17 | 일치 |
| [2224027](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2224027/detailRP?yType=I) | 2026-12-16 | 일치 |
| [2220998](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220998/detailRP?yType=I) | 2026-09-01 | 일치 |
| [2220395](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220395/detailRP?yType=I) | 2026-08-03 | 일치 |
| [2220174](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220174/detailRP?yType=I) | 2026-07-27 | 일치 |
| [2220070](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220070/detailRP?yType=I) | 2026-07-21 | 일치 |
| [2220058](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220058/detailRP?yType=I) | 2026-07-21 | 일치 |
| [2220043](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2220043/detailRP?yType=I) | 2026-07-20 | 일치 |
| [2219835](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219835/detailRP?yType=I) | 2026-07-08 | 일치 |
| [2219563](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219563/detailRP?yType=I) | 2026-06-26 | 일치 |
| [2219516](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219516/detailRP?yType=I) | 2026-06-25 | 일치 |
| [2219406](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2219406/detailRP?yType=I) | 2026-06-22 | 일치 |
| [2218933](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218933/detailRP?yType=I) | 2026-05-12 | 일치 |
| [2218919](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218919/detailRP?yType=I) | 2026-05-11 | 일치 |
| [2218268](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218268/detailRP?yType=I) | 2026-04-13 | 일치 |
| [2218002](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2218002/detailRP?yType=I) | 2026-03-31 | 일치 |
| [2217784](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2217784/detailRP?yType=I) | 2026-03-26 | 일치 |
| [2216804](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216804/detailRP?yType=I) | 2026-02-12 | 일치 |
| [2216516](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216516/detailRP?yType=I) | 2026-02-03 | 일치 |
| [2216221](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2216221/detailRP?yType=I) | 2026-01-22 | 일치 |
| [2215967](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215967/detailRP?yType=I) | 2026-01-12 | 일치 |
| [2215322](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215322/detailRP?yType=I) | 2025-12-17 | 일치 |
| [2215298](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215298/detailRP?yType=I) | 2025-12-16 | 일치 |
| [2215126](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2215126/detailRP?yType=I) | 2025-12-10 | 일치 |
| [2213849](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213849/detailRP?yType=I) | 2025-10-31 | BillLens 2025-11-01 |
| [2213598](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213598/detailRP?yType=I) | 2025-10-15 | 일치 |
| [2213297](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213297/detailRP?yType=I) | 2025-09-25 | 일치 |
| [2213094](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2213094/detailRP?yType=I) | 2025-09-18 | 일치 |
| [2212749](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212749/detailRP?yType=I) | 2025-09-05 | 일치 |
| [2212675](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2212675/detailRP?yType=I) | 2025-09-03 | 일치 |
| [2211795](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211795/detailRP?yType=I) | 2025-07-29 | 일치 |
| [2211775](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211775/detailRP?yType=I) | 2025-07-28 | 일치 |
| [2211766](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211766/detailRP?yType=I) | 2025-07-28 | 일치 |
| [2211720](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2211720/detailRP?yType=I) | 2025-07-25 | 일치 |
| [2210903](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210903/detailRP?yType=I) | 2025-06-17 | 일치 |
| [2210815](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210815/detailRP?yType=I) | 2025-06-13 | 일치 |
| [2210633](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210633/detailRP?yType=I) | 2025-05-29 | 일치 |
| [2210616](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2210616/detailRP?yType=I) | 2025-05-28 | 일치 |
| [2209896](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209896/detailRP?yType=I) | 2025-04-17 | 일치 |
| [2209732](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2209732/detailRP?yType=I) | 2025-04-11 | 일치 |
| [2208339](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2208339/detailRP?yType=I) | 2025-02-21 | 일치 |
| [2206772](https://opinion.lawmaking.go.kr/gcom/nsmLmSts/out/2206772/detailRP?yType=I) | 2024-12-20 | 일치 |
