'use client';

import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState } from '../../store/store';
import { fetchConversations, setCurrentConversation } from '../../store/slices/chatSlice';
import { Conversation } from '../../store/slices/chatSlice';

interface ChatListProps {
  onSelectConversation: (conversation: Conversation) => void;
  selectedConversationId?: string;
}

export default function ChatList({ onSelectConversation, selectedConversationId }: ChatListProps) {
  const dispatch = useDispatch();
  const conversations = useSelector((state: RootState) => state.chat?.conversations || []);
  const isLoading = useSelector((state: RootState) => state.chat?.isLoading || false);
  const user = useSelector((state: RootState) => state.user?.user);

  useEffect(() => {
    dispatch(fetchConversations() as any);
  }, [dispatch]);

  const getOtherUser = (conversation: Conversation) => {
    return user?.role === 'customer' ? conversation.providerId : conversation.customerId;
  };

  const getUnreadCount = (conversation: Conversation) => {
    return user?.role === 'customer' 
      ? conversation.unreadCountCustomer 
      : conversation.unreadCountProvider;
  };

  const formatLastMessageTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-full">
        <div className="text-gray-500">Loading conversations...</div>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="flex flex-col justify-center items-center h-full text-gray-500">
        <svg className="w-16 h-16 mb-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
        <p>No conversations yet</p>
        <p className="text-sm mt-2">Start a conversation with a provider or customer</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg shadow-lg overflow-hidden">
      <div className="p-4 border-b bg-gray-50 rounded-t-lg flex-shrink-0">
        <h2 className="text-xl font-semibold text-gray-900">Messages</h2>
      </div>
      <div className="flex-1 overflow-y-auto min-h-0">
        {conversations.map((conversation) => {
          const otherUser = getOtherUser(conversation);
          const unreadCount = getUnreadCount(conversation);
          const isSelected = conversation._id === selectedConversationId;

          return (
            <button
              key={conversation._id}
              onClick={() => {
                dispatch(setCurrentConversation(conversation));
                onSelectConversation(conversation);
              }}
              className={`w-full p-4 border-b hover:bg-gray-50 transition-colors text-left ${
                isSelected ? 'bg-blue-50 border-blue-200' : ''
              }`}
            >
              <div className="flex items-start space-x-3">
                <div className="w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
                  {otherUser.firstName?.[0] || otherUser.email?.[0] || 'U'}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <h3 className="font-semibold text-gray-900 truncate">
                      {`${otherUser.firstName || ''} ${otherUser.lastName || ''}`.trim() || otherUser.email || 'User'}
                    </h3>
                    <span className="text-xs text-gray-500 flex-shrink-0 ml-2">
                      {formatLastMessageTime(conversation.lastMessageAt)}
                    </span>
                  </div>
                  {conversation.serviceId && (
                    <p className="text-xs text-gray-500 mb-1 truncate">
                      Service: {conversation.serviceId.name || 'N/A'}
                    </p>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-gray-600 truncate">
                      {user?.role === 'customer' 
                        ? (conversation.isProviderOnline ? 'Online' : 'Offline')
                        : (conversation.isCustomerOnline ? 'Online' : 'Offline')}
                    </span>
                    {unreadCount > 0 && (
                      <span className="bg-blue-500 text-white text-xs font-semibold px-2 py-1 rounded-full flex-shrink-0">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

