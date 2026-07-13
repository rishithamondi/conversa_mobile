import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, FlatList, KeyboardAvoidingView, Platform, TouchableOpacity, Image } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { SafeContainer } from '../../../src/components/layout/SafeContainer';
import { useChatStore } from '../../../src/viewmodels/useChatStore';
import { chatService } from '../../../src/models/services/chatService';
import { ChatMessage } from '../../../src/models/types/chat.types';
import { useThemeColors } from '../../../src/hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../../src/constants/theme';
import { MessageBubble } from '../../../src/components/chat/MessageBubble';
import { Composer } from '../../../src/components/chat/Composer';

export default function ActiveChatScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const colors = useThemeColors();
  
  const { 
    activeConversation, 
    messages, 
    isStreaming, 
    streamingContent, 
    openConversation, 
    sendMessage, 
    appendStreamToken, 
    finalizeStream, 
    reset, 
    error 
  } = useChatStore();

  const [input, setInput] = useState('');
  const flatListRef = useRef<FlatList>(null);
  const abortControllerRef = useRef<{ abort: () => void } | null>(null);

  const isNewChat = id === 'new';

  useEffect(() => {
    if (isNewChat) {
      reset();
    } else if (id) {
      openConversation(Number(id));
    }
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [id, openConversation, reset]);

  // Auto-scroll logic
  const scrollToBottom = () => {
    if (messages.length > 0 || streamingContent) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages.length, streamingContent]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;

    const userMsgContent = input.trim();
    setInput('');

    const convId = isNewChat ? null : (activeConversation?.id ?? null);

    // Save user message immediately for existing conversations
    if (!isNewChat && activeConversation) {
      try {
        await chatService.addMessage(activeConversation.id, 'user', userMsgContent);
      } catch (err) {
        console.error('Failed to save user message', err);
      }
    }

    try {
      // Pass conversationId so useChatStore.finalizeStream can auto-persist the assistant reply
      const abortFn = await sendMessage(userMsgContent, convId);
      abortControllerRef.current = { abort: abortFn };

      // For new chats, we must create the conversation after streaming finishes.
      // Poll once after a short delay to check if streaming has ended.
      if (isNewChat) {
        // Use a delayed check: wait for finalizeStream to have committed the last message
        const waitAndSave = () => {
          setTimeout(async () => {
            const state = useChatStore.getState();
            if (state.isStreaming) {
              // Still streaming — check again
              waitAndSave();
              return;
            }
            await finishAndSave(userMsgContent);
          }, 250);
        };
        waitAndSave();
      }
    } catch (err: any) {
      console.error(err);
      finalizeStream();
    }
  };

  const finishAndSave = async (userMsgContent: string) => {
    const state = useChatStore.getState();
    const assistantReply = state.messages[state.messages.length - 1]?.content || '';

    if (assistantReply && state.messages[state.messages.length - 1]?.role === 'assistant') {
      if (!isNewChat && activeConversation) {
        // For existing convs, assistant message is already persisted in finalizeStream
        // Nothing to do here
      } else {
        // New conversation — create it with both messages
        const title = userMsgContent.substring(0, 30) + (userMsgContent.length > 30 ? '...' : '');
        const newMessages: ChatMessage[] = [
          { role: 'user', content: userMsgContent },
          { role: 'assistant', content: assistantReply }
        ];
        try {
          const conv = await chatService.createConversation(title, 'chat', newMessages);
          if (conv && conv.id) {
            router.replace(`/(app)/chat/${conv.id}`);
          }
        } catch (err) {
          console.error('Failed to create conversation', err);
        }
      }
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const state = useChatStore.getState();
    if (state.abortStream) {
      state.abortStream();
    }
    finishAndSave(input.trim());
  };

  const renderItem = ({ item }: { item: any }) => {
    return <MessageBubble role={item.role} content={item.content} isError={item.isError} />;
  };

  return (
    <SafeContainer edges={['top']}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
          <TouchableOpacity onPress={() => router.push('/(app)/chat')} style={styles.backButton}>
            <Feather name="chevron-left" size={24} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.textPrimary }]} numberOfLines={1}>
            {isNewChat ? 'New Chat' : (activeConversation?.title || 'Chat')}
          </Text>
          <View style={{ width: 24 }} />
        </View>

        {messages.length === 0 && !isStreaming ? (
          <View style={styles.emptyState}>
            <View style={[styles.logoCircle, { backgroundColor: colors.primary + '15', borderColor: colors.primary + '30' }]}>
              <Feather name="message-square" size={32} color={colors.primary} />
            </View>
            <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>How can I help you today?</Text>
            <Text style={[styles.heroSubtitle, { color: colors.textSecondary }]}>
              Start a conversation or choose a suggestion below.
            </Text>

            <View style={styles.suggestionGrid}>
              {[
                { title: "Generate TTS Script", desc: "Write a script for voice synthesis" },
                { title: "Analyze audio logs", desc: "Summarize call center transcriptions" },
                { title: "Write a React component", desc: "For a dashboard interface" },
                { title: "Translate document", desc: "English to Spanish (Latin America)" }
              ].map((s, i) => (
                <TouchableOpacity 
                  key={i} 
                  style={[styles.suggestionCard, { backgroundColor: colors.cardHover, borderColor: colors.borderSubtle }]}
                  onPress={() => setInput(s.title + " - " + s.desc)}
                >
                  <Text style={[styles.suggestionTitle, { color: colors.textPrimary }]}>{s.title}</Text>
                  <Text style={[styles.suggestionDesc, { color: colors.textMuted }]}>{s.desc}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(_, index) => index.toString()}
            renderItem={renderItem}
            contentContainerStyle={styles.messageList}
            ListFooterComponent={
              isStreaming && streamingContent ? (
                <MessageBubble role="assistant" content={streamingContent} />
              ) : error ? (
                <MessageBubble role="assistant" content={`Error: ${error}`} isError />
              ) : null
            }
          />
        )}

        <Composer 
          input={input}
          setInput={setInput}
          onSubmit={handleSend}
          onStop={handleStop}
          isTyping={isStreaming}
        />
      </KeyboardAvoidingView>
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.m,
    borderBottomWidth: 1,
  },
  backButton: {
    padding: SPACING.xs,
  },
  headerTitle: {
    fontSize: TYPOGRAPHY.sizes.l,
    fontWeight: TYPOGRAPHY.weights.bold as any,
    flex: 1,
    textAlign: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.l,
  },
  logoCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: SPACING.l,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  heroSubtitle: {
    fontSize: TYPOGRAPHY.sizes.m,
    marginBottom: SPACING.xl,
    textAlign: 'center',
  },
  suggestionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: SPACING.m,
  },
  suggestionCard: {
    width: '48%',
    padding: SPACING.m,
    borderRadius: BORDER_RADIUS.l,
    borderWidth: 1,
    marginBottom: SPACING.m,
  },
  suggestionTitle: {
    fontWeight: '600',
    marginBottom: 4,
  },
  suggestionDesc: {
    fontSize: TYPOGRAPHY.sizes.xs,
  },
  messageList: {
    paddingVertical: SPACING.l,
  },
});
