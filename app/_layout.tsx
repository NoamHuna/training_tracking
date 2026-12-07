import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { I18nManager, Platform } from 'react-native';

export default function RootLayout() {
  useEffect(() => {
    if (Platform.OS === 'web') {
      // בדפדפן הכיוון נקבע ברמת המסמך
      document.documentElement.dir = 'rtl';
      document.documentElement.lang = 'he';
    } else {
      I18nManager.forceRTL(true);
    }
  }, []);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#2563EB' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: 'bold', fontSize: 18 },
        headerTitleAlign: 'center',
        contentStyle: { backgroundColor: '#F9FAFB' },
      }}
    />
  );
}
