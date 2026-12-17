import { initialState, validatePersistedState } from '../persistedState';

describe('validatePersistedState', () => {
  it('keeps defaults for missing top-level fields in older saves', () => {
    expect(validatePersistedState({ hasCompletedOnboarding: true })).toEqual({
      ...initialState,
      hasCompletedOnboarding: true,
    });
  });

  it.each([
    { profiles: {} },
    { profiles: { ...initialState.profiles, medical: null } },
    { profiles: { ...initialState.profiles, food: [null] } },
    { cats: [null] },
    { records: [{ id: 'record', catId: 'cat', recordType: 'insurance' }] },
    { tasks: {} },
    { reminderGlobal: null },
    { reminderCategories: [{ reminderType: 'vaccine', enabled: true, timings: null }] },
  ])('rejects malformed saved collections and settings (%j)', (invalid) => {
    expect(() => validatePersistedState(invalid)).toThrow('Invalid stored app data');
  });
});
