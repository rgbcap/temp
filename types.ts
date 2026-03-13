// HWPX 내부 XML에서 파싱된 단락(paragraph) 타입
export interface HwpxParagraph {
  text: string;
  styleId?: string;
  paraId?: string;
}

// 문서 전체 구조
export interface HwpxDocument {
  paragraphs: HwpxParagraph[];
  sectionCount: number;
  rawSections: Record<string, string>; // sectionN.xml -> raw XML string
}

// 스타일 변경 옵션
export interface StyleOptions {
  fontName?: string;
  fontSize?: number;   // 단위: pt
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  color?: string;      // hex: "#FF0000"
}

// hwpx_edit_text 결과
export interface EditResult {
  success: boolean;
  replacedCount: number;
  outputPath: string;
}

// hwpx_set_style 결과
export interface StyleResult {
  success: boolean;
  affectedParagraphs: number;
  outputPath: string;
}

// hwpx_create 결과
export interface CreateResult {
  success: boolean;
  outputPath: string;
}
