import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, ICON_SIZES } from '../../constants/theme';
import { Button } from '../forms/Button';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: keyof typeof Feather.glyphMap;
  illustration?: React.ReactNode;
  actionLabel?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  description,
  icon,
  illustration,
  actionLabel,
  onAction,
  style,
}) => {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, style]}>
      {illustration ? (
        <View style={styles.illustrationContainer}>{illustration}</View>
      ) : icon ? (
        <View style={[styles.iconContainer, { backgroundColor: colors.borderSubtle }]}>
          <Feather name={icon} size={ICON_SIZES.xl} color={colors.primary} />
        </View>
      ) : null}
      
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      
      {description && (
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          {description}
        </Text>
      )}
      
      {actionLabel && onAction && (
        <View style={styles.actionContainer}>
          <Button title={actionLabel} onPress={onAction} variant="outline" />
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.l,
  },
  illustrationContainer: {
    marginBottom: SPACING.l,
  },
  title: {
    fontSize: TYPOGRAPHY.sizes.l,
    fontWeight: TYPOGRAPHY.weights.semibold as any,
    textAlign: 'center',
    marginBottom: SPACING.s,
  },
  description: {
    fontSize: TYPOGRAPHY.sizes.m,
    textAlign: 'center',
    marginBottom: SPACING.l,
  },
  actionContainer: {
    marginTop: SPACING.s,
  },
});
