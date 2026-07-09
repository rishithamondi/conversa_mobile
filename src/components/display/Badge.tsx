import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../constants/theme';

export type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';
export type BadgeSize = 'small' | 'medium';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
  size?: BadgeSize;
  style?: StyleProp<ViewStyle>;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  variant = 'neutral',
  size = 'medium',
  style,
}) => {
  const colors = useThemeColors();

  // Use hex transparency (20 ≈ 12% opacity) to create the soft native mobile tag look
  const getColors = () => {
    switch (variant) {
      case 'success': return { bg: colors.success + '20', text: colors.success };
      case 'warning': return { bg: colors.warning + '20', text: colors.warning };
      case 'error': return { bg: colors.error + '20', text: colors.error };
      case 'info': return { bg: colors.info + '20', text: colors.info };
      case 'neutral': 
      default: return { bg: colors.borderSubtle, text: colors.textSecondary };
    }
  };

  const { bg, text } = getColors();
  const isSmall = size === 'small';

  return (
    <View style={[
      styles.container, 
      { backgroundColor: bg },
      isSmall ? styles.containerSmall : styles.containerMedium,
      style
    ]}>
      <Text style={[
        styles.text, 
        { color: text },
        isSmall ? styles.textSmall : styles.textMedium
      ]}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    borderRadius: BORDER_RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  containerSmall: {
    paddingHorizontal: SPACING.s,
    paddingVertical: 2,
  },
  containerMedium: {
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.xs,
  },
  text: {
    fontWeight: TYPOGRAPHY.weights.medium as any,
  },
  textSmall: {
    fontSize: 10,
  },
  textMedium: {
    fontSize: TYPOGRAPHY.sizes.xs,
  },
});
