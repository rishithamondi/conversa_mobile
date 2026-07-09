import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, TextStyle, StyleProp } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../constants/theme';
import { LoadingSpinner } from '../feedback/LoadingSpinner';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  disabled?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  leftIcon,
  rightIcon,
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
}) => {
  const colors = useThemeColors();

  const getBackgroundColor = (pressed: boolean) => {
    if (disabled || loading) return colors.borderSubtle;
    switch (variant) {
      case 'primary': return pressed ? colors.primaryHover : colors.primary;
      case 'secondary': return pressed ? colors.border : colors.borderSubtle;
      case 'danger': return pressed ? colors.error : colors.error;
      case 'outline': 
      case 'ghost': 
        return pressed ? colors.borderSubtle : 'transparent';
      default: return colors.primary;
    }
  };

  const getTextColor = () => {
    if (disabled || loading) return colors.textMuted;
    switch (variant) {
      case 'primary':
      case 'danger': return '#ffffff';
      case 'secondary': return colors.textPrimary;
      case 'outline':
      case 'ghost': return colors.primary;
      default: return '#ffffff';
    }
  };

  const getBorderColor = () => {
    if (disabled || loading) return 'transparent';
    if (variant === 'outline') return colors.primary;
    return 'transparent';
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: getBackgroundColor(pressed),
          borderColor: getBorderColor(),
          borderWidth: variant === 'outline' ? 1 : 0,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {loading ? (
        <LoadingSpinner size="small" color={getTextColor()} />
      ) : (
        <>
          {leftIcon}
          <Text style={[styles.text, { color: getTextColor() }, textStyle]}>
            {title}
          </Text>
          {rightIcon}
        </>
      )}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.l,
    paddingVertical: SPACING.m,
    borderRadius: BORDER_RADIUS.m,
    minHeight: 48, // Accessibility 48dp minimum touch target
    gap: SPACING.s,
  },
  text: {
    fontSize: TYPOGRAPHY.sizes.m,
    fontWeight: TYPOGRAPHY.weights.semibold as any,
  },
});
