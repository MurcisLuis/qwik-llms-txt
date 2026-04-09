import { describe, expect, test } from "bun:test";
import { htmlToMarkdown } from "../src/markdown.js";

describe("htmlToMarkdown", () => {
  test("converts headings", () => {
    const md = htmlToMarkdown("<h1>Title</h1><h2>Subtitle</h2>");
    expect(md).toContain("# Title");
    expect(md).toContain("## Subtitle");
  });

  test("converts paragraphs", () => {
    const md = htmlToMarkdown("<p>Hello world</p>");
    expect(md).toContain("Hello world");
  });

  test("converts bold and italic", () => {
    const md = htmlToMarkdown("<p><strong>Bold</strong> and <em>italic</em></p>");
    expect(md).toContain("**Bold**");
    expect(md).toContain("*italic*");
  });

  test("converts links", () => {
    const md = htmlToMarkdown('<p><a href="https://example.com">Click here</a></p>');
    expect(md).toContain("[Click here](https://example.com)");
  });

  test("converts unordered lists", () => {
    const md = htmlToMarkdown("<ul><li>One</li><li>Two</li></ul>");
    expect(md).toMatch(/-\s+One/);
    expect(md).toMatch(/-\s+Two/);
  });

  test("converts ordered lists", () => {
    const md = htmlToMarkdown("<ol><li>First</li><li>Second</li></ol>");
    expect(md).toMatch(/1\.\s+First/);
    expect(md).toMatch(/2\.\s+Second/);
  });

  test("converts code blocks", () => {
    const md = htmlToMarkdown("<pre><code>const x = 1;</code></pre>");
    expect(md).toContain("```");
    expect(md).toContain("const x = 1;");
  });

  test("converts inline code", () => {
    const md = htmlToMarkdown("<p>Use <code>npm install</code> to install</p>");
    expect(md).toContain("`npm install`");
  });

  test("removes images", () => {
    const md = htmlToMarkdown('<p>Text <img src="photo.jpg" alt="Photo"> more text</p>');
    expect(md).not.toContain("img");
    expect(md).not.toContain("photo.jpg");
    expect(md).toContain("Text");
    expect(md).toContain("more text");
  });

  test("removes iframes", () => {
    const md = htmlToMarkdown('<p>Before</p><iframe src="https://example.com"></iframe><p>After</p>');
    expect(md).not.toContain("iframe");
    expect(md).toContain("Before");
    expect(md).toContain("After");
  });

  test("returns empty string for empty input", () => {
    expect(htmlToMarkdown("")).toBe("");
    expect(htmlToMarkdown("   ")).toBe("");
  });

  test("collapses excessive blank lines", () => {
    const md = htmlToMarkdown("<p>A</p><br><br><br><br><p>B</p>");
    const blankLines = md.split("\n\n\n");
    expect(blankLines.length).toBe(1); // No triple+ blank lines
  });
});
