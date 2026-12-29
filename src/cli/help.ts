export const HELP = `
국회 API CLI — assembly-api-mcp

사용법:
  npx -y assembly-api-mcp cli <command> [options]
  (저장소에서는 npm run cli -- <command> [options])

MCP 도구 그대로 실행 (응답 형식이 MCP·REST와 같음):
  tools                도구 목록
  call <도구>          도구 실행. 인자는 --이름 값 (예: --bill-id, --page-size)
    예: call assembly_member --name 박주민 --analyze true
        call assembly_session --type vote --bill-id 2223695

표로 보기:
  members              국회의원 검색
    --name <이름>  --party <정당>  --district <선거구>
  bills                의안 검색
    --bill-no <번호>  --name <의안명>  --proposer <제안자>  --age <대수>
  activity             의원 의정활동  --name <이름> (필수)
  bill-detail <ID>     의안 상세 (BILL_ID)
  votes                의안별 표결 현황
  pending              계류 의안
  processed            처리 의안
  recent               최근 본회의 처리
  plenary              본회의 부의안건
  meta                 전체 API 목록
  test                 주요 API 작동 테스트 (실패가 있으면 종료 코드 1)

  lawmaking            국민참여입법센터 (LAWMKING_OC 필요)
    --type <type>      notice(기본)|status|plan|admin|interpretation|opinion
    --keyword <검색어>  법령명·검색어 (--key도 같은 뜻)
    --diff <차수>       입법예고 차수 (notice, 기본 0)
    --ls <코드>  --st <YYYY.MM.DD>  --ed <YYYY.MM.DD>
    --fr <날짜>  --to <날짜>  --org <코드>  --closing <Y|N>
    --searchType <caseNm|caseNo|reqOrgNm>   (opinion)

  nabo                 국회예산정책처 (NABO_API_KEY 필요)
    --type <type>      report(기본)|periodical|recruitments
    --keyword <검색어>  --page <N>  --size <N>

  cross                교차 검색 (국회·입법센터·예산정책처)
    --keyword <검색어>  --sources <assembly,lawmaking,nabo>  --size <N>

공통 옵션:
  --size <N>           결과 수 (기본 20)
  --age <N>            대수 (기본: 현재 국회)

인증키(ASSEMBLY_API_KEY)가 없으면 체험 모드로 호출당 5건만 받습니다.
종료 코드: 0 성공, 1 조회 실패, 2 사용법 오류
`;
