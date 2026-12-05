import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { ErrorBox, Logo } from '../components/ui';

function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-gradient-to-br from-stone-100 via-stone-100 to-ember-50 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Logo />
          <h1 className="mt-6 text-3xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-2 text-stone-600">{subtitle}</p>
        </div>
        <div className="card p-6 sm:p-8">{children}</div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.includes('@')) return setError(new Error('Enter a valid email address'));
    if (!password) return setError(new Error('Enter your password'));
    setBusy(true);
    try {
      await login(email.trim(), password);
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && from !== '/login' ? from : '/', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle="Your next session is already planned.">
      <form onSubmit={submit} className="space-y-4" noValidate>
        <ErrorBox error={error} />
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            className="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
        <p className="rounded-xl bg-stone-50 px-3 py-2 text-xs text-stone-600">
          Demo: <code>alex@repladder.dev</code> / <code>repladder-demo</code>
        </p>
      </form>
      <p className="mt-6 text-center text-sm text-stone-600">
        New here?{' '}
        <Link to="/register" className="font-semibold text-ember-700 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ displayName: '', email: '', password: '' });
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.displayName.trim()) return setError(new Error('Tell us what to call you'));
    if (!form.email.includes('@')) return setError(new Error('Enter a valid email address'));
    if (form.password.length < 8)
      return setError(new Error('Password must be at least 8 characters'));
    setBusy(true);
    try {
      await register(form.email.trim(), form.password, form.displayName.trim());
      navigate('/routines/new', { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  };

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [key]: e.target.value }),
  });

  return (
    <AuthShell
      title="Start climbing"
      subtitle="Log sets, follow the plan, watch the numbers go up."
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <ErrorBox error={error} />
        <div>
          <label className="label" htmlFor="displayName">
            Name
          </label>
          <input id="displayName" autoComplete="name" className="input" {...field('displayName')} />
        </div>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="input"
            {...field('email')}
          />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            className="input"
            {...field('password')}
          />
          <p className="mt-1 text-xs text-stone-500">At least 8 characters.</p>
        </div>
        <button type="submit" className="btn-primary w-full" disabled={busy}>
          {busy ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-stone-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-ember-700 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
