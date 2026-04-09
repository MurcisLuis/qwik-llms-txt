import type { Plugin } from "vite";

export interface SectionConfig {
  /** Section title */
  title: string;
  /** Section description — defaults to description of the first page in the section */
  description?: string;
  /** Whether to generate llms-full.txt for this section (default: true) */
  fullTxt?: boolean;
}

export interface QwikLlmsTxtOptions {
  /** Base URL of the site (e.g. "https://example.com") */
  origin: string;
  /** Site title — defaults to <title> from index.html */
  title?: string;
  /** Site description — defaults to <meta name="description"> from index.html */
  description?: string;
  /** Output directory where SSG files live (default: "dist") */
  outDir?: string;
  /** Route patterns to exclude (glob-style, e.g. ["/404/", "/draft/**"]) */
  exclude?: string[];
  /** Route patterns to include (glob-style, default: ["/**"]) */
  include?: string[];
  /** Also generate .well-known/llms.txt (default: false) */
  wellKnown?: boolean;
  /** CSS selector for main content (default: "main, article") */
  contentSelector?: string;
  /** CSS selectors for elements to strip before extracting content */
  stripSelectors?: string[];
  /** Log progress with [qwik-llms-txt] prefix (default: false) */
  verbose?: boolean;
  /** Per-section llms.txt generation — key is the route prefix (e.g. "/blog/") */
  sections?: Record<string, SectionConfig>;
  /** Async function that returns extra pages not present in dist/ (SSR, CMS, etc.) */
  dynamicRoutes?: () => Promise<ParsedPage[]>;
}

export interface ResolvedOptions {
  origin: string;
  title: string | undefined;
  description: string | undefined;
  outDir: string;
  exclude: string[];
  include: string[];
  wellKnown: boolean;
  contentSelector: string;
  stripSelectors: string[];
  verbose: boolean;
  sections: Record<string, SectionConfig>;
  dynamicRoutes: (() => Promise<ParsedPage[]>) | undefined;
}

export interface ParsedPage {
  /** Route path (e.g. "/blog/") */
  path: string;
  /** Page title from <title> tag */
  title: string;
  /** Page description from <meta name="description"> */
  description: string;
  /** Main content converted to Markdown */
  content: string;
}

export type QwikLlmsTxtPlugin = Plugin;
