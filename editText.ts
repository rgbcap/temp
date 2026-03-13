import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { extractText, replaceTextInXml, saveHwpx } from "../services/hwpxParser.js";
import { EditTextInputSchema } from "../schemas/index.js";

export function registerEditTextTool(server: McpServer): void {
  server.registerTool(
    "hwpx_edit_text",
    {
      title: "HWPX 텍스트 수정",
      description: `Find and replace text in a .hwpx file.

Args:
  - file_path (string): Absolute path to the source .hwpx file
  - old_text (string): Text to find (exact match)
  - new_text (string): Replacement text
  - output_path (string, optional): Save path; overwrites source if omitted

Returns:
  {
    "success": boolean,
    "replacedCount": number,   // number of replacements made
    "outputPath": string
  }

Examples:
  - Use when: "'홍길동'을 '김철수'로 바꿔줘"
    -> { file_path: "...", old_text: "홍길동", new_text: "김철수" }

Error Handling:
  - Returns replacedCount: 0 if old_text not found (not an error)
  - Returns error if file is unreadable`,
      inputSchema: EditTextInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ file_path, old_text, new_text, output_path }) => {
      try {
        const doc = extractText(file_path);
        const updatedSections: Record<string, string> = {};
        let totalReplaced = 0;

        for (const [name, xml] of Object.entries(doc.rawSections)) {
          const { xml: newXml, count } = replaceTextInXml(xml, old_text, new_text);
          updatedSections[name] = newXml;
          totalReplaced += count;
        }

        const out = output_path ?? file_path;
        saveHwpx(file_path, out, updatedSections);

        const result = { success: true, replacedCount: totalReplaced, outputPath: out };
        return {
          content: [{ type: "text" as const, text: JSON.stringify(result) }],
          structuredContent: result,
        };
      } catch (err) {
        return {
          content: [{ type: "text" as const, text: `Error: ${String(err)}` }],
          isError: true,
        };
      }
    }
  );
}
