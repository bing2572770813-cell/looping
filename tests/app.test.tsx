import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import App from '../src/App';

describe('Looping Toolbox Workbench Integration (FR-01..FR-05 & A11y)', () => {
  it('renders semantic landmarks, search shortcut (Ctrl/Cmd+K), and switches tools', async () => {
    const user = userEvent.setup();
    render(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: /tool navigation/i })).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();

    // Default tool loads lazily
    expect(
      await screen.findByRole('heading', { name: /json formatter & diff/i }),
    ).toBeInTheDocument();

    // Keyboard shortcut Ctrl+K focuses search input
    await user.keyboard('{Control>}k{/Control}');
    const searchInput = screen.getByPlaceholderText(/search tools/i);
    expect(searchInput).toHaveFocus();

    // Search for JWT and open JWT Decoder
    await user.type(searchInput, 'jwt');
    const jwtButton = screen.getByRole('button', { name: /^jwt decoder$/i });
    await user.click(jwtButton);

    expect(await screen.findByRole('heading', { name: /jwt decoder/i })).toBeInTheDocument();
    // Prominent unverified signature warning must be visible
    expect(screen.getByText(/signatures are not verified/i)).toBeInTheDocument();
  });

  it('persists pinned favorites and light/dark theme toggle in localStorage', async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole('heading', { name: /json formatter & diff/i });

    // Toggle theme to dark
    const themeBtn = screen.getByRole('button', { name: /switch to dark theme/i });
    await user.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(window.localStorage.getItem('looping.toolbox.theme')).toBe('"dark"');

    // Pin Regex Tester
    const pinRegexBtn = screen.getByRole('button', { name: /^pin regex tester$/i });
    await user.click(pinRegexBtn);

    const savedPinned = JSON.parse(
      window.localStorage.getItem('looping.toolbox.pinned') ?? '[]',
    ) as string[];
    expect(savedPinned).toContain('regex-tester');
  });

  it('copies output and announces status via polite aria-live region', async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue(undefined);

    render(<App />);

    await screen.findByRole('heading', { name: /json formatter & diff/i });

    const copyBtn = screen.getByRole('button', { name: /copy formatted json to clipboard/i });
    await user.click(copyBtn);

    expect(writeText).toHaveBeenCalledTimes(1);
    await waitFor(() => {
      const statusRegion = document.querySelector('[aria-live="polite"]');
      expect(statusRegion?.textContent).toMatch(/copied formatted json/i);
    });
  });

  it('exercises Regex Tester, Case Converter, and UUID Generator UIs', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open Regex Tester
    await user.click(screen.getByRole('button', { name: /^regex tester$/i }));
    expect(await screen.findByRole('heading', { name: /regex tester/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /iso 8601 date/i }));
    expect(screen.getByText(/matches & capture groups/i)).toBeInTheDocument();

    // Open Case Converter
    await user.click(screen.getByRole('button', { name: /^case converter$/i }));
    expect(
      await screen.findByRole('heading', { name: /case & naming converter/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('getUserProfileHttpResponseV2')).toBeInTheDocument();

    // Open UUID Generator
    await user.click(screen.getByRole('button', { name: /^uuid generator$/i }));
    expect(
      await screen.findByRole('heading', { name: /uuid v4 generator/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/generated uuids \(5\)/i)).toBeInTheDocument();
  });
});
