# qwik-llms-txt

[![npm version](https://img.shields.io/npm/v/qwik-llms-txt.svg)](https://www.npmjs.com/package/qwik-llms-txt)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

Vite plugin for Qwik City that auto-generates `llms.txt` and `llms-full.txt` from your SSG pages, following the [llmstxt.org](https://llmstxt.org/) standard.

## What is llms.txt?

A proposed standard for websites to expose their content to LLMs in a structured way:

- **`llms.txt`** — Index with page titles, URLs, and descriptions
- **`llms-full.txt`** — Full content of every page in clean Markdown

## Install

```bash
bun add -d qwik-llms-txt
# or
npm install -D qwik-llms-txt
```

## Usage

Add the plugin to your Qwik City adapter's Vite config:

```ts
// adapters/static/vite.config.ts
import { qwikLlmsTxt } from "qwik-llms-txt";

export default defineConfig({
  plugins: [
    // ... other plugins
    qwikLlmsTxt({
      origin: "https://example.com",
    }),
  ],
});
```

After `bun run build`, you'll find `llms.txt` and `llms-full.txt` in your `dist/` directory.

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `origin` | `string` | **required** | Base URL of your site |
| `title` | `string` | from `index.html` | Site title |
| `description` | `string` | from `index.html` | Site description |
| `outDir` | `string` | `"dist"` | SSG output directory |
| `exclude` | `string[]` | `[]` | Route patterns to exclude (glob) |
| `include` | `string[]` | `["/**"]` | Route patterns to include (glob) |
| `wellKnown` | `boolean` | `false` | Also generate `.well-known/llms.txt` |
| `contentSelector` | `string` | `"main, article"` | CSS selector for main content |
| `stripSelectors` | `string[]` | `["nav", "footer", ...]` | Elements to remove before extraction |
| `verbose` | `boolean` | `false` | Log progress to console |
| `sections` | `Record<string, SectionConfig>` | `{}` | Per-section llms.txt generation |
| `dynamicRoutes` | `() => Promise<ParsedPage[]>` | — | Inject extra pages not in dist/ |

## Output Example

### llms.txt

```markdown
# My Qwik Site

> A modern framework for building instant web apps

## Pages

- [Home](https://example.com/): Welcome to our site
- [Blog](https://example.com/blog/): Latest articles about web development
- [About](https://example.com/about/): Learn more about our team
```

### llms-full.txt

```markdown
# My Qwik Site

> A modern framework for building instant web apps

---

## Home

URL: https://example.com/

# Welcome to My Qwik Site

This is the homepage of our **amazing** site built with Qwik.

---

## Blog

URL: https://example.com/blog/

# Blog

## Getting Started with Qwik

Qwik is a new kind of framework that delivers instant loading.
```

## Sections

Generate a separate `llms.txt` (and optionally `llms-full.txt`) for each section of your site:

```ts
qwikLlmsTxt({
  origin: "https://example.com",
  sections: {
    "/blog/": {
      title: "Blog",
      description: "Latest articles",
    },
    "/docs/": {
      title: "Documentation",
      description: "Guides and API reference",
      fullTxt: false, // skip llms-full.txt for this section
    },
  },
})
```

This generates `dist/blog/llms.txt`, `dist/blog/llms-full.txt`, and `dist/docs/llms.txt` — each containing only pages within that prefix. The global `llms.txt` still includes all pages.

## Dynamic Routes

Inject pages that aren't pre-rendered in `dist/` (SSR routes, CMS content, etc.):

```ts
qwikLlmsTxt({
  origin: "https://example.com",
  dynamicRoutes: async () => {
    const res = await fetch("https://api.example.com/posts");
    const posts = await res.json();
    return posts.map(post => ({
      path: `/blog/${post.slug}/`,
      title: post.title,
      description: post.excerpt,
      content: post.content, // plain text or markdown
    }));
  },
})
```

Dynamic pages are merged with static pages. If a route exists in both, the static version wins. If `dynamicRoutes` throws, the build continues with static pages only.

## How It Works

1. During Vite's `closeBundle`, registers a `process.on('beforeExit')` hook
2. Qwik's SSG runs after Vite's bundle phase, writing HTML files to `dist/`
3. When the process is about to exit, the hook fires — all SSG pages exist
4. Scans `dist/` for all `.html` files
5. Parses each page to extract title, description, and content
6. Converts content HTML to clean Markdown (strips nav, footer, scripts, etc.)
7. Writes `llms.txt` (index) and `llms-full.txt` (full content)

### Programmatic Usage

You can also use `generate()` directly as a post-build step:

```ts
import { generate } from "qwik-llms-txt";

await generate({
  origin: "https://example.com",
  outDir: "dist",
});
```

## Deduplication

The plugin automatically prevents multiple executions per build. Qwik's build process can trigger the `beforeExit` hook more than once — the plugin detects this and only runs generation once. If options change (e.g. in watch mode), it re-runs automatically.

## License

MIT
