# Looping Toolbox — System Architecture & Design

> **Document Status**: Approved (v1.0)
> **SDLC Phase**: 2 — System Architecture & Design
> **Product**: Looping Toolbox — Privacy-First Developer & Productivity Micro-Tools Suite

---

## 1. Architectural Overview

Looping Toolbox is a **100% client-side Single-Page Application (SPA)** built with React 19, TypeScript 5, and Vite 6. All parsing, formatting, encoding, diffing, and UUID generation run synchronously or debounced inside the user's browser memory with **zero backend services** and **zero outbound data requests**.

```text
+-----------------------------------------------------------------------+
|                        Browser (100% Local)                           |
|                                                                       |
|  +-----------------------+    +------------------------------------+  |
|  |   Workbench Shell     |    |         Modular Tool Registry      |  |
|  |  - Header & Theme     |--->|  src/registry/toolRegistry.ts      |  |
|  |  - Sidebar & Cmd+K    |    |  - Metadata, categories, keywords  |  |
|  |  - Pinned Favorites   |    |  - React.lazy() tool components    |  |
|  |  - LiveAnnouncer      |    +-----------------+------------------+  |
|  +-----------+-----------+                      |                     |
|              |                                  v                     |
|              |                    +--------------------------------+  |
|              |                    |      Tool UI Components        |  |
|              v                    |  src/tools/*.tsx               |  |
|  +-----------------------+        |  - Debounced inputs (150ms)    |  |
|  |  localStorage State   |        |  - Sample data loader          |  |
|  |  - looping.theme      |        |  - One-click CopyButton        |  |
|  |  - looping.pinned     |        +---------------+----------------+  |
|  |  - looping.activeTool |                        |                   |
|  +-----------------------+                        v                   |
|                                   +--------------------------------+  |
|                                   |   Pure Domain Utility Layer    |  |
|                                   |  src/utils/{json,regex,        |  |
|                                   |            encoding,text}.ts   |  |
|                                   |  - Framework-agnostic          |  |
|                                   |  - 100% unit-testable          |  |
|                                   +--------------------------------+  |
+-----------------------------------------------------------------------+
```

---

## 2. Technology Stack

| Layer | Technology | Rationale |
| --- | --- | --- |
| **UI Framework** | React 19 + TypeScript 5 (strict mode) | Safe declarative rendering (auto-escaped JSX prevents XSS), strong static typing, and `React.lazy` code splitting. |
| **Build & Dev Server** | Vite 6 | Fast HMR, modern ES2022 builds, automatic per-tool chunk splitting. |
| **Styling** | Semantic CSS Custom Properties (`src/styles.css`) | Zero runtime CSS-in-JS overhead, instant light/dark theme switching via `data-theme`, deterministic WCAG 2.2 AA contrast tokens. |
| **Testing** | Vitest 3 + React Testing Library + jsdom | Fast unit testing for pure utility modules and accessibility-first component/integration testing for UI workflows. |
| **Static Security Lint** | TypeScript (`--noEmit`) + `scripts/lint-security.mjs` | Verifies strict type safety and blocks forbidden APIs (`innerHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function`, `fetch`). |

Production runtime dependencies are intentionally limited to **`react`** and **`react-dom`** only—minimizing supply-chain surface area.

---

## 3. Modular Tool Registry Pattern

To keep the workbench extensible and decoupled, every micro-tool is registered declaratively in `src/registry/toolRegistry.ts` as a `ToolDefinition`:

```ts
export interface ToolDefinition {
  id: ToolId;
  name: string;
  shortName: string;
  category: ToolCategory;
  description: string;
  keywords: readonly string[];
  badge: string;
  component: LazyExoticComponent<ComponentType<ToolProps>>;
}
```

### Registered Tools (8 Micro-Tools across 4 Categories)
1. **JSON & Data**
   - `json-formatter-diff`: JSON Formatter, Validator & Diff (FR-01)
2. **Patterns**
   - `regex-tester`: Regex Tester with ReDoS Guard & Presets (FR-02)
3. **Encoding & Time**
   - `base64-url-codec`: UTF-8 Base64 & URL Encoder/Decoder (FR-03)
   - `timestamp-converter`: Unix Timestamp ↔ ISO/Local Date Converter (FR-03)
   - `jwt-decoder`: Client-Side JWT Header/Payload Decoder (FR-03)
4. **Text & Utilities**
   - `case-converter`: Naming & Case Converter (FR-04)
   - `text-diff-counter`: Line-by-Line Text Diff & Word/Char/Byte Counter (FR-04)
   - `uuid-generator`: Crypto-Secure UUID v4 Generator (FR-04)

Adding a new micro-tool requires only: (1) pure logic in `src/utils/`, (2) a React component in `src/tools/`, and (3) a single registry entry in `src/registry/toolRegistry.ts`. The sidebar, search index, pinning, and lazy-loading work automatically.

---

## 4. State Management & Persistence (`localStorage`)

Only lightweight user preferences are persisted in `localStorage` via a resilient `useLocalStorage` hook (which safely handles storage unavailability, quota errors, and corrupted JSON):

