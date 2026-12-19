import { initialState, validatePersistedState } from '../persistedState';

describe('validatePersistedState', () => {
  const profile = { id: 'profile', catId: 'cat', createdAt: '2026-12-19', updatedAt: '2026-12-19' };
  const record = { ...profile, id: 'record', recordedAt: '2026-12-19T00:00:00.000Z' };

  it('keeps defaults for missing top-level fields in older saves', () => {
    expect(validatePersistedState({ hasCompletedOnboarding: true })).toEqual({
      ...initialState,
      hasCompletedOnboarding: true,
    });
  });

  it('keeps valid saved profile fields and records, including optional nulls', () => {
    const saved = {
      ...initialState,
      profiles: { ...initialState.profiles, medical: [{ ...profile, nextVaccineDate: null }] },
      records: [{ ...record, recordType: 'weight', weightKg: 4.2 }],
    };
    expect(validatePersistedState(saved)).toEqual(saved);
  });

  it.each([
    { profiles: {} },
    { profiles: { ...initialState.profiles, medical: null } },
    { profiles: { ...initialState.profiles, food: [null] } },
    { profiles: { ...initialState.profiles, medical: [{ ...profile, nextVaccineDate: 42 }] } },
    { profiles: { ...initialState.profiles, care: [{ ...profile, personality: {} }] } },
    { cats: [null] },
    { records: [{ id: 'record', catId: 'cat', recordType: 'insurance' }] },
    { records: [{ ...record, recordType: 'memo', memoCategory: 'other', body: {} }] },
    { records: [{ ...record, recordType: 'hospital_visit', visitedAt: '2026-12-19', nextVisitDate: {} }] },
    { tasks: {} },
    { reminderGlobal: null },
    { reminderCategories: [{ reminderType: 'vaccine', enabled: true, timings: null }] },
  ])('rejects malformed saved collections and settings (%j)', (invalid) => {
    expect(() => validatePersistedState(invalid)).toThrow('Invalid stored app data');
  });
});
