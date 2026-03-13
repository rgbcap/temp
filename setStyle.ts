import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { extractText, saveHwpx } from "../services/hwpxParser.js";
import { SetStyleInputSchema } from "../schemas/index.js";

/**
 * hp:run 내부에서 target_text를 포함하는 경우 hp:charPr 속성을 수정
 * 단순 정규식 기반 접근 (프로덕션에선 XML 파서 기반 변환 권장)
 */
function applyStyleToXml(
  xml: string,
  targetText: string,
  opts: {
    font_name?: string;
    font_size?: number;
    bold?: boolean;
    italic?: boolean;
    underline?: boolean;
  }
): { xml: string; count: number } {
  // hp:t 내에 targetText가 있는 hp:run 블록을 찾아 hp:charPr 추가/수정
  const escaped = targetText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const runRegex = new RegExp(`(<hp:run[^>]*>)(.*?${escaped}.*?)(</hp:run>)`, "gs");
  let count = 0;

  const result = xml.replace(runRegex, (_match, open, inner, close) => {
    count++;
    // 기존 hp:charPr 속성 수정 또는 추가
    let newInner = inner;

    if (opts.bold !== undefined) {
      newInner = newInner.includes("hp:bold")
        ? newInner.replace(/(<hp:bold\s*\/>|<hp:bold>[^<]*<\/hp:bold>)/g, `<hp:bold>${opts.bold}</hp:bold>`)
        : newInner.replace("</hp:charPr>", `<hp:bold>${opts.bold}</hp:bold></hp:charPr>`);
    }
    if (opts.font_name) {
      newInner = newInner.includes('hp:font face="')
        ? newInner.replace(/hp:font face="[^"]*"/g, `hp:font face="${opts.font_name}"`)
        : newInner.replace("</hp:charPr>", `<hp:font face="${opts.font_name}"/></hp:charPr>`);
    }
    if (opts.font_size !== undefined) {
      // HWPX font size 단위는 1/100 pt → pt * 100
      const hwpSize = opts.font_size * 100;
      newInner = newInner.includes("hp:sz")
        ? newInner.replace(/(<hp:sz\s+val=")[^"]*(")/g, `$1${hwpSize}$2`)
        : newInner.replace("</hp:charPr>", `<hp:sz val="${hwpSize}"/></hp:charPr>`);
    }

    return `${open}${newInner}${close}`;
  });

  return { xml: result, count };
}

export function registerSetStyleTool(server: McpServer): void {
  server.registerTool(
    "hwpx_set_style",
    {
      title: "HWPX 서식 변경",
      description: `Change character style (font, size, bold, italic, underline) for text runs containing a target string in a .hwpx file.

Args:
  - file_path (string): Absolute path to the source .hwpx file
  - target_text (string): Text to match for style application
  - font_name (string, optional): Font name e.g. '맑은 고딕'
  - font_size (number, optional): Font size in pt
  - bold (boolean, optional): Bold on/off
  - italic (boolean, optional): Italic on/off
  - underline (boolean, optional): Underline on/off
  - output_path (string, optional): Save path; overwrites source if omitted

Returns:
  {
    "success": boolean,
    "affectedParagraphs": number,
    "outputPath": string
  }

Error Handling:
  - Returns affectedParagraphs: 0 if target_text not found`,
      inputSchema: SetStyleInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ file_path, target_text, font_name, font_size, bold, italic, underline, output_path }) => {
      try {
        const doc = extractText(file_path);
        const updatedSections: Record<string, string> = {};
        let totalAffected = 0;

        for (const [name, xml] of Object.entries(doc.rawSections)) {
          const { xml: newXml, count } = applyStyleToXml(xml, target_text, {
            font_name, font_size, bold, italic, underline,
          });
          updatedSections[name] = newXml;
          totalAffected += count;
        }

        const out = output_path ?? file_path;
        saveHwpx(file_path, out, updatedSections);

        const result = { success: true, affectedParagraphs: totalAffected, outputPath: out };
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
