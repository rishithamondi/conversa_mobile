import { apiClient } from './apiClient';
import { API_BASE_URL, ENDPOINTS } from '../../constants/api';
import { Voice, AudioResponse } from '../types/voice.types';
import { SecureStorageService } from './SecureStorageService';

export const voiceService = {
  getVoices: async (): Promise<{ voices: Voice[] }> => {
    const { data } = await apiClient.get<{ voices: Voice[] }>(
      ENDPOINTS.VOICE.GET_VOICES, 
      { authType: 'api-key' }
    );
    return data;
  },

  textToSpeech: async (text: string, voice: string, format = 'wav'): Promise<AudioResponse> => {
    const { data } = await apiClient.post<AudioResponse>(
      ENDPOINTS.VOICE.TTS,
      { text, voice, format },
      { authType: 'api-key' }
    );
    return data;
  },

  /**
   * Performs STT upload. 
   * Per Architecture Rule 10: "Multipart uploads via fetch only. Axios FormData can be flaky on RN."
   */
  speechToText: async (fileUri: string, mimeType: string, filename: string, language?: string): Promise<AudioResponse> => {
    const formData = new FormData();
    formData.append('file', {
      uri: fileUri,
      name: filename,
      type: mimeType,
    } as any);

    if (language && language !== 'auto') {
      formData.append('language', language);
    }

    const apiKey = await SecureStorageService.getApiKey();
    if (!apiKey) {
      throw new Error("API Key required for Speech-to-Text");
    }

    const response = await fetch(`${API_BASE_URL}${ENDPOINTS.VOICE.STT}`, {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        // Do NOT manually set Content-Type header here; let fetch auto-generate the multipart boundary!
      },
      body: formData,
    });

    if (!response.ok) {
      let errMsg = `HTTP Error ${response.status}`;
      try {
        const errorData = await response.json();
        errMsg = errorData?.detail || errorData?.message || errMsg;
      } catch (e) {}
      throw new Error(errMsg);
    }

    return await response.json() as AudioResponse;
  },

  // Web: voiceTTS(apiKey, text, language, voice?) → POST /api/voice/tts (multipart/form-data) → raw audio/wav bytes
  // Mobile: same endpoint, same multipart body, write bytes to cache dir and return file URI.
  fastTts: async (text: string, language: string = 'en', voice?: string | null): Promise<string> => {
    const apiKey = await SecureStorageService.getApiKey();
    if (!apiKey) throw new Error("API Key required");

    // Web sends multipart/form-data — match exactly.
    const formData = new FormData();
    formData.append('text', text);
    formData.append('language', language);
    if (voice) formData.append('voice', voice);

    const res = await fetch(`${API_BASE_URL}${ENDPOINTS.VOICE.FAST_TTS}`, {
      method: 'POST',
      headers: { 'x-api-key': apiKey },
      // No Content-Type — let fetch set multipart boundary automatically
      body: formData,
    });

    if (!res.ok) throw new Error(`HTTP Error ${res.status}`);

    // Response is raw audio/wav binary — write to cache file and return URI
    const arrBuf = await res.arrayBuffer();
    const bytes = new Uint8Array(arrBuf);
    // Convert to base64 without FileReader (not available in RN)
    let binary = '';
    bytes.forEach(b => binary += String.fromCharCode(b));
    const base64data = global.btoa(binary);

    const FileSystem = require('expo-file-system');
    const fileUri = FileSystem.cacheDirectory + `tts_fast_${Date.now()}.wav`;
    await FileSystem.writeAsStringAsync(fileUri, base64data, { encoding: FileSystem.EncodingType.Base64 });
    return fileUri;
  },

  fastStt: async (fileUri: string, mimeType: string, filename: string, languageHint?: string | null): Promise<{ text: string }> => {
    const formData = new FormData();
    formData.append('file', {
      uri: fileUri,
      name: filename,
      type: mimeType,
    } as any);

    if (languageHint) {
      formData.append('language', languageHint);
    }

    const apiKey = await SecureStorageService.getApiKey();
    if (!apiKey) throw new Error("API Key required");

    const response = await fetch(`${API_BASE_URL}${ENDPOINTS.VOICE.FAST_STT}`, {
      method: 'POST',
      headers: { 'x-api-key': apiKey },
      body: formData,
    });

    if (!response.ok) {
      let errMsg = `HTTP Error ${response.status}`;
      try {
        const errorData = await response.json();
        errMsg = errorData?.detail || errorData?.message || errMsg;
      } catch (e) {}
      throw new Error(errMsg);
    }

    return await response.json();
  },
};
