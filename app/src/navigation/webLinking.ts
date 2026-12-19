import { getStateFromPath, type LinkingOptions } from '@react-navigation/native';

import type { RootStackParamList } from './types';

const config: LinkingOptions<RootStackParamList>['config'] = {
  screens: {
    Onboarding: {
      path: 'start',
      screens: {
        OnboardingWelcome: '',
        FirstCatRegistration: 'cat',
      },
    },
    Main: {
      screens: {
        HomeTab: { screens: { Home: '' } },
        CatTab: {
          path: 'cats',
          initialRouteName: 'CatList',
          screens: { CatList: '', CatDetail: ':catId', CatCreate: 'new' },
        },
        RecordTab: { path: 'records', screens: { RecordTypeSelect: '' } },
        SettingsTab: {
          path: 'settings',
          initialRouteName: 'Settings',
          screens: { Settings: '', ReminderSettings: 'reminders', AppInfo: 'about' },
        },
      },
    },
  },
};

export function webLinking(hasCompletedOnboarding: boolean): LinkingOptions<RootStackParamList> {
  return {
    prefixes: [],
    config,
    getStateFromPath(path, options) {
      const state = getStateFromPath(path, options);
      const root = hasCompletedOnboarding ? 'Main' : 'Onboarding';
      if (state?.routes[0]?.name === root) return state;
      return hasCompletedOnboarding ? getStateFromPath('/', options) : undefined;
    },
  };
}
