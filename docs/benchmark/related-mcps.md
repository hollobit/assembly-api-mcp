# 국회 관련 MCP 조사

조사일 2026-12-31. GitHub 저장소 검색·코드 검색, PyPI·npm, Glama 등록 목록, 웹 검색으로 찾았고, 각 저장소의 README·파일 목록·시험 파일을 직접 읽어 확인했다.
응답 시간과 정확성 수치는 `reports/`의 검토 보고서(1.1.2 ~ 1.1.18)가 원격 서버에서 실측한 값이다. 다른 서비스의 수치는 그 서비스의 결함 목록이 아니라 같은 입력을 보냈을 때의 관찰값이다.

## 1. 한눈에

- 열린국회정보 Open API를 다루는 MCP는 **9개**를 확인했다. 국회 전용 5개, 여러 공공자료 가운데 국회를 포함하는 것 3개, 이 저장소 1개다.
- **성능 평가용 테스트 케이스를 저장소에 정의해 둔 곳은 2개**다. Korean Bill & Debate(`benchmarks/` 7개 파일, 질의 60개와 합격선)와 BillLens(`evaluation.xml`, 질문·정답 10쌍). 나머지는 단위 시험이나 연결 확인 시험만 있다.
- 두 평가셋 모두 **자기 서비스의 강점**(회의록 발언 검색 품질, 요약·분류 DB 조회)을 재는 것이어서, 국회 원자료와의 일치·쪽 넘김 완전성·응답 시간을 서비스 사이에 비교하는 공통 벤치마크는 없다. 이 폴더의 [test-cases.md](test-cases.md)가 그 자리를 채운다.

## 2. 국회 MCP 비교표

### 2.1 기본 정보

| # | 이름 | 저장소 | 언어 | 라이선스 | 별 | 최근 푸시 | 배포 |
|---|---|---|---|---|---:|---|---|
| 1 | assembly-api-mcp (이 저장소) | `hollobit/assembly-api-mcp` | TypeScript | MIT | 96 | 2026-12-30 | npm, 원격(Fly.io), Claude·Codex 플러그인 |
| 2 | Korean Bill & Debate | `epoko77-ai/korean-bill-debate-mcp` | Python | Apache-2.0 | 30 | 2026-12-27 | 원격(Vercel, OAuth), 로컬, 웹 워크스페이스 |
| 3 | open-assembly-mcp | `kyusik-yang/open-assembly-mcp` | Python | Apache-2.0 | 1 | 2026-09-29 | PyPI(`uvx open-assembly-mcp`) |
| 4 | AssemblyMCP | `StatPan/AssemblyMCP` | Python | MIT | 0 | 2026-05-31 | `uvx git+…`, stdio 또는 HTTP |
| 5 | BillLens (korea-bills-mcp) | `yongkyu4803/NA-bills-mcp` | TypeScript | 표기 없음 | 0 | 2026-12-25 | 원격(Vercel), 인증 없음 |
| 6 | 열린국회정보 (lodi) | `Lodi318/lodi` → `assembly-mcp/` | JavaScript | 표기 없음 | 0 | 2026-11-28 | Claude 데스크톱 확장 |
| 7 | 한국 공공데이터 통합 | `hjsh200219/korea-public-data-mcp` | TypeScript | 표기 없음 | 14 | 2026-12-16 | 원격(Railway), 로컬 |
| 8 | mcst-research-mcp | `Bbanni750/mcst-research-mcp` | Python | MIT | 0 | 2026-12-30 | 로컬 |
| 9 | korean-assembly-mcp | `mhwan/korean-assembly-mcp` | — | — | — | — | 웹 검색에만 나오고 저장소 API는 404. 내용 미확인 |

별 수는 2026-12-31 조회값이다. `orqan137/assembly-api-mcp`는 이 저장소의 포크다.

### 2.2 자료 범위

○ 제공 · △ 일부 또는 링크만 · × 없음 · ? 확인하지 못함

