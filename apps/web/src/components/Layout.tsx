import { Link, NavLink, Outlet, useLocation } from 'react-router';
import { useActiveWorkout } from '../api/hooks';
import { useAuth } from '../auth/useAuth';
import { duration } from '../lib/format';
import { DumbbellIcon, HistoryIcon, HomeIcon, ListIcon, LogoutIcon, SettingsIcon } from './icons';
import { Logo } from './ui';

const NAV = [
  { to: '/', label: 'Today', icon: HomeIcon, end: true },
  { to: '/routines', label: 'Routines', icon: ListIcon },
  { to: '/history', label: 'History', icon: HistoryIcon },
  { to: '/exercises', label: 'Exercises', icon: DumbbellIcon },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

function ActiveWorkoutBanner() {
  const { data } = useActiveWorkout();
  const location = useLocation();
  const workout = data?.workout;
  if (!workout || location.pathname === `/workouts/${workout.id}`) return null;
  const done = workout.exercises.reduce((n, e) => n + e.sets.filter((s) => s.completed).length, 0);
  const total = workout.exercises.reduce((n, e) => n + e.sets.length, 0);

  return (
    <Link
      to={`/workouts/${workout.id}`}
      className="mb-6 flex items-center justify-between gap-3 rounded-2xl bg-ink px-4 py-3 text-white shadow-md hover:bg-stone-800"
    >
      <span className="flex items-center gap-3">
        <span className="relative flex h-2.5 w-2.5">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember-500 opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-ember-500" />
        </span>
        <span>
          <span className="block text-sm font-semibold">{workout.name} in progress</span>
          <span className="block text-xs text-stone-300">
            {done}/{total} sets · {duration(workout.startedAt, null)}
          </span>
        </span>
      </span>
      <span className="text-sm font-semibold text-ember-500">Resume →</span>
    </Link>
  );
}

export function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-dvh pb-24 sm:pb-10">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
          <Link to="/" aria-label="RepLadder home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="hidden items-center gap-1 sm:flex">
            {NAV.map(({ to, label, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    isActive ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-stone-600 md:inline">{user?.displayName}</span>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg p-2 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogoutIcon />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6">
        <ActiveWorkoutBanner />
        <Outlet />
      </main>

      <nav
        aria-label="Main mobile"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${
                isActive ? 'text-ember-600' : 'text-stone-500'
              }`
            }
          >
            <Icon size={22} />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
