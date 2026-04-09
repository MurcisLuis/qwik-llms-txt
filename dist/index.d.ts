import { Plugin } from 'vite';

interface QwikLlmsTxtOptions {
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
}
interface ParsedPage {
    /** Route path (e.g. "/blog/") */
    path: string;
    /** Page title from <title> tag */
    title: string;
    /** Page description from <meta name="description"> */
    description: string;
    /** Main content converted to Markdown */
    content: string;
}

declare function createPlugin(options: QwikLlmsTxtOptions): Plugin;

interface ExtractedHtml {
    title: string;
    description: string;
    contentHtml: string;
}
/**
 * Parse an HTML string and extract title, description, and main content HTML.
 */
declare function extractFromHtml(html: string, contentSelector: string, stripSelectors?: string[]): ExtractedHtml;
/**
 * Derive a route path from a file path relative to the output directory.
 * e.g. "blog/index.html" → "/blog/"
 *      "index.html" → "/"
 *      "about/index.html" → "/about/"
 */
declare function filePathToRoute(relativePath: string): string;

/**
 * Convert an HTML string to clean Markdown.
 * Strips residual tags, collapses whitespace, and ensures clean output.
 */
declare function htmlToMarkdown(html: string): string;

/**
 * Generate the content of llms.txt (index format).
 */
declare function generateLlmsTxt(title: string, description: string, origin: string, pages: ParsedPage[]): string;
/**
 * Generate the content of llms-full.txt (full content format).
 */
declare function generateLlmsFullTxt(title: string, description: string, origin: string, pages: ParsedPage[]): string;

export { type ParsedPage, type QwikLlmsTxtOptions, extractFromHtml, filePathToRoute, generateLlmsFullTxt, generateLlmsTxt, htmlToMarkdown, createPlugin as qwikLlmsTxt };
