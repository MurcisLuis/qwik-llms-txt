"use strict";
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var index_exports = {};
__export(index_exports, {
  extractFromHtml: () => extractFromHtml,
  filePathToRoute: () => filePathToRoute,
  generateLlmsFullTxt: () => generateLlmsFullTxt,
  generateLlmsTxt: () => generateLlmsTxt,
  htmlToMarkdown: () => htmlToMarkdown,
  qwikLlmsTxt: () => createPlugin
});
module.exports = __toCommonJS(index_exports);

// src/plugin.ts
var import_promises = require("fs/promises");
var import_node_path = require("path");

// src/html-parser.ts
var import_node_html_parser = require("node-html-parser");
var DEFAULT_STRIP_SELECTORS = [
  "nav",
  "footer",
  "script",
  "style",
  "noscript",
  "svg",
  ".sr-only",
  "[aria-hidden='true']"
];
function extractFromHtml(html, contentSelector, stripSelectors) {
  const root = (0, import_node_html_parser.parse)(html, {
    comment: false,
    blockTextElements: {
      script: false,
      noscript: false,
      style: false
    }
  });
  const titleEl = root.querySelector("title");
  const title = titleEl ? titleEl.textContent.trim() : "";
  const metaDesc = root.querySelector('meta[name="description"]');
  const description = metaDesc ? metaDesc.getAttribute("content") ?? "" : "";
  const selectors = stripSelectors ?? DEFAULT_STRIP_SELECTORS;
  let contentEl = null;
  const selectorParts = contentSelector.split(",").map((s) => s.trim());
  for (const sel of selectorParts) {
    contentEl = root.querySelector(sel);
    if (contentEl) break;
  }
  if (!contentEl) {
    return { title, description, contentHtml: "" };
  }
  for (const sel of selectors) {
    const elements = contentEl.querySelectorAll(sel);
    for (const el of elements) {
      el.remove();
    }
  }
  const contentHtml = contentEl.innerHTML.trim();
  return { title, description, contentHtml };
}
function filePathToRoute(relativePath) {
  const normalized = relativePath.replace(/\\/g, "/");
  const withoutIndex = normalized.replace(/\/?index\.html$/, "");
  if (withoutIndex === "" || withoutIndex === ".") {
    return "/";
  }
  const route = "/" + withoutIndex.replace(/^\//, "").replace(/\.html$/, "");
  return route.endsWith("/") ? route : route + "/";
}

// src/markdown.ts
var import_turndown = __toESM(require("turndown"), 1);
var turndownInstance = null;
function getTurndown() {
  if (!turndownInstance) {
    turndownInstance = new import_turndown.default({
      headingStyle: "atx",
      bulletListMarker: "-",
      codeBlockStyle: "fenced",
      emDelimiter: "*",
      strongDelimiter: "**"
    });
    turndownInstance.addRule("removeImages", {
      filter: "img",
      replacement: () => ""
    });
    turndownInstance.addRule("removeIframes", {
      filter: "iframe",
      replacement: () => ""
    });
    turndownInstance.addRule("removeButtons", {
      filter: "button",
      replacement: () => ""
    });
    turndownInstance.addRule("removeForms", {
      filter: ["form", "input", "select", "textarea"],
      replacement: () => ""
    });
  }
  return turndownInstance;
}
function htmlToMarkdown(html) {
  if (!html.trim()) {
    return "";
  }
  const turndown = getTurndown();
  let markdown = turndown.turndown(html);
  markdown = markdown.replace(/\n{3,}/g, "\n\n");
  markdown = markdown.trim();
  return markdown;
}

// src/generator.ts
function generateLlmsTxt(title, description, origin, pages) {
  const lines = [];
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
function generateLlmsFullTxt(title, description, origin, pages) {
  const lines = [];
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

// src/plugin.ts
function resolveOptions(options) {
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
      "[aria-hidden='true']"
    ],
    verbose: options.verbose ?? false
  };
}
async function findHtmlFiles(dir) {
  const results = [];
  const entries = await (0, import_promises.readdir)(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = (0, import_node_path.join)(dir, entry.name);
    if (entry.isDirectory()) {
      const nested = await findHtmlFiles(fullPath);
      results.push(...nested);
    } else if (entry.name.endsWith(".html")) {
      results.push(fullPath);
    }
  }
  return results;
}
function matchPattern(route, pattern) {
  if (pattern === "/**") return true;
  if (pattern === route) return true;
  const regexStr = pattern.replace(/\*\*/g, "<<GLOBSTAR>>").replace(/\*/g, "[^/]*").replace(/<<GLOBSTAR>>/g, ".*");
  const regex = new RegExp(`^${regexStr}$`);
  return regex.test(route);
}
function shouldInclude(route, include, exclude) {
  for (const pattern of exclude) {
    if (matchPattern(route, pattern)) return false;
  }
  for (const pattern of include) {
    if (matchPattern(route, pattern)) return true;
  }
  return false;
}
function log(opts, message) {
  if (opts.verbose) {
    console.log(`[qwik-llms-txt] ${message}`);
  }
}
function createPlugin(options) {
  const opts = resolveOptions(options);
  return {
    name: "qwik-llms-txt",
    apply: "build",
    async closeBundle() {
      log(opts, "Scanning for HTML files...");
      const htmlFiles = await findHtmlFiles(opts.outDir);
      if (htmlFiles.length === 0) {
        log(opts, "No HTML files found, skipping generation.");
        return;
      }
      log(opts, `Found ${htmlFiles.length} HTML files.`);
      let siteTitle = opts.title ?? "";
      let siteDescription = opts.description ?? "";
      if (!siteTitle || !siteDescription) {
        const indexPath = (0, import_node_path.join)(opts.outDir, "index.html");
        const indexFile = htmlFiles.find(
          (f) => f.replace(/\\/g, "/") === indexPath.replace(/\\/g, "/")
        );
        if (indexFile) {
          const indexHtml = await (0, import_promises.readFile)(indexFile, "utf-8");
          const extracted = extractFromHtml(indexHtml, opts.contentSelector, opts.stripSelectors);
          if (!siteTitle) siteTitle = extracted.title || "Untitled Site";
          if (!siteDescription) siteDescription = extracted.description || "";
        } else {
          if (!siteTitle) siteTitle = "Untitled Site";
        }
      }
      const pages = [];
      for (const filePath of htmlFiles) {
        const relativePath = (0, import_node_path.relative)(opts.outDir, filePath);
        const route = filePathToRoute(relativePath);
        if (!shouldInclude(route, opts.include, opts.exclude)) {
          log(opts, `Excluded: ${route}`);
          continue;
        }
        const html = await (0, import_promises.readFile)(filePath, "utf-8");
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
          content
        });
        log(opts, `Parsed: ${route} \u2014 "${extracted.title}"`);
      }
      pages.sort((a, b) => a.path.localeCompare(b.path));
      log(opts, `Generating llms.txt with ${pages.length} pages...`);
      const llmsTxt = generateLlmsTxt(siteTitle, siteDescription, opts.origin, pages);
      const llmsFullTxt = generateLlmsFullTxt(siteTitle, siteDescription, opts.origin, pages);
      await (0, import_promises.writeFile)((0, import_node_path.join)(opts.outDir, "llms.txt"), llmsTxt, "utf-8");
      await (0, import_promises.writeFile)((0, import_node_path.join)(opts.outDir, "llms-full.txt"), llmsFullTxt, "utf-8");
      log(opts, "Generated llms.txt and llms-full.txt");
      if (opts.wellKnown) {
        const wellKnownDir = (0, import_node_path.join)(opts.outDir, ".well-known");
        await (0, import_promises.mkdir)(wellKnownDir, { recursive: true });
        await (0, import_promises.writeFile)((0, import_node_path.join)(wellKnownDir, "llms.txt"), llmsTxt, "utf-8");
        log(opts, "Generated .well-known/llms.txt");
      }
      log(opts, "Done.");
    }
  };
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  extractFromHtml,
  filePathToRoute,
  generateLlmsFullTxt,
  generateLlmsTxt,
  htmlToMarkdown,
  qwikLlmsTxt
});
//# sourceMappingURL=index.cjs.map