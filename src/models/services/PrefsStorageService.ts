import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY_THEME = 'prefs_theme';
const KEY_LANGUAGE = 'prefs_language';
const KEY_VOICE = 'prefs_voice';

export type ThemeType = 'light' | 'dark' | 'system';

export class PrefsStorageService {
  /**
   * Saves the user's preferred theme.
   */
  static async saveTheme(theme: ThemeType): Promise<void> {
    try {
      await AsyncStorage.setItem(KEY_THEME, theme);
    } catch (error) {
      console.error('[PrefsStorage] Failed to save theme:', error);
    }
  }

  /**
   * Retrieves the user's preferred theme.
   * @returns The saved theme or null if none is set.
   */
  static async getTheme(): Promise<ThemeType | null> {
    try {
      const theme = await AsyncStorage.getItem(KEY_THEME);
      return theme as ThemeType | null;
    } catch (error) {
      console.error('[PrefsStorage] Failed to get theme:', error);
      return null;
    }
  }

  /**
   * Saves the user's preferred UI language.
   */
  static async saveLanguage(language: string): Promise<void> {
    try {
      await AsyncStorage.setItem(KEY_LANGUAGE, language);
    } catch (error) {
      console.error('[PrefsStorage] Failed to save language:', error);
    }
  }

  /**
   * Retrieves the user's preferred UI language.
   */
  static async getLanguage(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(KEY_LANGUAGE);
    } catch (error) {
      console.error('[PrefsStorage] Failed to get language:', error);
      return null;
    }
  }

  /**
   * Saves the user's preferred TTS voice ID.
   */
  static async saveVoice(voiceId: string): Promise<void> {
    try {
      await AsyncStorage.setItem(KEY_VOICE, voiceId);
    } catch (error) {
      console.error('[PrefsStorage] Failed to save voice:', error);
    }
  }

  /**
   * Retrieves the user's preferred TTS voice ID.
   */
  static async getVoice(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(KEY_VOICE);
    } catch (error) {
      console.error('[PrefsStorage] Failed to get voice:', error);
      return null;
    }
  }
}
