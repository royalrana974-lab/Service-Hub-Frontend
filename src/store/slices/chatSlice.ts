import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { api } from '../../api';

export interface Message {
  _id: string;
  conversationId: string;
  senderId?: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  senderType: 'customer' | 'provider' | 'system';
  content: string;
  messageType: 'text' | 'image' | 'file' | 'system';
  isRead: boolean;
  isAutoReply?: boolean;
  createdAt: string;
}

export interface Conversation {
  _id: string;
  customerId: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  providerId: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
  serviceId?: {
    _id: string;
    name?: string;
  };
  bookingId?: string;
  lastMessageAt: string;
  isProviderOnline: boolean;
  isCustomerOnline: boolean;
  unreadCountCustomer: number;
  unreadCountProvider: number;
}

interface ChatState {
  conversations: Conversation[];
  currentConversation: Conversation | null;
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  isConnected: boolean;
}

const initialState: ChatState = {
  conversations: [],
  currentConversation: null,
  messages: [],
  isLoading: false,
  error: null,
  isConnected: false,
};

// Async thunks
export const fetchConversations = createAsyncThunk(
  'chat/fetchConversations',
  async () => {
    const response = await api.get('/chat/conversations');
    return response.data;
  }
);

export const fetchMessages = createAsyncThunk(
  'chat/fetchMessages',
  async (conversationId: string) => {
    const response = await api.get(`/chat/conversations/${conversationId}/messages`);
    return { conversationId, messages: response.data };
  }
);

export const createConversation = createAsyncThunk(
  'chat/createConversation',
  async (data: { providerId: string; serviceId?: string; bookingId?: string }) => {
    const response = await api.post('/chat/conversations', data);
    return response.data;
  }
);

