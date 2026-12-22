import { Buffer } from "node:buffer";
import mammoth from "mammoth";
import { marked } from "marked";

export const MAX_IMPORT_SIZE = 1_000_000;

export type ImportFormat = "txt" | "md" | "docx";

export function getImportFormat(fileName: string): ImportFormat | null {
  const extension = fileName.toLowerCase().split(".").pop();
  return extension === "txt" || extension === "md" || extension === "docx"
    ? extension
    : null;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function textToHtml(text: string): string {
  return text
    .split(/\r?\n/)
    .map((line) => line ? `<p>${escapeHtml(line)}</p>` : "<p><br></p>")
    .join("");
}

export async function convertImportedFile(
  format: ImportFormat,
  data: ArrayBuffer,
): Promise<string> {
  const text = new TextDecoder().decode(data);
  let html: string;

  if (format === "txt") {
    html = textToHtml(text);
  } else if (format === "md") {
    html = await marked.parse(text, { gfm: true, breaks: true });
  } else {
    const result = await mammoth.convertToHtml({ buffer: Buffer.from(data) });
    html = result.value;
  }

  return html;
}
