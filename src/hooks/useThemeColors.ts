import { useColorScheme } from 'react-native';
import { COLORS } from '../constants/theme';

/**
 * Hook to dynamically resolve the current theme colors based on device settings.
 * Ensures UI components re-render immediately when the user toggles dark mode natively.
 */
export const useThemeColors = () => {
  const colorScheme = useColorScheme();
  return colorScheme === 'dark' ? COLORS.dark : COLORS.light;
};
