import type {
  Cat, CatRecord, HomeTask, Profiles, ReminderCategorySetting, ReminderGlobalSettings,
} from '../types/models';
import { defaultReminderCategorySettings, defaultReminderGlobalSettings, emptyProfiles } from './defaults';

export const STORAGE_KEY = '@nekoreco/state/v1';

export type PersistedState = {
  hasCompletedOnboarding: boolean;
  cats: Cat[];
  profiles: Profiles;
  records: CatRecord[];
  tasks: HomeTask[];
  reminderGlobal: ReminderGlobalSettings;
  reminderCategories: ReminderCategorySetting[];
};

export const initialState: PersistedState = {
  hasCompletedOnboarding: false,
  cats: [],
  profiles: emptyProfiles,
  records: [],
  tasks: [],
  reminderGlobal: defaultReminderGlobalSettings,
  reminderCategories: defaultReminderCategorySettings,
};

type StoredObject = Record<string, unknown>;
const isObject = (value: unknown): value is StoredObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isString = (value: unknown): value is string => typeof value === 'string';
const isOptionalString = (value: unknown) => value == null || isString(value);
const isCollection = (value: unknown, check: (item: StoredObject) => boolean) =>
  Array.isArray(value) && value.every((item: unknown) => isObject(item) && check(item));

export function validatePersistedState(value: unknown): PersistedState {
  if (!isObject(value)) throw new Error('Invalid stored app state');

  const loaded = { ...initialState, ...value };
  const profiles: unknown = loaded.profiles;
  const reminderGlobal: unknown = loaded.reminderGlobal;
  if (
    typeof loaded.hasCompletedOnboarding !== 'boolean' ||
    !isCollection(loaded.cats, (cat) =>
      isString(cat.id) && isString(cat.name) && isOptionalString(cat.photoUrl) &&
      isOptionalString(cat.birthDate) && isOptionalString(cat.adoptionDate),
    ) ||
    !isObject(profiles) ||
    !Object.keys(emptyProfiles).every((key) =>
      isCollection(profiles[key], (profile) => isString(profile.catId)),
    ) ||
    !isCollection(loaded.records, (record) =>
      isString(record.id) && isString(record.catId) &&
      isString(record.recordType) && isString(record.recordedAt),
    ) ||
    !isCollection(loaded.tasks, (task) => isString(task.id) && isString(task.status)) ||
    !isObject(reminderGlobal) ||
    typeof reminderGlobal.enabled !== 'boolean' ||
    !isString(reminderGlobal.defaultNotificationTime) ||
    !isCollection(loaded.reminderCategories, (setting) =>
      isString(setting.reminderType) && typeof setting.enabled === 'boolean' &&
      Array.isArray(setting.timings) && setting.timings.every(isString),
    )
  ) {
    throw new Error('Invalid stored app data');
  }

  return loaded;
}
