'use client';

import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { createConversation, setCurrentConversation, clearChat } from '../../store/slices/chatSlice';
import ChatList from '../../components/chat/ChatList';
import ChatBox from '../../components/chat/ChatBox';
import { Conversation } from '../../store/slices/chatSlice';
import { useRouter, useSearchParams } from 'next/navigation';

export default function ChatPage() {
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const dispatch = useDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = useSelector((state: RootState) => state.user?.user);
  const currentConversation = useSelector((state: RootState) => state.chat?.currentConversation);

  // Check if we need to create a conversation from URL params
  useEffect(() => {
    const providerId = searchParams.get('providerId');
    const serviceId = searchParams.get('serviceId');
    const bookingId = searchParams.get('bookingId');

    if (providerId && user) {
      // Create or get conversation
      dispatch(createConversation({
        providerId,
        serviceId: serviceId || undefined,
        bookingId: bookingId || undefined,
      }) as any).then((result: any) => {
        if (result.payload) {
          setSelectedConversationId(result.payload._id);
          dispatch(setCurrentConversation(result.payload));
        }
      });
    }
  }, [searchParams, user, dispatch]);

  // Don't clear chat on unmount - preserve conversations and messages
  // useEffect(() => {
  //   // Cleanup on unmount
  //   return () => {
  //     dispatch(clearChat());
  //   };
  // }, [dispatch]);

  const handleSelectConversation = (conversation: Conversation) => {
    setSelectedConversationId(conversation._id);
  };

  const handleCloseChat = () => {
    setSelectedConversationId(null);
    dispatch(setCurrentConversation(null));
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Please log in to access chat</p>
          <button
            onClick={() => router.push('/login')}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Go to Login
          </button>
        </div>
      </div>
    );
  }

  // Don't allow admin users to access chat
  if (user.role?.toLowerCase() === 'admin') {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Chat functionality is not available for admin users</p>
          <button
            onClick={() => router.push('/admin')}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Go to Admin Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <div className="container mx-auto px-4 py-8 flex-1 flex flex-col">
        <h1 className="text-3xl font-bold text-gray-900 mb-6">Messages</h1>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
          {/* Chat List - Hidden on mobile when chat is open */}
          <div className={`${selectedConversationId ? 'hidden lg:block' : 'block'} lg:col-span-1 min-h-0 flex flex-col`}>
            <ChatList
              onSelectConversation={handleSelectConversation}
              selectedConversationId={selectedConversationId || undefined}
            />
          </div>

          {/* Chat Box */}
          <div className={`${selectedConversationId ? 'block' : 'hidden lg:block'} lg:col-span-2 min-h-0 flex flex-col`}>
            {selectedConversationId ? (
              <ChatBox
                conversationId={selectedConversationId}
                onClose={() => handleCloseChat()}
              />
            ) : (
              <div className="h-full flex items-center justify-center bg-white rounded-lg shadow-lg">
                <div className="text-center text-gray-500">
                  <svg className="w-16 h-16 mx-auto mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                  <p>Select a conversation to start chatting</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

