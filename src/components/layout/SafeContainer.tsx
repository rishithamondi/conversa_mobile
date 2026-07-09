import React from 'react';
import { SafeAreaView, SafeAreaViewProps } from 'react-native-safe-area-context';
import { StyleSheet } from 'react-native';
import { useThemeColors } from '../../hooks/useThemeColors';

interface SafeContainerProps extends SafeAreaViewProps {
  children: React.ReactNode;
}

export const SafeContainer: React.FC<SafeContainerProps> = ({ 
  children, 
  style, 
  ...props 
}) => {
  const colors = useThemeColors();

  return (
    <SafeAreaView 
      style={[styles.container, { backgroundColor: colors.background }, style]}
      {...props}
    >
      {children}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
