import AdmZip from "adm-zip";
import { XMLParser, XMLBuilder } from "fast-xml-parser";
import type { HwpxDocument, HwpxParagraph } from "../types.js";

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  isArray: (tagName) => ["hp:p", "hp:t", "hp:run"].includes(tagName),
});

const builder = new XMLBuilder({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  format: false,
});

/**
 * HWPX 파일을 열어서 섹션 XML 목록을 반환
 */
export function openHwpx(filePath: string): AdmZip {
  try {
    return new AdmZip(filePath);
  } catch (err) {
    throw new Error(`HWPX 파일을 열 수 없습니다: ${filePath}. 오류: ${String(err)}`);
  }
}

/**
 * ZIP에서 섹션 파일 목록 추출 (section0.xml, section1.xml, ...)
 */
export function getSectionEntries(zip: AdmZip): string[] {
  return zip
    .getEntries()
    .map((e) => e.entryName)
    .filter((name) => /^Contents\/section\d+\.xml$/.test(name))
    .sort();
}

/**
 * HWPX ZIP에서 텍스트를 모두 추출
 */
export function extractText(filePath: string): HwpxDocument {
  const zip = openHwpx(filePath);
  const sectionNames = getSectionEntries(zip);
  const rawSections: Record<string, string> = {};
  const paragraphs: HwpxParagraph[] = [];

  for (const name of sectionNames) {
    const xmlStr = zip.readAsText(name);
    rawSections[name] = xmlStr;

    const parsed = parser.parse(xmlStr);
    // hp:body > hp:section > hp:p
    const body = parsed?.["hsp:HWPMLBody"] ?? parsed?.["hsp:HWPSml"]?.["hsp:HWPMLBody"];
    const sections = body?.["hp:section"];
    const sectionList = Array.isArray(sections) ? sections : sections ? [sections] : [];

    for (const sec of sectionList) {
      const paraList: unknown[] = Array.isArray(sec?.["hp:p"]) ? sec["hp:p"] : sec?.["hp:p"] ? [sec["hp:p"]] : [];
      for (const para of paraList) {
        const texts = collectTexts(para as Record<string, unknown>);
        paragraphs.push({
          text: texts,
          styleId: (para as Record<string, unknown>)?.["@_styleIDRef"] as string | undefined,
          paraId: (para as Record<string, unknown>)?.["@_paraPrIDRef"] as string | undefined,
        });
      }
    }
  }

  return { paragraphs, sectionCount: sectionNames.length, rawSections };
}

/**
 * paragraph 객체에서 텍스트만 재귀적으로 수집
 */
function collectTexts(node: Record<string, unknown>): string {
  if (typeof node === "string") return node;
  if (typeof node !== "object" || node === null) return "";

  let result = "";
  for (const [key, val] of Object.entries(node)) {
    if (key === "hp:t" || key === "#text") {
      result += typeof val === "string" ? val : Array.isArray(val) ? val.join("") : "";
    } else if (key === "hp:run" || key === "hp:ctrl") {
      const items = Array.isArray(val) ? val : [val];
      for (const item of items) {
        result += collectTexts(item as Record<string, unknown>);
      }
    }
  }
  return result;
}

/**
 * XML 문자열 내의 텍스트를 단순 치환
 * <hp:t>old</hp:t> → <hp:t>new</hp:t>
 */
export function replaceTextInXml(xml: string, oldText: string, newText: string): { xml: string; count: number } {
  // hp:t 태그 내용만 치환 (정규식 기반 단순 치환)
  const escaped = oldText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(<hp:t[^>]*>)(${escaped})(</hp:t>)`, "g");
  let count = 0;
  const result = xml.replace(regex, (_match, open, _text, close) => {
    count++;
    return `${open}${newText}${close}`;
  });
  return { xml: result, count };
}

/**
 * 수정된 섹션 XMLs를 원본 ZIP 기반으로 새 HWPX 파일로 저장
 */
export function saveHwpx(
  originalPath: string,
  outputPath: string,
  updatedSections: Record<string, string>
): void {
  const zip = openHwpx(originalPath);

  for (const [entryName, xmlContent] of Object.entries(updatedSections)) {
    zip.updateFile(entryName, Buffer.from(xmlContent, "utf-8"));
  }

  zip.writeZip(outputPath);
}
