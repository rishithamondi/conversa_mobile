import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, StyleProp, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS, ICON_SIZES } from '../../constants/theme';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

interface ToastProps {
  type?: ToastType;
  title?: string;
  message: string;
  onDismiss?: () => void;
  autoDismissMs?: number;
  style?: StyleProp<ViewStyle>;
}

export const Toast: React.FC<ToastProps> = ({
  type = 'info',
  title,
  message,
  onDismiss,
  autoDismissMs,
  style,
}) => {
  const colors = useThemeColors();

  useEffect(() => {
    if (autoDismissMs && onDismiss) {
      const timer = setTimeout(() => {
        onDismiss();
      }, autoDismissMs);
      return () => clearTimeout(timer);
    }
  }, [autoDismissMs, onDismiss]);

  const getTypeStyles = () => {
    switch (type) {
      case 'success': return { color: colors.success, icon: 'check-circle' };
      case 'error': return { color: colors.error, icon: 'alert-circle' };
      case 'warning': return { color: colors.warning, icon: 'alert-triangle' };
      case 'info':
      default: return { color: colors.info, icon: 'info' };
    }
  };

  const { color, icon } = getTypeStyles();

  return (
    <View 
      style={[styles.container, { backgroundColor: colors.card, borderLeftColor: color }, style]}
      accessibilityRole="alert"
    >
      <View style={styles.iconContainer}>
        <Feather name={icon as any} size={ICON_SIZES.m} color={color} />
      </View>
      <View style={styles.textContainer}>
        {title && <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>}
        <Text style={[styles.message, { color: colors.textSecondary }]}>{message}</Text>
      </View>
      {onDismiss && (
        <Pressable 
          onPress={onDismiss} 
          style={styles.closeButton}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Dismiss notification"
        >
          <Feather name="x" size={ICON_SIZES.s} color={colors.textMuted} />
        </Pressable>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.m,
    borderRadius: BORDER_RADIUS.m,
    borderLeftWidth: 4,
    // Add default elevation so toasts float visually above layout content
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  iconContainer: {
    marginRight: SPACING.m,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: TYPOGRAPHY.sizes.s,
    fontWeight: TYPOGRAPHY.weights.semibold as any,
    marginBottom: SPACING.xs,
  },
  message: {
    fontSize: TYPOGRAPHY.sizes.s,
    fontWeight: TYPOGRAPHY.weights.regular as any,
  },
  closeButton: {
    marginLeft: SPACING.m,
    padding: SPACING.xs,
  },
});
