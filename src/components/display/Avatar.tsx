import React from 'react';
import { View, Text, Image, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/useThemeColors';
import { TYPOGRAPHY, ICON_SIZES } from '../../constants/theme';

export type AvatarSize = 'small' | 'medium' | 'large';

interface AvatarProps {
  imageUri?: string;
  initials?: string;
  size?: AvatarSize;
  isOnline?: boolean;
  style?: StyleProp<ViewStyle>;
}

export const Avatar: React.FC<AvatarProps> = ({
  imageUri,
  initials,
  size = 'medium',
  isOnline,
  style,
}) => {
  const colors = useThemeColors();

  const getDimensions = () => {
    switch (size) {
      case 'small': return { dimension: 32, font: TYPOGRAPHY.sizes.xs, icon: ICON_SIZES.s };
      case 'medium': return { dimension: 48, font: TYPOGRAPHY.sizes.m, icon: ICON_SIZES.m };
      case 'large': return { dimension: 64, font: TYPOGRAPHY.sizes.l, icon: ICON_SIZES.l };
    }
  };

  const { dimension, font, icon } = getDimensions();
  const borderRadius = dimension / 2;

  return (
    <View style={[styles.container, { width: dimension, height: dimension }, style]}>
      {imageUri ? (
        <Image 
          source={{ uri: imageUri }} 
          style={{ width: dimension, height: dimension, borderRadius }} 
          accessibilityRole="image"
        />
      ) : initials ? (
        <View style={[styles.placeholder, { width: dimension, height: dimension, borderRadius, backgroundColor: colors.borderSubtle }]}>
          <Text style={[styles.initials, { fontSize: font, color: colors.textPrimary }]}>
            {initials.substring(0, 2).toUpperCase()}
          </Text>
        </View>
      ) : (
        <View style={[styles.placeholder, { width: dimension, height: dimension, borderRadius, backgroundColor: colors.borderSubtle }]}>
          <Feather name="user" size={icon} color={colors.textSecondary} />
        </View>
      )}

      {isOnline !== undefined && (
        <View 
          style={[
            styles.indicator, 
            { 
              backgroundColor: isOnline ? colors.success : colors.textMuted,
              borderColor: colors.card,
              width: dimension * 0.28,
              height: dimension * 0.28,
              borderRadius: (dimension * 0.28) / 2,
            }
          ]} 
          accessibilityLabel={isOnline ? "User is online" : "User is offline"}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontWeight: TYPOGRAPHY.weights.semibold as any,
  },
  indicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    borderWidth: 2,
  },
});
