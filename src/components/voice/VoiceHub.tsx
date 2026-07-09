import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../constants/theme';
import { useAuthStore } from '../../viewmodels/useAuthStore';

interface VoiceHubProps {
  onNavigate: (view: 'hub' | 'tts' | 'stt') => void;
}

export const VoiceHub: React.FC<VoiceHubProps> = ({ onNavigate }) => {
  const colors = useThemeColors();
  const { user } = useAuthStore();

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={[styles.badge, { backgroundColor: colors.primary + '15' }]}>
          <Text style={[styles.badgeText, { color: colors.primary }]}>AI Voice Suite</Text>
        </View>
        <Text style={[styles.title, { color: colors.textPrimary }]}>Conversa Voice Tools</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          High-fidelity neural Speech-to-Text and Text-to-Speech models integrated dynamically.
        </Text>
      </View>

      <View style={styles.grid}>
        <TouchableOpacity 
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}
          onPress={() => onNavigate('stt')}
          activeOpacity={0.7}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.primary + '15' }]}>
            <Feather name="mic" size={24} color={colors.primary} />
          </View>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Speech to Text</Text>
          <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
            Upload pre-recorded audio files or stream live microphone recordings to get precision timestamps and transcripts.
          </Text>
          <View style={[styles.btnOutline, { borderColor: colors.border }]}>
            <Text style={[styles.btnText, { color: colors.textPrimary }]}>Launch STT</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}
          onPress={() => onNavigate('tts')}
          activeOpacity={0.7}
        >
          <View style={[styles.iconBox, { backgroundColor: colors.secondary + '15' }]}>
            <Feather name="volume-2" size={24} color={colors.secondary} />
          </View>
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Text to Speech</Text>
          <Text style={[styles.cardDesc, { color: colors.textSecondary }]}>
            Synthesize plain text inputs into natural-sounding multi-accented speech using our leading multilingual neural voices.
          </Text>
          <View style={[styles.btnOutline, { borderColor: colors.border }]}>
            <Text style={[styles.btnText, { color: colors.textPrimary }]}>Launch TTS</Text>
          </View>
        </TouchableOpacity>
      </View>

      <View style={[styles.apiKeyBanner, { backgroundColor: colors.success + '10', borderColor: colors.success + '30' }]}>
        <Feather name="check-circle" size={16} color={colors.success} style={{ marginRight: 8 }} />
        <Text style={[styles.apiText, { color: colors.textSecondary }]}>
          Conversa Gateway Endpoint Active:{' '}
          <Text style={{ color: colors.primary, fontFamily: 'monospace' }}>
            {user?.api_key ? `${user.api_key.slice(0, 12)}...` : 'Demo Gateway'}
          </Text>
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: SPACING.l,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.round,
    marginBottom: SPACING.m,
  },
  badgeText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: 'bold',
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: SPACING.s,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.sizes.m,
    lineHeight: 24,
  },
  grid: {
    gap: SPACING.l,
    marginBottom: SPACING.xl,
  },
  card: {
    padding: SPACING.l,
    borderRadius: BORDER_RADIUS.l,
    borderWidth: 1,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: BORDER_RADIUS.m,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.m,
  },
  cardTitle: {
    fontSize: TYPOGRAPHY.sizes.l,
    fontWeight: 'bold',
    marginBottom: SPACING.s,
  },
  cardDesc: {
    fontSize: TYPOGRAPHY.sizes.s,
    lineHeight: 20,
    marginBottom: SPACING.l,
  },
  btnOutline: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.m,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.m,
  },
  btnText: {
    fontSize: TYPOGRAPHY.sizes.s,
    fontWeight: '500',
  },
  apiKeyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.m,
    borderRadius: BORDER_RADIUS.m,
    borderWidth: 1,
  },
  apiText: {
    fontSize: TYPOGRAPHY.sizes.xs,
  },
});
