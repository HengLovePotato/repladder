import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';

interface RenderOptions {
  route?: string;
  path?: string;
  /** Nested routes rendered through the element's <Outlet>; '' renders at `path`. */
  children?: Array<[string, ReactElement]>;
  extraRoutes?: Array<[string, ReactElement]>;
}

/** Renders UI inside the same providers the app uses, with a fresh query cache. */
export function renderWithProviders(
  ui: ReactElement,
  { route = '/', path = '*', children = [], extraRoutes = [] }: RenderOptions = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[route]}>
        <AuthProvider>
          <Routes>
            {children.length ? (
              <Route element={ui}>
                {children.map(([p, el]) => (
                  <Route key={p || 'self'} path={p || path} element={el} />
                ))}
              </Route>
            ) : (
              <Route path={path} element={ui} />
            )}
            {extraRoutes.map(([p, el]) => (
              <Route key={p} path={p} element={el} />
            ))}
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** Stubs global fetch with a handler that returns JSON responses. */
export function mockFetch(
  handler: (url: string, init: RequestInit) => { status?: number; body?: unknown },
) {
  const fn = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const { status = 200, body } = handler(String(input), init);
    return new Response(status === 204 ? null : JSON.stringify(body ?? {}), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  vi.stubGlobal('fetch', fn);
  return fn;
}
