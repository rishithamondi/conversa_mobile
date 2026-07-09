import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../src/viewmodels/useAuthStore';
import { useHistoryStore } from '../../src/viewmodels/useHistoryStore';
import { SafeContainer } from '../../src/components/layout/SafeContainer';
import { Card } from '../../src/components/display/Card';
import { Button } from '../../src/components/forms/Button';
import { IconButton } from '../../src/components/forms/IconButton';
import { Badge } from '../../src/components/display/Badge';
import { EmptyState } from '../../src/components/display/EmptyState';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { SPACING, TYPOGRAPHY } from '../../src/constants/theme';
import * as ClipboardStore from 'expo-clipboard';

export default function DashboardScreen() {
  const { user } = useAuthStore();
  const colors = useThemeColors();
  const router = useRouter();

  // Load history from AsyncStorage — mirrors web's localStorage approach.
  // Web: historyData = useState(() => JSON.parse(localStorage.getItem('conversa_history')) || [])
  const { historyData, loadHistory } = useHistoryStore();

  useEffect(() => {
    loadHistory();
  }, []);

  // API keys: web stores these locally in App.jsx state, seeded from profile.api_key.
  // We replicate the exact same pattern: a single entry whose key comes from profile.
  const [apiKeys, setApiKeys] = useState<Array<{
    id: string; name: string; key: string; status: string; created: string; visible: boolean;
  }>>([]);

  useEffect(() => {
    if (user?.api_key) {
      setApiKeys([{
        id: 'prod_key_1',
        name: 'Production Key',
        key: user.api_key,
        status: 'Active',
        created: user.login_time
          ? new Date(user.login_time).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : 'N/A',
        visible: false,
      }]);
    }
  }, [user?.api_key, user?.login_time]);

  // ── Stats: exact computation from Dashboard.jsx ───────────────────────────
  // Web: const ttsCount = historyData.filter(d => d.type === 'Text to Speech').length;
  // Web: const sttCount = historyData.filter(d => d.type === 'Speech to Text').length;
  // Web: const totalRequests = profile?.total_processing || (ttsCount + sttCount);
  // Web: const totalSeconds = historyData.reduce((acc, d) => acc + (parseFloat(d.time) || 0), 0).toFixed(1);
  const ttsCount = historyData.filter(d => d.type === 'Text to Speech').length;
  const sttCount = historyData.filter(d => d.type === 'Speech to Text').length;
  const totalRequests = user?.total_processing ?? (ttsCount + sttCount);
  const totalSeconds = historyData.reduce((acc, d) => acc + (parseFloat(d.time) || 0), 0).toFixed(1);

  // ── API Key actions: identical to web Dashboard.jsx ───────────────────────
  const toggleKeyVisibility = (id: string) => {
    setApiKeys(prev => prev.map(k => k.id === id ? { ...k, visible: !k.visible } : k));
  };

  const copyKeyToClipboard = async (key: string, id: string) => {
    await ClipboardStore.setStringAsync(key);
    Alert.alert('Copied', 'API Key copied to clipboard!');
  };

  const handleDeleteKey = (id: string, name: string) => {
    // Web: if (apiKeys.length <= 1) { showToast('You must keep at least one active API key.', 'error'); return; }
    if (apiKeys.length <= 1) {
      Alert.alert('Error', 'You must keep at least one active API key.');
      return;
    }
    setApiKeys(prev => prev.filter(k => k.id !== id));
  };

  const handleCreateKey = () => {
    // Web: generates a random key hash locally — no backend endpoint.
    const keyHash = Math.random().toString(36).substring(2, 18).toUpperCase();
    const newKeyObj = {
      id: `key_${Date.now()}`,
      name: 'New App Key',
      key: `fl_live_${keyHash}`,
      status: 'Active',
      created: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      visible: false,
    };
    setApiKeys(prev => [...prev, newKeyObj]);
  };

  return (
    <SafeContainer edges={['top']}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>

        {/* Header Section */}
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.textPrimary }]} accessibilityRole="header">Dashboard</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Welcome back, {user?.name || user?.email?.split('@')[0]}
          </Text>
        </View>

        {/* Statistics Grid — all values from real sources */}
        <View style={styles.statsGrid}>
          <StatCard title="Total Requests" value={totalRequests} icon="activity" desc="All time requests" />
          <StatCard title="Audio Seconds" value={`${totalSeconds}s`} icon="clock" desc="Total duration" />
          <StatCard title="Text to Speech" value={ttsCount} icon="volume-2" desc="Speech generation" />
          <StatCard title="Speech to Text" value={sttCount} icon="mic" desc="Transcription jobs" />
        </View>

        <View style={styles.column}>

          {/* API Keys Card */}
          <Card variant="elevated" style={styles.cardSection}>
            <View style={styles.cardHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]} accessibilityRole="header">API Keys</Text>
              <Button
                title="New Key"
                onPress={handleCreateKey}
                leftIcon={<Feather name="plus" size={16} color="#ffffff" />}
                variant="primary"
                style={{ paddingHorizontal: 12, paddingVertical: 6 }}
              />
            </View>

            <View style={styles.listContainer}>
              {apiKeys.length === 0 ? (
                <EmptyState
                  icon="key"
                  title="No API Keys"
                  description="Generate a key to integrate with your applications."
                  actionLabel="Create Key"
                  onAction={handleCreateKey}
                />
              ) : (
                apiKeys.map(k => (
                  <View key={k.id} style={[styles.keyRow, { borderColor: colors.borderSubtle }]}>
                    <View style={styles.keyMeta}>
                      <View style={styles.keyNameRow}>
                        <Text style={[styles.keyName, { color: colors.textPrimary }]}>{k.name}</Text>
                        <Badge label={k.status} variant="success" size="small" />
                      </View>
                      <Text style={[styles.keyCode, { color: colors.primary }]}>
                        {k.visible ? k.key : `${k.key.substring(0, 10)}****************`}
                      </Text>
                      <Text style={[styles.keyCreated, { color: colors.textMuted }]}>Created: {k.created}</Text>
                    </View>

                    <View style={styles.keyActions}>
                      <IconButton
                        icon={<Feather name={k.visible ? 'eye-off' : 'eye'} size={18} color={colors.textSecondary} />}
                        onPress={() => toggleKeyVisibility(k.id)}
                        variant="ghost"
                        size="medium"
                        accessibilityLabel={k.visible ? "Hide API Key" : "Show API Key"}
                      />
                      <IconButton
                        icon={<Feather name="copy" size={18} color={colors.textSecondary} />}
                        onPress={() => copyKeyToClipboard(k.key, k.id)}
                        variant="ghost"
                        size="medium"
                        accessibilityLabel="Copy API Key"
                      />
                      <IconButton
                        icon={<Feather name="trash-2" size={18} color={colors.error} />}
                        onPress={() => handleDeleteKey(k.id, k.name)}
                        variant="ghost"
                        size="medium"
                        accessibilityLabel="Delete API Key"
                      />
                    </View>
                  </View>
                ))
              )}
            </View>
          </Card>

          {/* Recent Activity Card — historyData.slice(0,3) same as web */}
          <Card variant="elevated" style={styles.cardSection}>
            <View style={styles.cardHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]} accessibilityRole="header">Recent Activity</Text>
              <Text
                style={{ color: colors.primary, fontWeight: 'bold' }}
                onPress={() => router.push('/(app)/history')}
                suppressHighlighting
                accessibilityRole="button"
              >
                View All
              </Text>
            </View>

            <View style={styles.listContainer}>
              {historyData.length === 0 ? (
                <EmptyState
                  icon="activity"
                  title="No Recent Activity"
                  description="Your processing history will appear here."
                />
              ) : (
                historyData.slice(0, 3).map((act, idx) => (
                  <View key={act.id || idx} style={[styles.activityRow, { borderColor: colors.borderSubtle }]}>
                    <View style={[styles.activityIconWrapper, { backgroundColor: colors.primary + '15' }]}>
                      <Feather name={act.type === 'Text to Speech' ? 'volume-2' : 'mic'} size={16} color={colors.primary} />
                    </View>
                    <View style={styles.activityMeta}>
                      <Text style={[styles.activityName, { color: colors.textPrimary }]} numberOfLines={1}>
                        {act.type} - {act.name}
                      </Text>
                      <Text style={[styles.activityTime, { color: colors.textMuted }]}>{act.submitted}</Text>
                    </View>
                    <Badge label={act.status} variant="success" size="small" />
                  </View>
                ))
              )}
            </View>
          </Card>

          {/* Quick Actions */}
          <Card variant="elevated" style={styles.cardSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]} accessibilityRole="header">Quick Actions</Text>
            <View style={styles.quickActionsGrid}>
              <QuickActionItem icon="book-open" title="API Docs" desc="View integration guides" onPress={() => {}} />
              <QuickActionItem icon="clock" title="History" desc="All processed tasks" onPress={() => router.push('/(app)/history')} />
              <QuickActionItem icon="shield" title="Usage Analytics" desc="Monitor API keys metrics" onPress={() => {}} />
              <QuickActionItem icon="credit-card" title="Upgrade Plan" desc="Unlock speech capacities" onPress={() => Alert.alert('Info', 'Upgrades to Pro plan are currently managed on sandbox mode')} />
            </View>
          </Card>

          {/* Subscription & Billing — web: Free Plan, 10,000s/month, progress bar from totalSeconds */}
          <Card variant="elevated" style={styles.cardSection}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: 0 }]} accessibilityRole="header">Subscription & Billing</Text>
            <View style={{ marginTop: SPACING.l }}>
              <View style={styles.planHeader}>
                <Text style={[styles.planName, { color: colors.textPrimary }]}>Free Plan</Text>
                <Text style={[styles.planLimit, { color: colors.textMuted }]}>10,000s / month</Text>
              </View>

              <View style={styles.progressContainer}>
                <View style={styles.progressLabels}>
                  <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>Usage this month</Text>
                  <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>{totalSeconds}s / 10,000s used</Text>
                </View>
                <View style={[styles.progressBarBg, { backgroundColor: colors.borderSubtle }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      {
                        backgroundColor: colors.primary,
                        // Web: Math.min((parseFloat(totalSeconds) / 10000) * 100, 100) + '%'
                        width: `${Math.min((parseFloat(totalSeconds) / 10000) * 100, 100)}%` as any
                      }
                    ]}
                  />
                </View>
              </View>

              <Button title="Upgrade to Pro" onPress={() => Alert.alert('Info', 'Starting Pro upgrade wizard (simulated)...')} fullWidth style={{ marginTop: SPACING.m }} />
            </View>
          </Card>

        </View>
      </ScrollView>
    </SafeContainer>
  );
}

