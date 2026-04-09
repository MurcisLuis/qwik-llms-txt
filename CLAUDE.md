# qwik-llms-txt

Vite plugin that generates `llms.txt` and `llms-full.txt` from Qwik City SSG output following the [llmstxt.org](https://llmstxt.org/) standard.

## Commands

```bash
bun test        # Run tests
bun run build   # Build with tsup (ESM + CJS + DTS)
bun run lint    # Type-check without emitting
```

## Architecture

Pure Vite plugin — no Qwik dependency. Registers a `process.on('beforeExit')` hook during `closeBundle` to run AFTER Qwik's SSG step completes (SSG runs after Vite's bundle phase).

```
src/
├── index.ts          — Public exports
├── plugin.ts         — Vite plugin (beforeExit hook via closeBundle) + generate()
├── html-parser.ts    — HTML parsing with node-html-parser (title, description, content extraction)
├── markdown.ts       — HTML-to-Markdown conversion via turndown
├── generator.ts      — llms.txt and llms-full.txt content generation
└── types.ts          — TypeScript interfaces
```

## Technical Decisions

- **node-html-parser** over jsdom: ~50x lighter, sufficient for static HTML parsing
- **turndown** for HTML→Markdown: battle-tested, extensible via rules
- **No Qwik dependency**: reads plain HTML files from `dist/`, works with any SSG adapter
- **Deterministic output**: pages sorted alphabetically by route path
- **beforeExit hook**: `closeBundle` registers a `process.on('beforeExit')` handler because Qwik's SSG runs after Vite's bundle phase — `closeBundle` fires too early
- **`generate()` export**: standalone function for programmatic/CLI usage as a post-build step
- **Sections**: per-prefix llms.txt generation, pages filtered by route prefix
- **Dynamic routes**: async function merges external pages (CMS, SSR) with static; static wins on conflict; failures are non-fatal
- **Deduplication**: module-level `hasRun` flag + options fingerprint prevents re-execution; auto-resets if options change

## Conventions

- TypeScript strict mode, no `any`, no `as` casts
- Tests use bun:test with HTML fixtures in `tests/fixtures/`
- Plugin is silent by default; `verbose: true` enables `[qwik-llms-txt]` prefixed logs
