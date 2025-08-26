
export interface Message {
  id: string;
  title: string;
  content: string;
  community_name: string;
  community_color: string;
  timestamp: string;
  read: boolean;
  sender: string;
  media_attachments?: MediaAttachment[];
}

export interface MediaAttachment {
  id?: string;
  url: string;
  type: string;
  name?: string;
  filename?: string;
  size?: number;
}

export interface Community {
  id: string;
  name: string;
  color: string;
  description?: string;
  isActive: boolean;
  messageCount: number;
  lastMessageAt?: Date;
}

export interface UserSettings {
  id: string;
  userId: string;
  apiEndpoint: string;
  authToken?: string;
  bypassKey: string;
  audioEnabled: boolean;
  pushEnabled: boolean;
  autoRefreshEnabled: boolean;
  refreshInterval: number;
}

export interface SyncStatus {
  isOnline: boolean;
  lastSync?: Date;
  isSyncing: boolean;
  error?: string;
}

export interface ApiResponse {
  success: boolean;
  messages?: Message[];
  error?: string;
}

export interface PWABeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: 'accepted' | 'dismissed';
    platform: string;
  }>;
  prompt(): Promise<void>;
}
