import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeProvider, useTheme } from './theme/theme';
import { I18nProvider } from './i18n/i18n';
import { AuthProvider } from './context/AuthContext';
import { AppNavigator } from './navigation/AppNavigator';
import { startAutomaticOtaWatcher } from './services/ota';

function RootShell() {
  const { colors } = useTheme();

  useEffect(() => {
    const stop = startAutomaticOtaWatcher();
    return stop;
  }, []);

  return (
    <>
      <StatusBar style={colors.dark ? 'light' : 'dark'} />
      <AppNavigator />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <I18nProvider>
          <AuthProvider>
            <RootShell />
          </AuthProvider>
        </I18nProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
