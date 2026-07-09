import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuthStore } from '../../src/viewmodels/useAuthStore';
import { SafeContainer } from '../../src/components/layout/SafeContainer';
import { Button } from '../../src/components/forms/Button';
import { TextInput } from '../../src/components/forms/TextInput';
import { PasswordInput } from '../../src/components/forms/PasswordInput';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import { Toast } from '../../src/components/display/Toast';

export default function SignupScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationError, setValidationError] = useState('');
  
  const { signup, isLoading, error: storeError, clearError } = useAuthStore();
  const router = useRouter();
  const colors = useThemeColors();

  const handleSignup = async () => {
    setValidationError('');
    clearError();

    if (!email || !password || !confirmPassword) {
      setValidationError('Please fill in all fields.');
      return;
    }

    if (password !== confirmPassword) {
      setValidationError('Passwords do not match.');
      return;
    }

    try {
      await signup(email, password);
      // Immediately pass them to the verification screen upon successful registration
      router.push({ pathname: '/(auth)/verify', params: { email } });
    } catch (err: any) {
      // Caught gracefully by storeError
    }
  };

  return (
    <SafeContainer edges={['top', 'bottom']}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          
          <View style={styles.header}>
            <View style={[styles.iconWrapper, { backgroundColor: colors.primary + '20' }]}>
              <Feather name="user-plus" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Create Account</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Join ConversaAI today
            </Text>
          </View>

          {(validationError || storeError) && (
            <Toast 
              type="error" 
              message={validationError || storeError || ''} 
              style={{ marginBottom: SPACING.l }}
            />
          )}

          <TextInput
            label="Email Address"
            placeholder="john@example.com"
            value={email}
            onChangeText={(text) => { setEmail(text); setValidationError(''); clearError(); }}
            keyboardType="email-address"
            autoCapitalize="none"
            leftIcon={<Feather name="mail" size={20} color={colors.textMuted} />}
          />

          <PasswordInput
            label="Password"
            placeholder="••••••••"
            value={password}
            onChangeText={(text) => { setPassword(text); setValidationError(''); clearError(); }}
            leftIcon={<Feather name="lock" size={20} color={colors.textMuted} />}
          />

          <PasswordInput
            label="Confirm Password"
            placeholder="••••••••"
            value={confirmPassword}
            onChangeText={(text) => { setConfirmPassword(text); setValidationError(''); clearError(); }}
            leftIcon={<Feather name="check-circle" size={20} color={colors.textMuted} />}
          />

          <Button
            title="Sign Up"
            onPress={handleSignup}
            loading={isLoading}
            fullWidth
            style={{ marginTop: SPACING.m }}
          />

          <View style={styles.footer}>
            <Text style={[styles.footerText, { color: colors.textSecondary }]}>
              Already have an account?{' '}
            </Text>
            <Text 
              style={[styles.link, { color: colors.primary }]}
              onPress={() => router.back()}
              suppressHighlighting
            >
              Sign In
            </Text>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: SPACING.xl,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  iconWrapper: {
    padding: SPACING.m,
    borderRadius: 9999,
    marginBottom: SPACING.m,
  },
  title: {
    fontSize: TYPOGRAPHY.sizes.xl,
    fontWeight: TYPOGRAPHY.weights.bold as any,
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.sizes.m,
    textAlign: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.xl,
  },
  footerText: {
    fontSize: TYPOGRAPHY.sizes.m,
  },
  link: {
    fontSize: TYPOGRAPHY.sizes.m,
    fontWeight: TYPOGRAPHY.weights.semibold as any,
  },
});
