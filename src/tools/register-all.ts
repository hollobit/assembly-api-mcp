/**
 * 프로필에 맞는 도구를 모두 등록한다.
 * MCP 서버와 REST/도구 실행기가 같은 목록을 쓰도록 한곳에 둔다.
 */

import { type McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { type AppConfig } from "../config.js";
import { registerLiteTools } from "./lite/index.js";
import { registerBillDetailTool } from "./full/bill-detail.js";
import { registerCommitteeDetailTool } from "./full/committee-detail.js";
import { registerPetitionDetailTool } from "./full/petition-detail.js";
import { registerResearchDataTool } from "./full/research-data.js";
import { registerNaboTools } from "./nabo.js";

export function registerAllTools(server: McpServer, config: AppConfig): void {
  // Lite 6개: assembly_member, assembly_bill, assembly_session, assembly_org, discover_apis, query_assembly
  registerLiteTools(server, config);
  if (config.profile !== "full") return;

  // Full 전용 5개
  registerBillDetailTool(server, config);
  registerCommitteeDetailTool(server, config);
  registerPetitionDetailTool(server, config);
  registerResearchDataTool(server, config);
  registerNaboTools(server, config);
}
