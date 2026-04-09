import { describe, expect, test } from "bun:test";
import { generateLlmsTxt, generateLlmsFullTxt } from "../src/generator.js";
import type { ParsedPage } from "../src/types.js";

const pages: ParsedPage[] = [
  {
    path: "/",
    title: "Home",
    description: "Welcome to our site",
    content: "# Welcome\n\nThis is the homepage.",
  },
  {
    path: "/blog/",
    title: "Blog",
    description: "Latest articles",
    content: "# Blog\n\nHere are our articles.",
  },
  {
    path: "/about/",
    title: "About",
    description: "",
    content: "# About\n\nWe are a team.",
  },
];

describe("generateLlmsTxt", () => {
  test("generates correct index format", () => {
    const result = generateLlmsTxt(
      "My Site",
      "A great website",
      "https://example.com",
      pages,
    );

    expect(result).toContain("# My Site");
    expect(result).toContain("> A great website");
    expect(result).toContain("## Pages");
    expect(result).toContain("- [Home](https://example.com/): Welcome to our site");
    expect(result).toContain("- [Blog](https://example.com/blog/): Latest articles");
    expect(result).toContain("- [About](https://example.com/about/)");
  });

  test("omits description colon when page has no description", () => {
    const result = generateLlmsTxt(
      "My Site",
      "Desc",
      "https://example.com",
      pages,
    );

    const aboutLine = result.split("\n").find((l) => l.includes("[About]"));
    expect(aboutLine).toBe("- [About](https://example.com/about/)");
  });

  test("handles trailing slash in origin", () => {
    const result = generateLlmsTxt(
      "My Site",
      "Desc",
      "https://example.com/",
      pages,
    );

    expect(result).toContain("https://example.com/blog/");
    expect(result).not.toContain("https://example.com//");
  });

  test("generates empty pages section when no pages", () => {
    const result = generateLlmsTxt("Empty", "Nothing here", "https://example.com", []);
    expect(result).toContain("## Pages");
    expect(result.split("\n").filter((l) => l.startsWith("- [")).length).toBe(0);
  });
});

describe("generateLlmsFullTxt", () => {
  test("generates correct full format", () => {
    const result = generateLlmsFullTxt(
      "My Site",
      "A great website",
      "https://example.com",
      pages,
    );

    expect(result).toContain("# My Site");
    expect(result).toContain("> A great website");
    expect(result).toContain("---");
    expect(result).toContain("## Home");
    expect(result).toContain("URL: https://example.com/");
    expect(result).toContain("This is the homepage.");
    expect(result).toContain("## Blog");
    expect(result).toContain("URL: https://example.com/blog/");
    expect(result).toContain("Here are our articles.");
  });

  test("includes full content for each page", () => {
    const result = generateLlmsFullTxt(
      "My Site",
      "Desc",
      "https://example.com",
      pages,
    );

    // Count separator lines
    const separators = result.split("\n").filter((l) => l === "---");
    expect(separators.length).toBe(pages.length);
  });
});
