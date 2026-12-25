// @vitest-environment jsdom
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../src/client/App.js';
import {
  computeSummaryStats,
  getLocalIsoDate,
  toggleCheckInForDate,
} from '../src/shared/streaks.js';
import type { Loop } from '../src/shared/types.js';

describe('Looping App UI', () => {
  let loopsDb: Loop[];
  const today = getLocalIsoDate();

  beforeEach(() => {
    loopsDb = [
      {
        id: 'loop-1',
        title: 'Deep Work Focus',
        description: '90 minutes uninterrupted coding',
        category: 'focus',
        cadence: 'daily',
        priority: 'high',
        checkIns: [],
        archived: false,
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      },
      {
        id: 'loop-2',
        title: 'Evening Mobility',
        description: '15 minutes stretching',
        category: 'health',
        cadence: 'daily',
        priority: 'low',
        checkIns: [today],
        archived: false,
        createdAt: '2026-12-01T08:00:00.000Z',
        updatedAt: '2026-12-01T08:00:00.000Z',
      },
    ];

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';

        if (url.startsWith('/api/loops') && method === 'GET') {
          return new Response(
            JSON.stringify({
              loops: loopsDb,
              stats: computeSummaryStats(loopsDb, today),
              referenceDate: today,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        if (url === '/api/loops' && method === 'POST') {
          const body = JSON.parse(String(init?.body ?? '{}'));
          const created: Loop = {
            id: `loop-${loopsDb.length + 1}`,
            title: body.title,
            description: body.description ?? '',
            category: body.category,
            cadence: body.cadence,
            priority: body.priority,
            checkIns: [],
            archived: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          loopsDb = [created, ...loopsDb];
          return new Response(JSON.stringify({ loop: created }), {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        const toggleMatch = url.match(/^\/api\/loops\/([^/]+)\/toggle$/);
        if (toggleMatch && method === 'POST') {
          const id = decodeURIComponent(toggleMatch[1]);
          const body = JSON.parse(String(init?.body ?? '{}'));
          const target = loopsDb.find((l) => l.id === id)!;
          const toggled = toggleCheckInForDate(target, body.date ?? today);
          const updated: Loop = { ...target, checkIns: toggled.checkIns };
          loopsDb = loopsDb.map((l) => (l.id === id ? updated : l));
          return new Response(
            JSON.stringify({
              loop: updated,
              completed: toggled.completed,
              referenceDate: body.date ?? today,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } },
          );
        }

        const itemMatch = url.match(/^\/api\/loops\/([^/]+)$/);
        if (itemMatch && method === 'PATCH') {
          const id = decodeURIComponent(itemMatch[1]);
          const patch = JSON.parse(String(init?.body ?? '{}'));
          const target = loopsDb.find((l) => l.id === id)!;
          const updated: Loop = { ...target, ...patch };
          loopsDb = loopsDb.map((l) => (l.id === id ? updated : l));
          return new Response(JSON.stringify({ loop: updated }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        if (itemMatch && method === 'DELETE') {
          const id = decodeURIComponent(itemMatch[1]);
          loopsDb = loopsDb.filter((l) => l.id !== id);
          return new Response(JSON.stringify({ deleted: true, id }), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          });
        }

        return new Response(JSON.stringify({ error: 'Not found' }), {
          status: 404,
        });
      }),
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders stats, loops, and toggles check-in with live region announcement', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(await screen.findByText('Deep Work Focus')).toBeInTheDocument();
    expect(screen.getByTestId('stat-completed')).toHaveTextContent('1/2');

    const toggleBtn = screen.getByRole('button', {
      name: /Mark "Deep Work Focus" as complete/i,
    });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');

    await user.click(toggleBtn);

    expect(screen.getByTestId('stat-completed')).toHaveTextContent('2/2');
    expect(screen.getByRole('status')).toHaveTextContent(
      /Checked in "Deep Work Focus"/i,
    );
  });

  it('creates a new loop via the accessible modal dialog', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Deep Work Focus');
    await user.click(screen.getByRole('button', { name: /\+ New Loop/i }));

    const dialog = screen.getByRole('dialog', { name: /Create New Loop/i });
    await user.type(
      within(dialog).getByLabelText(/Title/i),
      'Weekly Architecture Review',
    );
    await user.type(
      within(dialog).getByLabelText(/Description/i),
      'Audit system design docs',
    );
    await user.selectOptions(within(dialog).getByLabelText(/Cadence/i), 'weekly');
    await user.click(within(dialog).getByRole('button', { name: 'Create Loop' }));

    expect(
      await screen.findByText('Weekly Architecture Review'),
    ).toBeInTheDocument();
    expect(screen.getByTestId('stat-active')).toHaveTextContent('3');
  });

  it('filters by search and status, and deletes with inline confirmation', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByText('Deep Work Focus');

    // Search filter
    await user.type(screen.getByLabelText(/Search/i), 'Mobility');
    expect(screen.queryByText('Deep Work Focus')).not.toBeInTheDocument();
    expect(screen.getByText('Evening Mobility')).toBeInTheDocument();

    // Clear search
    await user.click(screen.getByRole('button', { name: 'Clear search' }));
    expect(screen.getByText('Deep Work Focus')).toBeInTheDocument();

    // Delete with inline confirmation
    const card = screen.getByTestId('loop-card-loop-1');
    await user.click(within(card).getByRole('button', { name: 'Delete' }));
    await user.click(
      within(card).getByRole('button', { name: 'Confirm Delete' }),
    );

    expect(screen.queryByText('Deep Work Focus')).not.toBeInTheDocument();
    expect(screen.getByTestId('stat-active')).toHaveTextContent('1');
  });
});
