import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useMemo } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoadingScreen } from './src/components/ui';
import { webLinking } from './src/navigation/webLinking';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AppStoreProvider, useAppStore } from './src/store/AppStore';
import { colors, theme } from './src/theme';

function AppNavigation() {
  const { hasCompletedOnboarding, isHydrated, storageError } = useAppStore();
  const linking = useMemo(
    () => Platform.OS === 'web' ? webLinking(hasCompletedOnboarding) : undefined,
    [hasCompletedOnboarding],
  );
  if (!isHydrated) return <LoadingScreen />;

  return (
    <>
      {storageError ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {storageError === 'read'
            ? '保存済みデータを読み込めません。ブラウザの保存設定を確認して再読み込みしてください。'
            : 'この変更を保存できません。ブラウザの空き容量や保存設定を確認してください。'}
        </Text>
      ) : null}
      {storageError !== 'read' ? (
        <NavigationContainer
          linking={linking}
          theme={theme.navigation}
        >
          <StatusBar style="dark" />
          <RootNavigator />
        </NavigationContainer>
      ) : null}
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppStoreProvider>
        <AppNavigation />
      </AppStoreProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  error: { color: colors.danger, backgroundColor: colors.surface, padding: 16, textAlign: 'center' },
});
