import AdmZip from "adm-zip";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { CreateFileInputSchema } from "../schemas/index.js";

/**
 * 최소한의 유효한 HWPX 파일을 생성합니다.
 * 실제 배포 시에는 공식 HWPX 스펙에 맞는 템플릿을 포함시키는 것을 권장합니다.
 */
function buildMinimalHwpx(title: string, content: string): AdmZip {
  const zip = new AdmZip();

  // mimetype은 압축 없이 첫 번째로 (HWPX ZIP 스펙)
  zip.addFile("mimetype", Buffer.from("application/hwp+zip"), "", 0);

  // META-INF/container.xml
  const containerXml = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="Contents/content.hpf" media-type="application/hwpml+xml"/>
  </rootfiles>
</container>`;
  zip.addFile("META-INF/container.xml", Buffer.from(containerXml, "utf-8"));

  // Contents/content.hpf
  const hpf = `<?xml version="1.0" encoding="UTF-8"?>
<hpf:HWPFContext xmlns:hpf="urn:schemas-microsoft-com:office:hpf">
  <hpf:manifest>
    <hpf:item id="section0" href="section0.xml" media-type="application/hwpml+xml"/>
  </hpf:manifest>
</hpf:HWPFContext>`;
  zip.addFile("Contents/content.hpf", Buffer.from(hpf, "utf-8"));

  // Contents/section0.xml (본문)
  const escaped = content
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

  const sectionXml = `<?xml version="1.0" encoding="UTF-8"?>
<hsp:HWPSml xmlns:hsp="urn:schemas-microsoft-com:office:hsp"
            xmlns:hp="urn:schemas-microsoft-com:office:hp">
  <hsp:HWPMLBody>
    <hp:section>
      <hp:p>
        <hp:run>
          <hp:t>${escaped}</hp:t>
        </hp:run>
      </hp:p>
    </hp:section>
  </hsp:HWPMLBody>
</hsp:HWPSml>`;
  zip.addFile("Contents/section0.xml", Buffer.from(sectionXml, "utf-8"));

  return zip;
}

export function registerCreateFileTool(server: McpServer): void {
  server.registerTool(
    "hwpx_create",
    {
      title: "HWPX 파일 생성",
      description: `Create a new minimal .hwpx file with optional title and body text.

Args:
  - output_path (string): Absolute path to save the new .hwpx file
  - title (string, optional): Document title metadata
  - content (string, optional): Initial body text

Returns:
  {
    "success": boolean,
    "outputPath": string
  }

Examples:
  - Use when: "빈 hwpx 파일 만들어줘" -> { output_path: "/path/new.hwpx" }
  - Use when: "내용이 '안녕하세요'인 hwpx 생성" -> { output_path: "...", content: "안녕하세요" }

Note: Generated file is a minimal HWPX. For full compatibility open in 한글 once.`,
      inputSchema: CreateFileInputSchema,
      annotations: {
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: true,
        openWorldHint: false,
      },
    },
    async ({ output_path, title = "새 문서", content = "" }) => {
      try {
        const zip = buildMinimalHwpx(title, content);
        zip.writeZip(output_path);

        const result = { success: true, outputPath: output_path };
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
