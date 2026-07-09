import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../constants/theme';
import { useVoiceStore } from '../../viewmodels/useVoiceStore';
import { API_BASE_URL } from '../../constants/api';

const CHAR_LIMIT = 500;

export const VoiceTTS: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const colors = useThemeColors();
  const { voices, loadVoices, selectedVoice, setSelectedVoice, runTts, ttsResult, ttsRequestState, error } = useVoiceStore();
  
  const [text, setText] = useState('');
  const [audioFormat, setAudioFormat] = useState('wav');
  const [isPlaying, setIsPlaying] = useState(false);
  const [sound, setSound] = useState<Audio.Sound | null>(null);

  useEffect(() => {
    loadVoices();
    return () => {
      if (sound) sound.unloadAsync();
    };
  }, []);

  const handleSynthesize = async () => {
    if (!text.trim() || text.length > CHAR_LIMIT) return;
    if (sound) {
      await sound.unloadAsync();
      setSound(null);
    }
    await runTts(text);
  };

  useEffect(() => {
    if (ttsResult?.audio_url && ttsRequestState === 'success') {
      const loadAudio = async () => {
        try {
          const url = ttsResult.audio_url as string;
          const fullUrl = url.startsWith('http') 
            ? url 
            : `${API_BASE_URL}${url}`;
            
          const { sound: newSound } = await Audio.Sound.createAsync(
            { uri: fullUrl },
            { shouldPlay: false }
          );
          setSound(newSound);
          
          newSound.setOnPlaybackStatusUpdate((status: any) => {
            if (status.isLoaded) {
              setIsPlaying(status.isPlaying);
              if (status.didJustFinish) {
                newSound.setPositionAsync(0);
                setIsPlaying(false);
              }
            }
          });

          // Log to history store
          const { useHistoryStore } = require('../../viewmodels/useHistoryStore');
          const addEntry = useHistoryStore.getState().addEntry;
          addEntry({
            id: Date.now(),
            name: (ttsResult.audio_url as string).split('/').pop() || `tts.wav`,
            type: 'Text to Speech',
            submitted: new Date().toLocaleString(),
            time: ttsResult.processing_time ? `${ttsResult.processing_time.toFixed(2)}s` : '-',
            status: 'Completed'
          });
        } catch (e) {
          console.error("Failed to load audio", e);
        }
      };
      loadAudio();
    }
  }, [ttsResult, ttsRequestState]);

  const togglePlayback = async () => {
    if (!sound) return;
    if (isPlaying) {
      await sound.pauseAsync();
    } else {
      await sound.playAsync();
    }
  };

  const handleDownload = async () => {
    const docDir = (FileSystem as any).documentDirectory;
    if (!ttsResult?.audio_url || !docDir) return;
    const url = ttsResult.audio_url as string;
    const fullUrl = url.startsWith('http') 
      ? url 
      : `${API_BASE_URL}${url}`;
      
    try {
      const filename = `tts_${Date.now()}.${audioFormat}`;
      const fileUri = docDir + filename;
      
      const downloadRes = await FileSystem.downloadAsync(fullUrl, fileUri);
      
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloadRes.uri);
      } else {
        alert('File saved to: ' + downloadRes.uri);
      }
    } catch (e: any) {
      alert('Download failed: ' + e.message);
    }
  };

  const isSynthesizing = ttsRequestState === 'loading';
  const charPercentage = Math.min((text.length / CHAR_LIMIT) * 100, 100);
  let progressBarColor = colors.success;
  if (text.length > 450) progressBarColor = colors.error;
  else if (text.length > 350) progressBarColor = colors.warning;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Feather name="arrow-left" size={20} color={colors.textSecondary} />
        <Text style={[styles.backText, { color: colors.textSecondary }]}>Back to Hub</Text>
      </TouchableOpacity>

      <Text style={[styles.title, { color: colors.textPrimary }]}>Text to Speech</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Synthesize premium neural audio files from plain text.</Text>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
        
        {/* Voices Grid */}
        <Text style={[styles.label, { color: colors.textPrimary }]}>Available Speaker Voices</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.voicesScroll}>
          {voices.map(v => {
            const isActive = selectedVoice === v.id;
            return (
              <TouchableOpacity
                key={v.id}
                style={[
                  styles.voiceCard,
                  { backgroundColor: isActive ? colors.primary + '15' : colors.background, borderColor: isActive ? colors.primary : colors.borderSubtle }
                ]}
                onPress={() => setSelectedVoice(v.id)}
              >
                <View style={styles.voiceHeader}>
                  <Text style={[styles.voiceName, { color: colors.textPrimary }]}>{v.name}</Text>
                  <View style={[styles.badge, { backgroundColor: v.gender === 'female' ? colors.secondary + '20' : colors.primary + '20' }]}>
                    <Text style={[styles.badgeText, { color: v.gender === 'female' ? colors.secondary : colors.primary }]}>
                      {v.gender?.toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={[styles.voiceStyle, { color: colors.textSecondary }]}>{v.style || 'Standard Neural Voice'}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Text Input */}
        <Text style={[styles.label, { color: colors.textPrimary, marginTop: SPACING.l }]}>Plain Text Input</Text>
        <TextInput
          style={[styles.input, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.borderSubtle }]}
          multiline
          numberOfLines={6}
          value={text}
          onChangeText={setText}
          placeholder="Type or paste the sentences you want to convert..."
          placeholderTextColor={colors.textMuted}
          textAlignVertical="top"
        />

        {/* Char Limit */}
        <View style={styles.charLimitContainer}>
          <View style={[styles.charLimitBar, { backgroundColor: colors.borderSubtle }]}>
            <View style={[styles.charLimitFill, { width: `${charPercentage}%`, backgroundColor: progressBarColor }]} />
          </View>
          <Text style={[styles.charLimitText, { color: text.length > CHAR_LIMIT ? colors.error : colors.textSecondary }]}>
            {text.length} / {CHAR_LIMIT} characters
          </Text>
        </View>

        {/* Error */}
        {error && ttsRequestState === 'error' && (
          <View style={[styles.errorBanner, { backgroundColor: colors.error + '15', borderColor: colors.error + '40' }]}>
            <Feather name="alert-circle" size={16} color={colors.error} style={{ marginRight: 8 }} />
            <Text style={{ color: colors.error, flex: 1 }}>{error}</Text>
          </View>
        )}

        {/* Actions */}
        <View style={styles.actions}>
          <TouchableOpacity 
            style={[styles.btn, { backgroundColor: (!text.trim() || text.length > CHAR_LIMIT || isSynthesizing) ? colors.border : colors.primary }]}
            onPress={handleSynthesize}
            disabled={!text.trim() || text.length > CHAR_LIMIT || isSynthesizing}
          >
            <Feather name="volume-2" size={16} color="#fff" style={{ marginRight: 8 }} />
            <Text style={[styles.btnText, { color: '#fff' }]}>
              {isSynthesizing ? 'Synthesizing...' : 'Synthesize Audio'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Player */}
        {sound && (
          <View style={[styles.player, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
            <Text style={[styles.playerHeader, { color: colors.textSecondary }]}>
              Synthesized: {selectedVoice.toUpperCase()} · Format: {audioFormat.toUpperCase()}
            </Text>
            <View style={styles.playerControls}>
              <TouchableOpacity style={[styles.playBtn, { backgroundColor: colors.primary }]} onPress={togglePlayback}>
                <Feather name={isPlaying ? "pause" : "play"} size={20} color="#fff" />
              </TouchableOpacity>
              <TouchableOpacity style={[styles.downloadBtn, { borderColor: colors.borderSubtle }]} onPress={handleDownload}>
                <Feather name="download" size={18} color={colors.textPrimary} />
                <Text style={{ marginLeft: 8, color: colors.textPrimary, fontWeight: '500' }}>Save Audio</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.l,
    paddingBottom: SPACING.xxl,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.m,
  },
  backText: {
    marginLeft: SPACING.s,
    fontWeight: '500',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: SPACING.s,
  },
  subtitle: {
    fontSize: TYPOGRAPHY.sizes.m,
    marginBottom: SPACING.xl,
  },
  card: {
    padding: SPACING.l,
    borderRadius: BORDER_RADIUS.l,
    borderWidth: 1,
  },
  label: {
    fontSize: TYPOGRAPHY.sizes.s,
    fontWeight: '600',
    marginBottom: SPACING.m,
  },
  voicesScroll: {
    flexDirection: 'row',
    marginBottom: SPACING.m,
  },
  voiceCard: {
    width: 200,
    padding: SPACING.m,
    borderRadius: BORDER_RADIUS.m,
    borderWidth: 1,
    marginRight: SPACING.m,
  },
  voiceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  voiceName: {
    fontWeight: 'bold',
    fontSize: TYPOGRAPHY.sizes.m,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.s,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: 'bold',
  },
  voiceStyle: {
    fontSize: TYPOGRAPHY.sizes.xs,
  },
  input: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.m,
    padding: SPACING.m,
    minHeight: 120,
    fontSize: TYPOGRAPHY.sizes.m,
  },
  charLimitContainer: {
    marginTop: SPACING.s,
  },
  charLimitBar: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  charLimitFill: {
    height: '100%',
  },
  charLimitText: {
    fontSize: TYPOGRAPHY.sizes.xs,
    textAlign: 'right',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.m,
    borderRadius: BORDER_RADIUS.m,
    borderWidth: 1,
    marginTop: SPACING.m,
  },
  actions: {
    marginTop: SPACING.l,
    flexDirection: 'row',
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.m,
    borderRadius: BORDER_RADIUS.m,
  },
  btnText: {
    fontWeight: 'bold',
    fontSize: TYPOGRAPHY.sizes.m,
  },
  player: {
    marginTop: SPACING.l,
    padding: SPACING.m,
    borderRadius: BORDER_RADIUS.m,
    borderWidth: 1,
  },
  playerHeader: {
    fontSize: TYPOGRAPHY.sizes.xs,
    fontWeight: '600',
    marginBottom: SPACING.m,
  },
  playerControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.m,
  },
  playBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.m,
    height: 48,
  },
});
