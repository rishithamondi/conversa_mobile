import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../src/constants/theme';
import { useHistoryStore } from '../../src/viewmodels/useHistoryStore';

export default function HistoryScreen() {
  const colors = useThemeColors();
  const { historyData, loadHistory, clearHistory } = useHistoryStore();
  const [activeTab, setActiveTab] = useState<'voice-logs' | 'overview'>('voice-logs');

  useEffect(() => {
    loadHistory();
  }, []);

  const totalRequests = historyData.length;
  const completedCount = historyData.filter(d => d.status === 'Completed').length;
  const ttsCount = historyData.filter(d => d.type === 'Text to Speech').length;
  const sttCount = historyData.filter(d => d.type === 'Speech to Text').length;

  const renderOverview = () => (
    <View style={styles.overviewContainer}>
      <View style={styles.summaryGrid}>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.summaryNum, { color: colors.textPrimary }]}>{totalRequests}</Text>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total Requests</Text>
        </View>
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.summaryNum, { color: colors.success }]}>{completedCount}</Text>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Conversions</Text>
        </View>
      </View>
      
      <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Voice Categories</Text>
      <View style={styles.categoriesGrid}>
        <View style={[styles.catCard, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.catVal, { color: colors.textPrimary }]}>{ttsCount}</Text>
          <Text style={[styles.catName, { color: colors.textSecondary }]}>Text to Speech</Text>
        </View>
        <View style={[styles.catCard, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
          <Text style={[styles.catVal, { color: colors.textPrimary }]}>{sttCount}</Text>
          <Text style={[styles.catName, { color: colors.textSecondary }]}>Speech to Text</Text>
        </View>
      </View>
    </View>
  );

  const renderLogItem = ({ item }: { item: any }) => (
    <View style={[styles.logCard, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
      <View style={styles.logHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          {item.type === 'Text to Speech' ? (
            <Feather name="volume-2" size={16} color={colors.secondary} style={{ marginRight: 8 }} />
          ) : (
            <Feather name="mic" size={16} color={colors.primary} style={{ marginRight: 8 }} />
          )}
          <Text style={[styles.logName, { color: colors.textPrimary }]} numberOfLines={1}>{item.name}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: item.status === 'Completed' ? colors.success + '20' : colors.error + '20' }]}>
          <Text style={[styles.statusText, { color: item.status === 'Completed' ? colors.success : colors.error }]}>{item.status}</Text>
        </View>
      </View>
      <View style={styles.logFooter}>
        <Text style={[styles.logType, { color: colors.textSecondary }]}>{item.type}</Text>
        <Text style={[styles.logTime, { color: colors.textSecondary }]}>{item.submitted}</Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Processing History</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>View and track all your speech synthesis and voice activities.</Text>
      </View>

      <View style={styles.tabList}>
        <TouchableOpacity 
          style={[styles.tabBtn, activeTab === 'voice-logs' && { borderBottomColor: colors.primary }]}
          onPress={() => setActiveTab('voice-logs')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'voice-logs' ? colors.primary : colors.textSecondary }]}>Voice Logs</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tabBtn, activeTab === 'overview' && { borderBottomColor: colors.primary }]}
          onPress={() => setActiveTab('overview')}
        >
          <Text style={[styles.tabText, { color: activeTab === 'overview' ? colors.primary : colors.textSecondary }]}>Overview</Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'overview' ? (
        renderOverview()
      ) : (
        <FlatList
          data={historyData}
          keyExtractor={item => item.id.toString()}
          renderItem={renderLogItem}
          contentContainerStyle={{ padding: SPACING.m }}
          ListEmptyComponent={
            <Text style={{ textAlign: 'center', color: colors.textSecondary, marginTop: SPACING.xl }}>No history logs yet.</Text>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: SPACING.l,
    paddingBottom: SPACING.s,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: SPACING.xs,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.sizes.m,
  },
  tabList: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#333', // fallback
    paddingHorizontal: SPACING.m,
  },
  tabBtn: {
    paddingVertical: SPACING.m,
    paddingHorizontal: SPACING.m,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabText: {
    fontWeight: 'bold',
  },
  overviewContainer: {
    padding: SPACING.m,
  },
  summaryGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xl,
  },
  summaryCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.m,
    padding: SPACING.l,
    alignItems: 'center',
    marginHorizontal: 4,
  },
  summaryNum: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: SPACING.xs,
  },
  summaryLabel: {
    fontSize: TYPOGRAPHY.sizes.s,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.sizes.l,
    fontWeight: 'bold',
    marginBottom: SPACING.m,
  },
  categoriesGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  catCard: {
    flex: 1,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.m,
    padding: SPACING.m,
    marginHorizontal: 4,
  },
  catVal: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  catName: {
    fontSize: TYPOGRAPHY.sizes.xs,
  },
  logCard: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.m,
    padding: SPACING.m,
    marginBottom: SPACING.m,
  },
  logHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.s,
  },
  logName: {
    fontWeight: '500',
    maxWidth: 200,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: 'bold',
  },
  logFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  logType: {
    fontSize: TYPOGRAPHY.sizes.s,
  },
  logTime: {
    fontSize: TYPOGRAPHY.sizes.s,
  }
});
