
'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MessageCard } from '@/components/message-card';
import { MediaViewer } from '@/components/media-viewer';
import { SyncStatus } from '@/components/sync-status';
import { Message, MediaAttachment, UserSettings } from '@/lib/types';
import SyncService from '@/lib/sync-service';
import ApiService from '@/lib/api-service';
import AudioService from '@/lib/audio-service';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { MessageSquare, Search, Filter } from 'lucide-react';

export function MessagingInterface() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [filteredMessages, setFilteredMessages] = useState<Message[]>([]);
  const [readStates, setReadStates] = useState<Record<string, boolean>>({});
  const [selectedMedia, setSelectedMedia] = useState<MediaAttachment | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCommunity, setSelectedCommunity] = useState<string>('');
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<{ isOnline: boolean; isSyncing: boolean; lastSync?: Date }>({ isOnline: true, isSyncing: false });

  // Helper functions for persisting read states
  const saveReadStatesToStorage = useCallback((states: Record<string, boolean>) => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('messageReadStates', JSON.stringify(states));
      } catch (error) {
        console.warn('Failed to save read states to localStorage:', error);
      }
    }
  }, []);

  const loadReadStatesFromStorage = useCallback((): Record<string, boolean> => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('messageReadStates');
        return stored ? JSON.parse(stored) : {};
      } catch (error) {
        console.warn('Failed to load read states from localStorage:', error);
        return {};
      }
    }
    return {};
  }, []);

  // Load messages from database
  const loadMessages = useCallback(async () => {
    try {
      const response = await fetch('/api/messages/sync');
      if (response.ok) {
        const data = await response.json();
        setMessages(data.messages || []);
        
        // Always start with localStorage as the source of truth for read states
        const storedStates = loadReadStatesFromStorage();
        console.log('Loaded read states from storage:', Object.keys(storedStates).length);
        
        // Build new read state map
        const newReadStateMap: Record<string, boolean> = {};
        const existingMessageIds = new Set();
        
        data.messages?.forEach((message: any) => {
          existingMessageIds.add(message.id);
          
          // Check if we have a stored read state for this message
          if (storedStates.hasOwnProperty(message.id)) {
            // Use stored state (user's local choice takes precedence)
            newReadStateMap[message.id] = storedStates[message.id];
            console.log(`Message ${message.id}: Using stored state (${storedStates[message.id] ? 'read' : 'unread'})`);
          } else {
            // New message - use database state or default to unread
            const dbReadState = message.readStates?.some((state: any) => state.isRead) || false;
            newReadStateMap[message.id] = dbReadState;
            console.log(`Message ${message.id}: New message, using DB state (${dbReadState ? 'read' : 'unread'})`);
          }
        });
        
        // Save updated states back to storage
        saveReadStatesToStorage(newReadStateMap);
        
        // Update state
        setReadStates(newReadStateMap);
        console.log('Final read states:', Object.keys(newReadStateMap).filter(id => newReadStateMap[id]).length, 'read out of', Object.keys(newReadStateMap).length);
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  }, [loadReadStatesFromStorage, saveReadStatesToStorage]);

  // Initialize read states from localStorage on component mount
  useEffect(() => {
    const storedStates = loadReadStatesFromStorage();
    console.log('Initial load: Found', Object.keys(storedStates).length, 'stored read states');
    if (Object.keys(storedStates).length > 0) {
      setReadStates(storedStates);
      console.log('Initialized read states from localStorage');
    }
  }, [loadReadStatesFromStorage]);

  // Initialize services and load data
  useEffect(() => {
    let syncStatusListener: ((status: any) => void) | null = null;

    const initializeApp = async () => {
      try {
        // Load settings
        const settingsResponse = await fetch('/api/settings');
        if (settingsResponse.ok) {
          const settingsData = await settingsResponse.json();
          setSettings(settingsData);
          
          // Configure API service with settings
          const apiService = ApiService.getInstance();
          apiService.updateSettings(settingsData);
          
          // Configure audio service
          const audioService = AudioService.getInstance();
          audioService.setEnabled(settingsData.audioEnabled);
          
          // Start sync service
          const syncService = SyncService.getInstance();
          
          // Add sync listener to automatically reload messages when sync completes
          let wasSyncing = false;
          syncStatusListener = (status: any) => {
            // Update sync status state for UI
            setSyncStatus(status);
            
            // Detect when sync transitions from syncing to not syncing (sync completed)
            if (wasSyncing && !status.isSyncing && status.lastSync) {
              console.log('Sync completed, reloading messages...');
              // Small delay to ensure database write is complete
              setTimeout(async () => {
                await loadMessages();
              }, 200);
            }
            wasSyncing = status.isSyncing;
          };

          syncService.addListener(syncStatusListener);

          if (settingsData.autoRefreshEnabled) {
            syncService.startAutoSync(settingsData.refreshInterval);
          }
        }

        // Load messages from local database
        await loadMessages();
        
        // Perform initial sync
        await handleRefresh();
      } catch (error) {
        console.error('Error initializing app:', error);
        setError('Failed to initialize app');
      } finally {
        setIsLoading(false);
      }
    };

    initializeApp();

    return () => {
      const syncService = SyncService.getInstance();
      if (syncStatusListener) {
        syncService.removeListener(syncStatusListener);
      }
      syncService.stopAutoSync();
    };
  }, [loadMessages]);

  // Filter messages based on search and community
  useEffect(() => {
    let filtered = messages;

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (message) =>
          message.title.toLowerCase().includes(query) ||
          message.content.toLowerCase().includes(query) ||
          message.sender.toLowerCase().includes(query)
      );
    }

    if (selectedCommunity && selectedCommunity !== 'all') {
      filtered = filtered.filter(
        (message) => message.community_name === selectedCommunity
      );
    }

    setFilteredMessages(filtered);
  }, [messages, searchQuery, selectedCommunity]);



  const handleRefresh = async () => {
    try {
      setError(null);
      const syncService = SyncService.getInstance();
      const result = await syncService.syncMessages();
      
      if (result.success) {
        await loadMessages();
        const newCount = result.newMessageCount || 0;
        const deletedCount = result.deletedMessageCount || 0;
        
        if (newCount > 0 || deletedCount > 0) {
          console.log(`Sync completed: ${newCount} new messages, ${deletedCount} deleted`);
        }
      } else {
        setError(result.error || 'Failed to sync messages');
      }
    } catch (error) {
      console.error('Refresh error:', error);
      setError('Failed to refresh messages');
    }
  };

  const handleMarkRead = useCallback(async (messageId: string) => {
    console.log('Marking message as read:', messageId);
    try {
      const response = await fetch(`/api/messages/${messageId}/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: 'default-user' }),
      });

      if (response.ok) {
        setReadStates((prev) => {
          const newStates = {
            ...prev,
            [messageId]: true,
          };
          // Save to localStorage whenever read state changes
          console.log('Saving read states to localStorage:', Object.keys(newStates).filter(id => newStates[id]).length, 'read messages');
          saveReadStatesToStorage(newStates);
          return newStates;
        });
      }
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  }, [saveReadStatesToStorage]);

  const handleMediaClick = useCallback((attachment: MediaAttachment) => {
    setSelectedMedia(attachment);
  }, []);

  const communities = Array.from(
    new Set(messages.map((message) => message.community_name))
  );

  const unreadCount = Object.values(readStates).filter(read => !read).length;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="mx-auto mb-4"
          >
            <MessageSquare className="h-12 w-12 text-blue-600" />
          </motion.div>
          <p className="text-muted-foreground">Loading messages...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sync Status Bar - Only show if there's an error or sync is stuck */}
      {(error || syncStatus?.isSyncing) && <SyncStatus onRefresh={handleRefresh} />}

      {/* Error Message */}
      {error && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mt-4"
        >
          <Card className="border-red-200 bg-red-50">
            <CardContent className="p-4">
              <p className="text-red-600 text-sm">{error}</p>
            </CardContent>
          </Card>
        </motion.div>
      )}

      <div className="p-4">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">
            Your Messages
          </h1>
          {unreadCount > 0 && (
            <p className="text-sm text-blue-600 font-medium mt-1">
              {unreadCount} unread message{unreadCount !== 1 ? 's' : ''}
            </p>
          )}
        </div>

        {/* Search and Filters */}
        <div className="mb-6 space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
            <Input
              type="text"
              placeholder="Search messages..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {communities.length > 0 && (
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={selectedCommunity === '' ? 'default' : 'outline'}
                  onClick={() => setSelectedCommunity('')}
                >
                  All
                </Button>
                {communities.map((community) => (
                  <Button
                    key={community}
                    size="sm"
                    variant={selectedCommunity === community ? 'default' : 'outline'}
                    onClick={() => setSelectedCommunity(community)}
                  >
                    {community}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Messages List */}
        <div className="space-y-4">
          <AnimatePresence>
            {filteredMessages.length > 0 ? (
              filteredMessages.map((message) => (
                <MessageCard
                  key={message.id}
                  message={message}
                  isRead={readStates[message.id] || false}
                  onMarkRead={handleMarkRead}
                  onMediaClick={handleMediaClick}
                />
              ))
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-12"
              >
                <MessageSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {searchQuery || selectedCommunity
                    ? 'No messages found'
                    : 'No messages yet'}
                </h3>
                <p className="text-muted-foreground mb-4">
                  {searchQuery || selectedCommunity
                    ? 'Try adjusting your search or filter criteria'
                    : 'New messages will appear here when available'}
                </p>
                {!searchQuery && !selectedCommunity && (
                  <Button onClick={handleRefresh}>
                    Refresh Messages
                  </Button>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Media Viewer Modal */}
      <MediaViewer
        attachment={selectedMedia}
        onClose={() => setSelectedMedia(null)}
      />
    </div>
  );
}
