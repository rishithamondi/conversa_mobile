import React from 'react';
import { Pressable, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';
import { BORDER_RADIUS } from '../../constants/theme';

export type IconButtonVariant = 'filled' | 'outlined' | 'ghost';
export type IconButtonSize = 'small' | 'medium' | 'large';

interface IconButtonProps {
  icon: React.ReactNode;
  onPress: () => void;
  variant?: IconButtonVariant;
  size?: IconButtonSize;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel: string;
  accessibilityHint?: string;
}

export const IconButton: React.FC<IconButtonProps> = ({
  icon,
  onPress,
  variant = 'ghost',
  size = 'medium',
  disabled = false,
  style,
  accessibilityLabel,
  accessibilityHint,
}) => {
  const colors = useThemeColors();

  const getDimensions = () => {
    switch (size) {
      case 'small': return 36;
      case 'medium': return 48; // Standard 48dp touch target
      case 'large': return 56;
      default: return 48;
    }
  };

  const dim = getDimensions();

  const getBackgroundColor = (pressed: boolean) => {
    if (disabled) return colors.borderSubtle;
    switch (variant) {
      case 'filled': return pressed ? colors.border : colors.borderSubtle;
      case 'ghost':
      case 'outlined': return pressed ? colors.borderSubtle : 'transparent';
      default: return 'transparent';
    }
  };

  const getBorderColor = () => {
    if (disabled) return 'transparent';
    if (variant === 'outlined') return colors.border;
    return 'transparent';
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        {
          width: dim,
          height: dim,
          borderRadius: BORDER_RADIUS.round,
          backgroundColor: getBackgroundColor(pressed),
          borderColor: getBorderColor(),
          borderWidth: variant === 'outlined' ? 1 : 0,
        },
        style,
      ]}
    >
      {icon}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
