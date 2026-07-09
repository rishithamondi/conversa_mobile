import React from 'react';
import { View, StyleSheet, StyleProp, ViewStyle, Pressable } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, BORDER_RADIUS, SHADOWS } from '../../constants/theme';

export type CardVariant = 'elevated' | 'outlined' | 'filled';

interface CardProps {
  variant?: CardVariant;
  onPress?: () => void;
  header?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export const Card: React.FC<CardProps> = ({
  variant = 'elevated',
  onPress,
  header,
  footer,
  children,
  style,
  contentStyle,
  accessibilityLabel,
}) => {
  const colors = useThemeColors();
  
  // Basic heuristic: if the background is very dark slate, apply dark shadows
  const isDark = colors.background.includes('0f172a'); 

  const getContainerStyle = () => {
    switch (variant) {
      case 'outlined':
        return {
          backgroundColor: colors.card,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
        };
      case 'filled':
        return {
          backgroundColor: colors.cardHover,
        };
      case 'elevated':
      default:
        return {
          backgroundColor: colors.card,
          ...(isDark ? SHADOWS.dark : SHADOWS.light),
        };
    }
  };

  const CardBody = (
    <>
      {header && <View style={styles.header}>{header}</View>}
      <View style={[styles.content, contentStyle]}>{children}</View>
      {footer && <View style={styles.footer}>{footer}</View>}
    </>
  );

  const containerStyle = [styles.container, getContainerStyle(), style];

  if (onPress) {
    return (
      <Pressable 
        onPress={onPress} 
        style={({ pressed }) => [
          containerStyle,
          pressed && { opacity: 0.8 }
        ]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
      >
        {CardBody}
      </Pressable>
    );
  }

  return <View style={containerStyle}>{CardBody}</View>;
};

const styles = StyleSheet.create({
  container: {
    borderRadius: BORDER_RADIUS.l,
    overflow: 'hidden', // Ensures headers/footers respect the rounding
  },
  header: {
    paddingHorizontal: SPACING.m,
    paddingTop: SPACING.m,
    paddingBottom: SPACING.s,
  },
  content: {
    padding: SPACING.m,
  },
  footer: {
    paddingHorizontal: SPACING.m,
    paddingTop: SPACING.s,
    paddingBottom: SPACING.m,
  },
});
