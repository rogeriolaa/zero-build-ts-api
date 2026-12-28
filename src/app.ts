// src/app.ts — Zero-dependency HTTP micro-API using node:http.
import { createServer } from 'node:http';
import type { Server } from 'node:http';
import { readJson, sendJson, withTiming } from './router.ts';
import { TaskStore } from './store.ts';
import { isTaskStatus } from './types.ts';
import type { CreateTaskInput, UpdateStatusInput } from './types.ts';

export function createApp(store = new TaskStore()): Server {
  const handle = withTiming(async (req, res) => {
    const method = req.method ?? 'GET';
    const url = new URL(req.url ?? '/', 'http://localhost');
    const path = url.pathname;

    if (method === 'GET' && path === '/health') {
      return sendJson(res, 200, { status: 'ok', runtime: process.version });
    }

    if (method === 'GET' && path === '/tasks') {
      return sendJson(res, 200, { items: store.list() });
    }

    if (method === 'POST' && path === '/tasks') {
      try {
        const body = await readJson<CreateTaskInput>(req);
        if (!body.title || typeof body.title !== 'string' || !body.title.trim()) {
          return sendJson(res, 400, { error: 'title is required' });
        }
        return sendJson(res, 201, store.create(body));
      } catch {
        return sendJson(res, 400, { error: 'invalid JSON body' });
      }
    }

    const statusMatch = /^\/tasks\/([^/]+)\/status$/.exec(path);
    if (method === 'PATCH' && statusMatch) {
      try {
        const body = await readJson<UpdateStatusInput>(req);
        if (!isTaskStatus(body.status)) {
          return sendJson(res, 400, { error: 'invalid status' });
        }
        const updated = store.updateStatus(statusMatch[1], body.status);
        if (!updated) return sendJson(res, 404, { error: 'task not found' });
        return sendJson(res, 200, updated);
      } catch {
        return sendJson(res, 400, { error: 'invalid JSON body' });
      }
    }

    const idMatch = /^\/tasks\/([^/]+)$/.exec(path);
    if (method === 'DELETE' && idMatch) {
      const removed = store.remove(idMatch[1]);
      if (!removed) return sendJson(res, 404, { error: 'task not found' });
      return sendJson(res, 200, { deleted: true, id: idMatch[1] });
    }

    sendJson(res, 404, { error: 'route not found' });
  });

  return createServer((req, res) => {
    Promise.resolve(handle(req, res, {})).catch((err: unknown) => {
      const message = err instanceof Error ? err.message : 'unexpected error';
      sendJson(res, 500, { error: message });
    });
  });
}
