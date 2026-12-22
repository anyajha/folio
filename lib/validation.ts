import sanitizeHtml from "sanitize-html";

export type ShareRole = "viewer" | "editor";

export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const email = value.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

export function getEmailDomain(email: string): string {
  return email.slice(email.lastIndexOf("@") + 1);
}

export function validateTitle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const title = value.trim();
  return title.length > 0 && title.length <= 120 ? title : null;
}

export function validateContent(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 200_000) return null;
  return sanitizeHtml(value, {
    allowedTags: [
      "p",
      "br",
      "span",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "ul",
      "ol",
      "li",
      "h1",
      "h2",
      "h3",
      "blockquote",
      "code",
      "table",
      "thead",
      "tbody",
      "tfoot",
      "tr",
      "th",
      "td",
      "caption",
    ],
    allowedAttributes: {
      span: ["style"],
    },
    allowedStyles: {
      span: {
        "font-family": [/^(?:Georgia|Arial|Verdana|Tahoma|"Courier New"|serif|sans-serif|monospace)$/i],
        "font-size": [/^(?:12|14|16|18|24|32)px$/],
        color: [/^#[\da-f]{6}$/i],
        "background-color": [/^#[\da-f]{6}$/i],
      },
    },
    disallowedTagsMode: "discard",
  });
}

export function isShareRole(value: unknown): value is ShareRole {
  return value === "viewer" || value === "editor";
}
