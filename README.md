# Looping — Habit & Workflow Loop Tracker

**Looping** is a modern, accessible, and fast Habit & Workflow Loop Tracker built with React, TypeScript, Vite, and Express. Track recurring engineering workflows and daily habits, log check-ins, build streaks, and monitor completion progress with safe local atomic JSON persistence.

## Features

- **Loop & Task Management**: Create, edit, archive/restore, and delete recurring workflow loops and habits with title, description, category (`Engineering`, `Focus`, `Health`, `Learning`, `Operations`, `Personal`), cadence (`Daily`, `Weekdays`, `Weekly`), and priority (`High`, `Medium`, `Low`).
- **Progress & Streak Tracking**: Interactive check-in toggles with automatic current & longest streak calculation (respecting daily, weekday-only, and ISO weekly cadences), 7-day activity indicators, completion rate progress bars, and dashboard summary cards.
- **Filtering, Search & Views**: Instant keyword search, status tabs (`Active`, `Pending`, `Completed`, `Archived`, `All`), category and priority filters, and sorting by priority, streak, recently updated, or title.
- **Persistence & REST API**: Lightweight Express backend with serialized, atomic temp-file + `rename` JSON storage (`data/loops.json`) and initial sample loops on first launch.
- **Accessibility & Security**:
  - Semantic HTML landmarks (`<header>`, `<main>`, `<footer>`), skip-to-content link, keyboard-accessible modal dialogs, visible `:focus-visible` outlines, labeled form controls, and ARIA live regions (`role="status"` / `role="alert"`).
  - Strict input validation & sanitization, security headers (`CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), safe JSON payload limits, and clean error handling without leaking internals.

## Quick Start

### Prerequisites

- Node.js `>= 20` (tested on Node 22)
- npm `>= 10`

### Installation

```bash
npm install
```

### Development Mode

Runs both the Express API server (port `3001`) and the Vite dev server (port `5173`, proxying `/api` to `3001`):

```bash
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

### Production Build & Run

```bash
npm run build
npm start
```

The production server serves both the REST API and the built frontend on `http://localhost:3001` (configurable via `PORT`, `HOST`, `DATA_FILE`, and `SEED_DATA=false`).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Run backend API and Vite frontend together in watch mode |
| `npm run build` | Build frontend (`dist/client`) and compile backend (`dist/server`) |
| `npm start` | Start production server from `dist/` |
| `npm run typecheck` | Run strict TypeScript checks across client, server, and tests |
| `npm test` | Run unit, API integration, and UI tests via Vitest |

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/loops` | List loops with optional `search`, `status`, `category`, `priority`, `sort`, `date` query params + summary `stats` |
| `GET` | `/api/loops/:id` | Fetch a single loop by ID |
| `POST` | `/api/loops` | Create a new loop |
| `PATCH` | `/api/loops/:id` | Update loop fields or toggle `archived` |
| `POST` | `/api/loops/:id/toggle` | Toggle check-in completion for `{ date?: "YYYY-MM-DD" }` |
| `DELETE` | `/api/loops/:id` | Permanently delete a loop |
