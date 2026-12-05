import { describe, expect, it } from 'vitest';
import { clock, duration, kg, recordValue, relativeDays, volume } from './format';

describe('format helpers', () => {
  it('formats kilograms without trailing zeros', () => {
    expect(kg(60)).toBe('60');
    expect(kg(62.5)).toBe('62.5');
    expect(kg(23.75)).toBe('23.75');
    expect(kg(null)).toBe('–');
  });

  it('switches large volumes to tonnes', () => {
    expect(volume(4586)).toBe('4,586 kg');
    expect(volume(12_700)).toBe('12.7 t');
  });

  it('describes how long ago something happened', () => {
    const now = new Date('2026-12-06T12:00:00Z');
    expect(relativeDays('2026-12-06T08:00:00Z', now)).toBe('today');
    expect(relativeDays('2026-12-05T08:00:00Z', now)).toBe('yesterday');
    expect(relativeDays('2026-12-02T12:00:00Z', now)).toBe('4 days ago');
    expect(relativeDays('2026-11-20T12:00:00Z', now)).toBe('2 weeks ago');
  });

  it('formats durations and rest clocks', () => {
    expect(duration('2026-12-06T10:00:00Z', '2026-12-06T10:52:00Z')).toBe('52 min');
    expect(duration('2026-12-06T10:00:00Z', '2026-12-06T11:05:00Z')).toBe('1 h 05 min');
    expect(clock(150)).toBe('2:30');
    expect(clock(-3)).toBe('0:00');
  });

  it('formats record values by type', () => {
    expect(recordValue('MAX_WEIGHT', 100, 3)).toBe('100 kg × 3');
    expect(recordValue('EST_1RM', 116.7, 5)).toBe('116.7 kg');
    expect(recordValue('SESSION_VOLUME', 2400, null)).toBe('2,400 kg');
  });
});
