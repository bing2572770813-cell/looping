# Looping Toolbox

A clean, fast, accessible, **100% client-side** web-based developer & productivity micro-tools suite. Every transformation runs locally in your browser—zero payloads, tokens, or text inputs ever leave your machine.

---

## SDLC Documentation

This project was designed and built following classic SDLC stages:

1. **Requirements Analysis (PRD)**: [`docs/requirements.md`](./docs/requirements.md)
2. **System Architecture & Design**: [`docs/architecture.md`](./docs/architecture.md)
3. **Implementation**: Modular React 19 + TypeScript 5 + Vite 6 workbench (`src/`)
4. **Testing & Quality Verification**: Automated Vitest + React Testing Library suite (`tests/`) and static security lint (`scripts/lint-security.mjs`)

---

## Features

### Core Micro-Tools (FR-01 – FR-04)
- **JSON Formatter & Diff**: Format (2 or 4 spaces), minify, sort keys, validate with exact line/column error details, and compare two JSON documents side-by-side or inline.
- **Regex Tester**: Real-time safe JSX match highlighting, numbered & named capture groups, toggleable flags (`g`, `i`, `m`, `s`), common presets, and ReDoS-safe pattern/runtime guards.
- **Base64 & URL Codec**: UTF-8 safe Base64 (standard & RFC 4648 URL-safe) and percent-encoded URL encoding/decoding.
- **Timestamp Converter**: Bidirectional Unix seconds/milliseconds ↔ ISO 8601 UTC & local date/time conversion with relative time display.
- **JWT Decoder**: Local Base64URL decoding of header, payload, and `iat`/`nbf`/`exp` claims with a prominent notice that **signatures are NOT verified**.
- **Case & Naming Converter**: Instant conversion across `camelCase`, `snake_case`, `PascalCase`, `kebab-case`, `CONSTANT_CASE`, and `Title Case`.
- **Text Diff & Counter**: LCS line-by-line text diff alongside real-time word, character, line, and UTF-8 byte counters.
- **UUID v4 Generator**: Cryptographically random RFC 4122 v4 UUIDs (1–20 at a time, uppercase/lowercase, one-click copy).

### Workbench UX (FR-05)
- **Tool Sidebar & Quick Search**: Filter tools by name, category, or keywords (`Cmd+K` / `Ctrl+K`).
- **Pinned Favorites**: Pin frequently used tools to the top of the sidebar (persisted in `localStorage`).
- **One-Click Copy & Live Announcements**: Every output provides instant copy with polite `aria-live` status updates.
- **Sample Data**: One-click "Load Sample" button in every tool.
- **Light & Dark Themes**: Accessible WCAG 2.2 AA contrast in both themes, persisted in `localStorage`.

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20.0.0`
- **npm** `>= 10.0.0`

### Install Dependencies
```bash
npm install
```

### Run Development Server
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### Build for Production
```bash
npm run build
npm run preview
```

---

## Quality & Testing Commands

```bash
# Strict TypeScript type-checking
npm run typecheck

# Type-check + static security lint (blocks innerHTML, eval, new Function, fetch)
npm run lint

# Run unit & component integration tests
npm test

# Watch mode for tests
npm run test:watch
```

---

## Security & Accessibility Highlights

- **100% Client-Side**: Zero external API calls or telemetry; user tool inputs are never stored or transmitted.
- **Strict XSS Prevention**: Zero `innerHTML` or `dangerouslySetInnerHTML`; enforced automatically by `npm run lint`.
- **WCAG 2.2 AA**: Semantic landmarks (`<header>`, `<nav>`, `<main>`), skip-to-content link, `:focus-visible` rings, keyboard shortcuts, labeled form controls, and >= 4.5:1 contrast in both light and dark themes.