| 자료 | 1 assembly-api-mcp | 2 Korean Bill & Debate | 3 open-assembly-mcp | 4 AssemblyMCP | 5 BillLens | 6 lodi | 7 공공데이터 통합 | 8 mcst-research |
|---|---|---|---|---|---|---|---|---|
| 의안 검색 | ○ | ○ | ○ | ○ | ○ (22대만) | ○ | ○ | ○ |
| 의안 상세·심사 경과 | ○ | ○ | ○ | ○ | ○ (요약 포함) | △ | ○ | ○ |
| 제안이유 원문 | ○ | ○ | △ | ○ | ○ | ? | ? | ○ |
| 본회의 표결(집계) | ○ | ? | ○ | ○ | × | ? | ○ | ○ |
| 의원별 표결 | ○ | ? | ○ (정당별 이탈표 분석) | ○ | × | ? | ○ | △ |
| 의원 정보 | ○ | △ (발언자) | ○ | ○ | △ (대표발의만) | ○ | ○ | ○ |
| 위원회 구성 | ○ | ○ (목록) | ○ | ○ | × | ? | ? | △ |
| 회의 목록·안건 | ○ | ○ | △ (본회의 안건, 청문회) | ○ | × | ○ | ○ | ○ |
| 회의록 PDF 링크 | ○ | ○ | △ | ? | × | ○ | ○ | ○ |
| **회의록 발언 본문 검색** | × | **○** (발언·쪽·앞뒤 문답) | × (별도 데이터셋) | × | × | × | × | × |
| 전문위원 검토보고서 | × | ○ | × | × | × | × | × | × |
| 국회 연구자료(입법조사처·예산정책처 등) | ○ (5개 기관) | × | △ (입법조사처) | △ (예산정책처·뉴스) | × | ? | ? | △ |
| 청원 | ○ | × | ○ | ? | × | ? | ? | △ |
| 일정 | ○ | × | ○ | ○ | × | ○ | ○ | △ |
| 영문 자료 | △ | △ (영문 질의) | × | × | × | × | × | × |
| 의미 기반 검색(임베딩) | × | ○ | × | × | ○ | × | × | × |
| 주제 묶음·일일 동향 | × | × | × | △ (issue_brief) | ○ (법안군 278개) | ○ (분야별 동향) | × | × |
| 원자료 API 직접 호출 | ○ (281개) | × | ○ | ○ | × | ? | × | ○ (281개) |
| 국회 밖 자료 | × | × | × | × | × | × (지방재정·언론 준비 중) | ○ (법령·판례·공시 등) | ○ (통계·재정·지방의회 등) |

### 2.3 구조와 운영

| 항목 | 1 assembly-api-mcp | 2 Korean Bill & Debate | 3 open-assembly-mcp | 4 AssemblyMCP | 5 BillLens | 6 lodi | 7 공공데이터 통합 | 8 mcst-research |
|---|---|---|---|---|---|---|---|---|
| 도구 수 | Lite 6 / Full 11 | 13 | 20 | 약 24 (워크플로 5 + 조회 + 원자료 탐색) | 7 + 스킬 3 | 12 | 20 (국회는 `assembly` 한 도구에 동작 20여 개) | 다수 (국회 관련 7) |
| 자료 얻는 방식 | 국회 API 실시간 + 메모리 캐시 | 국회 API + 회의록 PDF를 읽어 만든 색인(SQLite, 임베딩) | 국회 API 실시간 | 국회 API 실시간(캐시 선택) | 미리 수집·요약한 DB(Supabase) | 국회 API 실시간 | 국회 API 실시간 | 국회 API 실시간 |
| 인증 | 서버 키 또는 사용자 키. 키 없으면 5건 표본 | 원격은 OAuth로 사용자 키 등록(인증 전 HTTP 401) | 사용자 키 | 사용자 키 | 없음 | 사용자 키(없으면 5건 표본) | 서버 키 | 사용자 키 |
| 전송 | stdio, HTTP, REST | HTTP, 로컬 | stdio | stdio, HTTP | HTTP | stdio | HTTP, stdio | stdio |
| 일부만 받은 응답의 표시 | `TRUNCATED` · `INCOMPLETE` · `LIMITED`, `next_args` | 조사 단계별 상태(`metadata_found_text_pending` 등)와 남은 쪽 | `has_more` | `[PARTIAL]` · `[API_FAILED]` 등 표지 | 원문 `missing` · `empty` · `error` 구분 | ? | ? | ? |
| 대수 조건 검증 | 번호와 대수가 어긋나면 거절 | 번호 검색이 대수 조건을 적용하지 않음(로컬 45/45 반환) | ? | ? | 22대만 | ? | ? | ? |
| 별칭(약칭) 처리 | 정식명 후보와 재검색 인자 제시 | 일부 별칭에 대표 원안·대안 직접 제시(6개 중 1개) | ? | ? | 의미 검색 | ? | ? | ? |

### 2.4 실측값 (1.1.18 보고서, 8회 중앙값 ms)

