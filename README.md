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

## How It Works

1. Hooks into Vite's `closeBundle` after SSG completes
2. Scans `dist/` for all `.html` files
3. Parses each page to extract title, description, and content
4. Converts content HTML to clean Markdown (strips nav, footer, scripts, etc.)
5. Writes `llms.txt` (index) and `llms-full.txt` (full content)

## License

MIT
