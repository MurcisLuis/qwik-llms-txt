import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { existsSync } from "node:fs";
import { readFile, rm, cp, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { generate, qwikLlmsTxt, resetDedup } from "../src/index.js";
import type { QwikLlmsTxtOptions } from "../src/index.js";

const FIXTURES_DIR = join(import.meta.dir, "fixtures", "dist");
const TEMP_DIR = join(import.meta.dir, ".temp-dist");

describe("generate()", () => {
  beforeEach(async () => {
    resetDedup();
    await cp(FIXTURES_DIR, TEMP_DIR, { recursive: true });
  });

  afterEach(async () => {
    if (existsSync(TEMP_DIR)) {
      await rm(TEMP_DIR, { recursive: true, force: true });
    }
  });

  test("generates llms.txt and llms-full.txt", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    expect(existsSync(join(TEMP_DIR, "llms.txt"))).toBe(true);
    expect(existsSync(join(TEMP_DIR, "llms-full.txt"))).toBe(true);
  });

  test("llms.txt contains site title from index.html", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).toContain("# My Qwik Site");
  });

  test("llms.txt contains page entries", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).toContain("[Blog — My Qwik Site](https://example.com/blog/)");
    expect(content).toContain("[About Us — My Qwik Site](https://example.com/about/)");
  });

  test("llms-full.txt contains page content in markdown", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const content = await readFile(join(TEMP_DIR, "llms-full.txt"), "utf-8");
    expect(content).toContain("Getting Started with Qwik");
    expect(content).toContain("passionate developers");
  });

  test("excludes pages matching exclude patterns", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      exclude: ["/blog/**"],
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).not.toContain("/blog/");
    expect(content).toContain("/about/");
  });

  test("uses custom title and description", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      title: "Custom Title",
      description: "Custom description",
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).toContain("# Custom Title");
    expect(content).toContain("> Custom description");
  });

  test("generates .well-known/llms.txt when wellKnown is true", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      wellKnown: true,
    });

    const wellKnownPath = join(TEMP_DIR, ".well-known", "llms.txt");
    expect(existsSync(wellKnownPath)).toBe(true);

    const regular = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    const wellKnown = await readFile(wellKnownPath, "utf-8");
    expect(regular).toBe(wellKnown);
  });

  test("does not generate .well-known/llms.txt by default", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    expect(existsSync(join(TEMP_DIR, ".well-known", "llms.txt"))).toBe(false);
  });

  test("strips nav, footer, script from content", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const content = await readFile(join(TEMP_DIR, "llms-full.txt"), "utf-8");
    expect(content).not.toContain("Footer content");
    expect(content).not.toContain("console.log");
    expect(content).not.toContain("[Home](/)");
  });

  test("handles empty output directory gracefully", async () => {
    const emptyDir = join(TEMP_DIR, "empty");
    await mkdir(emptyDir, { recursive: true });

    await generate({
      origin: "https://example.com",
      outDir: emptyDir,
      verbose: true,
    });

    expect(existsSync(join(emptyDir, "llms.txt"))).toBe(false);
  });

  test("pages are sorted alphabetically by path", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    const lines = content.split("\n").filter((l) => l.startsWith("- ["));
    const paths = lines.map((l) => {
      const match = l.match(/\(https:\/\/example\.com([^)]+)\)/);
      return match ? match[1] : "";
    });

    const sorted = [...paths].sort();
    expect(paths).toEqual(sorted);
  });
});

describe("qwikLlmsTxt plugin", () => {
  test("returns a Vite plugin with correct name", () => {
    const plugin = qwikLlmsTxt({ origin: "https://example.com" });
    expect(plugin.name).toBe("qwik-llms-txt");
  });

  test("plugin applies only to build", () => {
    const plugin = qwikLlmsTxt({ origin: "https://example.com" });
    expect(plugin.apply).toBe("build");
  });

  test("closeBundle registers beforeExit hook without throwing", () => {
    const plugin = qwikLlmsTxt({ origin: "https://example.com" });
    expect(typeof plugin.closeBundle).toBe("function");
    // Should not throw — it only registers the hook, doesn't execute generate()
    (plugin.closeBundle as () => void).call(plugin);
  });

  test("closeBundle registers only once (idempotent)", () => {
    const plugin = qwikLlmsTxt({ origin: "https://example.com" });
    const closeBundleFn = plugin.closeBundle as () => void;

    const listenersBefore = process.listenerCount("beforeExit");
    closeBundleFn.call(plugin);
    const listenersAfterFirst = process.listenerCount("beforeExit");
    closeBundleFn.call(plugin);
    const listenersAfterSecond = process.listenerCount("beforeExit");

    // Only one new listener should be added, not two
    expect(listenersAfterFirst - listenersBefore).toBe(1);
    expect(listenersAfterSecond - listenersAfterFirst).toBe(0);
  });
});
