/**
 * MCP 서버 instructions — 클라이언트가 세션 시작 시 모델에게 전달하는 사용 안내.
 * 도구를 어떤 순서로 쓰는지와 응답 라벨의 뜻을 짧게 담는다.
 */

const COMMON = `대한민국 국회 공식 데이터(열린국회정보 Open API) 조회 서버. 모든 도구는 읽기 전용이다.

도구 선택:
- 의원: assembly_member. 이름·정당·선거구·위원회로 검색. 1명이면 인적사항, analyze=true면 발의법안·최근 표결·경력까지. 역대 의원은 scope="history".
- 법안: assembly_bill. bill_name(또는 keyword)으로 검색 → 결과의 의안ID나 의안번호를 bill_id에 넣으면 상세와 심사경과. 여러 주제 추적은 keywords, 통계는 mode="stats".
- 일정·회의록·표결: assembly_session. type="schedule"(날짜 생략 시 오늘부터 2주), "meeting"(conf_id로 회의록 상세), "vote"(bill_id를 주면 찬반 집계와 의원별 표결).
- 위원회·청원·입법예고·보도자료: assembly_org(type=...).
- 위 도구로 안 되는 자료: discover_apis로 api_code와 필수 인자를 찾은 뒤 query_assembly로 호출.

입력: 정당·위원회 약칭(민주당, 법사위)과 여러 날짜 표기(20261229, 2026.12.29, 오늘, 이번주)를 그대로 써도 된다. 대수(age)를 생략하면 현재 국회다.

응답의 status:
- OK: 조회 성공. total은 조건에 맞는 전체 건수, returned는 이번에 받은 건수다. 더 필요하면 page를 올린다.
- INCOMPLETE: 일부 조회가 실패했다. 받은 부분만 답하고, 빠진 부분은 없다고 하지 말고 다시 조회하거나 확인하지 못했다고 전한다.
- NOT_FOUND: 조건에 맞는 자료가 없다. hint의 제안대로 조건을 바꿔 다시 조회한다.
- TRUNCATED: 일부만 실렸다. 응답이 길어 줄인 경우에는 page만 올리면 건너뛰므로 next에 나온 page_size와 page로 이어 받는다. coverage가 있으면 조회 범위를 끊은 것이다: total(전체)과 returned(담은 건수)를 보고, 담기지 않은 것을 없다고 말하지 않는다.
- LIMITED: 인증키 없는 체험 모드라 일부(호출당 5건)만 받았다. 없다고 단정하지 말고, 일부만 확인했다고 알린다.
- 그 밖의 값(AUTH_ERROR, MISSING_PARAMETER, INVALID_PARAMETER, UNKNOWN_API, RATE_LIMITED, UPSTREAM_ERROR, REQUEST_TIMEOUT, NETWORK_ERROR): 조회하지 못했다. 자료가 없다는 뜻이 아니다. error와 hint를 사용자에게 전하고, 고칠 수 있으면 고쳐서 다시 호출한다.
- truncated가 있으면 응답이 길어 일부를 잘랐다는 뜻이다. next의 안내를 따르거나 page_size를 줄인다.
next에는 이어서 쓸 만한 호출이 들어 있다.

법안의 제안이유·주요내용은 assembly_bill(bill_id=…, include_summary=true)로 받는다. 조문 전문은 제공되지 않으므로 응답의 상세링크를 안내한다. 응답에 없는 사실은 지어내지 않는다.`;

const FULL_EXTRA = `

Full 프로필 추가 도구: bill_detail(법안 1건의 발의자·회의·회의록·표결·예산심사를 fields로 골라 조회), committee_detail(위원 명단), petition_detail(청원 검색·상세·통계), research_data(국회도서관·입법조사처·예산정책처·발간물·미래연구원 자료 제목 검색), get_nabo(예산정책처 보고서).`;

const SHARED_KEY_NOTE = `

이 접속은 사용자 인증키 없이 서버 운영자의 공용 키로 조회한다. 호출 한도를 다른 사용자와 함께 쓰므로, RATE_LIMITED가 나오면 사용자에게 본인 인증키(무료)를 발급받아 연결하라고 안내한다.`;

export interface InstructionOptions {
  /** 서버가 빌려준 공용 키로 조회하는 접속인지 */
  readonly sharedKey?: boolean;
}

export function buildInstructions(profile: "lite" | "full", options: InstructionOptions = {}): string {
  const base = profile === "full" ? `${COMMON}${FULL_EXTRA}` : COMMON;
  return options.sharedKey ? `${base}${SHARED_KEY_NOTE}` : base;
}
