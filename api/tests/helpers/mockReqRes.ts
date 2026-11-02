import { vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';

export interface MockResponse extends VercelResponse {
  statusCode: number;
  body: unknown;
}

/**
 * Creates a fake VercelResponse that tracks status code and JSON body.
 * Supports the common pattern: res.status(xxx).json({...})
 */
export function makeMockResponse(): MockResponse {
  const self: Record<string, unknown> = {
    statusCode: 200,
    body: undefined,
  };

  self.status = vi.fn().mockImplementation((code: number) => {
    self.statusCode = code;
    return self;
  });

  self.json = vi.fn().mockImplementation((data: unknown) => {
    self.body = data;
    return self;
  });

  self.setHeader = vi.fn().mockReturnValue(self);
  self.end = vi.fn().mockReturnValue(self);
  self.send = vi.fn().mockReturnValue(self);

  return self as unknown as MockResponse;
}

/**
 * Creates a fake VercelRequest with sensible defaults.
 */
export function makeMockRequest(
  overrides: {
    method?: string;
    headers?: Record<string, string>;
    query?: Record<string, string | string[]>;
    body?: unknown;
    params?: Record<string, string>;
  } = {},
): VercelRequest {
  return {
    method: overrides.method ?? 'GET',
    headers: overrides.headers ?? {},
    query: overrides.query ?? {},
    body: overrides.body ?? undefined,
    params: overrides.params ?? {},
    socket: { remoteAddress: '127.0.0.1' },
  } as unknown as VercelRequest;
}
