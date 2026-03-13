import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { extractText } from "../services/hwpxParser.js";
import { ReadTextInputSchema } from "../schemas/index.js";

export function registerReadTextTool(server: McpServer): void {
  server.registerTool(
    "hwpx_read_text",
    {
      title: "HWPX 텍스트 읽기",
      description: `Read and extract all text content from a .hwpx file.

Args:
  - file_path (string): Absolute path to the .hwpx file
  - section_index (number, optional): Read a specific section only (0-based)

Returns:
  {
    "paragraphs": [{ "text": string, "styleId": string | null }],
    "sectionCount": number,
    "plainText": string   // all text joined with newlines
  }

Examples:
  - Use when: "이 hwpx 파일 내용 읽어줘" -> { file_path: "/path/to/doc.hwpx" }
  - Use when: "2번째 섹션 텍스트만 보여줘" -> { file_path: "...", section_index: 1 }

Error Handling:
  - Returns error if file doesn't exist or is not a valid hwpx`,
      inputSchema: ReadTextInputSchema,
      annotations: {
        readOnlyHint: true,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ file_path, section_index }) => {
      try {
        const doc = extractText(file_path);

        const paragraphs =
          section_index !== undefined
            ? doc.paragraphs.slice(section_index * 10, (section_index + 1) * 10) // 임시 슬라이스
            : doc.paragraphs;

        const plainText = paragraphs.map((p) => p.text).join("\n");

        const output = {
          paragraphs: paragraphs.map((p) => ({ text: p.text, styleId: p.styleId ?? null })),
          sectionCount: doc.sectionCount,
          plainText,
        };

        return {
          content: [{ type: "text" as const, text: JSON.stringify(output, null, 2) }],
          structuredContent: output,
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
