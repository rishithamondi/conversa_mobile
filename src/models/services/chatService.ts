import { apiClient } from './apiClient';
import { ENDPOINTS } from '../../constants/api';
import { Conversation, ConversationDetail, ChatMessage } from '../types/chat.types';

export const chatService = {
  getConversations: async (): Promise<Conversation[]> => {
    const { data } = await apiClient.get<Conversation[]>(
      ENDPOINTS.CHAT.CONVERSATIONS, 
      { authType: 'api-key' }
    );
    return data;
  },

  getConversation: async (id: number): Promise<ConversationDetail> => {
    const { data } = await apiClient.get<ConversationDetail>(
      `${ENDPOINTS.CHAT.CONVERSATIONS}/${id}`, 
      { authType: 'api-key' }
    );
    return data;
  },

  createConversation: async (title: string, mode: string, messages: ChatMessage[] = []): Promise<ConversationDetail> => {
    const { data } = await apiClient.post<ConversationDetail>(
      ENDPOINTS.CHAT.CONVERSATIONS, 
      { title, mode, messages }, 
      { authType: 'api-key' }
    );
    return data;
  },

  renameConversation: async (id: number, title: string): Promise<Conversation> => {
    const { data } = await apiClient.patch<Conversation>(
      `${ENDPOINTS.CHAT.CONVERSATIONS}/${id}`, 
      { title }, 
      { authType: 'api-key' }
    );
    return data;
  },

  deleteConversation: async (id: number): Promise<void> => {
    await apiClient.delete(`${ENDPOINTS.CHAT.CONVERSATIONS}/${id}`, { authType: 'api-key' });
  },

  /**
   * Adds a message to a conversation. 
   */
  addMessage: async (conversationId: number, role: string, content: string): Promise<void> => {
    await apiClient.post(
      `${ENDPOINTS.CHAT.CONVERSATIONS}/${conversationId}/messages`, 
      { role, content },
      { authType: 'api-key' }
    );
  },

  /**
   * Starts a streaming chat completion using XMLHttpRequest.
   * This provides 100% functional parity with the web frontend's fetch + getReader()
   * implementation, without requiring external dependencies like react-native-sse.
   */
  streamChat: async (
    messages: any[], 
    onToken: (token: string) => void, 
    onComplete: () => void, 
    onError: (err: string) => void
  ): Promise<() => void> => {
    const { SecureStorageService } = await import('./SecureStorageService');
    const { API_BASE_URL } = await import('../../constants/api');
    
    const apiKey = await SecureStorageService.getApiKey();
    if (!apiKey) {
      onError('API Key required for streaming');
      return () => {};
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}${ENDPOINTS.CHAT.STREAM}`, true);
    xhr.setRequestHeader('Content-Type', 'application/json');
    xhr.setRequestHeader('x-api-key', apiKey);
    xhr.setRequestHeader('x-client-persist', '1');

    let processedLength = 0;

    xhr.onreadystatechange = () => {
      // readyState 3 is LOADING (receiving partial data)
      if (xhr.readyState === 3 || xhr.readyState === 4) {
        const currentText = xhr.responseText || '';
        const newData = currentText.substring(processedLength);
        
        if (newData) {
          processedLength = currentText.length;
          
          // Split by newline and parse exactly like Chat.jsx in web
          const lines = newData.split('\n');
          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith('data: ')) continue;
            
            const dataStr = trimmed.substring(6).trim();
            if (dataStr === '[DONE]') {
              onComplete();
              return;
            }
            
            try {
              const obj = JSON.parse(dataStr);
              if (obj.error) {
                onError(obj.error);
                return;
              }
              if (obj.content) {
                onToken(obj.content);
              }
            } catch (e) {
              // Ignore partial JSON chunks (wait for next flush)
            }
          }
        }
      }

      if (xhr.readyState === 4) {
        if (xhr.status !== 200) {
          onError(`Stream failed with status ${xhr.status}`);
        } else {
          onComplete();
        }
      }
    };

    xhr.onerror = () => {
      onError('Network request failed');
    };

    xhr.send(JSON.stringify({
      messages,
      temperature: 0.7,
      max_tokens: 2048,
      stream: true
    }));

    // Return an abort function
    return () => {
      xhr.abort();
    };
  }
};
