import { create } from 'zustand';
import { chatService } from '../models/services/chatService';
import { Conversation, ConversationDetail, ChatMessage } from '../models/types/chat.types';

interface ChatState {
  conversations: Conversation[];
  activeConversation: ConversationDetail | null;
  messages: ChatMessage[];
  
  // Isolated Streaming State
  isStreaming: boolean;
  streamingContent: string;

  isLoading: boolean;
  error: string | null;

  // Standard CRUD Actions
  loadConversations: () => Promise<void>;
  openConversation: (id: number) => Promise<void>;
  createConversation: (title: string, mode: string) => Promise<ConversationDetail>;
  deleteConversation: (id: number) => Promise<void>;
  
  // Active conversation ID stashed so finalizeStream can persist to backend
  activeConversationId: number | null;

  // Messaging Action
  sendMessage: (text: string, conversationId?: number | null) => Promise<(() => void)>;
  
  // Streaming Coordination
  abortStream: (() => void) | null;
  appendStreamToken: (token: string) => void;
  finalizeStream: () => void;
  
  clearError: () => void;
  reset: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  activeConversation: null,
  activeConversationId: null,
  messages: [],
  isStreaming: false,
  streamingContent: '',
  abortStream: null,
  isLoading: false,
  error: null,

  loadConversations: async () => {
    set({ isLoading: true, error: null });
    try {
      const data = await chatService.getConversations();
      set({ conversations: data, isLoading: false });
    } catch (e: any) {
      set({ error: e.message, isLoading: false });
    }
  },

  openConversation: async (id) => {
    // Clear out old active conversation data while loading the new one
    set({ isLoading: true, error: null, activeConversation: null, messages: [] });
    try {
      const detail = await chatService.getConversation(id);
      set({ 
        activeConversation: detail, 
        messages: detail.messages || [], 
        isLoading: false 
      });
    } catch (e: any) {
      set({ error: e.message, isLoading: false });
    }
  },

  createConversation: async (title, mode) => {
    set({ isLoading: true, error: null });
    try {
      const detail = await chatService.createConversation(title, mode);
      set((state) => ({ 
        conversations: [detail, ...state.conversations],
        isLoading: false 
      }));
      return detail;
    } catch (e: any) {
      set({ error: e.message, isLoading: false });
      throw e; // Rethrow so UI components can handle navigation if needed
    }
  },

  deleteConversation: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await chatService.deleteConversation(id);
      set((state) => ({
        conversations: state.conversations.filter(c => c.id !== id),
        // If the user deleted the chat they are currently viewing, clear it from memory
        activeConversation: state.activeConversation?.id === id ? null : state.activeConversation,
        messages: state.activeConversation?.id === id ? [] : state.messages,
        isLoading: false
      }));
    } catch (e: any) {
      set({ error: e.message, isLoading: false });
    }
  },

  sendMessage: async (text, conversationId = null) => {
    const { messages } = get();

    // Stash conversationId so finalizeStream can persist the assistant reply
    set({ error: null, isStreaming: true, streamingContent: '', activeConversationId: conversationId });

    // Optimistically insert the user's message into the local UI list immediately
    const tempUserMsg: ChatMessage = { role: 'user', content: text };
    set({ messages: [...messages, tempUserMsg] });

    try {
      // Initiate XHR streaming
      const abortFn = await chatService.streamChat(
        [...messages, tempUserMsg],
        (token) => {
          get().appendStreamToken(token);
        },
        () => {
          get().finalizeStream();
        },
        (errMsg) => {
          set({ error: errMsg, isStreaming: false });
          get().finalizeStream();
        }
      );
      
      // Store the abort function so the UI can cancel it
      set({ abortStream: abortFn });
      return abortFn;
    } catch (e: any) {
      set({ error: e.message, isStreaming: false });
      throw e;
    }
  },

  appendStreamToken: (token) => {
    set((state) => ({ streamingContent: state.streamingContent + token }));
  },

  finalizeStream: () => {
    const { streamingContent, messages, activeConversationId } = get();
    if (!streamingContent) {
      set({ isStreaming: false });
      return;
    }

    // Convert the accumulated streaming buffer into a permanent message object
    const finalMsg: ChatMessage = { role: 'assistant', content: streamingContent };
    
    set({ 
      messages: [...messages, finalMsg],
      isStreaming: false,
      streamingContent: '',
      abortStream: null
    });

    // Persist assistant reply to backend (fire-and-forget)
    if (activeConversationId) {
      chatService.addMessage(activeConversationId, 'assistant', finalMsg.content)
        .catch((err) => console.warn('[useChatStore] Failed to persist assistant message:', err));
    }
  },

  clearError: () => set({ error: null }),
  
  reset: () => set({ 
    conversations: [], 
    activeConversation: null,
    activeConversationId: null,
    messages: [], 
    streamingContent: '', 
    isStreaming: false,
    abortStream: null,
    error: null
  }),
}));
