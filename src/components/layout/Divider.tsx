import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING } from '../../constants/theme';

interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  marginVertical?: number;
  marginHorizontal?: number;
  style?: ViewStyle;
}

export const Divider: React.FC<DividerProps> = ({
  orientation = 'horizontal',
  marginVertical = SPACING.m,
  marginHorizontal = 0,
  style,
}) => {
  const colors = useThemeColors();

  return (
    <View
      style={[
        orientation === 'horizontal' ? styles.horizontal : styles.vertical,
        {
          backgroundColor: colors.borderSubtle,
          marginVertical: orientation === 'horizontal' ? marginVertical : 0,
          marginHorizontal: orientation === 'vertical' ? marginHorizontal : 0,
        },
        style,
      ]}
    />
  );
};

const styles = StyleSheet.create({
  horizontal: {
    height: 1,
    width: '100%',
  },
  vertical: {
    width: 1,
    height: '100%',
  },
});
