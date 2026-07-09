import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, Alert, Platform, TouchableOpacity
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAuthStore } from '../../src/viewmodels/useAuthStore';
import { SafeContainer } from '../../src/components/layout/SafeContainer';
import { Card } from '../../src/components/display/Card';
import { Button } from '../../src/components/forms/Button';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../src/constants/theme';
import * as Clipboard from 'expo-clipboard';

export default function ProfileScreen() {
  const { user, logout } = useAuthStore();
  const colors = useThemeColors();
  const [apiKeyVisible, setApiKeyVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleCopyKey = async () => {
    if (user?.api_key) {
      await Clipboard.setStringAsync(user.api_key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
      ]
    );
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleString();
    } catch {
      return dateStr;
    }
  };

  return (
    <SafeContainer edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">Profile</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Manage your account and API access.
          </Text>
        </View>

        {/* User Info Card — from GET /profile */}
        <Card variant="elevated" style={styles.card}>
          <View style={styles.avatarRow}>
            <View style={[styles.avatar, { backgroundColor: colors.primary + '20', borderColor: colors.primary + '40' }]}>
              <Feather name="user" size={28} color={colors.primary} />
            </View>
            <View style={styles.userMeta}>
              <Text style={[styles.userName, { color: colors.textPrimary }]}>
                {user?.name || user?.email?.split('@')[0] || 'User'}
              </Text>
              <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{user?.email || '—'}</Text>
            </View>
          </View>
        </Card>

        {/* API Key Card — profile.api_key from /profile */}
        <Card variant="elevated" style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>API Key</Text>
          <View style={[styles.keyRow, { backgroundColor: colors.cardHover, borderColor: colors.borderSubtle }]}>
            <Text style={[styles.keyCode, { color: colors.primary }]} numberOfLines={1}>
              {apiKeyVisible
                ? (user?.api_key || '—')
                : `${(user?.api_key || '').substring(0, 10)}****************`}
            </Text>
            <View style={styles.keyActions}>
              <TouchableOpacity onPress={() => setApiKeyVisible(v => !v)} style={styles.iconBtn}>
                <Feather name={apiKeyVisible ? 'eye-off' : 'eye'} size={18} color={colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={handleCopyKey} style={styles.iconBtn}>
                <Feather name={copied ? 'check' : 'copy'} size={18} color={copied ? colors.success : colors.textSecondary} />
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        {/* Usage Stats Card — from profile.total_processing and profile.total_failed */}
        <Card variant="elevated" style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Usage Statistics</Text>

          <View style={styles.statsGrid}>
            <View style={[styles.statItem, { backgroundColor: colors.cardHover, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.statValue, { color: colors.textPrimary }]}>
                {user?.total_processing ?? 0}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Processed</Text>
            </View>
            <View style={[styles.statItem, { backgroundColor: colors.cardHover, borderColor: colors.borderSubtle }]}>
              <Text style={[styles.statValue, { color: colors.error }]}>
                {user?.total_failed ?? 0}
              </Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Failed</Text>
            </View>
          </View>
        </Card>

        {/* Account Details — login_time from /profile */}
        <Card variant="elevated" style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Account Details</Text>

          <View style={styles.detailsList}>
            <DetailRow label="User ID" value={user?.user_id?.toString() || '—'} colors={colors} />
            <DetailRow label="Last Login" value={formatDate(user?.login_time)} colors={colors} />
            <DetailRow label="Last Signout" value={formatDate(user?.signout_time)} colors={colors} />
          </View>
        </Card>

        {/* Logout */}
        <View style={styles.logoutSection}>
          <Button
            title="Sign Out"
            variant="danger"
            onPress={handleLogout}
            fullWidth
            leftIcon={<Feather name="log-out" size={16} color="#ffffff" />}
          />
        </View>

      </ScrollView>
    </SafeContainer>
  );
}

function DetailRow({ label, value, colors }: { label: string; value: string; colors: any }) {
  return (
    <View style={[styles.detailRow, { borderBottomColor: colors.borderSubtle }]}>
      <Text style={[styles.detailLabel, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.detailValue, { color: colors.textPrimary }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: SPACING.l, paddingBottom: SPACING.xxl },
  header: { marginBottom: SPACING.xl },
  title: { fontSize: TYPOGRAPHY.sizes.xxl, fontWeight: TYPOGRAPHY.weights.bold as any, marginBottom: SPACING.xs },
  subtitle: { fontSize: TYPOGRAPHY.sizes.m },
  card: { padding: SPACING.l, marginBottom: SPACING.l },
  sectionTitle: { fontSize: TYPOGRAPHY.sizes.l, fontWeight: TYPOGRAPHY.weights.bold as any, marginBottom: SPACING.m },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.m },
  avatar: {
    width: 64, height: 64, borderRadius: 32,
    alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  userMeta: { flex: 1 },
  userName: { fontSize: TYPOGRAPHY.sizes.l, fontWeight: TYPOGRAPHY.weights.bold as any, marginBottom: 4 },
  userEmail: { fontSize: TYPOGRAPHY.sizes.m },
  keyRow: {
    flexDirection: 'row', alignItems: 'center',
    borderWidth: 1, borderRadius: BORDER_RADIUS.m,
    padding: SPACING.m, gap: SPACING.m,
  },
  keyCode: {
    flex: 1,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    fontSize: TYPOGRAPHY.sizes.s,
  },
  keyActions: { flexDirection: 'row', gap: SPACING.s },
  iconBtn: { padding: 4 },
  statsGrid: { flexDirection: 'row', gap: SPACING.m },
  statItem: {
    flex: 1, borderWidth: 1, borderRadius: BORDER_RADIUS.m,
    padding: SPACING.m, alignItems: 'center',
  },
  statValue: { fontSize: TYPOGRAPHY.sizes.xxl, fontWeight: TYPOGRAPHY.weights.bold as any, marginBottom: 4 },
  statLabel: { fontSize: TYPOGRAPHY.sizes.xs, textAlign: 'center' },
  detailsList: { gap: SPACING.s },
  detailRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.s, borderBottomWidth: 1 },
  detailLabel: { fontSize: TYPOGRAPHY.sizes.s },
  detailValue: { fontSize: TYPOGRAPHY.sizes.s, fontWeight: TYPOGRAPHY.weights.medium as any, maxWidth: '60%', textAlign: 'right' },
  logoutSection: { marginTop: SPACING.m },
});
