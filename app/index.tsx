import { View } from 'react-native';
import { LoadingSpinner } from '../src/components/feedback/LoadingSpinner';

export default function IndexScreen() {
  // The actual routing is handled by the useEffect in app/_layout.tsx
  // This file just needs to exist so Expo Router has a valid '/' route to match on startup.
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
      <LoadingSpinner />
    </View>
  );
}
