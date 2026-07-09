import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAuthStore } from '../../src/viewmodels/useAuthStore';
import { SafeContainer } from '../../src/components/layout/SafeContainer';
import { Button } from '../../src/components/forms/Button';
import { TextInput } from '../../src/components/forms/TextInput';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import { Toast } from '../../src/components/display/Toast';

export default function VerifyScreen() {
  const { email } = useLocalSearchParams<{ email: string }>();
  const [otpCode, setOtpCode] = useState('');
  const [validationError, setValidationError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const { verifyOtp, isLoading, error: storeError, clearError } = useAuthStore();
  const router = useRouter();
  const colors = useThemeColors();

  const handleVerify = async () => {
    setValidationError('');
    setSuccessMsg('');
    clearError();

    if (!otpCode || otpCode.length < 6) {
      setValidationError('Please enter a valid 6-digit OTP code.');
      return;
    }

    try {
      await verifyOtp(email, otpCode);
      setSuccessMsg('Email verified successfully! Please log in.');
      
      // Delay navigation so the user can read the success Toast
      setTimeout(() => {
        router.replace('/(auth)/login');
      }, 1500);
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
            <View style={[styles.iconWrapper, { backgroundColor: colors.success + '20' }]}>
              <Feather name="shield" size={32} color={colors.success} />
            </View>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Verify Email</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              We sent a verification code to{'\n'}
              <Text style={{ fontWeight: 'bold', color: colors.textPrimary }}>{email || 'your email'}</Text>
            </Text>
          </View>

          {successMsg ? (
            <Toast type="success" message={successMsg} style={{ marginBottom: SPACING.l }} />
          ) : (validationError || storeError) ? (
            <Toast 
              type="error" 
              message={validationError || storeError || ''} 
              style={{ marginBottom: SPACING.l }}
            />
          ) : null}

          <TextInput
            label="Verification Code"
            placeholder="123456"
            value={otpCode}
            onChangeText={(text) => { setOtpCode(text); setValidationError(''); clearError(); }}
            keyboardType="number-pad"
            maxLength={6}
            style={{ textAlign: 'center', letterSpacing: 8, fontSize: TYPOGRAPHY.sizes.l }}
          />

          <Button
            title="Verify Code"
            onPress={handleVerify}
            loading={isLoading}
            fullWidth
            style={{ marginTop: SPACING.m }}
          />

          <View style={styles.footer}>
            <Text style={[styles.link, { color: colors.textSecondary }]} onPress={() => router.back()}>
              Back to Login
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
    lineHeight: 24,
  },
  footer: {
    alignItems: 'center',
    marginTop: SPACING.xl,
  },
  link: {
    fontSize: TYPOGRAPHY.sizes.m,
    fontWeight: TYPOGRAPHY.weights.semibold as any,
  },
});
