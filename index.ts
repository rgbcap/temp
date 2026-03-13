import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { registerReadTextTool } from "./tools/readText.js";
import { registerEditTextTool } from "./tools/editText.js";
import { registerSetStyleTool } from "./tools/setStyle.js";
import { registerCreateFileTool } from "./tools/createFile.js";

const server = new McpServer({
  name: "hwpx-mcp-server",
  version: "0.1.0",
});

// 4가지 툴 등록
registerReadTextTool(server);
registerEditTextTool(server);
registerSetStyleTool(server);
registerCreateFileTool(server);

async function main(): Promise<void> {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("hwpx-mcp-server started (stdio)");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
