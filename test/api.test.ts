// test/api.test.ts — Zero-dependency integration tests with node:test
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { createApp } from '../src/app.ts';
import { TaskStatus } from '../src/types.ts';
import type { Task } from '../src/types.ts';

describe('zero-build-ts-api', () => {
  let server: Server;
  let baseUrl: string;

  before(async () => {
    server = createApp();
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;
    baseUrl = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve())),
    );
  });

  it('returns health status and timing header', async () => {
    const res = await fetch(`${baseUrl}/health`);
    assert.equal(res.status, 200);
    assert.ok(res.headers.get('x-response-time-ms'));
    const data = (await res.json()) as { status: string; runtime: string };
    assert.equal(data.status, 'ok');
    assert.equal(data.runtime, process.version);
  });

  it('creates, lists, updates, and deletes a task', async () => {
    const createRes = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Delete webpack config' }),
    });
    assert.equal(createRes.status, 201);
    const created = (await createRes.json()) as Task;
    assert.equal(created.status, TaskStatus.Todo);

    const listRes = await fetch(`${baseUrl}/tasks`);
    const listed = (await listRes.json()) as { items: Task[] };
    assert.equal(listed.items.length, 1);

    const patchRes = await fetch(`${baseUrl}/tasks/${created.id}/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: TaskStatus.Done }),
    });
    assert.equal(patchRes.status, 200);
    const updated = (await patchRes.json()) as Task;
    assert.equal(updated.status, TaskStatus.Done);

    const delRes = await fetch(`${baseUrl}/tasks/${created.id}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);
  });

  it('rejects invalid payloads and unknown statuses with 400', async () => {
    const badCreate = await fetch(`${baseUrl}/tasks`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ title: '   ' }),
    });
    assert.equal(badCreate.status, 400);

    const badStatus = await fetch(`${baseUrl}/tasks/missing/status`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'shipped' }),
    });
    assert.equal(badStatus.status, 400);
  });
});
