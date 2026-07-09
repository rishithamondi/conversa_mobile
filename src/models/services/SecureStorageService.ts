import * as SecureStore from 'expo-secure-store';

const KEY_ACCESS_TOKEN = 'auth_access_token';
const KEY_API_KEY = 'auth_api_key';

export class SecureStorageService {
  /**
   * Saves the JWT access token securely to the device Keychain/Keystore.
   */
  static async saveAccessToken(token: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(KEY_ACCESS_TOKEN, token);
    } catch (error) {
      console.error('[SecureStorage] Failed to save access token:', error);
      throw new Error('Failed to securely save access token.');
    }
  }

  /**
   * Retrieves the JWT access token.
   * @returns The token string or null if not found.
   */
  static async getAccessToken(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(KEY_ACCESS_TOKEN);
    } catch (error) {
      console.error('[SecureStorage] Failed to get access token:', error);
      return null;
    }
  }

  /**
   * Removes the JWT access token securely.
   */
  static async removeAccessToken(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(KEY_ACCESS_TOKEN);
    } catch (error) {
      console.error('[SecureStorage] Failed to remove access token:', error);
    }
  }

  /**
   * Saves the API key securely to the device Keychain/Keystore.
   */
  static async saveApiKey(apiKey: string): Promise<void> {
    try {
      await SecureStore.setItemAsync(KEY_API_KEY, apiKey);
    } catch (error) {
      console.error('[SecureStorage] Failed to save API key:', error);
      throw new Error('Failed to securely save API key.');
    }
  }

  /**
   * Retrieves the API key.
   * @returns The API key string or null if not found.
   */
  static async getApiKey(): Promise<string | null> {
    try {
      return await SecureStore.getItemAsync(KEY_API_KEY);
    } catch (error) {
      console.error('[SecureStorage] Failed to get API key:', error);
      return null;
    }
  }

  /**
   * Removes the API key securely.
   */
  static async removeApiKey(): Promise<void> {
    try {
      await SecureStore.deleteItemAsync(KEY_API_KEY);
    } catch (error) {
      console.error('[SecureStorage] Failed to remove API key:', error);
    }
  }

  /**
   * Clears all stored authentication credentials securely.
   */
  static async clearCredentials(): Promise<void> {
    try {
      await Promise.all([
        this.removeAccessToken(),
        this.removeApiKey(),
      ]);
    } catch (error) {
      console.error('[SecureStorage] Failed to clear credentials:', error);
      throw new Error('Failed to clear secure credentials.');
    }
  }
}
