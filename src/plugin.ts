import { readdir, readFile, writeFile, mkdir } from "node:fs/promises";
import { join, relative } from "node:path";
import type { Plugin } from "vite";
import type { QwikLlmsTxtOptions, ResolvedOptions, ParsedPage } from "./types.js";
import { extractFromHtml, filePathToRoute } from "./html-parser.js";
import { htmlToMarkdown } from "./markdown.js";
import { generateLlmsTxt, generateLlmsFullTxt } from "./generator.js";

/** Deduplication flag — prevents multiple executions per build */
let hasRun = false;
let lastOptionsJson = "";

export function resolveOptions(options: QwikLlmsTxtOptions): ResolvedOptions {
  return {
    origin: options.origin,
    title: options.title,
    description: options.description,
    outDir: options.outDir ?? "dist",
    exclude: options.exclude ?? [],
    include: options.include ?? ["/**"],
    wellKnown: options.wellKnown ?? false,
    contentSelector: options.contentSelector ?? "main, article",
    stripSelectors: options.stripSelectors ?? [
      "nav",
      "footer",
      "script",
      "style",
      "noscript",
      "svg",
      ".sr-only",
      "[aria-hidden='true']",
    ],
    verbose: options.verbose ?? false,
    sections: options.sections ?? {},
    dynamicRoutes: options.dynamicRoutes,
  };
}

/**
 * Recursively find all .html files in a directory.
 */
async function findHtmlFiles(dir: string): Promise<string[]> {
  const results: string[] = [];
  const entries = await readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await findHtmlFiles(fullPath);
      results.push(...nested);
    } else if (entry.name.endsWith(".html")) {
      results.push(fullPath);
    }
  }

  return results;
}

/**
 * Check if a route matches a glob-like pattern.
 * Supports: ** (any path), * (single segment), exact match.
 */
function matchPattern(route: string, pattern: string): boolean {
  if (pattern === "/**") return true;
  if (pattern === route) return true;

  const regexStr = pattern
    .replace(/\*\*/g, "<<GLOBSTAR>>")
    .replace(/\*/g, "[^/]*")
    .replace(/<<GLOBSTAR>>/g, ".*");

  const regex = new RegExp(`^${regexStr}$`);
  return regex.test(route);
}

function shouldInclude(
  route: string,
  include: string[],
  exclude: string[],
): boolean {
  for (const pattern of exclude) {
    if (matchPattern(route, pattern)) return false;
  }

  for (const pattern of include) {
    if (matchPattern(route, pattern)) return true;
  }

  return false;
}

function log(opts: ResolvedOptions, message: string): void {
  if (opts.verbose) {
    console.log(`[qwik-llms-txt] ${message}`);
  }
}

/**
 * Serialize options to a stable string for dedup comparison.
 * Excludes functions since they can't be meaningfully compared.
 */
function optionsFingerprint(options: QwikLlmsTxtOptions): string {
  const { dynamicRoutes: _, ...rest } = options;
  return JSON.stringify(rest);
}

/**
 * Reset deduplication state. Exported for testing only.
 */
export function resetDedup(): void {
  hasRun = false;
  lastOptionsJson = "";
}

/**
 * Core generation logic — scans HTML files and produces llms.txt + llms-full.txt.
 * Exported for programmatic/CLI usage (e.g. as a post-build step).
 */
