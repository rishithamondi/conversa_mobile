import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useAuthStore } from '../src/viewmodels/useAuthStore';
import { LoadingSpinner } from '../src/components/feedback/LoadingSpinner';

export default function RootLayout() {
  const { isRestoring, user, restoreSession } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  // 1. Trigger session restoration on mount
  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // 2. Observe state changes to explicitly route users
  useEffect(() => {
    // Wait until SecureStorage finishes reading
    if (isRestoring) return;

    const inAuthGroup = segments[0] === '(auth)';
    const isRoot = !segments[0];
    
    if (!user && !inAuthGroup) {
      // User is logged out but trying to access the app
      router.replace('/(auth)/login');
    } else if (user && (inAuthGroup || isRoot)) {
      // User is logged in but trying to access auth screens or the root
      router.replace('/(app)');
    }
  }, [user, isRestoring, segments]);

  // Show splash/loading while waiting for storage
  if (isRestoring) {
    return <LoadingSpinner fullScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(app)" options={{ headerShown: false }} />
    </Stack>
  );
}
