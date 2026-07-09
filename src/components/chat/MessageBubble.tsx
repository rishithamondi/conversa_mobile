import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Feather } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { Audio } from 'expo-av';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../constants/theme';
import { voiceService } from '../../models/services/voiceService';
import { useAuthStore } from '../../viewmodels/useAuthStore';

interface MessageBubbleProps {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ role, content, isError }) => {
  const colors = useThemeColors();
  const { user } = useAuthStore();
  const isAssistant = role === 'assistant';

  // State for TTS audio playback
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  const handleCopy = async (textToCopy: string) => {
    await Clipboard.setStringAsync(textToCopy);
  };

  const handleSpeak = async () => {
    if (isPlaying && sound) {
      await sound.stopAsync();
      setIsPlaying(false);
      return;
    }

    if (!content?.trim()) return;
    setIsPlaying(true);

    try {
      // Web: voiceTTS(apiKey, text, language) → POST /api/voice/tts → raw audio bytes → blob URL
      // Mobile equivalent: voiceService.fastTts(text, language) returns a local file URI
      const uri = await voiceService.fastTts(content, 'en');
      
      // Load audio from the returned URI
      const { sound: newSound } = await Audio.Sound.createAsync({ uri });
      setSound(newSound);
      
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
        }
      });
      
      await newSound.playAsync();
    } catch (err: any) {
      setIsPlaying(false);
      Alert.alert('Error', err.message || 'Speech synthesis failed.');
    }
  };

  const renderMarkdown = (text: string) => {
    if (!text) return null;
    
    const parts: { type: string, content: string }[] = [];
    let currentIndex = 0;
    const codeBlockRegex = /```([\s\S]*?)```/g;
    let match;
    
    while ((match = codeBlockRegex.exec(text)) !== null) {
      if (match.index > currentIndex) {
        parts.push({ type: 'text', content: text.slice(currentIndex, match.index) });
      }
      parts.push({ type: 'code', content: match[1].trim() });
      currentIndex = match.index + match[0].length;
    }
    
    if (currentIndex < text.length) {
      parts.push({ type: 'text', content: text.slice(currentIndex) });
    }

    return parts.map((part, index) => {
      if (part.type === 'code') {
        return (
          <View key={index} style={[styles.codeBlock, { backgroundColor: colors.background, borderColor: colors.borderSubtle }]}>
            <View style={[styles.codeHeader, { borderBottomColor: colors.borderSubtle }]}>
              <Text style={[styles.codeHeaderText, { color: colors.textSecondary }]}>Code</Text>
              <TouchableOpacity onPress={() => handleCopy(part.content)} style={styles.copyBtn}>
                <Feather name="copy" size={14} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <View style={styles.pre}>
              <Text style={[styles.codeText, { color: colors.textPrimary }]}>{part.content}</Text>
            </View>
          </View>
        );
      }
      
      // Parse bold
      const textParts = part.content.split('\n').map((line, i) => {
        const lineWithBold = line.split(/\*\*(.*?)\*\*/g).map((chunk, j) => {
          if (j % 2 === 1) return <Text key={j} style={{ fontWeight: 'bold' }}>{chunk}</Text>;
          return chunk;
        });
        
        return (
          <Text key={i} style={[
            styles.messageText, 
            { color: isAssistant ? colors.textPrimary : '#ffffff' },
            isError && { color: colors.error }
          ]}>
            {lineWithBold}
            {i < part.content.split('\n').length - 1 ? '\n' : ''}
          </Text>
        );
      });

      return <View key={index}>{textParts}</View>;
    });
  };

  return (
    <View style={[styles.wrapper, isAssistant ? styles.wrapperLeft : styles.wrapperRight]}>
      {isAssistant && (
        <View style={[styles.avatar, { backgroundColor: colors.primary + '15' }]}>
          <Feather name="cpu" size={16} color={colors.primary} />
        </View>
      )}
      
      <View style={[
        styles.bubble,
        isAssistant 
          ? { backgroundColor: colors.card, borderColor: colors.borderSubtle, borderWidth: 1 }
          : { backgroundColor: colors.primary }
      ]}>
        <View style={styles.content}>
          {isError ? (
            <Text style={[styles.messageText, { color: colors.error }]}>{content}</Text>
          ) : (
            renderMarkdown(content)
          )}
          
          {isAssistant && content && !isError && (
            <View style={styles.actionsContainer}>
              <TouchableOpacity 
                style={[
                  styles.actionButton, 
                  { borderColor: isPlaying ? colors.primary + '50' : colors.borderSubtle, backgroundColor: isPlaying ? colors.primary + '15' : 'transparent' }
                ]} 
                onPress={handleSpeak}
              >
                <Feather name="volume-2" size={12} color={isPlaying ? colors.primary : colors.textSecondary} />
                <Text style={[styles.actionText, { color: isPlaying ? colors.primary : colors.textSecondary }]}>
                  {isPlaying ? 'Stop' : 'Speak'}
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={[styles.actionButton, { borderColor: colors.borderSubtle }]} 
                onPress={() => handleCopy(content)}
              >
                <Feather name="copy" size={12} color={colors.textSecondary} />
                <Text style={[styles.actionText, { color: colors.textSecondary }]}>Copy</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    marginBottom: SPACING.l,
    paddingHorizontal: SPACING.m,
  },
  wrapperLeft: {
    justifyContent: 'flex-start',
  },
  wrapperRight: {
    justifyContent: 'flex-end',
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.s,
    marginTop: 4,
  },
  bubble: {
    maxWidth: '85%',
    borderRadius: BORDER_RADIUS.l,
    padding: SPACING.m,
  },
  content: {
    flexDirection: 'column',
  },
  messageText: {
    fontSize: TYPOGRAPHY.sizes.m,
    lineHeight: 24,
  },
  codeBlock: {
    borderRadius: BORDER_RADIUS.m,
    borderWidth: 1,
    marginVertical: SPACING.m,
    overflow: 'hidden',
  },
  codeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.m,
    paddingVertical: SPACING.xs,
    borderBottomWidth: 1,
  },
  codeHeaderText: {
    fontSize: TYPOGRAPHY.sizes.xs,
  },
  copyBtn: {
    padding: 4,
  },
  pre: {
    padding: SPACING.m,
  },
  codeText: {
    fontFamily: 'monospace',
    fontSize: TYPOGRAPHY.sizes.s,
  },
  actionsContainer: {
    flexDirection: 'row',
    marginTop: SPACING.m,
    gap: SPACING.s,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.s,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.s,
    borderWidth: 1,
    gap: 6,
  },
  actionText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: '500',
  },
});