| 경로 | 다른 제목 8종 | 같은 제목 8회 | 같은 상세 8회 | 총수 일치 | 첫 5건 일치 |
|---|---:|---:|---:|---|---|
| assembly-api-mcp 1.1.18 원격 Full | 244.57 | 45.64 | 46.75 | 8/8 | 8/8 |
| 열린국회정보 직접 (기준) | 132.01 | 148.01 | 109.68 | 기준 | 기준 |
| 한국 공공데이터 통합 6.0.0 | 928.02 | 924.92 | 636.15 | 7/8 | 8/8 |
| BillLens 1.0.0 | 1,407.51 | 1,353.82 | 1,739.95 | 4/8 | 5/8 |
| assembly-api-mcp 1.1.18 로컬 표본 | 136.92 | 1.34 | 1.11 | 8/8 | 8/8 |
| Korean Bill & Debate 원격 | 인증 필요 | 미측정 | 미측정 | 미확인 | 미확인 |

- 공공데이터 통합의 7/8은 국회법 총수 279 대 281이다.
- BillLens는 키워드 검색 범위가 달라 총수 차이를 모두 누락으로 볼 수 없다. AI기본법 정식명 42건 중 제2213849호의 제안일이 하루 다르다(국회 2025-10-31, BillLens 2025-11-01).
- open-assembly-mcp, AssemblyMCP, lodi, mcst-research는 공개 원격 서버가 없어 보고서의 측정 대상이 아니었다. 같은 입력으로 로컬에서 재는 것이 다음 과제다.

### 2.5 평가용 테스트 케이스가 있는가

| # | 이름 | 있는 것 | 형식과 규모 | 무엇을 재는가 | 합격선 |
|---|---|---|---|---|---|
| 2 | Korean Bill & Debate | **벤치마크 폴더** `benchmarks/` 7개 파일 + 채점 스크립트 4개(`scripts/evaluate_*.py`, `benchmark_fts.py`) | `utility-queries.json` 30문(법사 20 · 경제 8 · 문화 1 · 정책 1), `live-smoke-queries.json` 30문(8개 분야), 나머지는 측정 결과 기록 | 질의마다 관련 의안·발언·토론 묶음을 찾는가, 모든 발언에 공식 출처와 원문 위치가 있는가, 검색 품질(Recall·MRR·nDCG), 색인 검색 지연 | 질의 점수 75 이상 + 발언 2건 이상 + 출처 비율 100%. 하이브리드 MRR@10 0.8 이상(측정 0.99). 교차 언어 Recall@10 0.8 이상(측정 1.0). FTS p95 200ms 이하(합성 5만 발언에서 4.46ms) |
| 5 | BillLens | **평가셋** `evaluation.xml` | 질문·정답 10쌍. 읽기 전용 도구만으로 답할 수 있고, 답이 흔들리지 않게 과거 기간으로 한정(2026-08-12 기준 DB) | 여러 도구를 이어 정답 하나(의안번호, 이름, 건수, 분류)에 닿는가 | 정답 일치(채점 스크립트는 저장소에 없음) |
| 7 | 한국 공공데이터 통합 | 계약 시험 `src/assembly-api.contract.test.ts` + 품질 자가 평가 `docs/QUALITY.md` | 국회 동작 24개에 대한 실제 호출 시험. 품질 문서는 코드 품질 점수(A-, 89/100) | 각 국회 API가 응답 형식을 지키는가 | 시험 통과 |
| 4 | AssemblyMCP | 단위 시험 20개 파일 + 수동 스크립트(`scripts/test_*.py`) | `test_performance_tool.py`는 이름과 달리 위원회 표결 통계를 한 번 출력하는 스크립트 | 기능 동작 | — |
| 3 | open-assembly-mcp | 단위 시험 `tests/test_server.py`, `test_client.py` | 도구별 모의 응답 시험 | 기능 동작 | — |
| 8 | mcst-research-mcp | 단위 시험 다수 + CI | `tests/test_assembly.py`, `test_contracts.py` 등 | 기능 동작, 출처 표기 | — |
| 6 | lodi | 모의 시험 1개 | `assembly-mcp/test/mock.test.js` | 기능 동작 | — |
| 1 | assembly-api-mcp | 단위·계약 시험 61개 파일 1,487건 + 실제 자료 점검 `npm run check:live`(확인 473건, 매일 돌도록 설정) + **이 폴더의 벤치마크 123건** | [test-cases.md](test-cases.md) | 국회 원자료와의 일치, 수집 완전성, 상태 표시, 응답 시간 | [evaluation-criteria.md](evaluation-criteria.md) |

