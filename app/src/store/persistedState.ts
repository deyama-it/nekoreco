import type {
  Cat, CatRecord, HomeTask, Profiles, ReminderCategorySetting, ReminderGlobalSettings,
  RecordType,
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
const hasOptionalStrings = (item: StoredObject, fields: readonly string[]) =>
  fields.every((field) => isOptionalString(item[field]));

const profileTextFields = {
  medical: [
    'primaryHospitalName', 'primaryDoctorName', 'hospitalPhoneNumber', 'medicalHistory',
    'sterilizationStatus', 'latestVaccineDate', 'nextVaccineDate', 'latestDewormingDate',
    'nextDewormingDate', 'latestHospitalVisitDate', 'nextHospitalVisitDate', 'medicalNote',
  ],
  food: ['regularFood', 'favoriteFood', 'dislikedFood', 'foodAllergies', 'foodNote'],
  insurance: ['insuranceName', 'insurancePlan', 'insurancePolicyNumber', 'insuranceNote'],
  care: ['personality', 'likes', 'dislikes', 'careNotes', 'awayCareNote', 'familyNote', 'medicationNote'],
} satisfies { [K in keyof Profiles]: readonly (keyof Profiles[K][number])[] };

const recordTextFields = {
  weight: [],
  hospital_visit: ['visitedAt'],
  vaccine: ['vaccineDate'],
  deworming: ['dewormingDate'],
  medication: ['medicationName'],
  food: ['foodName', 'foodStatus'],
  health_condition: ['healthCategory', 'conditionStatus'],
  care: ['careTitle', 'careType'],
  insurance: ['claimStatus'],
  memo: ['memoCategory', 'body'],
} satisfies { [K in RecordType]: readonly (keyof Extract<CatRecord, { recordType: K }>)[] };

function isStoredRecord(record: StoredObject) {
  const type = record.recordType;
  if (
    !isString(record.id) || !isString(record.catId) || !isString(record.recordedAt) ||
    !isString(type) || !Object.hasOwn(recordTextFields, type) ||
    !hasOptionalStrings(record, ['note', 'hospitalName', 'visitNote', 'nextVisitDate', 'title'])
  ) return false;

  return recordTextFields[type as RecordType].every((field) => isString(record[field])) &&
    (type !== 'weight' || Number.isFinite(record.weightKg)) &&
    (type !== 'medication' || typeof record.isGiven === 'boolean');
}

export function validatePersistedState(value: unknown): PersistedState {
  if (!isObject(value)) throw new Error('Invalid stored app state');

  const loaded = { ...initialState, ...value };
  const profiles: unknown = loaded.profiles;
  const reminderGlobal: unknown = loaded.reminderGlobal;
  if (
    typeof loaded.hasCompletedOnboarding !== 'boolean' ||
    !isCollection(loaded.cats, (cat) =>
      isString(cat.id) && isString(cat.name) && hasOptionalStrings(cat, [
        'photoUrl', 'birthDate', 'adoptionDate', 'breed', 'coatColorPattern',
      ]),
    ) ||
    !isObject(profiles) ||
    !Object.entries(profileTextFields).every(([key, fields]) =>
      isCollection(profiles[key], (profile) =>
        isString(profile.catId) && isString(profile.id) && hasOptionalStrings(profile, fields) &&
        (key !== 'care' || profile.hasMedication === undefined || typeof profile.hasMedication === 'boolean'),
      ),
    ) ||
    !isCollection(loaded.records, isStoredRecord) ||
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
