import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import * as Clipboard from 'expo-clipboard';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../constants/theme';
import { useVoiceStore, RecordingState } from '../../viewmodels/useVoiceStore';

export const VoiceSTT: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const colors = useThemeColors();
  const { runStt, sttTranscript, recordingState, error, setRecordingState, clearResults } = useVoiceStore();
  
  const [mode, setMode] = useState<'record' | 'upload'>('record');
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const [duration, setDuration] = useState(0);
  const [timerInterval, setTimerInterval] = useState<ReturnType<typeof setInterval> | null>(null);

  // For review before upload
  const [reviewFile, setReviewFile] = useState<{ uri: string, name: string, type: string } | null>(null);

  // For history tracking, keep track of last processed filename
  const [lastProcessedFile, setLastProcessedFile] = useState<string | null>(null);

  useEffect(() => {
    clearResults();
    return () => {
      if (recording) recording.stopAndUnloadAsync();
      if (timerInterval) clearInterval(timerInterval);
    };
  }, []);

  useEffect(() => {
    if (sttTranscript && recordingState === 'idle' && lastProcessedFile) {
      const { useHistoryStore } = require('../../viewmodels/useHistoryStore');
      const addEntry = useHistoryStore.getState().addEntry;
      addEntry({
        id: Date.now(),
        name: lastProcessedFile,
        type: 'Speech to Text',
        submitted: new Date().toLocaleString(),
        time: '-', // we'd need to thread this from the backend or measure it
        status: 'Completed'
      });
      setLastProcessedFile(null); // Prevent duplicate logging
    }
  }, [sttTranscript, recordingState, lastProcessedFile]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') {
        alert('Microphone permission is required.');
        return;
      }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      
      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      setRecording(newRecording);
      setRecordingState('recording');
      
      setDuration(0);
      const interval = setInterval(() => setDuration(prev => prev + 1), 1000);
      setTimerInterval(interval);
    } catch (err) {
      console.error(err);
      alert('Failed to start recording');
    }
  };

  const stopRecording = async () => {
    if (!recording) return;
    try {
      if (timerInterval) clearInterval(timerInterval);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      setRecordingState('idle');

      if (uri) {
        setReviewFile({
          uri: Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
          name: `recording_${Date.now()}.m4a`,
          type: 'audio/m4a'
        });
      }
    } catch (err) {
      console.error(err);
    }
  };

  const discardRecording = async () => {
    if (recording) {
      await recording.stopAndUnloadAsync();
      setRecording(null);
    }
    if (timerInterval) clearInterval(timerInterval);
    setDuration(0);
    setReviewFile(null);
    setRecordingState('idle');
    clearResults();
  };

  const pickFile = async () => {
    try {
      const res = await DocumentPicker.getDocumentAsync({ type: 'audio/*' });
      if (res.canceled || !res.assets || res.assets.length === 0) return;
      const file = res.assets[0];
      
      setReviewFile({
        uri: Platform.OS === 'ios' ? file.uri.replace('file://', '') : file.uri,
        name: file.name,
        type: file.mimeType || 'audio/wav'
      });
      setRecordingState('idle');
      clearResults();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSubmit = async () => {
    if (!reviewFile) return;
    setLastProcessedFile(reviewFile.name);
    await runStt(reviewFile.uri, reviewFile.type, reviewFile.name);
  };

  const handleCopy = async () => {
    if (sttTranscript) {
      await Clipboard.setStringAsync(sttTranscript);
      alert('Copied to clipboard');
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <TouchableOpacity onPress={onBack} style={styles.backBtn}>
        <Feather name="arrow-left" size={20} color={colors.textSecondary} />
        <Text style={[styles.backText, { color: colors.textSecondary }]}>Back to Hub</Text>
      </TouchableOpacity>

      <Text style={[styles.title, { color: colors.textPrimary }]}>Speech to Text</Text>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Transcribe dynamic vocal streams or upload existing audio files.</Text>

      {/* Tabs */}
      <View style={[styles.tabs, { backgroundColor: colors.background, borderColor: colors.borderSubtle }]}>
        <TouchableOpacity 
          style={[styles.tab, mode === 'record' && { backgroundColor: colors.primary + '15' }]} 
          onPress={() => setMode('record')}
        >
          <Feather name="mic" size={16} color={mode === 'record' ? colors.primary : colors.textSecondary} />
          <Text style={[styles.tabText, { color: mode === 'record' ? colors.primary : colors.textSecondary }]}>Live Record</Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, mode === 'upload' && { backgroundColor: colors.primary + '15' }]} 
          onPress={() => setMode('upload')}
        >
          <Feather name="upload" size={16} color={mode === 'upload' ? colors.primary : colors.textSecondary} />
          <Text style={[styles.tabText, { color: mode === 'upload' ? colors.primary : colors.textSecondary }]}>Upload File</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
        
        {reviewFile ? (
          <View style={styles.reviewPanel}>
            <Text style={[styles.reviewTitle, { color: colors.textPrimary }]}>Ready to Process</Text>
            <View style={[styles.fileBadge, { backgroundColor: colors.background, borderColor: colors.borderSubtle }]}>
              <Feather name="music" size={20} color={colors.primary} />
              <Text style={[styles.fileName, { color: colors.textPrimary }]} numberOfLines={1}>{reviewFile.name}</Text>
              <TouchableOpacity onPress={discardRecording}>
                <Feather name="x" size={20} color={colors.textMuted} />
              </TouchableOpacity>
            </View>

            {(recordingState === 'uploading' || recordingState === 'transcribing') ? (
              <View style={styles.loadingContainer}>
                <Feather name="loader" size={24} color={colors.primary} />
                <Text style={{ color: colors.textSecondary, marginTop: 8 }}>
                  {recordingState === 'uploading' ? 'Uploading file...' : 'Transcribing audio...'}
                </Text>
              </View>
            ) : (
              <TouchableOpacity style={[styles.submitBtn, { backgroundColor: colors.primary }]} onPress={handleSubmit}>
                <Feather name="zap" size={18} color="#fff" />
                <Text style={styles.submitBtnText}>Run Transcription</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : mode === 'record' ? (
          <View style={styles.recordPanel}>
            <Text style={[styles.modeTitle, { color: colors.textPrimary }]}>Microphone Streaming</Text>
            <Text style={[styles.modeDesc, { color: colors.textSecondary }]}>Speak clearly. Audio resolves to text via neural Whisper.</Text>
            
            <View style={styles.micContainer}>
              <TouchableOpacity 
                style={[
                  styles.micBtn, 
                  { backgroundColor: recordingState === 'recording' ? colors.error : colors.primary }
                ]}
                onPress={recordingState === 'recording' ? stopRecording : startRecording}
              >
                <Feather name={recordingState === 'recording' ? "square" : "mic"} size={32} color="#fff" />
              </TouchableOpacity>
            </View>

            {recordingState === 'recording' && (
              <View style={styles.recordingIndicator}>
                <Text style={[styles.timerText, { color: colors.error }]}>🔴 {formatTime(duration)}</Text>
              </View>
            )}
          </View>
        ) : (
          <View style={styles.uploadPanel}>
            <Text style={[styles.modeTitle, { color: colors.textPrimary }]}>Local File Input</Text>
            <TouchableOpacity 
              style={[styles.dropzone, { backgroundColor: colors.background, borderColor: colors.borderSubtle }]}
              onPress={pickFile}
            >
              <Feather name="upload-cloud" size={48} color={colors.primary + '80'} />
              <Text style={[styles.dropzoneText, { color: colors.textPrimary }]}>Tap to browse local files</Text>
              <Text style={[styles.dropzoneSubtext, { color: colors.textMuted }]}>WAV, MP3, M4A, OGG</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Error */}
        {error && recordingState === 'error' && (
          <View style={[styles.errorBanner, { backgroundColor: colors.error + '15', borderColor: colors.error + '40' }]}>
            <Feather name="alert-circle" size={16} color={colors.error} style={{ marginRight: 8 }} />
            <Text style={{ color: colors.error, flex: 1 }}>{error}</Text>
          </View>
        )}

        {/* Result */}
        {sttTranscript && (
          <View style={[styles.resultPanel, { backgroundColor: colors.background, borderColor: colors.borderSubtle }]}>
            <View style={styles.resultHeader}>
              <Text style={[styles.resultTitle, { color: colors.success }]}>Transcription Complete</Text>
              <TouchableOpacity onPress={handleCopy} style={styles.iconBtn}>
                <Feather name="copy" size={18} color={colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.transcriptText, { color: colors.textPrimary }]}>{sttTranscript}</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: { padding: SPACING.l, paddingBottom: SPACING.xxl },
  backBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.m },
  backText: { marginLeft: SPACING.s, fontWeight: '500' },
  title: { fontSize: 28, fontWeight: 'bold', marginBottom: SPACING.s },
  subtitle: { fontSize: TYPOGRAPHY.sizes.m, marginBottom: SPACING.l },
  tabs: { flexDirection: 'row', borderRadius: BORDER_RADIUS.m, borderWidth: 1, padding: 4, marginBottom: SPACING.l },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: SPACING.m, borderRadius: BORDER_RADIUS.s, gap: 8 },
  tabText: { fontWeight: '600', fontSize: TYPOGRAPHY.sizes.s },
  card: { padding: SPACING.l, borderRadius: BORDER_RADIUS.l, borderWidth: 1 },
  modeTitle: { fontSize: TYPOGRAPHY.sizes.l, fontWeight: 'bold', marginBottom: SPACING.xs, textAlign: 'center' },
  modeDesc: { fontSize: TYPOGRAPHY.sizes.s, textAlign: 'center', marginBottom: SPACING.xl },
  recordPanel: { alignItems: 'center', paddingVertical: SPACING.l },
  micContainer: { alignItems: 'center', justifyContent: 'center', marginVertical: SPACING.l },
  micBtn: { width: 80, height: 80, borderRadius: 40, alignItems: 'center', justifyContent: 'center', elevation: 4, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 4 },
  recordingIndicator: { alignItems: 'center', marginTop: SPACING.m },
  timerText: { fontSize: TYPOGRAPHY.sizes.l, fontWeight: 'bold' },
  uploadPanel: { alignItems: 'center', paddingVertical: SPACING.m },
  dropzone: { width: '100%', height: 200, borderRadius: BORDER_RADIUS.l, borderWidth: 2, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center', padding: SPACING.l },
  dropzoneText: { fontSize: TYPOGRAPHY.sizes.m, fontWeight: '600', marginTop: SPACING.m, marginBottom: 4 },
  dropzoneSubtext: { fontSize: TYPOGRAPHY.sizes.xs },
  reviewPanel: { paddingVertical: SPACING.m },
  reviewTitle: { fontSize: TYPOGRAPHY.sizes.m, fontWeight: 'bold', marginBottom: SPACING.m },
  fileBadge: { flexDirection: 'row', alignItems: 'center', padding: SPACING.m, borderRadius: BORDER_RADIUS.m, borderWidth: 1, marginBottom: SPACING.l },
  fileName: { flex: 1, marginLeft: SPACING.m, fontWeight: '500' },
  loadingContainer: { alignItems: 'center', padding: SPACING.xl },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', padding: SPACING.m, borderRadius: BORDER_RADIUS.m, gap: 8 },
  submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: TYPOGRAPHY.sizes.m },
  errorBanner: { flexDirection: 'row', alignItems: 'center', padding: SPACING.m, borderRadius: BORDER_RADIUS.m, borderWidth: 1, marginTop: SPACING.m },
  resultPanel: { marginTop: SPACING.xl, padding: SPACING.m, borderRadius: BORDER_RADIUS.m, borderWidth: 1 },
  resultHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.m, paddingBottom: SPACING.m, borderBottomWidth: 1, borderBottomColor: '#00000015' },
  resultTitle: { fontWeight: 'bold', fontSize: TYPOGRAPHY.sizes.m },
  iconBtn: { padding: 4 },
  transcriptText: { fontSize: TYPOGRAPHY.sizes.m, lineHeight: 24 },
});
