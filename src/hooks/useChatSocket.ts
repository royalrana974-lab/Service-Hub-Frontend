import { useEffect, useRef, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../store/store';
import { addMessage, setConnectionStatus, updateConversation } from '../store/slices/chatSlice';
import { LIVE_URL } from '../config';

export const useChatSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const dispatch = useDispatch();
  const token = useSelector((state: RootState) => state.auth.token);
  const user = useSelector((state: RootState) => state.user.user);
  const isConnected = useSelector((state: RootState) => state.chat?.isConnected || false);
  const processedMessagesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!token || !user) {
      return;
    }

    // Initialize socket connection
    const socket = io(`${LIVE_URL}/chat`, {
      auth: {
        token: token,
      },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    // Connection events
    socket.on('connect', () => {
      console.log('Chat socket connected');
      dispatch(setConnectionStatus(true));
    });

    socket.on('disconnect', () => {
      console.log('Chat socket disconnected');
      dispatch(setConnectionStatus(false));
    });

    socket.on('connect_error', (error) => {
      console.error('Chat socket connection error:', error);
      dispatch(setConnectionStatus(false));
    });

    // Chat events
    socket.on('new-message', (data: { conversationId: string; message: any }) => {
      if (!data.message || !data.message._id) {
        console.warn('Invalid new-message data:', data);
        return;
      }
      
      // Create unique key to prevent processing same message twice
      const messageKey = `${data.message._id}-${data.message.content}`;
      if (processedMessagesRef.current.has(messageKey)) {
        console.log('Skipping duplicate new-message:', messageKey);
        return;
      }
      
      console.log('Received new-message:', data);
      processedMessagesRef.current.add(messageKey);
      dispatch(addMessage(data.message));
      
      // Clean up old processed messages (keep last 100)
      if (processedMessagesRef.current.size > 100) {
        const entries = Array.from(processedMessagesRef.current);
        processedMessagesRef.current = new Set(entries.slice(-50));
      }
    });

    // Handle message-sent confirmation (for sender)
    socket.on('message-sent', (data: { conversationId: string; message: any }) => {
      if (!data.message || !data.message._id) {
        console.warn('Invalid message-sent data:', data);
        return;
      }
      
      // Create unique key to prevent processing same message twice
      const messageKey = `${data.message._id}-${data.message.content}`;
      if (processedMessagesRef.current.has(messageKey)) {
        console.log('Skipping duplicate message-sent:', messageKey);
        return;
      }
      
      console.log('Received message-sent (confirmation):', data);
      processedMessagesRef.current.add(messageKey);
      dispatch(addMessage(data.message));
    });

    socket.on('conversation-updated', (data: { conversationId: string }) => {
      dispatch(updateConversation(data));
    });

    socket.on('user-online', (data: { userId: string; role: string }) => {
      console.log('User online:', data);
    });

    socket.on('user-offline', (data: { userId: string; role: string }) => {
      console.log('User offline:', data);
    });

    socket.on('user-typing', (data: { conversationId: string; userId: string; isTyping: boolean }) => {
      // Handle typing indicator (can be implemented in components)
      console.log('User typing:', data);
    });

    // Cleanup on unmount
    return () => {
      if (socket) {
        socket.disconnect();
        dispatch(setConnectionStatus(false));
      }
    };
  }, [token, user, dispatch]);

  const sendMessage = useCallback((conversationId: string, content: string) => {
    if (socketRef.current && socketRef.current.connected) {
      socketRef.current.emit('send-message', {
        conversationId,
        content,
        messageType: 'text',
      });
    } else {
      console.error('Socket not connected');
    }
  }, []);

  const joinConversation = useCallback((conversationId: string) => {
    if (socketRef.current && socketRef.current.connected && conversationId) {
      socketRef.current.emit('join-conversation', { conversationId });
    }
  }, []);

  const leaveConversation = useCallback((conversationId: string) => {
    if (socketRef.current && socketRef.current.connected && conversationId) {
      socketRef.current.emit('leave-conversation', { conversationId });
    }
  }, []);

  const sendTyping = useCallback((conversationId: string, isTyping: boolean) => {
    if (socketRef.current && socketRef.current.connected && conversationId) {
      socketRef.current.emit('typing', { conversationId, isTyping });
    }
  }, []);

  return {
    socket: socketRef.current,
    isConnected,
    sendMessage,
    joinConversation,
    leaveConversation,
    sendTyping,
  };
};

