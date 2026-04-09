import { describe, expect, test, beforeEach, afterEach } from "bun:test";
import { existsSync } from "node:fs";
import { readFile, rm, cp, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { generate, resetDedup } from "../src/index.js";

const FIXTURES_DIR = join(import.meta.dir, "fixtures", "dist");
const TEMP_DIR = join(import.meta.dir, ".temp-dedup");

describe("deduplication", () => {
  beforeEach(async () => {
    resetDedup();
    await cp(FIXTURES_DIR, TEMP_DIR, { recursive: true });
  });

  afterEach(async () => {
    if (existsSync(TEMP_DIR)) {
      await rm(TEMP_DIR, { recursive: true, force: true });
    }
  });

  test("calling generate twice with same options only produces output once", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const firstContent = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");

    // Modify the file to detect if it gets overwritten
    await writeFile(join(TEMP_DIR, "llms.txt"), "MODIFIED", "utf-8");

    // Second call should be a no-op
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const secondContent = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(secondContent).toBe("MODIFIED");
  });

  test("generate runs again if options change", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const firstContent = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(firstContent).toContain("# My Qwik Site");

    // Different options should trigger a new run
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
      title: "Changed Title",
    });

    const secondContent = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(secondContent).toContain("# Changed Title");
  });

  test("resetDedup allows re-execution", async () => {
    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    await writeFile(join(TEMP_DIR, "llms.txt"), "MODIFIED", "utf-8");

    resetDedup();

    await generate({
      origin: "https://example.com",
      outDir: TEMP_DIR,
    });

    const content = await readFile(join(TEMP_DIR, "llms.txt"), "utf-8");
    expect(content).not.toBe("MODIFIED");
    expect(content).toContain("# My Qwik Site");
  });
});
