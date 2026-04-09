import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { existsSync } from "node:fs";
import { readFile, rm, cp } from "node:fs/promises";
import { join } from "node:path";
import { generate, resetDedup } from "../src/index.js";
import type { ParsedPage } from "../src/index.js";

const FIXTURES_DIR = join(import.meta.dir, "fixtures", "dist");
const TEMP_DIR = join(import.meta.dir, ".temp-dynamic");

describe("dynamicRoutes", () => {
  beforeEach(async () => {
    resetDedup();
    await cp(FIXTURES_DIR, TEMP_DIR, { recursive: true });
  });

  afterEach(async () => {
    if (existsSync(TEMP_DIR)) {
      await rm(TEMP_DIR, { recursive: true, force: true });
    }
  });

  test("dynamic pages appear in llms.txt", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      dynamicRoutes: async () => [
        {
          path: "/blog/dynamic-post/",
          title: "Dynamic Post",
          description: "A dynamically added post",
          content: "This is dynamic content.",
        },
        {
          path: "/products/widget/",
          title: "Widget",
          description: "Our best widget",
          content: "Widget details here.",
        },
        {
          path: "/pricing/",
          title: "Pricing",
          description: "Our pricing plans",
          content: "Free and paid plans.",
        },
      ],
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).toContain("[Dynamic Post](https://example.com/blog/dynamic-post/)");
    expect(content).toContain("[Widget](https://example.com/products/widget/)");
    expect(content).toContain("[Pricing](https://example.com/pricing/)");
  });

  test("static pages take priority over dynamic pages with same path", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      dynamicRoutes: async () => [
        {
          path: "/about/",
          title: "Dynamic About — Should Not Appear",
          description: "This should be ignored",
          content: "Dynamic content that should be ignored.",
        },
      ],
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).toContain("About Us — My Qwik Site");
    expect(content).not.toContain("Dynamic About");
  });

  test("dynamicRoutes failure does not break generation", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      dynamicRoutes: async () => {
        throw new Error("CMS API is down");
      },
    });

    // Should still generate with static pages
    expect(existsSync(join(TEMP_DIR, "llms.txt"))).toBe(true);
    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).toContain("About Us");
    expect(content).toContain("Blog");
  });

  test("dynamic pages respect include/exclude filters", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      exclude: ["/secret/**"],
      dynamicRoutes: async () => [
        {
          path: "/secret/hidden/",
          title: "Secret Page",
          description: "Should be excluded",
          content: "Hidden content.",
        },
        {
          path: "/public/visible/",
          title: "Public Page",
          description: "Should be included",
          content: "Visible content.",
        },
      ],
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).not.toContain("Secret Page");
    expect(content).toContain("Public Page");
  });

  test("dynamic pages appear in matching sections", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      sections: {
        "/blog/": { title: "Blog", description: "All articles" },
      },
      dynamicRoutes: async () => [
        {
          path: "/blog/cms-post/",
          title: "CMS Post",
          description: "From the CMS",
          content: "CMS content here.",
        },
      ],
    });

    const sectionContent = await readFile(join(TEMP_DIR, "blog", "llms.txt"), "utf-8");
    expect(sectionContent).toContain("[CMS Post](https://example.com/blog/cms-post/)");

    const globalContent = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(globalContent).toContain("[CMS Post](https://example.com/blog/cms-post/)");
  });

  test("dynamic pages appear in llms-full.txt with content", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      dynamicRoutes: async () => [
        {
          path: "/dynamic/",
          title: "Dynamic Page",
          description: "Dynamic desc",
          content: "Full dynamic markdown content here.",
        },
      ],
    });

    const content = await readFile(join(TEMP_DIR, "llms-full.txt"), "utf-8");
    expect(content).toContain("## Dynamic Page");
    expect(content).toContain("Full dynamic markdown content here.");
  });
});