export async function generate(options: QwikLlmsTxtOptions): Promise<void> {
  // Deduplication: skip if already run with same options
  const fingerprint = optionsFingerprint(options);
  if (hasRun && fingerprint === lastOptionsJson) {
    return;
  }
  hasRun = true;
  lastOptionsJson = fingerprint;

  const opts = resolveOptions(options);

  log(opts, "Scanning for HTML files...");

  const htmlFiles = await findHtmlFiles(opts.outDir);

  if (htmlFiles.length === 0 && !opts.dynamicRoutes) {
    log(opts, "No HTML files found, skipping generation.");
    return;
  }

  log(opts, `Found ${htmlFiles.length} HTML files.`);

  let siteTitle = opts.title ?? "";
  let siteDescription = opts.description ?? "";

  if (!siteTitle || !siteDescription) {
    const indexPath = join(opts.outDir, "index.html");
    const indexFile = htmlFiles.find(
      (f) => f.replace(/\\/g, "/") === indexPath.replace(/\\/g, "/"),
    );
    if (indexFile) {
      const indexHtml = await readFile(indexFile, "utf-8");
      const extracted = extractFromHtml(indexHtml, opts.contentSelector, opts.stripSelectors);
      if (!siteTitle) siteTitle = extracted.title || "Untitled Site";
      if (!siteDescription) siteDescription = extracted.description || "";
    } else {
      if (!siteTitle) siteTitle = "Untitled Site";
    }
  }

  // Parse static pages from HTML files
  const staticPaths = new Set<string>();
  const pages: ParsedPage[] = [];

  for (const filePath of htmlFiles) {
    const relativePath = relative(opts.outDir, filePath);
    const route = filePathToRoute(relativePath);

    if (!shouldInclude(route, opts.include, opts.exclude)) {
      log(opts, `Excluded: ${route}`);
      continue;
    }

    const html = await readFile(filePath, "utf-8");
    const extracted = extractFromHtml(html, opts.contentSelector, opts.stripSelectors);

    if (!extracted.title) {
      log(opts, `Skipping ${route}: no title found.`);
      continue;
    }

    const content = htmlToMarkdown(extracted.contentHtml);

    pages.push({
      path: route,
      title: extracted.title,
      description: extracted.description,
      content,
    });
    staticPaths.add(route);

    log(opts, `Parsed: ${route} — "${extracted.title}"`);
  }

  // Merge dynamic routes (static pages take priority)
  if (opts.dynamicRoutes) {
    try {
      const dynamicPages = await opts.dynamicRoutes();
      for (const page of dynamicPages) {
        if (staticPaths.has(page.path)) {
          log(opts, `Dynamic route skipped (static exists): ${page.path}`);
          continue;
        }
        if (!shouldInclude(page.path, opts.include, opts.exclude)) {
          log(opts, `Dynamic route excluded: ${page.path}`);
          continue;
        }
        pages.push(page);
        log(opts, `Dynamic route added: ${page.path} — "${page.title}"`);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn(`[qwik-llms-txt] dynamicRoutes failed, continuing with static pages only: ${message}`);
    }
  }

  if (pages.length === 0) {
    log(opts, "No pages found, skipping generation.");
    return;
  }

  pages.sort((a, b) => a.path.localeCompare(b.path));

  log(opts, `Generating llms.txt with ${pages.length} pages...`);

  // Generate global llms.txt and llms-full.txt
  const llmsTxt = generateLlmsTxt(siteTitle, siteDescription, opts.origin, pages);
  const llmsFullTxt = generateLlmsFullTxt(siteTitle, siteDescription, opts.origin, pages);

  await writeFile(join(opts.outDir, "llms.txt"), llmsTxt, "utf-8");
  await writeFile(join(opts.outDir, "llms-full.txt"), llmsFullTxt, "utf-8");

  log(opts, "Generated llms.txt and llms-full.txt");

  if (opts.wellKnown) {
    const wellKnownDir = join(opts.outDir, ".well-known");
    await mkdir(wellKnownDir, { recursive: true });
    await writeFile(join(wellKnownDir, "llms.txt"), llmsTxt, "utf-8");
    log(opts, "Generated .well-known/llms.txt");
  }

  // Generate per-section files
  for (const [prefix, sectionConfig] of Object.entries(opts.sections)) {
    const sectionPages = pages.filter((p) => p.path.startsWith(prefix));

    if (sectionPages.length === 0) {
      log(opts, `Section ${prefix}: no pages found, skipping.`);
      continue;
    }

    const sectionTitle = sectionConfig.title;
    const sectionDescription =
      sectionConfig.description ?? sectionPages[0].description ?? "";
    const generateFull = sectionConfig.fullTxt !== false;

    // Derive output directory from prefix: "/blog/" → "blog"
    const sectionDir = prefix.replace(/^\//, "").replace(/\/$/, "");
    const sectionOutDir = join(opts.outDir, sectionDir);
    await mkdir(sectionOutDir, { recursive: true });

    const sectionLlmsTxt = generateLlmsTxt(
      sectionTitle,
      sectionDescription,
      opts.origin,
      sectionPages,
    );
    await writeFile(join(sectionOutDir, "llms.txt"), sectionLlmsTxt, "utf-8");
    log(opts, `Generated ${sectionDir}/llms.txt (${sectionPages.length} pages)`);

    if (generateFull) {
      const sectionLlmsFullTxt = generateLlmsFullTxt(
        sectionTitle,
        sectionDescription,
        opts.origin,
        sectionPages,
      );
      await writeFile(join(sectionOutDir, "llms-full.txt"), sectionLlmsFullTxt, "utf-8");
      log(opts, `Generated ${sectionDir}/llms-full.txt`);
    }
  }

  log(opts, "Done.");
}

/**
 * Vite plugin that generates llms.txt after Qwik City SSG completes.
 *
 * Uses process.on('beforeExit') because Qwik's SSG runs AFTER Vite's
 * closeBundle hook. The build lifecycle is:
 *
 *   1. Vite bundle (client) → closeBundle fires
 *   2. Vite bundle (server) → closeBundle fires
 *   3. Qwik SSG generates pages into dist/
 *   4. Process exits → beforeExit fires ← plugin runs HERE
 *
 * This ensures all SSG-generated HTML files exist when we scan dist/.
 */
export function createPlugin(options: QwikLlmsTxtOptions): Plugin {
  let registered = false;

  return {
    name: "qwik-llms-txt",
    apply: "build",

    closeBundle() {
      if (registered) return;
      registered = true;

      const opts = resolveOptions(options);
      log(opts, "Registered beforeExit hook (waiting for SSG to complete).");

      process.on("beforeExit", () => {
        generate(options).catch((err: unknown) => {
          console.error("[qwik-llms-txt] Error generating llms.txt:", err);
        });
      });
    },
  };
}
