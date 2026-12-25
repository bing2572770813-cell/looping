# System Architecture & Design

## 1. High-Level Architecture

**Looping** follows a clean, single-repository full-stack architecture with a **shared pure-TypeScript domain layer** consumed by both the React frontend and the Express backend.

```text
+---------------------------------------------------------------+
|                    Browser (React 19 SPA)                     |
|  App.tsx -> StatsGrid | FilterBar | LoopCard | LoopModal      |
|  api.ts (typed fetch client) + src/shared/* (pure domain)     |
+------------------------------+--------------------------------+
                               | HTTP / JSON (/api/*)
                               v
+---------------------------------------------------------------+
|               Express REST API (server/app.ts)                |
|  Security Headers -> JSON Limit (32kb) -> Route Validation    |
|  src/shared/validation.ts + src/shared/streaks.ts             |
+------------------------------+--------------------------------+
                               | Async serialized writes
                               v
+---------------------------------------------------------------+
|              Atomic JSON Store (server/store.ts)              |
|  In-memory cache + writeQueue -> temp file (0600) -> rename   |
|  Persisted file: data/loops.json (configurable via DATA_FILE) |
+---------------------------------------------------------------+
```

In development, Vite (`:5173`) proxies `/api/*` requests to Express (`:3001`). In production, Express serves both `/api/*` and the compiled SPA bundle from `dist/client`.

## 2. Technology Stack

| Layer | Technology | Rationale |
| --- | --- | --- |
| **Frontend** | React 19, TypeScript, Vite 6, custom CSS | Fast HMR and production builds, zero runtime CSS-in-JS or UI framework bloat, full control over accessibility and layout. |
| **Backend** | Node.js (>=20), Express 4, TypeScript | Minimal, predictable HTTP server with straightforward middleware composition and zero ORM overhead. |
| **Shared Domain** | Pure ESM TypeScript (`src/shared/`) | Single source of truth for types, validation, streak math, and filtering across client and server. |
| **Persistence** | Local JSON file via `node:fs/promises` | Zero external database setup; human-inspectable storage with atomic write guarantees. |
| **Testing & CI** | Vitest 3, Supertest, Testing Library, jsdom, GitHub Actions | Unified fast test runner for unit, API integration, and accessible DOM component tests. |

## 3. Data Model

### `Loop` Entity (`src/shared/types.ts`)

| Field | Type | Constraints / Notes |
| --- | --- | --- |
| `id` | `string` | Server-generated UUID (`crypto.randomUUID()`), validated against `/^[a-zA-Z0-9_-]{1,64}$/`. |
| `title` | `string` | Required, 1–120 chars, trimmed with control chars stripped and whitespace collapsed. |
| `description` | `string` | Optional (default `""`), 0–500 chars, trimmed with non-printable control chars stripped. |
| `category` | `LoopCategory` | Enum: `'engineering' \| 'focus' \| 'health' \| 'learning' \| 'operations' \| 'personal'`. |
| `cadence` | `LoopCadence` | Enum: `'daily' \| 'weekdays' \| 'weekly'`. |
| `priority` | `LoopPriority` | Enum: `'high' \| 'medium' \| 'low'`. |
| `checkIns` | `string[]` | Sorted, deduplicated ISO calendar dates (`YYYY-MM-DD`). |
| `archived` | `boolean` | Soft-archive flag (`false` by default). |
| `createdAt` | `string` | ISO-8601 UTC timestamp set on creation. |
| `updatedAt` | `string` | ISO-8601 UTC timestamp updated on edit, archive, or check-in toggle. |

### Persisted File Schema (`data/loops.json`)

```json
{
  "version": 1,
  "loops": [
    {
      "id": "loop-deep-work",
      "title": "Deep Work Focus Block",
      "description": "90 minutes of uninterrupted architecture or coding work before checking chat.",
      "category": "focus",
      "cadence": "weekdays",
      "priority": "high",
      "checkIns": ["2026-12-23", "2026-12-24"],
      "archived": false,
      "createdAt": "2026-12-24T08:00:00.000Z",
      "updatedAt": "2026-12-24T08:00:00.000Z"
    }
  ]
}
```

### Derived `LoopStats` Summary

Computed deterministically by `computeSummaryStats(loops, referenceDate)`:
- `totalActive`: count of non-archived loops.
- `completedCurrentPeriod`: count of active loops completed for `referenceDate` (or its ISO week for `weekly` loops).
- `completionPercentage`: `Math.round((completedCurrentPeriod / totalActive) * 100)` (or `0` when empty).
- `bestCurrentStreak`: highest `calculateCurrentStreak` across active loops.
- `totalCheckIns`: sum of `checkIns.length` across all loops.
- `archivedCount`: count of archived loops.

## 4. REST API Contract

All endpoints return JSON. Error responses use `{ "error": "<human-readable message>" }`.

