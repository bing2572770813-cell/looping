# Looping Toolbox — Requirements Analysis & PRD

> **Document Status**: Approved (v1.0)
> **SDLC Phase**: 1 — Requirements Analysis
> **Product**: Looping Toolbox — Privacy-First Developer & Productivity Micro-Tools Suite

---

## 1. Executive Summary

**Looping Toolbox** is a clean, fast, accessible, 100% client-side web application providing everyday developer and productivity micro-tools in a unified workbench. Unlike ad-hoc online utilities that transmit pasted payloads (API responses, JWTs, logs, identifiers) to third-party servers or clutter screens with ads, Looping Toolbox executes every transformation locally in the browser with zero external data transmission.

---

## 2. Target Personas

| Persona | Profile | Primary Goals | Key Pain Points |
| --- | --- | --- | --- |
| **P1: Full-Stack / Backend Engineer** | Builds and debugs REST/GraphQL APIs, auth flows, and data pipelines daily. | Format/diff JSON payloads, inspect JWT claims, test regex patterns, and convert Unix timestamps quickly. | Hesitant to paste proprietary payloads or tokens into random ad-supported websites due to data-leak risk. |
| **P2: Frontend / UI Engineer** | Works with naming conventions, CSS/HTML encodings, copy blocks, and accessibility standards. | Convert identifiers across casing styles, URL/Base64 encode assets, diff text blocks, and generate UUIDs. | Context-switching across 6+ browser tabs and inconsistent keyboard/dark-mode UX. |
| **P3: SRE / DevOps / Security Engineer** | Triages logs, inspects configs, and validates tokens under time pressure. | Fast keyboard-driven navigation (`Cmd/Ctrl+K`), ReDoS-safe regex testing, and strict client-side privacy guarantees. | Browser tabs freezing on pathological regexes or unclear security boundaries (e.g., JWT signature verification). |

---

## 3. User Stories

- **US-01 (JSON Inspection & Comparison)**: As an engineer, I want to format (2 or 4 spaces), minify, validate with exact line/column error locations, and diff two JSON documents side-by-side or inline so I can debug API payloads rapidly.
- **US-02 (Safe Regex Testing)**: As an engineer, I want to test regular expressions with flags (`g`, `i`, `m`, `s`), live match highlighting, capture group inspection, and common presets—without pathological patterns hanging my browser tab.
- **US-03 (Encoding, Time & Token Decoding)**: As an engineer, I want to encode/decode UTF-8 Base64 and URL strings, convert Unix timestamps to/from ISO 8601 and local dates, and inspect JWT headers/payloads locally with a clear reminder that signatures are not verified.
- **US-04 (Text & Identifier Utilities)**: As a developer, I want to convert identifiers between `camelCase`, `snake_case`, `PascalCase`, and `kebab-case`, compare text line-by-line, count words/characters/UTF-8 bytes, and generate cryptographically random UUID v4 values.
- **US-05 (Fast Keyboard-First Workbench)**: As a power user, I want to filter tools via `Cmd/Ctrl+K`, pin my favorite tools across sessions, load realistic sample data with one click, copy outputs with accessible status feedback, and switch between light and dark themes.
- **US-06 (Accessible & Private Experience)**: As a user relying on keyboard navigation or assistive technology, I want semantic landmarks, clear focus outlines, high contrast in both themes, and confidence that none of my inputs ever leave my browser.

---

## 4. Functional Requirements

### FR-01: JSON Formatter & Diff
- **FR-01.1**: Format valid JSON with selectable indentation (`2 spaces` or `4 spaces`).
- **FR-01.2**: Minify valid JSON into a compact single-line string.
- **FR-01.3**: Validate JSON input and display clear error diagnostics including **line number** and **column number** when invalid.
- **FR-01.4**: Compare two JSON documents (Left vs. Right) with optional key-sorted normalization and toggleable **Side-by-Side** or **Inline** diff views, displaying added/removed/unchanged line counts.

### FR-02: Regex Tester
- **FR-02.1**: Accept a regular expression pattern, toggleable flags (`g`, `i`, `m`, `s`), and test input text.
- **FR-02.2**: Highlight all matches in real time using safe DOM/JSX rendering (no raw HTML injection).
- **FR-02.3**: Display a structured list of matches including match index, matched text, start/end offsets, and numbered/named capture groups.
- **FR-02.4**: Provide one-click common presets (Email, URL, ISO 8601 Date, IPv4 Address, UUID, SemVer).
- **FR-02.5 (ReDoS Safety)**: Guard against catastrophic backtracking via static nested-quantifier/ambiguous-alternation pattern detection, input/pattern length limits, zero-length match advance protection, and execution iteration/time-budget caps so the UI remains responsive.

