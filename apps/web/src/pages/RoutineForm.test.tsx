import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Exercise } from '../api/types';
import { mockFetch, renderWithProviders } from '../test/utils';
import { RoutineForm } from './RoutineEditorPage';

const exercises: Exercise[] = [
  { id: 'e1', name: 'Bench Press', muscleGroup: 'CHEST', equipment: 'BARBELL', custom: false },
  { id: 'e2', name: 'Barbell Row', muscleGroup: 'BACK', equipment: 'BARBELL', custom: false },
];

describe('<RoutineForm>', () => {
  it('lists validation problems instead of submitting', async () => {
    const fetchMock = mockFetch(() => ({ body: exercises }));
    renderWithProviders(<RoutineForm initial={{ name: '', notes: '', slots: [] }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save routine' }));
    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Give the routine a name.');
    expect(alert).toHaveTextContent('Add at least one exercise.');
    expect(fetchMock.mock.calls.every(([, init]) => (init?.method ?? 'GET') === 'GET')).toBe(true);
  });

  it('adds exercises from the picker and submits the routine', async () => {
    const fetchMock = mockFetch((_url, init) =>
      init.method === 'POST'
        ? { status: 201, body: { id: 'r1', name: 'Push', exercises: [] } }
        : { body: exercises },
    );
    renderWithProviders(<RoutineForm initial={{ name: '', notes: '', slots: [] }} />, {
      extraRoutes: [['/routines/r1', <p key="detail">Routine page</p>]],
      route: '/routines/new',
      path: '/routines/new',
    });

    await userEvent.type(screen.getByPlaceholderText('e.g. Push day'), 'Push');
    const list = await screen.findByRole('list', { name: 'Exercises' });
    await userEvent.click(within(list).getByRole('button', { name: /Bench Press/ }));
    expect(screen.getAllByTestId('slot')).toHaveLength(1);

    const maxReps = screen.getByLabelText('Bench Press Max reps');
    await userEvent.clear(maxReps);
    await userEvent.type(maxReps, '8');
    await userEvent.click(screen.getByRole('button', { name: 'Save routine' }));

    expect(await screen.findByText('Routine page')).toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST')!;
    expect(JSON.parse(String(post[1]!.body))).toMatchObject({
      name: 'Push',
      exercises: [{ exerciseId: 'e1', repMin: 6, repMax: 8, targetSets: 3 }],
    });
  });
});
