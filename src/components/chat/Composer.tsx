import React, { useState, useRef, useEffect } from 'react';
import { View, TextInput, StyleSheet, TouchableOpacity, Platform } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import { useThemeColors } from '../../hooks/useThemeColors';
import { SPACING, TYPOGRAPHY, BORDER_RADIUS } from '../../constants/theme';
import { voiceService } from '../../models/services/voiceService';
import { useAuthStore } from '../../viewmodels/useAuthStore';

interface ComposerProps {
  input: string;
  setInput: (text: string) => void;
  onSubmit: () => void;
  onStop: () => void;
  isTyping: boolean;
}

export const Composer: React.FC<ComposerProps> = ({ input, setInput, onSubmit, onStop, isTyping }) => {
  const colors = useThemeColors();
  const { user } = useAuthStore();
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState<Audio.Recording | null>(null);
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync();
      }
    };
  }, [recording]);

  const startRecording = async () => {
    try {
      const permission = await Audio.requestPermissionsAsync();
      if (permission.status !== 'granted') {
        alert('Microphone permission is required to use Voice STT.');
        return;
      }
      
      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      
      setRecording(newRecording);
      setIsRecording(true);
    } catch (err) {
      console.error('Failed to start recording', err);
      alert('Failed to start recording');
      setIsRecording(false);
    }
  };

  const stopRecording = async () => {
    if (!recording) return;

    try {
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);

      if (!uri) return;

      // Web: voiceSTT(apiKey, file, language) → POST /api/voice/stt → { text, language, words[] }
      // Mobile equivalent: fastStt uses same /api/voice/stt endpoint
      const res = await voiceService.fastStt(
        Platform.OS === 'ios' ? uri.replace('file://', '') : uri,
        'audio/m4a',
        'voice_input.m4a',
        null
      );
      // Web: const transcript = res?.text || res?.detail || ''
      const transcript = res?.text || '';
      
      if (transcript) {
        setInput(input + (input ? ' ' : '') + transcript);
      }
    } catch (err: any) {
      console.error('STT Error', err);
      alert(err.message || 'Failed to transcribe voice.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.inputWrapper, { backgroundColor: colors.card, borderColor: colors.borderSubtle }]}>
        <TouchableOpacity 
          style={styles.actionBtn}
          onPress={isRecording ? stopRecording : startRecording}
          disabled={isTyping}
        >
          <Feather 
            name={isRecording ? "square" : "mic"} 
            size={20} 
            color={isRecording ? colors.error : colors.textMuted} 
          />
        </TouchableOpacity>
        
        <TextInput
          ref={inputRef}
          style={[styles.input, { color: colors.textPrimary }]}
          value={input}
          onChangeText={setInput}
          placeholder={isRecording ? "Listening..." : "Message Conversa AI..."}
          placeholderTextColor={colors.textMuted}
          multiline
          maxLength={2000}
          editable={!isRecording}
        />
        
        {isTyping ? (
          <TouchableOpacity 
            style={[styles.sendBtn, { backgroundColor: colors.textMuted }]}
            onPress={onStop}
          >
            <Feather name="square" size={16} color="#fff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity 
            style={[
              styles.sendBtn, 
              { backgroundColor: (!input.trim() || isRecording) ? colors.border : colors.primary }
            ]}
            onPress={onSubmit}
            disabled={!input.trim() || isRecording}
          >
            <Feather name="send" size={16} color="#fff" style={{ marginLeft: -2 }} />
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.l,
    paddingVertical: SPACING.m,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.xl,
    paddingHorizontal: SPACING.m,
    paddingVertical: 10,
    minHeight: 52,
  },
  actionBtn: {
    padding: 8,
    marginRight: 4,
    marginBottom: 2,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    fontSize: TYPOGRAPHY.sizes.m,
    paddingTop: 8,
    paddingBottom: 8,
    lineHeight: 20,
  },
  sendBtn: {
    width: 32,
    height: 32,
    borderRadius: BORDER_RADIUS.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: SPACING.s,
    marginBottom: 4,
  },
});
