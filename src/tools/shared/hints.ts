/**
 * 도구별 다음 단계 안내
 *
 * 결과가 있으면 이어서 쓸 만한 호출(next)을, 없으면 조건을 바꾸는 방법(notFound)을 알려 준다.
 * 실제 결과에서 꺼낸 값(의안ID, 이름 등)을 넣어 그대로 호출할 수 있게 한다.
 */

import { type Hints, type Payload } from "./envelope.js";

type Args = Readonly<Record<string, unknown>>;

/** page_size를 주지 않았을 때 도구들이 쓰는 기본 쪽 크기 */
const DEFAULT_PAGE_SIZE = 20;
/** 도구들이 받아들이는 최대 쪽 크기 */
const MAX_PAGE_SIZE = 100;
type Hinter = (args: Args, payload: Payload, profile: "lite" | "full") => Hints;

function firstItem(payload: Payload): Record<string, unknown> | undefined {
  const items = payload.items;
  return Array.isArray(items) && items.length > 0 ? (items[0] as Record<string, unknown>) : undefined;
}

function text(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function morePages(args: Args, payload: Payload): readonly string[] {
  const total = typeof payload.total === "number" ? payload.total : 0;
  const returned = Array.isArray(payload.items) ? payload.items.length : 0;
  const page = typeof args.page === "number" ? args.page : 1;
  // 마지막 쪽은 행이 적게 오므로 받은 건수가 아니라 쪽 크기로 계산한다
  const pageSize = typeof args.page_size === "number"
    ? Math.min(args.page_size, MAX_PAGE_SIZE)
    : Math.max(returned, DEFAULT_PAGE_SIZE);
  const seen = (page - 1) * pageSize + returned;
  // page_size를 준 호출은 다음 쪽에도 같은 값을 써야 한다. 빼면 기본 크기로 돌아가 항목을 건너뛰거나 겹친다.
  const size = typeof args.page_size === "number" ? `, page_size=${String(pageSize)}` : "";
  return returned > 0 && total > seen ? [`다음 페이지: page=${String(page + 1)}${size}`] : [];
}

const memberHints: Hinter = (args, payload) => {
  const notFound = "이름 일부만 넣거나 다른 조건(party, district, committee)으로 검색하세요. 전직 의원은 scope=\"history\"로 찾습니다.";
  if (payload.scope === "history") {
    return {
      next: morePages(args, payload),
      notFound: "역대 의원은 당시 정당명으로 검색됩니다(예: 평화민주당). 조건을 줄이거나 age(대수)를 빼 보세요.",
    };
  }
  if (payload.mode === "party_stats" || payload.lang === "en") {
    return { next: morePages(args, payload), notFound };
  }
  const member = payload.member as Record<string, unknown> | undefined;
  const name = text(member?.["이름"]);
  if (name && payload.bills === undefined) {
    return {
      next: [
        `의정활동 분석: assembly_member(name="${name}", analyze=true)`,
        `발의 법안: assembly_bill(proposer="${name}")`,
      ],
      notFound,
    };
  }
  if (name) {
    return { next: [`발의 법안 더 보기: assembly_bill(proposer="${name}")`, "법안 상세: assembly_bill(bill_id=의안번호)"], notFound };
  }
  return {
    next: ["의원 1명 상세: assembly_member(name=이름)", ...morePages(args, payload)],
    notFound,
  };
};

const billHints: Hinter = (args, payload, profile) => {
  // 약칭(인공지능기본법)은 의안명에 없는 표기라 0건이 나온다. 없다고 단정하지 않게 이유를 알린다.
  const notFound = "의안명에 들어 있는 표기 그대로만 검색됩니다. 붙여 쓴 약칭(예: 인공지능기본법)은 찾지 못하니 핵심어만(예: 인공지능) 넣으세요. status(pending/processed/all)와 age(대수)도 조정해 보세요.";
  const item = firstItem(payload);
  if (args.bill_id && item) {
    const ref = text(item["의안번호"]) ?? text(item["의안ID"]) ?? String(args.bill_id);
    return {
      next: [
        `본회의 표결(찬반·의원별): assembly_session(type="vote", bill_id="${ref}")`,
        ...(args.include_summary ? [] : [`제안이유·주요내용: assembly_bill(bill_id="${ref}", include_summary=true)`]),
        ...(profile === "full"
          ? [`발의자·회의록·표결 한 번에: bill_detail(bill_id="${ref}", fields=["proposers","meetings","minutes","vote"])`]
          : []),
      ],
      notFound: "의안ID(PRC_…) 또는 의안번호(예: 2223695)를 확인하세요. assembly_bill(bill_name=…)로 먼저 검색할 수 있습니다.",
    };
  }
  if (args.mode === "stats") return { notFound };
  const ref = text(item?.["의안번호"]) ?? text(item?.["billNo"]);
  // 추적 모드는 쪽을 넘기지 않는다. 키워드별 상위 건수만 모으므로 다음 쪽 안내를 내지 않는다.
  if (args.keywords) {
    return {
      next: [
        ...(ref ? [`상세·심사경과: assembly_bill(bill_id="${ref}")`] : []),
        ...(args.include_history ? [] : ["상위 5건의 처리 경과·회의까지: include_history=true"]),
      ],
      notFound,
      // 키워드별 결과를 합친 목록이라 쪽 번호로 이어받을 수 없다
      noPaging: true,
    };
  }
  // 기본 검색은 의원 발의안만 본다. 이름으로 찾을 때는 대안·정부안도 찾는 길을 알려 준다.
  const name = text(args.bill_name) ?? text(args.keyword);
  // 넓힌 검색도 같은 대수를 봐야 한다. 영문 검색어는 한글 통합 검색에 넣어도 찾지 못하므로 안내하지 않는다.
  const age = typeof args.age === "number" ? `, age=${String(args.age)}` : "";
  const widen = name && !args.bill_type && !args.proposer && args.lang !== "en"
    ? `위원회 대안·정부 제출안까지: assembly_bill(bill_name="${name}", bill_type="all"${age})`
    : undefined;
  return {
    next: [
      ...(ref ? [`상세·심사경과: assembly_bill(bill_id="${ref}")`] : []),
      ...(widen ? [widen] : []),
      ...morePages(args, payload),
    ],
    notFound: widen ? `${notFound} 의원 발의안만 찾았습니다. ${widen}` : notFound,
  };
};

const sessionHints: Hinter = (args, payload) => {
  const item = firstItem(payload);
  switch (payload.mode) {
    case "schedule":
      return {
        next: ["기간 지정: date_from, date_to (예: date_from=\"이번주\", date_to=\"이번주\")", "위원회별: committee=\"법사위\"", ...morePages(args, payload)],
        notFound: "해당 기간에 일정이 없습니다. date_from/date_to로 기간을 넓히거나 committee·keyword 조건을 빼 보세요.",
      };
    case "meeting": {
      const confId = text(item?.["회의록ID"]);
      return {
        next: [
          ...(confId && !args.conf_id ? [`회의록 상세(안건·의안): assembly_session(conf_id="${confId}")`] : []),
          ...morePages(args, payload),
        ],
        notFound: "date_from을 다른 연도나 월(YYYY, YYYY-MM)로 바꾸거나 committee·keyword 조건을 줄이세요. meeting_type으로 본회의·국정감사 등을 고를 수 있습니다.",
      };
    }
    default: {
      const ref = text(item?.["의안번호"]);
      return {
        next: args.bill_id
          ? [`법안 상세: assembly_bill(bill_id="${String(args.bill_id)}")`]
          : [...(ref ? [`찬반·의원별 표결: assembly_session(type="vote", bill_id="${ref}")`] : []), ...morePages(args, payload)],
        notFound: args.bill_id
          ? "이 의안은 본회의 표결 기록이 없습니다(아직 표결 전이거나 표결 없이 처리). assembly_bill(bill_id=…)로 처리상태를 확인하세요."
          : "age(대수)나 vote_type을 바꿔 보세요.",
      };
    }
  }
};

const orgHints: Hinter = (args, payload, profile) => {
  const item = firstItem(payload);
  switch (payload.type) {
    case "petition": {
      const ref = text(item?.["청원번호"]);
      return {
        next: [...(ref && !args.petition_id ? [`청원 상세: assembly_org(petition_id="${ref}")`] : []), ...morePages(args, payload)],
        notFound: "petition_status를 all로 바꾸거나 keyword를 줄여 보세요.",
      };
    }
    case "committee": {
      const name = text(item?.["위원회명"]);
      return {
        next: name
          ? [
              profile === "full" ? `위원 명단: committee_detail(committee_name="${name}", include_members=true)` : `위원 명단: assembly_org(committee_name="${name}", include_members=true)`,
              `계류 법안: assembly_bill(committee="${name}", status="pending")`,
            ]
          : [],
        notFound: "위원회 이름의 일부(예: 법제사법, 국토교통)나 약칭(법사위)으로 검색하세요.",
        // 이름으로 거른 목록이라 받은 쪽과 돌려준 행의 위치가 맞지 않는다
        noPaging: true,
      };
    }
    case "legislation_notice": {
      const ref = text(item?.["의안번호"]);
      return {
        next: [...(ref ? [`법안 상세: assembly_bill(bill_id="${ref}")`] : []), ...morePages(args, payload)],
        notFound: "진행 중인 입법예고만 조회됩니다. bill_name을 줄이거나 빼 보세요.",
      };
    }
    default:
      return { next: morePages(args, payload), notFound: "조건을 줄이거나 다른 type을 선택하세요." };
  }
};

const discoverHints: Hinter = (args, payload) => {
  const code = text(firstItem(payload)?.["api_code"]);
  return {
    next: code
      ? args.api_code
        ? [`호출: query_assembly(api_code="${code}", params={필수 인자})`]
        : [`인자·출력 필드 확인: discover_apis(api_code="${code}")`, `호출: query_assembly(api_code="${code}", params={…})`]
      : [],
  };
};

const queryHints: Hinter = (args, payload) => ({
  // params의 pIndex·pSize는 등록 단계에서 page·page_size로 옮겨져 여기서는 한 가지 표현만 본다
  next: morePages(args, payload),
  notFound: `조건에 맞는 자료가 없습니다. discover_apis(api_code="${String(args.api_code ?? "")}")로 인자 이름과 예시 값을 확인하세요.`,
});

interface Disposition {
  readonly 대안반영폐기?: unknown;
  readonly 소관위_처리일?: unknown;
  readonly 대안_검색?: Readonly<Record<string, unknown>>;
}

/**
 * 대안에 반영되어 폐기된 의안인지. 도구가 늘 싣는 disposition으로 안다
 * (1.1.17은 응답에 실린 detail·lifecycle에서 읽어, 표결·요약만 고른 응답에서는 원안의 표결 조회를 권했다).
 */
function absorbedIntoAlternative(payload: Payload): Disposition | undefined {
  const disposition = payload.disposition as Disposition | undefined;
  if (disposition?.대안반영폐기 === true) return disposition;
  const detail = payload.detail as Record<string, unknown> | undefined;
  const lifecycle = payload.lifecycle as Record<string, unknown> | undefined;
  const seen = [detail?.["처리상태"], lifecycle?.["본회의_결과"], lifecycle?.["소관위_처리결과"]].some((value) => text(value)?.includes("대안반영폐기"));
  return seen ? {} : undefined;
}

function alternativeHint(disposition: Disposition): string {
  const decided = text(disposition.소관위_처리일);
  const search = disposition.대안_검색
    ? `assembly_bill(${JSON.stringify(disposition.대안_검색)}) — 이 의안과 같은 대수, 같은 소관위원회의 대안 목록입니다. 이 의안과 같은 법률을 다루고${decided ? ` 소관위 처리일(${decided}) 무렵이나 그 뒤에` : ""} 제안된 것을 고르세요(대안은 원안과 이름이 다를 수 있습니다)`
    : 'assembly_bill(committee="이 의안의 소관위원회", age=이 의안의 대수, bill_type="alternative")';
  return `이 의안은 대안에 반영되어 폐기됐습니다. 본회의 표결은 이 의안이 아니라 대안(위원장 제안)에서 이뤄졌으니, 대안의 표결 수치를 이 의안의 것으로 옮기지 마세요. 대안 찾기: ${search}`;
}

const billDetailHints: Hinter = (args, payload) => {
  const absorbed = absorbedIntoAlternative(payload);
  return {
    next: [
      // 대안반영폐기된 원안은 표결하지 않는다. 표결 조회를 권하면 빈 결과를 "표결 없음"이나 대안의 표결로 잘못 읽는다.
      absorbed ? alternativeHint(absorbed) : `의원별 표결: assembly_session(type="vote", bill_id="${String(args.bill_id ?? "")}")`,
      ...(Array.isArray(args.fields) && args.fields.includes("summary")
        ? []
        : [`제안이유·주요내용: bill_detail(bill_id="${String(args.bill_id ?? "")}", fields=["summary"])`]),
    ],
    notFound: "의안ID(PRC_…) 또는 의안번호를 확인하세요. assembly_bill(bill_name=…)로 먼저 검색할 수 있습니다.",
  };
};

const petitionHints: Hinter = (args, payload) => {
  const ref = text(firstItem(payload)?.["청원번호"]);
  return {
    next: [...(ref && !args.petition_id ? [`청원 상세: petition_detail(petition_id="${ref}")`] : []), ...morePages(args, payload)],
    notFound: "status를 all로 바꾸거나 keyword를 줄여 보세요. 통계는 mode=\"stats\"입니다.",
  };
};

/** 기관별 묶음 가운데 이 응답 뒤에 남은 것이 있는지 */
function researchHasMore(payload: Payload): boolean {
  return Object.values(payload).some((section) => {
    if (!section || typeof section !== "object" || Array.isArray(section)) return false;
    const { total, offset, items } = section as { total?: unknown; offset?: unknown; items?: unknown };
    return typeof total === "number" && typeof offset === "number" && Array.isArray(items) && total > offset + items.length;
  });
}

const researchHints: Hinter = (_args, payload) => ({
  next: [
    "기관 하나만: source=library|research|budget|publications|future",
    // 기관마다 남은 양이 달라 위치를 cursor에 따로 싣는다. 쪽 번호를 적지 않는다(page+1은 긴 응답에서 행을 건너뛴다).
    ...(researchHasMore(payload) ? ["다음 페이지: next_args를 그대로 넘기세요 (기관별 이어받기 위치가 cursor에 들어 있습니다)"] : []),
  ],
  notFound: "제목에 들어 있는 단어로만 검색됩니다. 더 짧은 핵심어 하나로 다시 검색하세요.",
});

const HINTERS: Readonly<Record<string, Hinter>> = {
  assembly_member: memberHints,
  assembly_bill: billHints,
  assembly_session: sessionHints,
  assembly_org: orgHints,
  discover_apis: discoverHints,
  query_assembly: queryHints,
  bill_detail: billDetailHints,
  committee_detail: (args, payload) => ({
    next: morePages(args, payload),
    notFound: "위원회 이름의 일부(예: 법제사법)나 약칭(법사위)으로 검색하세요.",
  }),
  petition_detail: petitionHints,
  research_data: researchHints,
  get_nabo: (args, payload) => ({
    next: morePages(args, payload),
    notFound: "keyword를 줄이거나 type(report/periodical/recruitments)을 바꿔 보세요.",
  }),
};

export function hintsFor(tool: string, args: Args, payload: Payload, profile: "lite" | "full"): Hints {
  const hinter = HINTERS[tool];
  return hinter ? hinter(args, payload, profile) : {};
}
