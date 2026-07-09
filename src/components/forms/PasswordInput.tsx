import React, { useState } from 'react';
import { Pressable } from 'react-native';
import { TextInput, TextInputProps } from './TextInput';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/useThemeColors';
import { ICON_SIZES } from '../../constants/theme';

export const PasswordInput: React.FC<Omit<TextInputProps, 'secureTextEntry'>> = (props) => {
  const [isVisible, setIsVisible] = useState(false);
  const colors = useThemeColors();

  const toggleVisibility = () => setIsVisible(!isVisible);

  return (
    <TextInput
      {...props}
      secureTextEntry={!isVisible}
      autoCapitalize="none"
      autoCorrect={false}
      rightIcon={
        <Pressable 
          onPress={toggleVisibility}
          // HitSlop drastically increases the touchable area around the small icon!
          hitSlop={{ top: 16, bottom: 16, left: 16, right: 16 }}
          accessibilityRole="button"
          accessibilityLabel={isVisible ? "Hide password" : "Show password"}
        >
          <Feather 
            name={isVisible ? 'eye-off' : 'eye'} 
            size={ICON_SIZES.m} 
            color={colors.textSecondary} 
          />
        </Pressable>
      }
    />
  );
};