### FR-03: Encoder / Decoder & Timestamp / JWT
- **FR-03.1 (Base64 Codec)**: UTF-8 safe Base64 encoding and decoding (supporting Unicode/emoji and optional URL-safe Base64) with clear validation errors on malformed input.
- **FR-03.2 (URL Codec)**: Percent-encoding and decoding (`encodeURIComponent` / `decodeURIComponent`) with graceful handling of malformed `%` sequences.
- **FR-03.3 (Timestamp Converter)**: Bidirectional conversion between Unix timestamps (auto-detecting or selecting seconds vs. milliseconds) and ISO 8601 UTC / local date-time strings, plus a "Use Current Time" action and relative time summary.
- **FR-03.4 (JWT Decoder)**: 100% client-side decoding of JWT header and payload segments (Base64URL), pretty-printed JSON output, human-readable `iat`/`exp`/`nbf` claim timestamps with expiration status, and a prominent persistent UI warning stating that **signatures are NOT verified**.

### FR-04: Text & Naming Utilities
- **FR-04.1 (Case & Naming Converter)**: Convert input identifiers or phrases into `camelCase`, `snake_case`, `PascalCase`, `kebab-case`, `CONSTANT_CASE`, and `Title Case`, each with an individual one-click copy button.
- **FR-04.2 (Line-by-Line Text Diff)**: Compute an LCS-based line-by-line diff between two text inputs, displaying added, removed, and unchanged lines with line numbers and summary counts.
- **FR-04.3 (Word / Character / Byte Counter)**: Display real-time counts for words, characters, non-whitespace characters, lines, and UTF-8 byte length.
- **FR-04.4 (UUID v4 Generator)**: Generate 1–20 RFC 4122 v4 UUIDs using Web Crypto (`crypto.randomUUID` / `crypto.getRandomValues`), with uppercase/lowercase formatting and one-click copy.

### FR-05: Workbench UX
- **FR-05.1 (Sidebar & Quick Search)**: Persistent sidebar listing all tools by category, paired with a quick search/filter input focusable via `Cmd+K` (macOS) or `Ctrl+K` (Windows/Linux) and clearable via `Escape`.
- **FR-05.2 (Favorites / Pinned Tools)**: Users can pin/unpin any tool; pinned tools appear in a dedicated "Pinned" section at the top of the sidebar and persist in `localStorage`.
- **FR-05.3 (One-Click Copy & Live Announcements)**: Every tool output provides a one-click copy action that triggers a screen-reader-accessible `aria-live="polite"` confirmation announcement.
- **FR-05.4 (Sample Data)**: Every tool provides a "Load Sample" button that populates realistic example data for immediate exploration.
- **FR-05.5 (Theme Toggle)**: Light and dark theme toggle persisted in `localStorage`, defaulting to the user's `prefers-color-scheme` preference on first visit.

---

## 5. Non-Functional Requirements

### NFR-01: Accessibility (WCAG 2.2 Level AA)
- **Landmarks & Navigation**: Semantic `<header>`, `<nav>`, `<main>`, and a skip-to-main-content link.
- **Keyboard Operability**: All controls, tabs, tool items, copy buttons, and toggles are reachable and operable via keyboard alone with high-visibility `:focus-visible` outlines.
- **Color Contrast**: Text contrast ratio >= `4.5:1` for normal text and >= `3.0:1` for large text and UI controls in both light and dark themes.
- **Forms & Live Regions**: Every input/textarea/select has an explicit `<label>` or `aria-label`; errors use `role="alert"`; copy/action confirmations use `aria-live="polite"`.
- **Target Size**: Interactive controls meet WCAG 2.2 Target Size (Minimum >= 24×24 CSS px; primary buttons >= 36×36 CSS px).

### NFR-02: Security & Privacy
- **100% Client-Side Processing**: Zero user inputs are sent over the network; no analytics, telemetry, or external API calls.
- **Strict XSS Prevention**: Zero usage of `innerHTML`, `dangerouslySetInnerHTML`, `eval`, `new Function`, or `document.write` (enforced via automated static lint checks in CI).
- **Content Security Policy**: Strict CSP meta policy blocking external script execution and object embedding.
- **Minimal Dependencies**: Production runtime depends only on `react` and `react-dom`.

### NFR-03: Performance
- **Debounced Heavy Transforms**: Expensive computations (JSON formatting/diffing, regex execution, line diffing) are debounced (`150ms`) to keep typing smooth at 60fps.
- **Modular Code Splitting**: Tool panels are registered via a modular tool registry and lazily loaded via `React.lazy` for fast initial bundle load.
- **Bundle Footprint**: Fast Vite production build with minimal JS/CSS payloads.

---

## 6. Out-of-Scope (v1.0)

- Backend server, database storage, or cloud sync across devices.
- User accounts, authentication, or team sharing features.
- Cryptographic JWT signature verification (JWKS fetching or secret key validation).
- Binary file uploads/processing (e.g., image/PDF conversion) or multi-megabyte streaming diff engines.
