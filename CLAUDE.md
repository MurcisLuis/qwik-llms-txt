# qwik-llms-txt

Vite plugin that generates `llms.txt` and `llms-full.txt` from Qwik City SSG output following the [llmstxt.org](https://llmstxt.org/) standard.

## Commands

```bash
bun test        # Run tests
bun run build   # Build with tsup (ESM + CJS + DTS)
bun run lint    # Type-check without emitting
```

## Architecture

Pure Vite plugin — no Qwik dependency. Hooks into `closeBundle` after SSG completes.

```
src/
├── index.ts          — Public exports
├── plugin.ts         — Vite plugin (closeBundle hook, file discovery, orchestration)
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
- **closeBundle hook**: runs after all other plugins finish writing to `dist/`

## Conventions

- TypeScript strict mode, no `any`, no `as` casts
- Tests use bun:test with HTML fixtures in `tests/fixtures/`
- Plugin is silent by default; `verbose: true` enables `[qwik-llms-txt]` prefixed logs
