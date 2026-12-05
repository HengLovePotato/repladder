import { describe, expect, it, vi } from 'vitest';
import { mockFetch } from '../test/utils';
import { api, ApiError, setUnauthorizedHandler, tokenStore } from './client';

describe('api client', () => {
  it('sends the stored bearer token and JSON body', async () => {
    tokenStore.set('abc');
    const fetchMock = mockFetch(() => ({ body: { ok: true } }));
    await expect(api('/things', { method: 'POST', body: { a: 1 } })).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/things');
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer abc',
      'Content-Type': 'application/json',
    });
    expect(init?.body).toBe('{"a":1}');
  });

  it('turns validation errors into an ApiError with details', async () => {
    mockFetch(() => ({
      status: 400,
      body: { message: ['name is too short', 'reps must be positive'] },
    }));
    const err = (await api('/x').catch((e: unknown) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(400);
    expect(err.message).toBe('name is too short. reps must be positive');
    expect(err.details).toHaveLength(2);
  });

  it('reports network failures in plain words', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(api('/x')).rejects.toThrow('Cannot reach the server');
  });

  it('signs out when a signed-in request gets 401', async () => {
    tokenStore.set('expired');
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    mockFetch(() => ({ status: 401, body: { message: 'Invalid or expired token' } }));
    await expect(api('/me')).rejects.toThrow('Invalid or expired token');
    expect(handler).toHaveBeenCalledOnce();
  });

  it('does not treat a failed login as an expired session', async () => {
    tokenStore.set('old');
    const handler = vi.fn();
    setUnauthorizedHandler(handler);
    mockFetch(() => ({ status: 401, body: { message: 'Invalid email or password' } }));
    await expect(api('/auth/login', { method: 'POST', body: {} })).rejects.toThrow();
    expect(handler).not.toHaveBeenCalled();
  });
});
