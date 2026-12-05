import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { useUpdateProfile } from '../api/hooks';
import type { User } from '../api/types';
import { useAuth } from '../auth/useAuth';
import { ErrorBox, Spinner } from '../components/ui';

const COMMON_ZONES = [
  'UTC',
  'Europe/London',
  'Europe/Berlin',
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Asia/Kuala_Lumpur',
  'Asia/Singapore',
  'Asia/Tokyo',
  'Australia/Sydney',
];

function zones(current: string): string[] {
  const all =
    typeof Intl.supportedValuesOf === 'function'
      ? Intl.supportedValuesOf('timeZone')
      : COMMON_ZONES;
  return all.includes(current) ? all : [current, ...all];
}

export function SettingsPage() {
  const { user } = useAuth();
  if (!user) return <Spinner />;
  return <SettingsForm key={user.id} user={user} />;
}

function SettingsForm({ user }: { user: User }) {
  const { logout } = useAuth();
  const update = useUpdateProfile();
  const [displayName, setDisplayName] = useState(user.displayName);
  const [weeklyGoal, setWeeklyGoal] = useState(user.weeklyGoal);
  const [timezone, setTimezone] = useState(user.timezone);
  const browserZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    update.mutate({ displayName: displayName.trim(), weeklyGoal, timezone });
  };

  return (
    <div className="max-w-xl space-y-6">
      <h1 className="page-title">Settings</h1>
      <form onSubmit={submit} className="card space-y-5 p-5">
        <ErrorBox error={update.error} />
        {update.isSuccess && (
          <p role="status" className="rounded-xl bg-emerald-50 px-4 py-2 text-sm text-emerald-800">
            Saved.
          </p>
        )}
        <label className="block">
          <span className="label">Display name</span>
          <input
            className="input"
            value={displayName}
            maxLength={60}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>
        <label className="block">
          <span className="label">Weekly goal</span>
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={1}
              max={7}
              value={weeklyGoal}
              onChange={(e) => setWeeklyGoal(Number(e.target.value))}
              className="flex-1 accent-ember-600"
              aria-label="Workouts per week"
            />
            <span className="w-24 text-right font-bold tabular-nums">{weeklyGoal} / week</span>
          </div>
          <p className="mt-1 text-xs text-stone-500">
            Your streak counts the weeks in a row you hit this.
          </p>
        </label>
        <label className="block">
          <span className="label">Time zone</span>
          <select className="input" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            {zones(timezone).map((z) => (
              <option key={z} value={z}>
                {z}
              </option>
            ))}
          </select>
          {browserZone && browserZone !== timezone && (
            <button
              type="button"
              className="mt-1 text-xs font-semibold text-ember-700 hover:underline"
              onClick={() => setTimezone(browserZone)}
            >
              Use this device’s zone ({browserZone})
            </button>
          )}
          <p className="mt-1 text-xs text-stone-500">Weeks start on Monday in this zone.</p>
        </label>
        <div className="flex justify-end">
          <button
            type="submit"
            className="btn-primary"
            disabled={update.isPending || !displayName.trim()}
          >
            {update.isPending ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>

      <div className="card flex items-center justify-between p-5">
        <div>
          <p className="font-semibold">{user.email}</p>
          <p className="text-xs text-stone-500">Signed in</p>
        </div>
        <button type="button" className="btn-ghost" onClick={logout}>
          Sign out
        </button>
      </div>
      <p className="text-xs text-stone-500">
        RepLadder is open source. API docs are at{' '}
        <Link to="/api/docs" reloadDocument className="underline">
          /api/docs
        </Link>{' '}
        in development.
      </p>
    </div>
  );
}
