'use client';

import React, { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { RootState } from '../../store/store';
import { useRouter } from 'next/navigation';
import ChatBox from './ChatBox';
import ChatList from './ChatList';
import { useChatSocket } from '../../hooks/useChatSocket';
import { fetchConversations, setCurrentConversation, createConversation } from '../../store/slices/chatSlice';
import { Conversation } from '../../store/slices/chatSlice';

export default function FloatingChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [showConversationList, setShowConversationList] = useState(false);
  const [isCreatingConversation, setIsCreatingConversation] = useState(false);
  const [pendingProviderId, setPendingProviderId] = useState<string | null>(null);
  const [pendingServiceId, setPendingServiceId] = useState<string | undefined>(undefined);
  const user = useSelector((state: RootState) => state.user.user);
  const conversations = useSelector((state: RootState) => state.chat?.conversations || []);
  const dispatch = useDispatch();
  const router = useRouter();
  const { isConnected } = useChatSocket();


  // Fetch conversations on mount
  useEffect(() => {
    if (user) {
      dispatch(fetchConversations() as any);
    }
  }, [user, dispatch]);

  // Listen for openChat custom event
  useEffect(() => {
    const handleOpenChat = (event: CustomEvent) => {
      const { providerId, serviceId } = event.detail;
      if (providerId && user) {
        handleOpenConversation(providerId, serviceId);
      }
    };

    window.addEventListener('openChat', handleOpenChat as EventListener);
    return () => {
      window.removeEventListener('openChat', handleOpenChat as EventListener);
    };
  }, [user, conversations]);

  // Auto-open if there's a conversation in URL params
  useEffect(() => {
    if (typeof window !== 'undefined' && user) {
      const params = new URLSearchParams(window.location.search);
      const providerId = params.get('providerId');
      const serviceId = params.get('serviceId');
      
      if (providerId && !selectedConversationId && !isCreatingConversation) {
        handleOpenConversation(providerId, serviceId || undefined);
      }
    }
  }, [user]); // Only run when user changes, not on every conversation update

  const handleOpenConversation = async (providerId: string, serviceId?: string) => {
    setIsOpen(true); // Open widget immediately
    setPendingProviderId(providerId);
    setPendingServiceId(serviceId);
    setIsCreatingConversation(true);

    try {
      // First, fetch conversations to check if one exists
      const fetchResult = await dispatch(fetchConversations() as any);
      const currentConversations = fetchResult.payload || conversations;
      
      // Find existing conversation
      const existingConv = currentConversations.find(
        (conv: Conversation) => {
          const convProviderId = typeof conv.providerId === 'object' 
            ? conv.providerId._id 
            : conv.providerId;
          return convProviderId === providerId;
        }
      );
      
      if (existingConv) {
        setSelectedConversationId(existingConv._id);
        dispatch(setCurrentConversation(existingConv));
        setIsCreatingConversation(false);
        setPendingProviderId(null);
        return;
      }

      // Create new conversation
      const result = await dispatch(createConversation({
        providerId,
        serviceId: serviceId,
      }) as any);
      
      if (result.payload && result.payload._id) {
        setSelectedConversationId(result.payload._id);
        dispatch(setCurrentConversation(result.payload));
        // Refresh conversations list
        dispatch(fetchConversations() as any);
        setIsCreatingConversation(false);
        setPendingProviderId(null);
      } else {
        throw new Error('Failed to create conversation');
      }
    } catch (error: any) {
      console.error('Error opening conversation:', error);
      setIsCreatingConversation(false);
      setPendingProviderId(null);
      alert('Failed to start conversation. Please try again.');
    }
  };

  // Don't show if user is not logged in
  if (!user) {
    return null;
  }

  // Don't show for admin users
  if (user.role?.toLowerCase() === 'admin') {
    return null;
  }

  // Don't show on chat page itself
  if (typeof window !== 'undefined' && window.location.pathname === '/chat') {
    return null;
  }

  const handleOpenChat = () => {
    setIsOpen(true);
    if (conversations.length > 0) {
      setShowConversationList(true);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    setSelectedConversationId(null);
    setShowConversationList(false);
  };

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversationId(conversation._id);
    dispatch(setCurrentConversation(conversation));
    setShowConversationList(false);
  };

  return (
    <>
      {/* Floating Chat Button */}
      {!isOpen && (
        <button
          onClick={handleOpenChat}
          className="fixed bottom-6 right-6 w-16 h-16 bg-blue-500 hover:bg-blue-600 text-white rounded-full shadow-2xl flex items-center justify-center z-50 transition-all duration-300 transform hover:scale-110"
          aria-label="Open chat"
        >
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
            />
          </svg>
          {!isConnected && (
            <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-white"></span>
          )}
        </button>
      )}

      {/* Chat Window - Loading state while creating conversation */}
      {isOpen && isCreatingConversation && !selectedConversationId && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] z-50 shadow-2xl rounded-lg overflow-hidden bg-white">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between p-4 border-b bg-gray-50">
              <h3 className="font-semibold text-gray-900">Messages</h3>
              <button
                onClick={handleClose}
                className="text-gray-500 hover:text-gray-700 p-2"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mb-4"></div>
                <p className="text-gray-600">Starting conversation...</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chat Window */}
      {isOpen && selectedConversationId && !isCreatingConversation && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] z-50 shadow-2xl rounded-lg overflow-hidden">
          <ChatBox
            conversationId={selectedConversationId}
            onClose={handleClose}
          />
        </div>
      )}

      {/* Debug: Show if widget is open but no conversation selected */}
      {isOpen && !selectedConversationId && !isCreatingConversation && !showConversationList && conversations.length === 0 && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] z-50 shadow-2xl rounded-lg overflow-hidden bg-white">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between p-4 border-b bg-gray-50">
              <h3 className="font-semibold text-gray-900">Messages</h3>
              <button
                onClick={handleClose}
                className="text-gray-500 hover:text-gray-700 p-2"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-gray-600 mb-2 font-semibold">No conversations yet</p>
                <p className="text-sm text-gray-500 mb-4">To start chatting:</p>
                <ol className="text-sm text-gray-600 text-left max-w-xs mx-auto space-y-2 mb-4">
                  <li>1. Go to any service page</li>
                  <li>2. Click "Message" on a provider</li>
                  <li>3. Start typing your message!</li>
                </ol>
                <button
                  onClick={() => router.push('/services')}
                  className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
                >
                  Browse Services
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Conversation List */}
      {isOpen && showConversationList && !selectedConversationId && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] z-50 shadow-2xl rounded-lg overflow-hidden bg-white">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between p-4 border-b bg-gray-50">
              <h3 className="font-semibold text-gray-900">Messages</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => router.push('/chat')}
                  className="text-blue-600 hover:text-blue-800 text-sm font-semibold"
                >
                  View All
                </button>
                <button
                  onClick={handleClose}
                  className="text-gray-500 hover:text-gray-700 p-2"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="flex-1 overflow-hidden">
              <ChatList
                onSelectConversation={handleSelectConversation}
                selectedConversationId={selectedConversationId || undefined}
              />
            </div>
          </div>
        </div>
      )}

      {/* Chat Window - No conversation selected and no conversations */}
      {isOpen && !selectedConversationId && !showConversationList && conversations.length === 0 && (
        <div className="fixed bottom-6 right-6 w-96 h-[600px] z-50 shadow-2xl rounded-lg overflow-hidden bg-white">
          <div className="flex flex-col h-full">
            <div className="flex items-center justify-between p-4 border-b bg-gray-50">
              <h3 className="font-semibold text-gray-900">Messages</h3>
              <button
                onClick={handleClose}
                className="text-gray-500 hover:text-gray-700 p-2"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 flex items-center justify-center p-4">
              <div className="text-center">
                <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
                <p className="text-gray-600 mb-4">No conversations yet</p>
                <p className="text-sm text-gray-500 mb-4">Click "Message" on any provider to start chatting</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

