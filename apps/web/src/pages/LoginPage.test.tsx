import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockFetch, renderWithProviders } from '../test/utils';
import { GuestRoute } from '../auth/ProtectedRoute';
import { LoginPage } from './AuthPages';

const user = {
  id: 'u1',
  email: 'alex@repladder.dev',
  displayName: 'Alex Rivera',
  weeklyGoal: 3,
  timezone: 'UTC',
  createdAt: '2026-01-01T00:00:00Z',
};

describe('<LoginPage>', () => {
  it('validates input before calling the API', async () => {
    const fetchMock = mockFetch(() => ({ body: {} }));
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a valid email address');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('shows the API error for wrong credentials', async () => {
    mockFetch(() => ({ status: 401, body: { message: 'Invalid email or password' } }));
    renderWithProviders(<LoginPage />, { route: '/login', path: '/login' });
    await userEvent.type(screen.getByLabelText('Email'), 'alex@repladder.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-password');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
  });

  it('stores the token and navigates home on success', async () => {
    mockFetch((url) =>
      url.endsWith('/auth/login') ? { body: { accessToken: 'jwt-123', user } } : { body: user },
    );
    renderWithProviders(<GuestRoute />, {
      route: '/login',
      path: '/login',
      children: [['', <LoginPage key="login" />]],
      extraRoutes: [['/', <p key="home">Home screen</p>]],
    });
    await userEvent.type(screen.getByLabelText('Email'), 'alex@repladder.dev');
    await userEvent.type(screen.getByLabelText('Password'), 'repladder-demo');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Home screen')).toBeInTheDocument();
    expect(localStorage.getItem('repladder.token')).toBe('jwt-123');
  });
});
