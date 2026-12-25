# Requirements Analysis / Product Requirements Document (PRD)

## 1. Product Overview

**Looping** is a lightweight, self-hosted Habit & Workflow Loop Tracker web application designed to help individuals and engineers consistently execute recurring routines ("loops"), log daily or weekly check-ins, track streaks, and monitor completion rates without external SaaS dependencies.

## 2. Target Users

| Persona | Profile | Primary Goals |
| --- | --- | --- |
| **Software Engineers & Technical Leads** | Manage recurring engineering ceremonies (PR triage, deep-work focus blocks, weekly dependency/security audits, RFC reading). | Keep recurring operational habits visible, prioritize pending items, and maintain multi-day/week consistency. |
| **Knowledge Workers & Makers** | Balance focused work, learning routines, and personal health habits (hydration, desk mobility). | Quickly check in on daily or weekday routines from desktop or mobile with minimal friction. |
| **Self-Hosters & Local-First Users** | Prefer fast, zero-account, privacy-preserving tools with transparent local data storage. | Run a single lightweight service locally with safe file-based persistence and zero external tracking. |

## 3. Core User Stories

- **US-1 — Create & Manage Loops**: As a user, I want to create, edit, archive/restore, and delete recurring loops with a title, optional description, category, cadence, and priority so that my tracker mirrors my real workflow.
- **US-2 — One-Click Check-Ins**: As a user, I want to toggle completion for the current period (today for daily/weekday loops, current ISO week for weekly loops) and immediately see updated status and streak counts.
- **US-3 — Streak & Progress Visibility**: As a user, I want to see my current streak, longest historical streak, 7-day activity dots, recent completion rate, and overall dashboard KPIs so I can stay motivated and spot slipping habits.
- **US-4 — Fast Search, Filtering & Sorting**: As a user, I want to search by keyword and filter by status (`Active`, `Pending`, `Completed`, `Archived`, `All`), category, and priority—and sort by priority/due state, streak, recently updated, or title—so I can focus on what matters next.
- **US-5 — Safe Local Persistence**: As a user, I want my loops and check-in history persisted reliably to disk across server restarts, with sensible starter examples on first launch so I can explore the app immediately.
- **US-6 — Accessible Keyboard & Screen Reader Support**: As a keyboard or screen-reader user, I want to navigate landmarks, open/close dialogs with the keyboard, read progress indicators, and hear clear status confirmations for every mutation.

## 4. Functional Requirements

### FR-1: Loop Lifecycle Management
- **FR-1.1**: Users can create a loop with:
  - `title` (required, 1–120 characters)
  - `description` (optional, up to 500 characters)
  - `category` (`engineering`, `focus`, `health`, `learning`, `operations`, `personal`; default `engineering`)
  - `cadence` (`daily`, `weekdays`, `weekly`; default `daily`)
  - `priority` (`high`, `medium`, `low`; default `medium`)
- **FR-1.2**: Users can edit any loop metadata field (`title`, `description`, `category`, `cadence`, `priority`).
- **FR-1.3**: Users can archive active loops and restore archived loops without losing historical check-in data.
- **FR-1.4**: Users can permanently delete a loop with an explicit inline confirmation step to prevent accidental loss.

### FR-2: Check-In & Streak Engine
- **FR-2.1**: Toggling a loop check-in records or removes completion for the active period:
  - `daily` and `weekdays`: toggles the specific `YYYY-MM-DD` reference date.
  - `weekly`: toggles completion for the ISO week (Monday–Sunday) containing the reference date.
- **FR-2.2**: Current streak calculation respects cadence rules (skipping weekends for `weekdays`, evaluating consecutive ISO weeks for `weekly`) and does not prematurely reset to `0` if the immediately preceding period was completed and today's check-in is still pending.
- **FR-2.3**: Longest historical streak is computed across all recorded check-ins.
- **FR-2.4**: Recent completion rate percentage is computed over a rolling cadence-appropriate window (`14` days for `daily`, `10` weekdays for `weekdays`, `4` ISO weeks for `weekly`).
- **FR-2.5**: Each loop card displays a 7-day activity strip showing check-in status over the trailing 7 calendar days.

### FR-3: Dashboard KPIs, Filtering & Sorting
- **FR-3.1**: Dashboard displays summary KPIs across all loops: active loop count, completed count for the current period with visual completion percentage bar, best active streak, total check-ins logged, and archived count.
- **FR-3.2**: Users can filter loops by keyword search (matching title, description, and category), status (`active`, `pending`, `completed`, `archived`, `all`), category, and priority, and reset filters in one click.
- **FR-3.3**: Users can sort loops by `priority` (pending items first, then `high -> medium -> low`, then recently updated), `streak` (highest current streak), `updated`, `created`, or `title` (A–Z).

### FR-4: Persistence & First-Run Seeding
- **FR-4.1**: All mutations persist immediately to a configurable local JSON data file (`DATA_FILE`, defaulting to `data/loops.json`).
- **FR-4.2**: On first launch when the data file does not exist, the server seeds 5 representative starter loops unless disabled via `SEED_DATA=false`.

## 5. Non-Functional Requirements

### NFR-1: Accessibility (WCAG 2.1 AA)
- **Semantic Landmarks**: Use `<header>`, `<main id="main-content">`, `<footer>`, headings hierarchy, and a visible-on-focus "Skip to main content" link.
- **Keyboard Operability**: All controls (check-in toggle, filters, modal dialog, inline delete confirmation) are fully operable via keyboard (`Tab`, `Enter`, `Space`, `Escape`), with clear `:focus-visible` outlines.
- **Screen Reader Semantics**: Labeled form controls, `role="dialog"` / `aria-modal="true"` for modals, `role="progressbar"` with `aria-valuenow`/`aria-valuemin`/`aria-valuemax` for progress bars, and polite/assertive ARIA live regions (`role="status"` and `role="alert"`) for feedback and errors.
- **Motion & Contrast**: Maintain WCAG AA text/surface contrast and honor `prefers-reduced-motion: reduce`.

### NFR-2: Performance
- **Lightweight Bundle**: Keep frontend dependencies minimal (React + React DOM + custom semantic CSS; no heavy component libraries) for fast initial load and low memory overhead.
- **Responsive UI**: Client-side memoized filtering, sorting, and KPI derivation (`useMemo`) ensure instant (<16 ms) interaction on search/filter changes without redundant network round-trips.
- **Low-Latency API**: In-memory read cache backed by serialized asynchronous disk writes keeps API responses fast under local workloads.

### NFR-3: Security
- **Input Validation & Sanitization**: Strictly validate all path parameters, query parameters, and JSON payloads on the server using allowlists, type checks, calendar date verification (`YYYY-MM-DD`), length caps (`120` chars title, `500` chars description), and control-character stripping.
- **HTTP Hardening**: Disable `x-powered-by` and emit defensive headers (`Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`).
- **Payload & Error Safety**: Enforce a `32kb` JSON request body limit (returning `413` on overflow), reject malformed JSON with `400`, and return generic `500` error responses without leaking stack traces or filesystem paths.
- **Safe File Permissions**: Write persisted JSON files with restrictive permissions (`0o600`) using atomic temp-file replacement.

## 6. Out of Scope (v1)

- Multi-user authentication, accounts, OAuth, or role-based access control.
- Cloud sync, multi-device conflict resolution, or external database engines (PostgreSQL/SQLite).
- Push notifications, email reminders, or calendar integrations.
- Custom cron expressions or sub-daily/multi-check-in-per-day targets.
- CSV/JSON import/export UI and historical data analytics charts beyond the 7-day strip and rolling completion rate.
