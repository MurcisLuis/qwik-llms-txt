import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { existsSync } from "node:fs";
import { readFile, rm, cp } from "node:fs/promises";
import { join } from "node:path";
import { generate, resetDedup } from "../src/index.js";

const FIXTURES_DIR = join(import.meta.dir, "fixtures", "dist");
const TEMP_DIR = join(import.meta.dir, ".temp-sections");

describe("sections", () => {
  beforeEach(async () => {
    resetDedup();
    await cp(FIXTURES_DIR, TEMP_DIR, { recursive: true });
  });

  afterEach(async () => {
    if (existsSync(TEMP_DIR)) {
      await rm(TEMP_DIR, { recursive: true, force: true });
    }
  });

  test("generates llms.txt per section", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      sections: {
        "/blog/": { title: "Blog", description: "Blog articles" },
        "/docs/": { title: "Docs", description: "Documentation" },
      },
    });

    expect(existsSync(join(TEMP_DIR, "blog", "llms.txt"))).toBe(true);
    expect(existsSync(join(TEMP_DIR, "blog", "llms-full.txt"))).toBe(true);
    expect(existsSync(join(TEMP_DIR, "docs", "llms.txt"))).toBe(true);
    expect(existsSync(join(TEMP_DIR, "docs", "llms-full.txt"))).toBe(true);
  });

  test("section llms.txt only contains pages with matching prefix", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      sections: {
        "/blog/": { title: "Blog", description: "Blog articles" },
      },
    });

    const content = await readFile(join(TEMP_DIR, "blog", "llms.txt"), "utf-8");
    expect(content).toContain("# Blog");
    expect(content).toContain("> Blog articles");
    expect(content).toContain("/blog/");
    // Should NOT contain non-blog pages
    expect(content).not.toContain("/about/");
    expect(content).not.toContain("/docs/");
  });

  test("empty section (no matching pages) does not generate files", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      sections: {
        "/nonexistent/": { title: "Nothing", description: "Empty" },
      },
    });

    expect(existsSync(join(TEMP_DIR, "nonexistent", "llms.txt"))).toBe(false);
  });

  test("fullTxt: false skips llms-full.txt for that section", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      sections: {
        "/docs/": { title: "Docs", description: "Documentation", fullTxt: false },
      },
    });

    expect(existsSync(join(TEMP_DIR, "docs", "llms.txt"))).toBe(true);
    expect(existsSync(join(TEMP_DIR, "docs", "llms-full.txt"))).toBe(false);
  });

  test("global llms.txt still includes ALL pages when sections are defined", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      sections: {
        "/blog/": { title: "Blog", description: "Blog articles" },
      },
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).toContain("/blog/");
    expect(content).toContain("/about/");
    expect(content).toContain("/docs/");
  });

  test("section uses first page description when not provided", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      sections: {
        "/blog/": { title: "Blog" },
      },
    });

    const content = await readFile(join(TEMP_DIR, "blog", "llms.txt"), "utf-8");
    // Should use the description from the first blog page (sorted alphabetically)
    expect(content).toContain(">");
  });

  test("section llms-full.txt contains page content", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      sections: {
        "/blog/": { title: "Blog", description: "Articles" },
      },
    });

    const content = await readFile(join(TEMP_DIR, "blog", "llms-full.txt"), "utf-8");
    expect(content).toContain("Getting Started with Qwik");
    expect(content).toContain("Resumability");
  });
});
