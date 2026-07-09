import React from 'react';
import { ActivityIndicator, ActivityIndicatorProps, View, StyleSheet } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';

interface LoadingSpinnerProps extends ActivityIndicatorProps {
  fullScreen?: boolean;
}

export const LoadingSpinner: React.FC<LoadingSpinnerProps> = ({
  fullScreen = false,
  size = 'large',
  color,
  style,
  ...props
}) => {
  const colors = useThemeColors();
  const spinnerColor = color || colors.primary;

  const indicator = (
    <ActivityIndicator 
      size={size} 
      color={spinnerColor} 
      style={style}
      accessibilityRole="progressbar"
      {...props} 
    />
  );

  if (fullScreen) {
    return (
      <View style={[styles.fullScreen, { backgroundColor: colors.background }]}>
        {indicator}
      </View>
    );
  }

  return indicator;
};

const styles = StyleSheet.create({
  fullScreen: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
