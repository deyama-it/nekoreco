import { NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { useMemo, useState } from 'react';
import { Platform, StyleSheet, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Button, LoadingScreen, Screen, Title } from './src/components/ui';
import { webLinking } from './src/navigation/webLinking';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AppStoreProvider, useAppStore } from './src/store/AppStore';
import { colors, theme } from './src/theme';

const storageLocation = Platform.OS === 'web' ? 'ブラウザ' : '端末';

function StorageRecovery() {
  const { retryRead, resetAllData } = useAppStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [resetError, setResetError] = useState(false);

  const reset = async () => {
    setIsResetting(true);
    setResetError(false);
    try {
      await resetAllData();
    } catch {
      setResetError(true);
      setIsResetting(false);
    }
  };

  return (
    <Screen contentStyle={styles.recovery}>
      <Title>保存済みデータを読み込めません</Title>
      <Text accessibilityRole="alert">
        {`${storageLocation}の保存設定を確認し、読み込みをやり直してください。`}
      </Text>
      {confirmReset ? (
        <>
          <Text>初期化すると、この{storageLocation}に保存した猫のプロフィールや記録が消えます。</Text>
          {resetError ? (
            <Text accessibilityRole="alert" style={styles.error}>初期化できませんでした。保存設定を確認してください。</Text>
          ) : null}
          <Button title="データを削除して初期化" variant="danger" disabled={isResetting} onPress={() => void reset()} />
          <Button title="キャンセル" variant="ghost" disabled={isResetting} onPress={() => setConfirmReset(false)} />
        </>
      ) : (
        <>
          <Button title="もう一度読み込む" onPress={retryRead} />
          <Button title="初期化の確認へ" variant="ghost" onPress={() => setConfirmReset(true)} />
        </>
      )}
    </Screen>
  );
}

function AppNavigation() {
  const { hasCompletedOnboarding, isHydrated, storageError } = useAppStore();
  const linking = useMemo(
    () => Platform.OS === 'web' ? webLinking(hasCompletedOnboarding) : undefined,
    [hasCompletedOnboarding],
  );
  if (!isHydrated) return <LoadingScreen />;
  if (storageError === 'read') return <StorageRecovery />;

  return (
    <>
      {storageError === 'write' ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {`この変更を保存できません。${storageLocation}の空き容量や保存設定を確認してください。`}
        </Text>
      ) : null}
      <NavigationContainer linking={linking} theme={theme.navigation}>
        <StatusBar style="dark" />
        <RootNavigator />
      </NavigationContainer>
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
  recovery: { paddingTop: 48 },
});
