import type { ParsedPage } from "./types.js";

/**
 * Generate the content of llms.txt (index format).
 */
export function generateLlmsTxt(
  title: string,
  description: string,
  origin: string,
  pages: ParsedPage[],
): string {
  const lines: string[] = [];

  lines.push(`# ${title}`);
  lines.push("");
  lines.push(`> ${description}`);
  lines.push("");
  lines.push("## Pages");
  lines.push("");

  for (const page of pages) {
    const url = origin.replace(/\/$/, "") + page.path;
    const desc = page.description ? `: ${page.description}` : "";
    lines.push(`- [${page.title}](${url})${desc}`);
  }

  lines.push("");
  return lines.join("\n");
}

/**
 * Generate the content of llms-full.txt (full content format).
 */
export function generateLlmsFullTxt(
  title: string,
  description: string,
  origin: string,
  pages: ParsedPage[],
): string {
  const lines: string[] = [];

  lines.push(`# ${title}`);
  lines.push("");
  lines.push(`> ${description}`);

  for (const page of pages) {
    const url = origin.replace(/\/$/, "") + page.path;
    lines.push("");
    lines.push("---");
    lines.push("");
    lines.push(`## ${page.title}`);
    lines.push("");
    lines.push(`URL: ${url}`);
    lines.push("");
    lines.push(page.content);
  }

  lines.push("");
  return lines.join("\n");
}
