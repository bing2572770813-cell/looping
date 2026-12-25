import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../server/app.js';
import { LoopStore } from '../server/store.js';

describe('Looping REST API', () => {
  let tmpDir: string;
  let dataFile: string;

  beforeEach(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'looping-api-test-'));
    dataFile = path.join(tmpDir, 'loops.json');
  });

  afterEach(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it('sets security headers and serves health check', async () => {
    const store = new LoopStore({ filePath: dataFile, seedIfMissing: false });
    const app = createApp({ store });

    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
  });

  it('supports full CRUD, check-in toggle, filtering, and atomic persistence across restarts', async () => {
    const store1 = new LoopStore({ filePath: dataFile, seedIfMissing: false });
    const app1 = createApp({ store: store1 });

    // Create
    const createdRes = await request(app1).post('/api/loops').send({
      title: 'Daily Code Review',
      description: 'Review teammate PRs before noon',
      category: 'engineering',
      cadence: 'daily',
      priority: 'high',
    });
    expect(createdRes.status).toBe(201);
    const id = createdRes.body.loop.id as string;
    expect(createdRes.body.loop.title).toBe('Daily Code Review');

    // Toggle check-in on specific date
    const toggleRes = await request(app1)
      .post(`/api/loops/${id}/toggle`)
      .send({ date: '2026-12-24' });
    expect(toggleRes.status).toBe(200);
    expect(toggleRes.body.completed).toBe(true);
    expect(toggleRes.body.loop.checkIns).toEqual(['2026-12-24']);

    // Update
    const patchRes = await request(app1)
      .patch(`/api/loops/${id}`)
      .send({ priority: 'medium', archived: true });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.loop.priority).toBe('medium');
    expect(patchRes.body.loop.archived).toBe(true);

    // Reload from disk in a brand-new LoopStore instance
    const store2 = new LoopStore({ filePath: dataFile, seedIfMissing: false });
    const app2 = createApp({ store: store2 });

    const archivedList = await request(app2).get(
      '/api/loops?status=archived&date=2026-12-24',
    );
    expect(archivedList.status).toBe(200);
    expect(archivedList.body.loops).toHaveLength(1);
    expect(archivedList.body.loops[0].id).toBe(id);
    expect(archivedList.body.stats.archivedCount).toBe(1);

    // Delete
    const delRes = await request(app2).delete(`/api/loops/${id}`);
    expect(delRes.status).toBe(200);
    expect(delRes.body.deleted).toBe(true);

    const notFound = await request(app2).get(`/api/loops/${id}`);
    expect(notFound.status).toBe(404);
  });

  it('rejects malformed JSON, invalid inputs, and unsafe IDs cleanly without leaking internals', async () => {
    const store = new LoopStore({ filePath: dataFile, seedIfMissing: false });
    const app = createApp({ store });

    const badJson = await request(app)
      .post('/api/loops')
      .set('Content-Type', 'application/json')
      .send('{ invalid json');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error).toBe('Invalid JSON payload.');

    const invalidBody = await request(app).post('/api/loops').send({ title: '' });
    expect(invalidBody.status).toBe(400);

    const badId = await request(app).get('/api/loops/bad$id!');
    expect(badId.status).toBe(400);
    expect(badId.body.error).toBe('Invalid loop ID.');

    const unknownApi = await request(app).get('/api/does-not-exist');
    expect(unknownApi.status).toBe(404);
  });
});
