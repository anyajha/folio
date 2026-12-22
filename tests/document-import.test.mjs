import assert from "node:assert/strict";
import test from "node:test";
import {
  convertImportedFile,
  getImportFormat,
  MAX_IMPORT_SIZE,
} from "../lib/document-import.ts";
import { validateContent } from "../lib/validation.ts";

function arrayBuffer(value) {
  return new TextEncoder().encode(value).buffer;
}

test("import format is selected from the supported file extensions", () => {
  assert.equal(getImportFormat("notes.TXT"), "txt");
  assert.equal(getImportFormat("brief.md"), "md");
  assert.equal(getImportFormat("report.docx"), "docx");
  assert.equal(getImportFormat("image.png"), null);
  assert.equal(MAX_IMPORT_SIZE, 1_000_000);
});

test("Markdown import preserves common formatting and sanitizes raw HTML", async () => {
  const converted = await convertImportedFile(
    "md",
    arrayBuffer("# Launch plan\n\nA **focused** plan.\n\n- Draft\n- Review\n\n<script>alert(1)</script>"),
  );
  const content = validateContent(converted);

  assert.notEqual(content, null);
  assert.match(content, /<h1>Launch plan<\/h1>/);
  assert.match(content, /<strong>focused<\/strong>/);
  assert.match(content, /<ul>\s*<li>Draft<\/li>\s*<li>Review<\/li>\s*<\/ul>/);
  assert.doesNotMatch(content, /<script|alert\(1\)/);
});

test("plain text import escapes HTML instead of interpreting it", async () => {
  const converted = await convertImportedFile("txt", arrayBuffer("<script>alert(1)</script>"));
  const content = validateContent(converted);

  assert.equal(content, "<p>&lt;script&gt;alert(1)&lt;/script&gt;</p>");
});

test("invalid Word files are rejected by the DOCX converter", async () => {
  await assert.rejects(() => convertImportedFile("docx", arrayBuffer("not a Word document")));
});
