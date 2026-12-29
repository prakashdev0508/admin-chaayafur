import { htmlToPlainText } from "@/lib/product-description";

const HTML_TAG_PATTERN = /<\/?[a-z][\s\S]*>/i;

export function hasHtmlTags(value: string): boolean {
  return HTML_TAG_PATTERN.test(value);
}

export function richTextPlainText(value: string): string {
  return htmlToPlainText(value).replace(/\u00a0/g, " ").trim();
}

export function isRichTextEmpty(value: string): boolean {
  return richTextPlainText(value).length === 0;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Load stored descriptions into the editor, wrapping legacy plain text. */
export function toEditorHtml(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (hasHtmlTags(trimmed)) return trimmed;
  return trimmed
    .split(/\n{2,}/)
    .map((block) => `<p>${escapeHtml(block).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export function normalizeRichText(value: string): string {
  if (isRichTextEmpty(value)) return "";
  return value.trim();
}
