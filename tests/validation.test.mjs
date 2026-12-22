import assert from "node:assert/strict";
import test from "node:test";
import {
  getEmailDomain,
  isShareRole,
  normalizeEmail,
  validateContent,
  validateTitle,
} from "../lib/validation.ts";

test("email input is normalized and the workspace domain comes from its email", () => {
  assert.equal(normalizeEmail("  ANYA@AJAIA.DEMO "), "anya@ajaia.demo");
  assert.equal(normalizeEmail("not-an-email"), null);
  assert.equal(getEmailDomain("anya@paypal.com"), "paypal.com");
  assert.equal(getEmailDomain("parth@hcltech.com"), "hcltech.com");
});

test("document titles are trimmed and capped at 120 characters", () => {
  assert.equal(validateTitle("  Planning notes  "), "Planning notes");
  assert.equal(validateTitle("   "), null);
  assert.equal(validateTitle("x".repeat(121)), null);
});

test("rich text keeps supported formatting but removes scripts and attributes", () => {
  assert.equal(
    validateContent('<h2 onclick="alert(1)">Plan</h2><script>alert(1)</script><p><strong>Next</strong></p>'),
    "<h2>Plan</h2><p><strong>Next</strong></p>",
  );
  assert.equal(validateContent("x".repeat(200_001)), null);
});

test("tables survive sanitization while unsafe content and attributes are removed", () => {
  assert.equal(
    validateContent('<table onclick="bad()"><tbody><tr><td>Cell<script>bad()</script></td></tr></tbody></table>'),
    "<table><tbody><tr><td>Cell</td></tr></tbody></table>",
  );
});

test("safe font and color formatting survives sanitization while unsafe styles are removed", () => {
  assert.equal(
    validateContent('<p><span style="font-family: Georgia; font-size: 18px; color: #df6c52; background-color: #fff0a8">Styled</span><span style="background-image: url(javascript:bad); font-size: 999px">Unsafe</span></p>'),
    '<p><span style="font-family:Georgia;font-size:18px;color:#df6c52;background-color:#fff0a8">Styled</span><span>Unsafe</span></p>',
  );
});

test("sharing accepts only viewer and editor roles", () => {
  assert.equal(isShareRole("viewer"), true);
  assert.equal(isShareRole("editor"), true);
  assert.equal(isShareRole("owner"), false);
});
