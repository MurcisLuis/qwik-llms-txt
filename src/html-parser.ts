import { parse } from "node-html-parser";

export interface ExtractedHtml {
  title: string;
  description: string;
  contentHtml: string;
}

const DEFAULT_STRIP_SELECTORS = [
  "nav",
  "footer",
  "script",
  "style",
  "noscript",
  "svg",
  ".sr-only",
  "[aria-hidden='true']",
];

/**
 * Parse an HTML string and extract title, description, and main content HTML.
 */
export function extractFromHtml(
  html: string,
  contentSelector: string,
  stripSelectors?: string[],
): ExtractedHtml {
  const root = parse(html, {
    comment: false,
    blockTextElements: {
      script: false,
      noscript: false,
      style: false,
    },
  });

  const titleEl = root.querySelector("title");
  const title = titleEl ? titleEl.textContent.trim() : "";

  const metaDesc = root.querySelector('meta[name="description"]');
  const description = metaDesc ? (metaDesc.getAttribute("content") ?? "") : "";

  const selectors = stripSelectors ?? DEFAULT_STRIP_SELECTORS;

  // Try each selector in contentSelector (comma-separated)
  let contentEl = null;
  const selectorParts = contentSelector.split(",").map((s) => s.trim());
  for (const sel of selectorParts) {
    contentEl = root.querySelector(sel);
    if (contentEl) break;
  }

  if (!contentEl) {
    return { title, description, contentHtml: "" };
  }

  // Strip unwanted elements from a clone
  for (const sel of selectors) {
    const elements = contentEl.querySelectorAll(sel);
    for (const el of elements) {
      el.remove();
    }
  }

  const contentHtml = contentEl.innerHTML.trim();
  return { title, description, contentHtml };
}

/**
 * Derive a route path from a file path relative to the output directory.
 * e.g. "blog/index.html" → "/blog/"
 *      "index.html" → "/"
 *      "about/index.html" → "/about/"
 */
export function filePathToRoute(relativePath: string): string {
  // Normalize separators
  const normalized = relativePath.replace(/\\/g, "/");

  // Remove index.html suffix
  const withoutIndex = normalized.replace(/\/?index\.html$/, "");

  if (withoutIndex === "" || withoutIndex === ".") {
    return "/";
  }

  // Ensure leading and trailing slashes
  const route = "/" + withoutIndex.replace(/^\//, "").replace(/\.html$/, "");
  return route.endsWith("/") ? route : route + "/";
}
