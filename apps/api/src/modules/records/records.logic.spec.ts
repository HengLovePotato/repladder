import { RecordType } from './personal-record.entity';
import { detectRecords, estimateOneRepMax, summariseSession } from './records.logic';

describe('estimateOneRepMax', () => {
  it('returns the weight itself for a single', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  it('uses the Epley formula for multiple reps', () => {
    // 100 × (1 + 5/30) = 116.67 → 116.7
    expect(estimateOneRepMax(100, 5)).toBe(116.7);
  });

  it.each([
    [0, 5],
    [100, 0],
    [100, 13],
  ])('returns null for unreliable input (%p kg × %p)', (w, r) => {
    expect(estimateOneRepMax(w, r)).toBeNull();
  });
});

describe('summariseSession', () => {
  it('finds the heaviest set, the best e1RM and the total volume', () => {
    const s = summariseSession([
      { weightKg: 100, reps: 5 },
      { weightKg: 105, reps: 2 },
      { weightKg: 100, reps: 6 },
    ]);
    expect(s.maxWeight).toEqual({ value: 105, weightKg: 105, reps: 2 });
    expect(s.bestE1rm?.value).toBe(120); // 100 × (1 + 6/30)
    expect(s.volumeKg).toBe(1310);
  });

  it('prefers more reps when the top weight ties', () => {
    const s = summariseSession([
      { weightKg: 80, reps: 3 },
      { weightKg: 80, reps: 5 },
    ]);
    expect(s.maxWeight?.reps).toBe(5);
  });
});

describe('detectRecords', () => {
  const none = { maxWeightKg: null, bestE1rmKg: null, bestSessionVolumeKg: null };

  it('reports nothing for a first-ever session (baseline only)', () => {
    expect(detectRecords([{ weightKg: 100, reps: 5 }], none)).toEqual([]);
  });

  it('reports each record type that beats the previous best', () => {
    const records = detectRecords(
      [
        { weightKg: 102.5, reps: 5 },
        { weightKg: 100, reps: 5 },
      ],
      {
        maxWeightKg: 100,
        bestE1rmKg: 116.7,
        bestSessionVolumeKg: 1000,
      },
    );
    expect(records.map((r) => r.type)).toEqual([
      RecordType.MAX_WEIGHT,
      RecordType.EST_1RM,
      RecordType.SESSION_VOLUME,
    ]);
    expect(records[0]).toMatchObject({ value: 102.5, previousValue: 100, reps: 5 });
  });

  it('does not report ties', () => {
    const records = detectRecords([{ weightKg: 100, reps: 5 }], {
      maxWeightKg: 100,
      bestE1rmKg: 116.7,
      bestSessionVolumeKg: 500,
    });
    expect(records).toEqual([]);
  });
});
