import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, Platform, KeyboardAvoidingView } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as Clipboard from 'expo-clipboard';
import { SafeContainer } from '../../src/components/layout/SafeContainer';
import { useThemeColors } from '../../src/hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../src/constants/theme';
import { useTranslateStore } from '../../src/viewmodels/useTranslateStore';
import { useAuthStore } from '../../src/viewmodels/useAuthStore';
import { LANGUAGES, TARGET_LANGUAGES } from '../../src/constants/languages';
import { LanguagePicker } from '../../src/components/translate/LanguagePicker';
import { voiceService } from '../../src/models/services/voiceService';

const VOICE_SEGMENT_MS = 2000;

export default function TranslateScreen() {
  const colors = useThemeColors();
  const { user } = useAuthStore();
  const store = useTranslateStore();
  const { 
    connectionStatus, error, 
    sourceText, translatedText, streamingText, 
    sourceLang, targetLang, engine, detectedLang,
    setSourceText, setSourceLang, setTargetLang, setEngine, translate, translateHttp, connect, disconnect 
  } = store;

  const [isPlaying, setIsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState('');

  // Refs for voice cycle
  const activeRef = useRef(false);
  const soundRef = useRef<Audio.Sound | null>(null);

  useEffect(() => {
    if (user?.api_key) {
      connect(user.api_key);
    }
    return () => {
      disconnect();
      stopVoiceRecording();
      if (soundRef.current) soundRef.current.unloadAsync();
    };
  }, [user?.api_key]);

  // Live translation trigger
  useEffect(() => {
    if (engine === 'live' && sourceText.trim() && connectionStatus === 'connected') {
      const timer = setTimeout(() => {
        translate(sourceText);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [sourceText, engine, connectionStatus]);

  const handleSwap = () => {
    if (sourceLang === 'auto') {
      setSourceLang(targetLang);
      setTargetLang('en');
    } else {
      const oldSource = sourceLang;
      setSourceLang(targetLang);
      setTargetLang(oldSource);
    }
    setSourceText(translatedText);
  };

  const handleTranslate = () => {
    if (!sourceText.trim()) return;
    translate(sourceText);
  };

  const handleCopy = async () => {
    if (!translatedText) return;
    await Clipboard.setStringAsync(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = async () => {
    if (!translatedText) return;
    setIsPlaying(true);
    try {
      if (soundRef.current) {
        await soundRef.current.unloadAsync();
        soundRef.current = null;
      }
      const uri = await voiceService.fastTts(translatedText, targetLang);
      const { sound } = await Audio.Sound.createAsync({ uri });
      soundRef.current = sound;
      sound.setOnPlaybackStatusUpdate((status: any) => {
        if (status.isLoaded && status.didJustFinish) {
          setIsPlaying(false);
        }
      });
      await sound.playAsync();
    } catch (err: any) {
      alert('Failed to play audio: ' + err.message);
      setIsPlaying(false);
    }
  };

  // Simplified Voice Recording Loop
  const startVoiceRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (perm.status !== 'granted') return alert('Mic permission required');
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });

      setVoiceActive(true);
      activeRef.current = true;
      setVoiceTranscript('');
      setSourceText('');

      runVoiceCycle();
    } catch (err) {
      console.error(err);
    }
  };

  const stopVoiceRecording = async () => {
    setVoiceActive(false);
    activeRef.current = false;
    if (recording) {
      await recording.stopAndUnloadAsync();
      setRecording(null);
    }
  };

  const runVoiceCycle = async () => {
    if (!activeRef.current) return;
    try {
      const { recording: rec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      setRecording(rec);

      setTimeout(async () => {
        if (!activeRef.current) {
          await rec.stopAndUnloadAsync();
          return;
        }
        await rec.stopAndUnloadAsync();
        const uri = rec.getURI();
        
        // Start next cycle immediately
        runVoiceCycle();

        if (uri) {
          const res = await voiceService.fastStt(
            Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
            'audio/m4a',
            'voice.m4a',
            sourceLang === 'auto' ? null : sourceLang
          );
          if (res.text) {
            setVoiceTranscript(prev => {
              const next = prev ? `${prev} ${res.text.trim()}` : res.text.trim();
              setSourceText(next);
              translate(next); // Send to websocket
              return next;
            });
          }
        }
      }, VOICE_SEGMENT_MS);

    } catch (err) {
      console.error(err);
      setVoiceActive(false);
      activeRef.current = false;
    }
  };

  const isTranslating = connectionStatus === 'connected' && streamingText.length > 0;
  const isWsConnected = connectionStatus === 'connected';

  const EngineBtn = ({ type, icon, label, color }: any) => {
    const active = engine === type;
    return (
      <TouchableOpacity 
        style={[
          styles.engineBtn, 
          { backgroundColor: active ? color + '20' : colors.background, borderColor: active ? color : colors.borderSubtle }
        ]}
        onPress={() => setEngine(type)}
      >
        <Feather name={icon} size={14} color={active ? color : colors.textSecondary} />
        <Text style={[styles.engineText, { color: active ? color : colors.textSecondary, fontWeight: active ? 'bold' : '500' }]}>{label}</Text>
      </TouchableOpacity>
    );
  };

  return (
    <SafeContainer edges={['top']}>
      <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
          
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.textPrimary }]}>Neural Translation</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Powered by AI • Supports 25+ languages</Text>
          </View>

          {/* Engine Toggles */}
          <View style={styles.engines}>
            <EngineBtn type="api" icon="zap" label="Google" color={colors.success} />
            <EngineBtn type="llm" icon="sun" label="AI Model" color={colors.primary} />
            <EngineBtn type="live" icon="activity" label="Live Mode" color="#0ea5e9" />
            <EngineBtn type="voice" icon="mic" label="Voice" color={colors.error} />
          </View>

          {/* Main Card */}
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
            
            {/* Lang Bar */}
            <View style={styles.langBar}>
              <View style={styles.langSide}>
                <LanguagePicker value={sourceLang} options={LANGUAGES} onChange={setSourceLang} />
              </View>
              <TouchableOpacity style={styles.swapBtn} onPress={handleSwap}>
                <Feather name="repeat" size={18} color={colors.primary} />
              </TouchableOpacity>
              <View style={styles.langSide}>
                <LanguagePicker value={targetLang} options={TARGET_LANGUAGES} onChange={setTargetLang} />
              </View>
            </View>

            {/* Source Panel */}
            <View style={[styles.panel, { borderBottomColor: colors.borderSubtle }]}>
              {engine === 'voice' ? (
                <View style={styles.voicePanel}>
                  <TouchableOpacity 
                    style={[styles.micBigBtn, { backgroundColor: voiceActive ? colors.error : colors.primary }]}
                    onPress={voiceActive ? stopVoiceRecording : startVoiceRecording}
                  >
                    <Feather name={voiceActive ? "mic-off" : "mic"} size={32} color="#fff" />
                  </TouchableOpacity>
                  <Text style={{ color: voiceActive ? colors.error : colors.textSecondary, marginTop: SPACING.m, fontWeight: 'bold' }}>
                    {voiceActive ? 'Recording — speak now…' : 'Tap the mic to start'}
                  </Text>
                  {voiceTranscript ? (
                    <View style={[styles.transcriptBox, { backgroundColor: colors.background, borderColor: colors.borderSubtle }]}>
                      <Text style={{ fontSize: 10, color: colors.textMuted, marginBottom: 4, fontWeight: 'bold' }}>TRANSCRIPT</Text>
                      <Text style={{ color: colors.textPrimary }}>{voiceTranscript}</Text>
                    </View>
                  ) : null}
                </View>
              ) : (
                <TextInput
                  style={[styles.input, { color: colors.textPrimary }]}
                  multiline
                  placeholder={engine === 'live' ? 'Start typing — translation appears instantly...' : 'Enter text to translate...'}
                  placeholderTextColor={colors.textMuted}
                  value={sourceText}
                  onChangeText={setSourceText}
                  textAlignVertical="top"
                />
              )}
              
              <View style={styles.panelFooter}>
                <View style={styles.wsStatus}>
                  <View style={[styles.wsDot, { backgroundColor: isWsConnected ? colors.success : colors.textMuted }]} />
                  <Text style={{ fontSize: 12, color: colors.textSecondary }}>
                    {isWsConnected ? 'Connected' : connectionStatus === 'reconnecting' ? 'Reconnecting...' : 'Offline'}
                  </Text>
                  {/* Web: detectedLang badge shows when source is 'auto' and lang detected */}
                  {sourceLang === 'auto' && detectedLang ? (
                    <Text style={{ fontSize: 11, color: colors.primary, marginLeft: 8, fontWeight: 'bold' }}>
                      Detected: {detectedLang.toUpperCase()}
                    </Text>
                  ) : null}
                </View>
                
                {engine === 'live' || engine === 'voice' ? null : (
                  <TouchableOpacity 
                    style={[styles.translateBtn, { backgroundColor: (!sourceText.trim()) ? colors.border : colors.primary }]}
                    onPress={handleTranslate}
                    // Web: button enabled even when offline — translate() falls back to HTTP
                    disabled={!sourceText.trim()}
                  >
                    <Feather name="globe" size={14} color="#fff" />
                    <Text style={{ color: '#fff', marginLeft: 6, fontWeight: 'bold' }}>Translate</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>

            {/* Target Panel */}
            <View style={[styles.panel, { backgroundColor: colors.primary + '05' }]}>
              <ScrollView style={styles.outputScroll}>
                {translatedText || streamingText ? (
                  <Text style={[styles.outputText, { color: colors.textPrimary }]}>
                    {translatedText}
                    {streamingText}
                    {isTranslating && ' ▌'}
                  </Text>
                ) : (
                  <Text style={[styles.outputText, { color: colors.textMuted }]}>
                    Translation will appear here...
                  </Text>
                )}
              </ScrollView>
              
              <View style={[styles.panelFooter, { justifyContent: 'flex-end' }]}>
                {(translatedText || streamingText) ? (
                  <View style={styles.actions}>
                    <TouchableOpacity onPress={handleSpeak} style={styles.iconBtn}>
                      <Feather name="volume-2" size={18} color={isPlaying ? colors.primary : colors.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleCopy} style={styles.iconBtn}>
                      <Feather name={copied ? "check" : "copy"} size={18} color={copied ? colors.success : colors.textSecondary} />
                    </TouchableOpacity>
                  </View>
                ) : null}
              </View>
            </View>

          </View>

          {error && (
            <View style={[styles.errorBanner, { backgroundColor: colors.error + '15', borderColor: colors.error + '30' }]}>
              <Feather name="alert-circle" size={16} color={colors.error} />
              <Text style={{ color: colors.error, marginLeft: 8, flex: 1 }}>{error}</Text>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scroll: { flex: 1 },
  content: { padding: SPACING.l, paddingBottom: SPACING.xxl },
  header: { marginBottom: SPACING.l },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: 4 },
  subtitle: { fontSize: TYPOGRAPHY.sizes.s },
  engines: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: SPACING.l },
  engineBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 8, borderRadius: BORDER_RADIUS.m, borderWidth: 1 },
  engineText: { marginLeft: 6, fontSize: TYPOGRAPHY.sizes.xs },
  card: { borderRadius: BORDER_RADIUS.l, borderWidth: 1, overflow: 'hidden' },
  langBar: { flexDirection: 'row', alignItems: 'center', padding: SPACING.m, borderBottomWidth: 1, borderBottomColor: '#00000015' },
  langSide: { flex: 1 },
  swapBtn: { padding: 8, marginHorizontal: 4 },
  panel: { padding: SPACING.m, borderBottomWidth: 1 },
  input: { minHeight: 120, fontSize: TYPOGRAPHY.sizes.m },
  voicePanel: { minHeight: 150, alignItems: 'center', justifyContent: 'center' },
  micBigBtn: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
  transcriptBox: { width: '100%', padding: SPACING.m, borderRadius: BORDER_RADIUS.m, borderWidth: 1, marginTop: SPACING.l },
  panelFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: SPACING.m },
  wsStatus: { flexDirection: 'row', alignItems: 'center' },
  wsDot: { width: 8, height: 8, borderRadius: 4, marginRight: 6 },
  translateBtn: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 8, borderRadius: BORDER_RADIUS.m },
  outputScroll: { minHeight: 120 },
  outputText: { fontSize: TYPOGRAPHY.sizes.m, lineHeight: 24 },
  actions: { flexDirection: 'row', gap: SPACING.l },
  iconBtn: { padding: 8 },
  errorBanner: { flexDirection: 'row', alignItems: 'center', padding: SPACING.m, borderRadius: BORDER_RADIUS.m, borderWidth: 1, marginTop: SPACING.l },
});