const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    setCurrentConversation: (state, action: PayloadAction<Conversation | null>) => {
      const normalizeId = (id: any) => {
        if (!id) return '';
        return typeof id === 'string' ? id : id.toString();
      };
      
      const newConvId = action.payload ? normalizeId(action.payload._id) : null;
      const currentConvId = state.currentConversation ? normalizeId(state.currentConversation._id) : null;
      
      // If switching to a different conversation, clear messages
      // This ensures we don't show messages from the previous conversation
      if (newConvId && currentConvId && newConvId !== currentConvId) {
        state.messages = [];
      }
      
      state.currentConversation = action.payload;
    },
    addMessage: (state, action: PayloadAction<Message>) => {
      const message = action.payload;
      
      if (!message || !message._id) {
        console.warn('Invalid message received:', message);
        return;
      }
      
      // Normalize conversation IDs for comparison
      const normalizeId = (id: any) => {
        if (!id) return '';
        return typeof id === 'string' ? id : id.toString();
      };
      
      const messageConvId = normalizeId(message.conversationId);
      const currentConvId = state.currentConversation ? normalizeId(state.currentConversation._id) : null;
      const messageId = normalizeId(message._id);
      
      // Add message if it's for the current conversation
      if (currentConvId && messageConvId === currentConvId) {
        // Simple duplicate check by ID only
        const exists = state.messages.some(m => normalizeId(m._id) === messageId);
        
        if (!exists) {
          state.messages.push(message);
          // Sort messages by timestamp to maintain order
          state.messages.sort((a, b) => {
            const timeA = new Date(a.createdAt || 0).getTime();
            const timeB = new Date(b.createdAt || 0).getTime();
            return timeA - timeB;
          });
        }
      }
      
      // Update conversation in list
      const conversation = state.conversations.find(
        c => normalizeId(c._id) === messageConvId
      );
      if (conversation) {
        conversation.lastMessageAt = message.createdAt || new Date().toISOString();
      }
    },
    updateConversation: (state, action: PayloadAction<{ conversationId: string }>) => {
      // Trigger refetch of conversation
      // This will be handled by the component
    },
    setConnectionStatus: (state, action: PayloadAction<boolean>) => {
      state.isConnected = action.payload;
    },
    clearChat: (state) => {
      // Only clear current conversation and messages, NOT the conversations list
      // This preserves the conversation history
      state.currentConversation = null;
      state.messages = [];
      // DO NOT clear: state.conversations - keep conversation list intact
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchConversations.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.isLoading = false;
        // Merge new conversations with existing ones instead of replacing
        // This preserves conversations that might not be in the fresh fetch
        if (Array.isArray(action.payload)) {
          const normalizeId = (id: any) => {
            if (!id) return '';
            return typeof id === 'string' ? id : id.toString();
          };
          
          // Create a map of existing conversations by ID
          const existingMap = new Map();
          state.conversations.forEach(conv => {
            const id = normalizeId(conv._id);
            existingMap.set(id, conv);
          });
          
          // Update or add conversations from the fetch
          action.payload.forEach((newConv: Conversation) => {
            const id = normalizeId(newConv._id);
            if (existingMap.has(id)) {
              // Update existing conversation with fresh data
              const index = state.conversations.findIndex(c => normalizeId(c._id) === id);
              if (index >= 0) {
                state.conversations[index] = newConv;
              }
            } else {
              // Add new conversation
              state.conversations.push(newConv);
            }
          });
          
          // Sort by lastMessageAt (most recent first)
          state.conversations.sort((a, b) => {
            const timeA = new Date(a.lastMessageAt || 0).getTime();
            const timeB = new Date(b.lastMessageAt || 0).getTime();
            return timeB - timeA; // Descending order
          });
        }
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to fetch conversations';
      })
      .addCase(fetchMessages.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.isLoading = false;
        // Set messages from the fetch
        // Payload structure: { conversationId, messages: [...] }
        const normalizeId = (id: any) => {
          if (!id) return '';
          return typeof id === 'string' ? id : id.toString();
        };
        
        const fetchedConvId = action.payload?.conversationId 
          ? normalizeId(action.payload.conversationId)
          : null;
        const currentConvId = state.currentConversation 
          ? normalizeId(state.currentConversation._id)
          : null;
        
        // Extract messages from payload
        let fetchedMessages: Message[] = [];
        if (action.payload) {
          if (action.payload.messages && Array.isArray(action.payload.messages)) {
            fetchedMessages = action.payload.messages;
          } else if (Array.isArray(action.payload)) {
            fetchedMessages = action.payload;
          }
        }
        
        // Only update messages if fetching for the current conversation
        if (fetchedConvId && currentConvId && fetchedConvId === currentConvId) {
          // Same conversation - MERGE messages instead of replacing
          // This preserves messages that were just sent but might not be in the server response yet
          
          // Create a map of existing messages by ID
          const existingMessageMap = new Map<string, Message>();
          state.messages.forEach(msg => {
            const msgId = normalizeId(msg._id);
            const msgConvId = normalizeId(msg.conversationId);
            // Only keep messages for the current conversation
            if (msgConvId === currentConvId) {
              existingMessageMap.set(msgId, msg);
            }
          });
          
          // Add or update messages from the fetch
          fetchedMessages.forEach(newMsg => {
            const msgId = normalizeId(newMsg._id);
            // Always update with server data (server is source of truth)
            existingMessageMap.set(msgId, newMsg);
          });
          
          // Convert map back to array
          state.messages = Array.from(existingMessageMap.values());
          
          // Sort by timestamp
          if (state.messages.length > 0) {
            state.messages.sort((a, b) => {
              const timeA = new Date(a.createdAt || 0).getTime();
              const timeB = new Date(b.createdAt || 0).getTime();
              return timeA - timeB;
            });
          }
        } else if (fetchedConvId) {
          // Different conversation - replace messages (switching conversations)
          // Remove old messages for other conversations first
          state.messages = state.messages.filter(msg => {
            const msgConvId = normalizeId(msg.conversationId);
            return msgConvId === fetchedConvId;
          });
          
          // Add new messages
          state.messages = [...state.messages, ...fetchedMessages];
          
          // Remove duplicates and sort
          const seen = new Set<string>();
          state.messages = state.messages.filter(msg => {
            const msgId = normalizeId(msg._id);
            if (seen.has(msgId)) return false;
            seen.add(msgId);
            return true;
          });
          
          // Sort by timestamp
          if (state.messages.length > 0) {
            state.messages.sort((a, b) => {
              const timeA = new Date(a.createdAt || 0).getTime();
              const timeB = new Date(b.createdAt || 0).getTime();
              return timeA - timeB;
            });
          }
        }
        // If no fetchedConvId, keep existing messages (don't clear)
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.isLoading = false;
        state.error = action.error.message || 'Failed to fetch messages';
      })
      .addCase(createConversation.fulfilled, (state, action) => {
        const existingIndex = state.conversations.findIndex(
          c => c._id === action.payload._id
        );
        if (existingIndex >= 0) {
          state.conversations[existingIndex] = action.payload;
        } else {
          state.conversations.unshift(action.payload);
        }
      });
  },
});

export const { 
  setCurrentConversation, 
  addMessage, 
  updateConversation,
  setConnectionStatus,
  clearChat 
} = chatSlice.actions;

export default chatSlice.reducer;