두 평가셋에서 가져올 만한 것

- **Korean Bill & Debate**: 질의마다 `minimum_bills` · `minimum_speeches` · `expected_committee`처럼 기계가 채점할 수 있는 최소 조건을 붙인 형식, "출처 비율 100%"를 합격 조건에 넣은 점, 합격선을 결과 파일에 함께 기록(`required_p95_ms`, `passed`)하는 점.
- **BillLens**: 계속 늘어나는 자료에서 정답이 흔들리지 않도록 질문을 과거 기간으로 고정하는 방법. 이 벤치마크의 `고정` / `변동` 구분과 같은 생각이다.

## 3. 연관 MCP — 국회 자료와 함께 처리해야 하는 정보

국회 자료만으로 끝나지 않는 질문이 있다. 검토 보고서의 업무 시나리오(SCN-01 ~ 04)에서 실제로 다른 자료가 필요했던 지점을 기준으로 정리했다.

| 필요한 정보 | 왜 함께 봐야 하는가 | 확인한 MCP | 국회 자료와 잇는 열쇠 |
|---|---|---|---|
| **현행 법령·조문·연혁** | 의안이 검색된다고 현행 규제는 아니다. 단통법은 폐지안(제2200097호)이 가결돼 2025-07-22 폐지됐고, 경과조치는 부칙에 있다(SCN-02). 가결 뒤 공포번호·시행일·신구조문 대비도 법령 쪽 자료다 | `chrisryugj/korean-law-mcp`(법제처 API, 별 3,106), `finalchild/law-mcp`, `hjsh200219/korea-public-data-mcp`(법령 21개 도구), `CloudCorpRecords/korealaw`(영문) | 법률명, 공포번호·공포일(의안 상세의 공포 단계) |
| **판례·해석례·헌재 결정** | 개정 이유가 판결이나 위헌 결정인 경우가 많다 | `chrisryugj/korean-law-mcp`(판례류 23개 분야), `taxwoong/nts-tax-mcp`(세법 심판례) | 법률명, 조문 번호 |
| **회의록 발언 본문** | 표결 수와 처리 상태만으로는 쟁점을 알 수 없다. 의안번호가 나온 구간이 안건 나열인지 실제 문답인지 구별해야 한다(SCN-03) | `epoko77-ai/korean-bill-debate-mcp`, 데이터셋 `kyusik-yang/kr-hearings-data`(16~22대 발언) | 회의록 PDF ID(`id=55839` 등), 회의 ID, 의안번호 |
| **전문위원 검토보고서** | 대안에 어떤 원안이 통합됐는지, 조문별 쟁점이 무엇인지의 1차 근거다(SCN-01) | `epoko77-ai/korean-bill-debate-mcp` | 의안 ID |
| **의안 원문·제안이유 대량 분석** | 수만 건을 한꺼번에 분류·통계 내려면 API를 건별로 부르는 것보다 데이터셋이 맞다 | 데이터셋 `kyusik-yang/korean-assembly-bills`(20~22대 60,925건), `yongkyu4803/NA-bills-mcp`(요약·분류 DB) | 의안번호 |
| **지방의회·조례** | 법률 개정에 따른 조례 정비, 같은 주제의 지방의회 논의 | `kingjiwoo/local-council-mcp`(지방재정365 + 법령, 원격), `Bbanni750/mcst-research-mcp`(지방의정포털 회의록·의안), `chrisryugj/korean-law-mcp`(조례 정비 대조) | 법률명, 자치단체 코드 |
| **예산·결산·재정** | 예산안·결산 심사, 비용추계가 붙은 의안 | `Bbanni750/mcst-research-mcp`(열린재정), `kingjiwoo/local-council-mcp`(지방재정365), `Lodi318/lodi`(지방재정365 준비 중). 국회 쪽은 이 서버의 `get_nabo`·`research_data`(예산정책처) | 회계연도, 부처·사업명 |
| **통계** | 입법 필요성의 근거 수치 | `Bbanni750/mcst-research-mcp`(한국은행 통계표, 문화·관광 통계), `hjsh200219/korea-public-data-mcp`(공공데이터포털) | 주제어 |
| **기업 공시·공공기관 규정** | 규제 대상 기업·기관에 미치는 영향 | `hjsh200219/korea-public-data-mcp`(DART), `scvcoder/korean-law-alio-mcp`(공공기관 내부규정) | 기업명, 기관명 |
| **언론 보도** | 별칭("민식이법", "김영란법")이 생기는 곳이고 여론 맥락이다 | `Lodi318/lodi`(빅카인즈 준비 중) — 확인한 완성 MCP 없음 | 별칭, 의원 이름 |
| **입법예고·정부 입법 계획** | 국회 제출 전 단계 | 확인한 MCP 없음(npm `pal-crawl`은 수집기) | 법률명 |