function StatCard({ title, value, icon, desc }: any) {
  const colors = useThemeColors();
  return (
    <Card variant="elevated" style={styles.statCard}>
      <View style={styles.statTop}>
        <Text style={[styles.statTitle, { color: colors.textMuted }]}>{title.toUpperCase()}</Text>
        <Feather name={icon as any} size={16} color={colors.primary} />
      </View>
      <Text style={[styles.statValue, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.statDesc, { color: colors.textSecondary }]}>{desc}</Text>
    </Card>
  );
}

function QuickActionItem({ icon, title, desc, onPress }: any) {
  const colors = useThemeColors();
  return (
    <Card variant="outlined" onPress={onPress} style={styles.actionItem}>
      <Feather name={icon as any} size={20} color={colors.primary} />
      <View style={styles.actionTextContainer}>
        <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>{title}</Text>
        <Text style={[styles.actionDesc, { color: colors.textMuted }]} numberOfLines={1}>{desc}</Text>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: SPACING.l, paddingBottom: SPACING.xxl },
  header: { marginBottom: SPACING.xl },
  title: { fontSize: TYPOGRAPHY.sizes.xxl, fontWeight: TYPOGRAPHY.weights.bold as any, marginBottom: SPACING.xs },
  subtitle: { fontSize: TYPOGRAPHY.sizes.m },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: SPACING.l, gap: SPACING.m },
  statCard: { flexBasis: '47%', flexGrow: 1, padding: SPACING.m, flexDirection: 'column', justifyContent: 'space-between', gap: SPACING.s },
  statTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.xs },
  statTitle: { fontSize: TYPOGRAPHY.sizes.xs, fontWeight: TYPOGRAPHY.weights.semibold as any, letterSpacing: 0.5 },
  statValue: { fontSize: TYPOGRAPHY.sizes.xl, fontWeight: TYPOGRAPHY.weights.bold as any, marginVertical: 2 },
  statDesc: { fontSize: TYPOGRAPHY.sizes.xs },
  column: { flexDirection: 'column', gap: SPACING.xl },
  cardSection: { padding: SPACING.l },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.l },
  sectionTitle: { fontSize: TYPOGRAPHY.sizes.l, fontWeight: TYPOGRAPHY.weights.bold as any },
  listContainer: { flexDirection: 'column', gap: SPACING.m },
  keyRow: { borderWidth: 1, borderRadius: 8, padding: SPACING.m },
  keyMeta: { marginBottom: SPACING.s, gap: 4 },
  keyNameRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.s },
  keyName: { fontSize: TYPOGRAPHY.sizes.m, fontWeight: TYPOGRAPHY.weights.semibold as any },
  keyCode: { fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace', fontSize: TYPOGRAPHY.sizes.s, marginTop: 4 },
  keyCreated: { fontSize: TYPOGRAPHY.sizes.xs, marginTop: 2 },
  keyActions: { flexDirection: 'row', justifyContent: 'flex-end', borderTopWidth: 1, borderTopColor: 'rgba(150,150,150,0.2)', paddingTop: SPACING.xs, marginTop: SPACING.xs, gap: SPACING.s },
  activityRow: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 8, padding: SPACING.m, gap: SPACING.m },
  activityIconWrapper: { width: 32, height: 32, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  activityMeta: { flex: 1, gap: 2 },
  activityName: { fontSize: TYPOGRAPHY.sizes.s, fontWeight: TYPOGRAPHY.weights.medium as any },
  activityTime: { fontSize: TYPOGRAPHY.sizes.xs },
  quickActionsGrid: { flexDirection: 'column', gap: SPACING.m, marginTop: SPACING.l },
  actionItem: { flexDirection: 'row', alignItems: 'center', padding: SPACING.m, gap: SPACING.m },
  actionTextContainer: { flex: 1 },
  actionTitle: { fontSize: TYPOGRAPHY.sizes.m, fontWeight: TYPOGRAPHY.weights.semibold as any },
  actionDesc: { fontSize: TYPOGRAPHY.sizes.s, marginTop: 2 },
  planHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.m },
  planName: { fontSize: TYPOGRAPHY.sizes.m, fontWeight: TYPOGRAPHY.weights.bold as any },
  planLimit: { fontSize: TYPOGRAPHY.sizes.s },
  progressContainer: { marginBottom: SPACING.m },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: SPACING.xs },
  progressLabel: { fontSize: TYPOGRAPHY.sizes.xs },
  progressBarBg: { height: 8, borderRadius: 4, width: '100%', overflow: 'hidden' },
  progressBarFill: { height: '100%', borderRadius: 4 },
});
