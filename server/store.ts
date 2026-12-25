import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { CreateLoopInput, Loop, UpdateLoopInput } from '../src/shared/types.js';
import {
  addDays,
  getLocalIsoDate,
  toggleCheckInForDate,
} from '../src/shared/streaks.js';

interface PersistedData {
  version: 1;
  loops: Loop[];
}

export interface LoopStoreOptions {
  filePath: string;
  seedIfMissing?: boolean;
}

function buildSeedLoops(today: string): Loop[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'loop-deep-work',
      title: 'Deep Work Focus Block',
      description:
        '90 minutes of uninterrupted architecture or coding work before checking chat.',
      category: 'focus',
      cadence: 'weekdays',
      priority: 'high',
      checkIns: [
        addDays(today, -6),
        addDays(today, -5),
        addDays(today, -4),
        addDays(today, -2),
        addDays(today, -1),
        today,
      ].sort(),
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'loop-pr-triage',
      title: 'Pull Request & Issue Triage',
      description:
        'Review open PRs, unblock teammates, and leave clear actionable feedback.',
      category: 'engineering',
      cadence: 'weekdays',
      priority: 'high',
      checkIns: [
        addDays(today, -4),
        addDays(today, -3),
        addDays(today, -2),
        addDays(today, -1),
      ].sort(),
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'loop-hydration-mobility',
      title: 'Hydration & Desk Mobility Reset',
      description:
        'Stretch shoulders/back and refill water bottle during afternoon break.',
      category: 'health',
      cadence: 'daily',
      priority: 'medium',
      checkIns: [
        addDays(today, -5),
        addDays(today, -4),
        addDays(today, -3),
        addDays(today, -2),
        addDays(today, -1),
        today,
      ].sort(),
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'loop-security-deps',
      title: 'Weekly Dependency & Security Audit',
      description:
        'Inspect outdated packages, review advisories, and verify CI checks are green.',
      category: 'operations',
      cadence: 'weekly',
      priority: 'medium',
      checkIns: [
        addDays(today, -21),
        addDays(today, -14),
        addDays(today, -7),
      ].sort(),
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'loop-reading-notes',
      title: 'Technical Reading & Synthesis',
      description:
        'Read one engineering RFC or paper section and capture key takeaways.',
      category: 'learning',
      cadence: 'daily',
      priority: 'low',
      checkIns: [addDays(today, -3), addDays(today, -1)].sort(),
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export class LoopStore {
  private readonly filePath: string;
  private readonly seedIfMissing: boolean;
  private initialized = false;
  private loops: Loop[] = [];
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(options: LoopStoreOptions) {
    this.filePath = path.resolve(options.filePath);
    this.seedIfMissing = options.seedIfMissing ?? true;
  }

  async init(): Promise<void> {
    if (this.initialized) return;

    await fs.mkdir(path.dirname(this.filePath), { recursive: true });

    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<PersistedData>;
      if (Array.isArray(parsed.loops)) {
        this.loops = parsed.loops;
      } else {
        this.loops = [];
      }
      this.initialized = true;
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === 'ENOENT') {
        this.loops = this.seedIfMissing ? buildSeedLoops(getLocalIsoDate()) : [];
        this.initialized = true;
        await this.persist();
      } else {
        throw err;
      }
    }
  }

  private async ensureInit(): Promise<void> {
    if (!this.initialized) {
      await this.init();
    }
  }

  private persist(): Promise<void> {
    const snapshot: PersistedData = {
      version: 1,
      loops: this.loops.map((loop) => ({
        ...loop,
        checkIns: [...loop.checkIns],
      })),
    };

    this.writeQueue = this.writeQueue.then(async () => {
      const dir = path.dirname(this.filePath);
      await fs.mkdir(dir, { recursive: true });
      const tmpPath = `${this.filePath}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`;
      const payload = JSON.stringify(snapshot, null, 2);
      await fs.writeFile(tmpPath, payload, { encoding: 'utf8', mode: 0o600 });
      await fs.rename(tmpPath, this.filePath);
    });

    return this.writeQueue;
  }

  async list(): Promise<Loop[]> {
    await this.ensureInit();
    return this.loops.map((l) => ({ ...l, checkIns: [...l.checkIns] }));
  }

  async getById(id: string): Promise<Loop | null> {
    await this.ensureInit();
    const found = this.loops.find((l) => l.id === id);
    return found ? { ...found, checkIns: [...found.checkIns] } : null;
  }

  async create(input: CreateLoopInput): Promise<Loop> {
    await this.ensureInit();
    const now = new Date().toISOString();
    const loop: Loop = {
      id: crypto.randomUUID(),
      title: input.title,
      description: input.description ?? '',
      category: input.category,
      cadence: input.cadence,
      priority: input.priority,
      checkIns: [],
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    this.loops.unshift(loop);
    await this.persist();
    return { ...loop, checkIns: [] };
  }

  async update(id: string, patch: UpdateLoopInput): Promise<Loop | null> {
    await this.ensureInit();
    const index = this.loops.findIndex((l) => l.id === id);
    if (index === -1) return null;

    const existing = this.loops[index];
    const updated: Loop = {
      ...existing,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    this.loops[index] = updated;
    await this.persist();
    return { ...updated, checkIns: [...updated.checkIns] };
  }

  async toggleCheckIn(
    id: string,
    referenceDate: string,
  ): Promise<{ loop: Loop; completed: boolean } | null> {
    await this.ensureInit();
    const index = this.loops.findIndex((l) => l.id === id);
    if (index === -1) return null;

    const existing = this.loops[index];
    const { checkIns, completed } = toggleCheckInForDate(existing, referenceDate);
    const updated: Loop = {
      ...existing,
      checkIns,
      updatedAt: new Date().toISOString(),
    };
    this.loops[index] = updated;
    await this.persist();
    return {
      loop: { ...updated, checkIns: [...updated.checkIns] },
      completed,
    };
  }

  async delete(id: string): Promise<boolean> {
    await this.ensureInit();
    const initialLength = this.loops.length;
    this.loops = this.loops.filter((l) => l.id !== id);
    if (this.loops.length === initialLength) return false;
    await this.persist();
    return true;
  }
}