표의 MCP는 이번 조사에서 저장소를 확인한 것만 적었다. 통계청·선관위·감사원 자료처럼 필요하지만 MCP를 확인하지 못한 분야는 넣지 않았다.

## 4. 관계도

### 4.1 자료원과 MCP

```mermaid
flowchart LR
  subgraph SRC["자료원"]
    OA["열린국회정보 Open API<br/>(의안·표결·회의·의원·연구자료)"]
    REC["국회 회의록 시스템<br/>(회의록 PDF)"]
    LIK["의안정보시스템<br/>(검토보고서·의안 원문)"]
    LAW["법제처 국가법령정보<br/>(법령·판례·조례)"]
    FIN["열린재정 · 지방재정365"]
    LOC["지방의정포털"]
    ETC["DART · 공공데이터포털 · 한국은행"]
  end

  subgraph ASM["국회 MCP"]
    A1["assembly-api-mcp<br/>(이 저장소)"]
    A2["Korean Bill & Debate"]
    A3["open-assembly-mcp"]
    A4["AssemblyMCP"]
    A5["BillLens"]
    A6["lodi 열린국회정보"]
  end

  subgraph MIX["국회를 포함하는 통합 MCP"]
    M1["한국 공공데이터 통합"]
    M2["mcst-research-mcp"]
  end

  subgraph ADJ["연관 MCP"]
    L1["korean-law-mcp"]
    L2["local-council-mcp"]
    L3["korean-law-alio-mcp · nts-tax-mcp"]
  end

  subgraph DS["데이터셋"]
    D1["kr-hearings-data<br/>(발언)"]
    D2["korean-assembly-bills<br/>(의안 6만 건)"]
  end

  OA --> A1 & A2 & A3 & A4 & A6 & M1 & M2
  REC --> A2
  LIK --> A2
  LIK -. 수집·요약 .-> A5
  REC -. 수집 .-> D1
  OA -. 수집 .-> D2
  LAW --> L1 & L2 & L3 & M1
  FIN --> L2 & M2
  LOC --> M2
  ETC --> M1 & M2
  A3 -. 짝 데이터셋 .-> D1 & D2
```

### 4.2 한 질문이 여러 MCP를 거치는 흐름

```mermaid
flowchart TD
  Q["질문<br/>예: AI기본법은 어떻게 만들어졌고 지금 무엇이 시행 중인가"]
  Q --> S1["① 의안 찾기<br/>별칭 → 정식명 → 원안·대안"]
  S1 --> S2["② 처리 경과·표결<br/>대안반영폐기 원안은 대안의 표결로"]
  S2 --> S3["③ 회의·안건<br/>소위원회 회의와 회의록 PDF ID"]
  S3 --> S4["④ 발언·검토보고서<br/>쟁점과 정부 답변"]
  S2 --> S5["⑤ 공포·시행<br/>현행 조문, 부칙, 하위법령"]
  S5 --> S6["⑥ 조례·집행<br/>지방 조례 정비, 예산"]
  S2 --> S7["⑦ 근거 자료<br/>입법조사처·예산정책처 보고서"]

  S1 -. "assembly-api-mcp<br/>(BillLens: 주제 탐색)" .- T1[" "]
  S2 -. "assembly-api-mcp<br/>open-assembly-mcp" .- T2[" "]
  S3 -. "assembly-api-mcp" .- T3[" "]
  S4 -. "Korean Bill & Debate<br/>kr-hearings-data" .- T4[" "]
  S5 -. "korean-law-mcp" .- T5[" "]
  S6 -. "local-council-mcp<br/>mcst-research-mcp" .- T6[" "]
  S7 -. "assembly-api-mcp<br/>(research_data, get_nabo)" .- T7[" "]

  style T1 fill:none,stroke:none
  style T2 fill:none,stroke:none
  style T3 fill:none,stroke:none
  style T4 fill:none,stroke:none
  style T5 fill:none,stroke:none
  style T6 fill:none,stroke:none
  style T7 fill:none,stroke:none
```

