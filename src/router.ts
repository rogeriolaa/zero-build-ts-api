// src/router.ts — Minimal HTTP helpers + HOF timing wrapper (no decorators).
import type { IncomingMessage, ServerResponse } from 'node:http';

export type Handler = (
  req: IncomingMessage,
  res: ServerResponse,
  params: Record<string, string>,
) => Promise<void> | void;

export function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
  });
  res.end(body);
}

export async function readJson<T>(req: IncomingMessage): Promise<T> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf-8').trim();
  if (!raw) throw new SyntaxError('Empty JSON body');
  return JSON.parse(raw) as T;
}

// Explicit higher-order wrapper instead of @Timed() decorator
export function withTiming(handler: Handler): Handler {
  return async (req, res, params) => {
    const start = performance.now();
    const origWriteHead = res.writeHead.bind(res);
    res.writeHead = ((statusCode: number, ...rest: unknown[]) => {
      const elapsed = (performance.now() - start).toFixed(2);
      res.setHeader('x-response-time-ms', elapsed);
      return (origWriteHead as (...args: unknown[]) => ServerResponse)(statusCode, ...rest);
    }) as ServerResponse['writeHead'];
    await handler(req, res, params);
  };
}
