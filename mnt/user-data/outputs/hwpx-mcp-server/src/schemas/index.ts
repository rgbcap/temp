import { z } from "zod";

export const ReadTextInputSchema = z.object({
  file_path: z.string().min(1).describe("읽을 .hwpx 파일의 절대 경로"),
  section_index: z.number().int().min(0).optional()
    .describe("특정 섹션만 읽을 경우 인덱스 (생략 시 전체)"),
}).strict();

export const EditTextInputSchema = z.object({
  file_path: z.string().min(1).describe("수정할 .hwpx 파일의 절대 경로"),
  old_text: z.string().min(1).describe("찾을 텍스트"),
  new_text: z.string().describe("바꿀 텍스트"),
  output_path: z.string().optional()
    .describe("저장할 경로 (생략 시 원본 덮어쓰기)"),
}).strict();

export const SetStyleInputSchema = z.object({
  file_path: z.string().min(1).describe("수정할 .hwpx 파일의 절대 경로"),
  target_text: z.string().min(1).describe("서식을 적용할 텍스트 (포함된 run에 적용)"),
  font_name: z.string().optional().describe("폰트 이름 (예: '맑은 고딕')"),
  font_size: z.number().positive().optional().describe("폰트 크기 pt 단위"),
  bold: z.boolean().optional().describe("굵게 여부"),
  italic: z.boolean().optional().describe("기울임 여부"),
  underline: z.boolean().optional().describe("밑줄 여부"),
  output_path: z.string().optional()
    .describe("저장할 경로 (생략 시 원본 덮어쓰기)"),
}).strict();

export const CreateFileInputSchema = z.object({
  output_path: z.string().min(1).describe("생성할 .hwpx 파일의 절대 경로"),
  title: z.string().optional().describe("문서 제목"),
  content: z.string().optional().describe("초기 본문 텍스트"),
}).strict();

export type ReadTextInput = z.infer<typeof ReadTextInputSchema>;
export type EditTextInput = z.infer<typeof EditTextInputSchema>;
export type SetStyleInput = z.infer<typeof SetStyleInputSchema>;
export type CreateFileInput = z.infer<typeof CreateFileInputSchema>;