### 4.3 단계를 잇는 식별자

| 넘기는 쪽 → 받는 쪽 | 식별자 | 주의 |
|---|---|---|
| 의안 검색 → 의안 상세·표결 | 의안번호(`2212749`), 의안 ID(`PRC_…`) | 번호 앞 두 자리가 대수다. 대수 조건을 검증하지 않는 서비스가 있다 |
| 원안 → 대안 | 소관위원회 + 소관위 처리일 | 직접 잇는 API를 찾지 못했다. 같은 날 처리된 대안이 3~7건이라 회의록으로 확정해야 한다 |
| 의안 → 회의 | 회의 ID(`N053823`) | 한 회의에 안건이 수백 행 붙는다. 회의 수와 안건 행 수를 구별한다 |
| 회의 → 회의록 본문 | 회의록 PDF ID(`id=55839`) | 번호가 나온 구간이 안건 나열일 수 있다 |
| 의안 → 법령 | 법률명, 공포번호·공포일 | 제정안·폐지안은 법률명이 의안명과 다를 수 있다 |
| 법령 → 조례 | 법률명, 자치단체 코드 | — |
| 별칭 → 정식명 | 별칭 표 | 한 별칭이 여러 법률을 가리킨다(데이터3법 → 3개, 민식이법 → 2개) |

## 5. 시사점

1. **역할이 갈린다.** 원자료와의 일치·수집 완전성·반복 조회 속도는 이 서버가, 회의록 발언과 검토보고서는 Korean Bill & Debate가, 주제 탐색과 요약은 BillLens가, 법령·판례는 korean-law-mcp가 맡는 구도다. 한 서버가 전부 하려 하기보다 식별자를 정확히 넘겨 주는 편이 낫다.
2. **이 서버가 넘겨야 할 것**: 회의록 PDF ID, 공포번호·공포일, 소관위 처리일. 앞의 둘은 이미 응답에 있고, 소관위 처리일은 검색 결과에 없어 대안 후보를 좁히지 못한다(DETAIL-14).
3. **공통 벤치마크가 없다.** 다른 저장소의 평가셋은 자기 강점만 잰다. 같은 입력을 여러 서비스에 보내는 PERF-01 ~ 03, ACC-01 ~ 03, BILL-06은 서비스 중립적이므로 그대로 공용 기준으로 쓸 수 있다.
4. **가져올 형식**: 질의별 최소 조건(Korean Bill & Debate), 과거 기간 고정(BillLens), 실패 표지의 구조화(AssemblyMCP의 `[PARTIAL]` · `[VERIFY_FAILED]`).

## 출처

- [hollobit/assembly-api-mcp](https://github.com/hollobit/assembly-api-mcp)
- [epoko77-ai/korean-bill-debate-mcp](https://github.com/epoko77-ai/korean-bill-debate-mcp)
- [kyusik-yang/open-assembly-mcp](https://github.com/kyusik-yang/open-assembly-mcp) · [PyPI](https://pypi.org/project/open-assembly-mcp/) · [kr-hearings-data](https://github.com/kyusik-yang/kr-hearings-data) · [korean-assembly-bills](https://pypi.org/project/korean-assembly-bills/)
- [StatPan/AssemblyMCP](https://github.com/StatPan/AssemblyMCP)
- [yongkyu4803/NA-bills-mcp](https://github.com/yongkyu4803/NA-bills-mcp)
- [Lodi318/lodi](https://github.com/Lodi318/lodi)
- [hjsh200219/korea-public-data-mcp](https://github.com/hjsh200219/korea-public-data-mcp)
- [Bbanni750/mcst-research-mcp](https://github.com/Bbanni750/mcst-research-mcp)
- [mhwan/korean-assembly-mcp](https://github.com/mhwan/korean-assembly-mcp) (내용 미확인)
- [chrisryugj/korean-law-mcp](https://github.com/chrisryugj/korean-law-mcp) · [kingjiwoo/local-council-mcp](https://github.com/kingjiwoo/local-council-mcp) · [scvcoder/korean-law-alio-mcp](https://github.com/scvcoder/korean-law-alio-mcp) · [taxwoong/nts-tax-mcp](https://github.com/taxwoong/nts-tax-mcp)
- [Glama: Korean National Assembly MCP Server](https://glama.ai/mcp/servers/hollobit/assembly-api-mcp)
