import { describe, expect, test } from "bun:test";
import { extractFromHtml, filePathToRoute } from "../src/html-parser.js";

describe("extractFromHtml", () => {
  test("extracts title from <title> tag", () => {
    const html = `<html><head><title>My Page</title></head><body><main><p>Hi</p></main></body></html>`;
    const result = extractFromHtml(html, "main");
    expect(result.title).toBe("My Page");
  });

  test("extracts description from meta tag", () => {
    const html = `<html><head><meta name="description" content="A great page"></head><body><main><p>Hi</p></main></body></html>`;
    const result = extractFromHtml(html, "main");
    expect(result.description).toBe("A great page");
  });

  test("returns empty string when no title found", () => {
    const html = `<html><head></head><body><main><p>Hi</p></main></body></html>`;
    const result = extractFromHtml(html, "main");
    expect(result.title).toBe("");
  });

  test("returns empty string when no description found", () => {
    const html = `<html><head><title>T</title></head><body><main><p>Hi</p></main></body></html>`;
    const result = extractFromHtml(html, "main");
    expect(result.description).toBe("");
  });

  test("extracts content from <main>", () => {
    const html = `<html><body><main><h1>Hello</h1><p>World</p></main></body></html>`;
    const result = extractFromHtml(html, "main");
    expect(result.contentHtml).toContain("<h1>Hello</h1>");
    expect(result.contentHtml).toContain("<p>World</p>");
  });

  test("falls back to <article> when <main> not found", () => {
    const html = `<html><body><article><p>Article content</p></article></body></html>`;
    const result = extractFromHtml(html, "main, article");
    expect(result.contentHtml).toContain("Article content");
  });

  test("returns empty content when no matching selector", () => {
    const html = `<html><body><div><p>Orphan content</p></div></body></html>`;
    const result = extractFromHtml(html, "main, article");
    expect(result.contentHtml).toBe("");
  });

  test("strips nav elements from content", () => {
    const html = `<html><body><main><nav><a href="/">Home</a></nav><p>Content</p></main></body></html>`;
    const result = extractFromHtml(html, "main");
    expect(result.contentHtml).not.toContain("nav");
    expect(result.contentHtml).toContain("Content");
  });

  test("strips script and style elements", () => {
    const html = `<html><body><main><p>Visible</p><script>alert("x")</script><style>.a{color:red}</style></main></body></html>`;
    const result = extractFromHtml(html, "main");
    expect(result.contentHtml).not.toContain("script");
    expect(result.contentHtml).not.toContain("style");
    expect(result.contentHtml).toContain("Visible");
  });

  test("uses custom strip selectors", () => {
    const html = `<html><body><main><div class="ad-banner">Buy stuff!</div><p>Real content</p></main></body></html>`;
    const result = extractFromHtml(html, "main", [".ad-banner"]);
    expect(result.contentHtml).not.toContain("Buy stuff");
    expect(result.contentHtml).toContain("Real content");
  });

  test("handles malformed HTML gracefully", () => {
    const html = `<html><head><title>Broken</title></head><body><main><p>Unclosed paragraph</p><div>Mixed</div></main></body>`;
    const result = extractFromHtml(html, "main");
    expect(result.title).toBe("Broken");
    expect(result.contentHtml).toContain("Unclosed paragraph");
  });
});

describe("filePathToRoute", () => {
  test("converts index.html to /", () => {
    expect(filePathToRoute("index.html")).toBe("/");
  });

  test("converts blog/index.html to /blog/", () => {
    expect(filePathToRoute("blog/index.html")).toBe("/blog/");
  });

  test("converts about/index.html to /about/", () => {
    expect(filePathToRoute("about/index.html")).toBe("/about/");
  });

  test("converts nested/deep/index.html to /nested/deep/", () => {
    expect(filePathToRoute("nested/deep/index.html")).toBe("/nested/deep/");
  });

  test("handles backslashes (Windows paths)", () => {
    expect(filePathToRoute("blog\\index.html")).toBe("/blog/");
  });

  test("converts non-index html files", () => {
    expect(filePathToRoute("404.html")).toBe("/404/");
  });
});
