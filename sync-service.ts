
'use client';

import ApiService from './api-service';
import AudioService from './audio-service';
import { Message } from './types';

class SyncService {
  private static instance: SyncService;
  private syncInterval?: NodeJS.Timeout;
  private isOnline = true;
  private isSyncing = false;
  private lastSyncTime?: Date;
  private listeners: Array<(status: any) => void> = [];

  private constructor() {
    if (typeof window !== 'undefined') {
      this.setupOnlineListener();
      this.setupVisibilityListener();
    }
  }

  static getInstance(): SyncService {
    if (!SyncService.instance) {
      SyncService.instance = new SyncService();
    }
    return SyncService.instance;
  }

  private setupOnlineListener() {
    window.addEventListener('online', () => {
      this.isOnline = true;
      this.notifyListeners();
      this.syncMessages();
    });

    window.addEventListener('offline', () => {
      this.isOnline = false;
      this.notifyListeners();
    });

    this.isOnline = navigator.onLine;
  }

  private setupVisibilityListener() {
    document.addEventListener('visibilitychange', () => {
      console.log('Visibility changed:', { hidden: document.hidden, isOnline: this.isOnline, isSyncing: this.isSyncing });
      
      if (!document.hidden && this.isOnline) {
        // Reset sync state if stuck when tab becomes visible
        if (this.isSyncing) {
          console.warn('Tab became visible but sync is stuck, resetting sync state');
          this.isSyncing = false;
          this.notifyListeners();
        }
        
        // Trigger sync when tab becomes visible
        console.log('Tab became visible, triggering sync');
        this.syncMessages();
      }
    });
  }

  startAutoSync(intervalMinutes: number = 60) {
    this.stopAutoSync();
    
    const intervalMs = intervalMinutes * 60 * 1000;
    this.syncInterval = setInterval(() => {
      if (this.isOnline) {
        this.syncMessages();
      }
    }, intervalMs);

    // Initial sync
    if (this.isOnline) {
      this.syncMessages();
    }
  }

  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = undefined;
    }
  }

  async syncMessages(): Promise<{ success: boolean; newMessageCount: number; deletedMessageCount?: number; error?: string }> {
    console.log('syncMessages called, current state:', { isSyncing: this.isSyncing, isOnline: this.isOnline });
    
    if (this.isSyncing) {
      console.log('Sync already in progress, skipping');
      return { success: false, newMessageCount: 0, deletedMessageCount: 0, error: 'Sync already in progress' };
    }

    if (!this.isOnline) {
      console.log('Device is offline, skipping sync');
      return { success: false, newMessageCount: 0, deletedMessageCount: 0, error: 'Device is offline' };
    }

    this.isSyncing = true;
    this.notifyListeners();
    console.log('Starting sync operation...');

    // Set a timeout to prevent getting stuck
    const syncTimeout = setTimeout(() => {
      console.error('Sync timeout after 30 seconds, resetting sync state');
      this.isSyncing = false;
      this.notifyListeners();
    }, 30000);

    try {
      const apiService = ApiService.getInstance();
      console.log('Fetching messages from API...');
      
      const result = await apiService.fetchMessages();
      console.log('API fetch result:', { success: result.success, messageCount: result.messages?.length });

      if (!result.success) {
        console.error('API fetch failed:', result.error);
        return { success: false, newMessageCount: 0, deletedMessageCount: 0, error: result.error };
      }

      const messages = result.messages || [];
      console.log('Processing', messages.length, 'messages...');
      
      const syncResult = await this.processMessages(messages);
      console.log('Message processing result:', syncResult);

      this.lastSyncTime = new Date();
      
      // Log sync summary
      console.log(`Sync completed successfully: ${syncResult.newMessageCount} added, ${syncResult.deletedMessageCount} deleted`);
      
      // Play notification only for new messages (not deletions)
      if (syncResult.newMessageCount > 0) {
        console.log('Playing audio notification for new messages...');
        try {
          const audioService = AudioService.getInstance();
          const audioPlayed = await audioService.playNotification();
          console.log('Audio notification result:', audioPlayed);
        } catch (audioError) {
          console.error('Audio notification failed:', audioError);
          // Don't fail the sync for audio issues
        }
      } else {
        console.log('No new messages, skipping audio notification');
      }

      return { 
        success: true, 
        newMessageCount: syncResult.newMessageCount,
        deletedMessageCount: syncResult.deletedMessageCount || 0
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown sync error';
      console.error('Sync error:', errorMessage, error);
      return { success: false, newMessageCount: 0, deletedMessageCount: 0, error: errorMessage };
    } finally {
      clearTimeout(syncTimeout);
      this.isSyncing = false;
      this.notifyListeners();
      console.log('Sync operation finished, isSyncing reset to false');
    }
  }

  private async processMessages(messages: Message[]): Promise<{newMessageCount: number, deletedMessageCount: number}> {
    try {
      // Store messages in database (handles both additions and deletions)
      const response = await fetch('/api/messages/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      });

      if (!response.ok) {
        throw new Error('Failed to sync messages');
      }

      const data = await response.json();
      return {
        newMessageCount: data?.newMessageCount || 0,
        deletedMessageCount: data?.deletedMessageCount || 0
      };
    } catch (error) {
      console.error('Error processing messages:', error);
      return { newMessageCount: 0, deletedMessageCount: 0 };
    }
  }

  addListener(callback: (status: any) => void) {
    this.listeners.push(callback);
  }

  removeListener(callback: (status: any) => void) {
    this.listeners = this.listeners.filter(listener => listener !== callback);
  }

  private notifyListeners() {
    const status = {
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      lastSync: this.lastSyncTime,
    };
    this.listeners.forEach(listener => listener(status));
  }

  getStatus() {
    return {
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      lastSync: this.lastSyncTime,
    };
  }

  forceResetSyncState() {
    console.log('Force resetting sync state');
    this.isSyncing = false;
    this.notifyListeners();
  }
}

export default SyncService;
