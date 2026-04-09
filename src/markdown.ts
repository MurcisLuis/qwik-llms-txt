import TurndownService from "turndown";

let turndownInstance: TurndownService | null = null;

function getTurndown(): TurndownService {
  if (!turndownInstance) {
    turndownInstance = new TurndownService({
      headingStyle: "atx",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
      emDelimiter: "*",
      strongDelimiter: "**",
    });

    // Remove images to keep text-only
    turndownInstance.addRule("removeImages", {
      filter: "img",
      replacement: () => "",
    });

    // Remove iframes
    turndownInstance.addRule("removeIframes", {
      filter: "iframe",
      replacement: () => "",
    });

    // Remove buttons (usually interactive, not content)
    turndownInstance.addRule("removeButtons", {
      filter: "button",
      replacement: () => "",
    });

    // Remove form elements
    turndownInstance.addRule("removeForms", {
      filter: ["form", "input", "select", "textarea"],
      replacement: () => "",
    });
  }
  return turndownInstance;
}

/**
 * Convert an HTML string to clean Markdown.
 * Strips residual tags, collapses whitespace, and ensures clean output.
 */
export function htmlToMarkdown(html: string): string {
  if (!html.trim()) {
    return "";
  }

  const turndown = getTurndown();
  let markdown = turndown.turndown(html);

  // Clean up excessive blank lines (3+ → 2)
  markdown = markdown.replace(/\n{3,}/g, "\n\n");

  // Remove leading/trailing whitespace
  markdown = markdown.trim();

  return markdown;
}