| Method | Endpoint | Request Body / Query | Success Response | Error Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | — | `200` `{ status: "ok", timestamp }` | — |
| `GET` | `/api/loops` | Query: `search`, `status` (`active\|completed\|pending\|archived\|all`), `category`, `priority`, `sort` (`priority\|streak\|updated\|title\|created`), `date` (`YYYY-MM-DD`) | `200` `{ loops, stats, referenceDate }` | `400` invalid query param |
| `GET` | `/api/loops/:id` | Path: `id` | `200` `{ loop }` | `400` invalid ID, `404` not found |
| `POST` | `/api/loops` | Body: `{ title, description?, category?, cadence?, priority? }` | `201` `{ loop }` | `400` validation / JSON error, `413` payload > 32 KB |
| `PATCH` | `/api/loops/:id` | Body: partial `{ title?, description?, category?, cadence?, priority?, archived? }` (at least 1 field) | `200` `{ loop }` | `400`, `404`, `413` |
| `POST` | `/api/loops/:id/toggle` | Body (optional): `{ date?: "YYYY-MM-DD" }` (defaults to server local date) | `200` `{ loop, completed, referenceDate }` | `400`, `404`, `413` |
| `DELETE` | `/api/loops/:id` | Path: `id` | `200` `{ deleted: true, id }` | `400`, `404` |

Unknown `/api/*` paths return `404 { "error": "API endpoint not found." }`.

## 5. State & Persistence Design

### Backend Persistence (`server/store.ts`)
- **In-Memory Cache**: `LoopStore.init()` loads `data/loops.json` once into memory; reads return defensive shallow copies (`{ ...loop, checkIns: [...loop.checkIns] }`) to prevent accidental shared-reference mutation.
- **Serialized Write Queue**: Mutations chain onto `this.writeQueue` so concurrent HTTP requests never interleave file writes or clobber newer state.
- **Atomic Replacement**: Each `persist()` writes a full JSON snapshot to a unique temporary file (`<filePath>.<pid>.<random>.tmp`) with mode `0o600`, then atomically replaces the target file via `fs.rename()`. This prevents partial/corrupted JSON files on crash or power loss.
- **First-Run Seeding**: On `ENOENT`, `LoopStore` initializes 5 sample loops (unless `SEED_DATA=false`) and persists the file immediately.
- **Runtime Configuration (`server/index.ts`)**: Configured via `PORT` (default `3001`), `HOST` (default `0.0.0.0`), `DATA_FILE` (default `data/loops.json`), and `SEED_DATA` (default `true`). Handles `SIGINT`/`SIGTERM` for graceful shutdown.

### Frontend State Management (`src/client/App.tsx`)
- **Single Source of Truth**: Fetches all loops once on mount (`GET /api/loops?status=all&date=<localIsoDate>`) using the browser's local calendar date as `referenceDate` so check-ins align with the user's timezone.
- **Derived View State**: `stats` and `visibleLoops` are derived synchronously via `useMemo` using the shared `computeSummaryStats` and `filterAndSortLoops` helpers—guaranteeing exact parity with server-side logic and instant filter/search feedback.
- **Server-Confirmed Mutations**: Create, edit, toggle, archive, and delete mutations lock only the affected item (`busyId`) or modal submit button (`submittingModal`), update `allLoops` from the authoritative server response, and announce outcomes via the live status toast.

## 6. Cross-Cutting Design Decisions

### Security
- **Defense-in-Depth Headers**: Every response disables `x-powered-by` and sets `Content-Security-Policy` (`default-src 'self'`, `script-src 'self'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy: camera=(), microphone=(), geolocation=()`.
- **Strict Input Boundaries**: `express.json({ limit: '32kb' })` prevents memory exhaustion; `src/shared/validation.ts` enforces allowlists for all enums, real calendar-date checks (rejecting e.g. `2026-02-30`), ID regex validation, and control-character stripping.
- **Safe Error Handling**: Centralized Express error middleware catches malformed JSON (`400`), oversized payloads (`413`), and unexpected errors (`500` generic message) without exposing stack traces.

### Accessibility (a11y)
- **Landmarks & Navigation**: `<header>`, `<main id="main-content">`, `<footer>`, and a `.skip-link` anchor for keyboard users.
- **Accessible Dialog (`LoopModal.tsx`)**: Uses `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, initial focus placement on the title input, Escape-key dismissal, backdrop click dismissal, and explicit `<label htmlFor>` bindings.
- **Status & Progress Semantics**: `StatsGrid` and `LoopCard` expose completion bars via `role="progressbar"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax`; `App.tsx` announces mutation results in a polite `role="status"` live region and surfaces network errors in a `role="alert"` banner with a Retry action.
- **Reduced Motion**: `styles.css` disables transitions/animations under `@media (prefers-reduced-motion: reduce)`.

### Performance
- **Zero Heavy UI Dependencies**: Only `react` and `react-dom` ship to the client (~77 kB gzipped JS, ~3 kB gzipped CSS).
- **O(n) Pure Streak & Filter Computations**: Streak calculations use `Set` lookups over ISO dates/weeks and UTC date arithmetic (`Date.UTC`) to avoid DST bugs and keep rendering fast.
- **Minimal Network Traffic**: Filtering, searching, and sorting operate locally on cached state after the initial fetch; only mutations hit the REST API.
