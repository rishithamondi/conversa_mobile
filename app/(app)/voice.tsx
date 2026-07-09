import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeContainer } from '../../src/components/layout/SafeContainer';
import { VoiceHub } from '../../src/components/voice/VoiceHub';
import { VoiceTTS } from '../../src/components/voice/VoiceTTS';
import { VoiceSTT } from '../../src/components/voice/VoiceSTT';

type SubView = 'hub' | 'tts' | 'stt';

export default function VoiceScreen() {
  const [subView, setSubView] = useState<SubView>('hub');

  const renderView = () => {
    switch (subView) {
      case 'tts':
        return <VoiceTTS onBack={() => setSubView('hub')} />;
      case 'stt':
        return <VoiceSTT onBack={() => setSubView('hub')} />;
      case 'hub':
      default:
        return <VoiceHub onNavigate={setSubView} />;
    }
  };

  return (
    <SafeContainer edges={['top']}>
      <KeyboardAvoidingView 
        style={styles.container} 
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {renderView()}
      </KeyboardAvoidingView>
    </SafeContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
