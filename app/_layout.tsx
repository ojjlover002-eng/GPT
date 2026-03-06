import { Stack } from 'expo-router';
import { AppStoreProvider } from '../store';

export default function Layout() {
  return (
    <AppStoreProvider>
      <Stack
        screenOptions={{
          headerTitleAlign: 'center',
          animation: 'fade',
          contentStyle: { backgroundColor: '#F8F6F2' },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="focus" options={{ headerShown: false }} />
        <Stack.Screen name="collection" options={{ title: '동물 컬렉션' }} />
        <Stack.Screen name="themes" options={{ title: '테마 컬렉션' }} />
        <Stack.Screen name="settings" options={{ title: '설정' }} />
        <Stack.Screen name="modal" options={{ presentation: 'modal', title: '알림' }} />
      </Stack>
    </AppStoreProvider>
  );
}
