import React from 'react';
import { View, Text, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY } from '../../constants/theme';
import { Divider } from '../layout/Divider';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  trailingAction?: React.ReactNode;
  showDivider?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  trailingAction,
  showDivider = false,
  style,
}) => {
  const colors = useThemeColors();

  return (
    <View style={[styles.container, style]}>
      <View style={styles.row}>
        <View style={styles.textContainer}>
          <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
          {subtitle && (
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>{subtitle}</Text>
          )}
        </View>
        {trailingAction && <View style={styles.actionContainer}>{trailingAction}</View>}
      </View>
      {showDivider && <Divider marginVertical={SPACING.m} />}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    paddingVertical: SPACING.s,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: TYPOGRAPHY.sizes.l,
    fontWeight: TYPOGRAPHY.weights.semibold as any,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.sizes.s,
    marginTop: 2,
  },
  actionContainer: {
    marginLeft: SPACING.m,
  },
});
