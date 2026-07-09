import React, { useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeContainer } from '../../../src/components/layout/SafeContainer';
import { useChatStore } from '../../../src/viewmodels/useChatStore';
import { useThemeColors } from '../../../src/hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../../src/constants/theme';
import { Button } from '../../../src/components/forms/Button';
import { IconButton } from '../../../src/components/forms/IconButton';

const getGroup = (updatedAtStr: string) => {
  if (!updatedAtStr) return 'Older';
  const updatedDate = new Date(updatedAtStr);
  const now = new Date();
  
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  
  const compareDate = new Date(updatedDate.getFullYear(), updatedDate.getMonth(), updatedDate.getDate());
  
  const diffTime = today.getTime() - compareDate.getTime();
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
  
  if (diffDays <= 0) return 'Today';
  else if (diffDays === 1) return 'Yesterday';
  else if (diffDays <= 7) return 'Previous 7 Days';
  else return 'Older';
};

export default function ChatListScreen() {
  const { conversations, loadConversations, deleteConversation, isLoading } = useChatStore();
  const colors = useThemeColors();
  const router = useRouter();

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  // Group conversations by time period
  const grouped: Record<string, any[]> = {
    'Today': [],
    'Yesterday': [],
    'Previous 7 Days': [],
    'Older': []
  };

  const sortedConversations = [...conversations].sort((a, b) => {
    return new Date(b.updated_at || b.created_at).getTime() - new Date(a.updated_at || a.created_at).getTime();
  });

  sortedConversations.forEach(c => {
    const group = getGroup(c.updated_at || c.created_at);
    grouped[group].push(c);
  });

  const sections = Object.keys(grouped)
    .map(key => ({ title: key, data: grouped[key] }))
    .filter(section => section.data.length > 0);

  const handleCreateNew = () => {
    router.push('/(app)/chat/new');
  };

  const renderItem = ({ item }: { item: any }) => (
    <TouchableOpacity 
      style={[styles.chatItem, { backgroundColor: colors.cardHover }]} 
      onPress={() => router.push(`/(app)/chat/${item.id || item.conversation_id}`)}
      activeOpacity={0.7}
    >
      <Feather name="message-square" size={20} color={colors.textSecondary} style={{ marginRight: SPACING.m }} />
      <View style={styles.chatInfo}>
        <Text style={[styles.chatTitle, { color: colors.textPrimary }]} numberOfLines={1}>
          {item.title || 'New Chat'}
        </Text>
      </View>
      <IconButton
        icon={<Feather name="trash-2" size={16} color={colors.textMuted} />}
        onPress={() => deleteConversation(item.id || item.conversation_id)}
        variant="ghost"
        accessibilityLabel="Delete Conversation"
      />
    </TouchableOpacity>
  );

  return (
    <SafeContainer edges={['top']}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Chat</Text>
        <Button 
          title="New Chat" 
          onPress={handleCreateNew} 
          leftIcon={<Feather name="plus" size={16} color="#ffffff" />}
          style={{ paddingHorizontal: SPACING.m, paddingVertical: 8 }}
        />
      </View>
      
      {isLoading && conversations.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : sections.length === 0 ? (
        <View style={styles.center}>
          <Feather name="message-square" size={48} color={colors.textMuted} style={{ marginBottom: SPACING.m }} />
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>No conversations yet</Text>
        </View>
      ) : (
        <FlatList
          data={sections}
          keyExtractor={(item) => item.title}
          contentContainerStyle={styles.listContent}
          renderItem={({ item: section }) => (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{section.title}</Text>
              {section.data.map(item => (
                <View key={item.id || item.conversation_id}>
                  {renderItem({ item })}
                </View>
              ))}
            </View>
          )}
        />
      )}
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.l,
    paddingTop: SPACING.l,
    paddingBottom: SPACING.m,
  },
  title: {
    fontSize: TYPOGRAPHY.sizes.xxl,
    fontWeight: TYPOGRAPHY.weights.bold as any,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: TYPOGRAPHY.sizes.m,
  },
  listContent: {
    paddingHorizontal: SPACING.l,
    paddingBottom: SPACING.xxl,
  },
  section: {
    marginBottom: SPACING.l,
  },
  sectionTitle: {
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: TYPOGRAPHY.weights.bold as any,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: SPACING.s,
    marginLeft: SPACING.xs,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.m,
    borderRadius: BORDER_RADIUS.m,
    marginBottom: SPACING.xs,
  },
  chatInfo: {
    flex: 1,
  },
  chatTitle: {
    fontSize: TYPOGRAPHY.sizes.m,
  },
});
