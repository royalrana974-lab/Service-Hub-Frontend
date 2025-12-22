'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { fetchMessages, addMessage } from '../../store/slices/chatSlice';
import { useChatSocket } from '../../hooks/useChatSocket';
import { Message } from '../../store/slices/chatSlice';
import toast from 'react-hot-toast';
import { api } from '../../api';

interface ChatBoxProps {
  conversationId: string;
  onClose?: () => void;
}

export default function ChatBox({ conversationId, onClose }: ChatBoxProps) {
  const [messageText, setMessageText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const joinedConversationRef = useRef<string | null>(null);

  const dispatch = useDispatch();
  const messages = useSelector((state: RootState) => state.chat?.messages || []);
  const currentConversation = useSelector((state: RootState) => state.chat?.currentConversation);
  const user = useSelector((state: RootState) => state.user?.user);
  const isLoading = useSelector((state: RootState) => state.chat?.isLoading || false);

  const { sendMessage, joinConversation, leaveConversation, sendTyping, isConnected } = useChatSocket();

  useEffect(() => {
    // Fetch messages when conversation changes
    if (conversationId) {
      // Only fetch if we don't have messages for this conversation yet
      // or if we're switching to a different conversation
      const hasMessagesForThisConv = messages.length > 0 && 
        messages.some(m => {
          const msgConvId = typeof m.conversationId === 'string' 
            ? m.conversationId 
            : m.conversationId?.toString();
          return msgConvId === conversationId;
        });
      
      // Only fetch if we don't have messages for this conversation
      if (!hasMessagesForThisConv) {
        dispatch(fetchMessages(conversationId) as any);
      }
      
      // Only join if socket is connected and we haven't already joined this conversation
      if (isConnected && joinedConversationRef.current !== conversationId) {
        // Leave previous conversation if any
        if (joinedConversationRef.current) {
          leaveConversation(joinedConversationRef.current);
        }
        
        // Small delay to ensure socket is ready
        const timer = setTimeout(() => {
          joinConversation(conversationId);
          joinedConversationRef.current = conversationId;
        }, 100);
        
        return () => {
          clearTimeout(timer);
          if (isConnected && joinedConversationRef.current === conversationId) {
            leaveConversation(conversationId);
            joinedConversationRef.current = null;
          }
        };
      }
    } else {
      // If conversationId is cleared, leave any joined conversation
      if (joinedConversationRef.current && isConnected) {
        leaveConversation(joinedConversationRef.current);
        joinedConversationRef.current = null;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId, isConnected]); // Only depend on conversationId and connection


  useEffect(() => {
    // Scroll to bottom when new messages arrive
    // Filter messages for current conversation
    const normalizeId = (id: any) => {
      if (!id) return '';
      return typeof id === 'string' ? id : id.toString();
    };
    const currentConvId = normalizeId(conversationId);
    const filteredMessages = messages.filter(msg => {
      const msgConvId = normalizeId(msg.conversationId);
      return msgConvId === currentConvId;
    });
    if (filteredMessages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, conversationId]);

  const handleSendMessage = async () => {
    if (!messageText.trim()) {
      return;
    }

    if (!conversationId) {
      toast.error('Please select a conversation first. Click "Message" on a provider to start chatting.');
      return;
    }

    const messageContent = messageText.trim();
    setMessageText('');
    setIsTyping(false);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    if (!isConnected) {
      // Try to send via REST API as fallback
      try {
        const { api } = await import('../../api');
        await api.post('/chat/messages', {
          conversationId,
          content: messageContent,
          messageType: 'text',
        });
        // Refetch messages to show the new one (only if REST API was used)
        setTimeout(() => {
          dispatch(fetchMessages(conversationId) as any);
        }, 500);
        toast.success('Message sent!');
        return;
      } catch (error: any) {
        toast.error(error.response?.data?.message || 'Failed to send message. Please try again.');
        return;
      }
    }

    try {
      sendMessage(conversationId, messageContent);
      // Don't refetch immediately - let WebSocket handle it
      // The message-sent event will add the message to the state
      // Only refetch as a fallback if WebSocket doesn't work
      setTimeout(() => {
        // Only refetch if message wasn't added via WebSocket
        const hasMessage = messages.some(m => 
          m.content === messageContent && 
          Math.abs(new Date(m.createdAt).getTime() - Date.now()) < 5000
        );
        if (!hasMessage) {
          console.log('Message not received via WebSocket, refetching...');
          dispatch(fetchMessages(conversationId) as any);
        }
      }, 2000);
    } catch (error) {
      console.error('Error sending message:', error);
      // Refetch if there was an error sending
      setTimeout(() => {
        dispatch(fetchMessages(conversationId) as any);
      }, 1000);
      toast.error('Failed to send message. Please try again.');
    }
  };


  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const getSenderName = (message: Message) => {
    if (message.senderType === 'system') {
      return 'System';
    }
    if (message.senderId) {
      return `${message.senderId.firstName || ''} ${message.senderId.lastName || ''}`.trim() || message.senderId.email || 'Unknown';
    }
    return 'Unknown';
  };

  const isMyMessage = (message: Message) => {
    return message.senderId?._id === user?._id;
  };

  const otherUser = currentConversation
    ? (user?.role === 'customer' ? currentConversation.providerId : currentConversation.customerId)
    : null;

  // Debug: Log conversation state
  useEffect(() => {
    console.log('ChatBox Debug:', {
      conversationId,
      hasCurrentConversation: !!currentConversation,
      userRole: user?.role,
      isConnected,
      messagesCount: messages.length,
    });
  }, [conversationId, currentConversation, user, isConnected, messages.length]);

  if (!conversationId) {
    return (
      <div className="flex flex-col h-full bg-white rounded-lg shadow-lg">
        <div className="flex items-center justify-between p-4 border-b bg-gray-50 rounded-t-lg">
          <h3 className="font-semibold text-gray-900">Messages</h3>
          {onClose && (
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 p-2"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center">
            <p className="text-gray-600 mb-4">No conversation selected</p>
            <p className="text-sm text-gray-500">Click "Message" on any provider to start chatting</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b bg-gray-50 rounded-t-lg flex-shrink-0">
        <div className="flex items-center space-x-3">
          {otherUser && (
            <>
              <div className="w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                {otherUser.firstName?.[0] || otherUser.email?.[0] || 'U'}
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">
                  {`${otherUser.firstName || ''} ${otherUser.lastName || ''}`.trim() || otherUser.email || 'User'}
                </h3>
                <p className="text-sm text-gray-500">
                  {user?.role === 'customer' 
                    ? (currentConversation?.isProviderOnline ? 'Online' : 'Offline')
                    : (currentConversation?.isCustomerOnline ? 'Online' : 'Offline')}
                </p>
              </div>
            </>
          )}
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 p-2"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0">
        {(() => {
          // Filter messages to only show messages for the current conversation
          const normalizeId = (id: any) => {
            if (!id) return '';
            return typeof id === 'string' ? id : id.toString();
          };
          
          const currentConvId = normalizeId(conversationId);
          const filteredMessages = messages.filter(msg => {
            const msgConvId = normalizeId(msg.conversationId);
            return msgConvId === currentConvId;
          });
          
          if (isLoading && filteredMessages.length === 0) {
            return (
              <div className="flex justify-center items-center h-full">
                <div className="text-gray-500">Loading messages...</div>
              </div>
            );
          }
          
          if (filteredMessages.length === 0) {
            return (
              <div className="flex justify-center items-center h-full">
                <div className="text-gray-500">No messages yet. Start the conversation!</div>
              </div>
            );
          }
          
          return filteredMessages.map((message) => (
            <div
              key={message._id}
              className={`flex ${isMyMessage(message) ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                  isMyMessage(message)
                    ? 'bg-blue-500 text-white'
                    : message.isAutoReply
                    ? 'bg-yellow-100 text-yellow-900 border border-yellow-300'
                    : 'bg-gray-200 text-gray-900'
                }`}
              >
                {!isMyMessage(message) && (
                  <div className="text-xs font-semibold mb-1 opacity-75">
                    {getSenderName(message)}
                  </div>
                )}
                {message.isAutoReply && (
                  <div className="text-xs italic mb-1 opacity-75">
                    Auto-reply
                  </div>
                )}
                <div className="text-sm whitespace-pre-wrap">{message.content}</div>
                <div className={`text-xs mt-1 ${isMyMessage(message) ? 'text-blue-100' : 'text-gray-500'}`}>
                  {new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          ));
        })()}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <div className="p-4 border-t bg-gray-50 rounded-b-lg flex-shrink-0">
        {!isConnected && (
          <div className="mb-2 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded">
            Disconnected. Messages will send when reconnected.
          </div>
        )}
        <div className="flex space-x-2">
          <input
            type="text"
            value={messageText}
            onChange={(e) => {
              setMessageText(e.target.value);
              // Only send typing indicator if connected
              if (isConnected && conversationId) {
                if (!isTyping) {
                  setIsTyping(true);
                  sendTyping(conversationId, true);
                }
                if (typingTimeoutRef.current) {
                  clearTimeout(typingTimeoutRef.current);
                }
                typingTimeoutRef.current = setTimeout(() => {
                  setIsTyping(false);
                  sendTyping(conversationId, false);
                }, 1000);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder={conversationId 
              ? (isConnected ? "Type a message..." : "Type a message (will send when connected)...") 
              : "Select a conversation to start chatting"}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            autoFocus={!!conversationId}
          />
          <button
            onClick={handleSendMessage}
            disabled={!messageText.trim()}
            className={`px-6 py-2 rounded-lg transition-colors ${
              !messageText.trim()
                ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                : isConnected
                ? 'bg-blue-500 text-white hover:bg-blue-600'
                : 'bg-gray-400 text-white cursor-not-allowed'
            }`}
            title={!isConnected ? 'Waiting for connection...' : 'Send message'}
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}