| Storage Key | Type | Purpose |
| --- | --- | --- |
| `looping.toolbox.theme` | `'light' \| 'dark'` | Persists user theme preference; initializes from `window.matchMedia('(prefers-color-scheme: dark)')` when unset. |
| `looping.toolbox.pinned` | `ToolId[]` | Persists the user's favorite/pinned tools displayed at the top of the sidebar. |
| `looping.toolbox.activeTool` | `ToolId` | Restores the last active tool across page reloads. |

**Privacy Design Decision**: User tool inputs (JSON payloads, JWTs, regex test strings, text diffs) are **intentionally NOT persisted** to `localStorage` or `sessionStorage`, ensuring sensitive data disappears immediately when the tab closes.

---

## 5. Key Cross-Cutting Design Decisions

### 5.1 Security & Privacy
- **Zero Network Exfiltration**: No `fetch`, `XMLHttpRequest`, or external script/font CDNs. Static check in `scripts/lint-security.mjs` fails CI if `fetch(` or dangerous DOM APIs appear in `src/`.
- **Strict XSS Prevention**: All highlighted regex matches, diff lines, and decoded JWT/JSON outputs are rendered as React text nodes (`<span>`, `<mark>`, `<code>`), never HTML strings.
- **ReDoS Protection (`src/utils/regex.ts`)**:
  1. Maximum pattern length (`500` chars) and test input length (`100,000` chars).
  2. Static AST/heuristic detector rejecting nested quantifiers (e.g., `(a+)+`, `(a*)*`, `(\w+)+`) and overlapping quantified alternations (e.g., `(a|a)+`, `(a|aa)+`) before `new RegExp()` execution.
  3. Stepwise `exec()` loop with a `100ms` execution time budget, `2,000` max match cap, and explicit `lastIndex++` advance on zero-length matches to eliminate infinite loops.
- **JWT Safety Boundary**: The JWT Decoder displays an unmissable warning banner (`role="note"`) clarifying that decoding is 100% local and cryptographic signatures are **not** verified.

### 5.2 Accessibility (WCAG 2.2 AA)
- **Landmarks**: `<header>`, `<nav aria-label="Tool navigation">`, `<main id="main-content">`, plus a visually hidden skip link that reveals on focus.
- **Global Live Region**: `LiveAnnouncer` renders a polite `aria-live="polite"` status region so clipboard copies, sample loads, and pin toggles are announced cleanly to screen readers.
- **Keyboard Shortcuts**: `Cmd/Ctrl+K` focuses the sidebar search input; `Escape` clears active search or closes the mobile navigation drawer.
- **Verified Contrast Tokens**: Both light and dark CSS variable palettes are chosen to exceed 4.5:1 contrast for body/secondary text and >= 3:1 for borders and focus rings (`:focus-visible`).

### 5.3 Performance
- **Debouncing (`useDebouncedValue`)**: Heavy transforms (JSON formatting/diffing, regex matching, line-by-line diff) debounce input changes by `150ms`.
- **Code Splitting**: Each tool component is wrapped in `React.lazy`, splitting tool code into small on-demand chunks while keeping the workbench shell instant to render.
- **Bounded Diffing**: Line-by-line LCS diff caps matrix size gracefully for very large inputs with a clear notice so memory stays bounded.

---

## 6. Directory Structure

```text
src/
├── main.tsx                     # Application bootstrap
├── App.tsx                      # Workbench layout, theme, keyboard shortcuts, live announcements
├── styles.css                   # Theme tokens, WCAG AA contrast, responsive layout
├── types/tool.ts                # Shared TypeScript interfaces
├── hooks/
│   ├── useDebouncedValue.ts     # Performance debouncing hook
│   ├── useLocalStorage.ts       # Safe JSON localStorage hook
│   └── useClipboard.ts          # Clipboard write with fallback + announcer callback
├── utils/
│   ├── json.ts                  # JSON format, minify, line/col error parser, JSON diff
│   ├── regex.ts                 # ReDoS guard, safe regex runner, highlight segments, presets
│   ├── encoding.ts              # UTF-8 Base64, URL codec, Unix/ISO timestamp, JWT decoder
│   └── text.ts                  # Case/naming converters, LCS line diff, text stats, UUID v4
├── registry/toolRegistry.ts     # Central modular tool registry
├── components/
│   ├── Header.tsx               # Top bar, mobile menu button, privacy indicator, theme toggle
│   ├── Sidebar.tsx              # Quick search (Cmd/Ctrl+K), pinned favorites, categorized list
│   ├── ToolShell.tsx            # Uniform tool header (title, description, pin, sample button)
│   ├── CopyButton.tsx           # Accessible one-click copy button
│   └── LiveAnnouncer.tsx        # Polite aria-live announcement region
└── tools/
    ├── JsonTool.tsx             # FR-01
    ├── RegexTool.tsx            # FR-02
    ├── CodecTool.tsx            # FR-03 (Base64 & URL)
    ├── TimestampTool.tsx        # FR-03 (Unix <-> ISO/Local)
    ├── JwtTool.tsx              # FR-03 (JWT Decoder)
    ├── CaseConverterTool.tsx    # FR-04 (Naming & Case Converter)
    ├── TextDiffCounterTool.tsx  # FR-04 (Line Diff & Word/Char/Byte Counter)
    └── UuidGeneratorTool.tsx    # FR-04 (UUID v4 Generator)
```
