
'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { SyncStatus as SyncStatusType } from '@/lib/types';
import SyncService from '@/lib/sync-service';
import { RefreshCw, Wifi, WifiOff, Clock } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface SyncStatusProps {
  onRefresh: () => Promise<void>;
}

export function SyncStatus({ onRefresh }: SyncStatusProps) {
  const [status, setStatus] = useState<SyncStatusType>({
    isOnline: true,
    isSyncing: false,
  });
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const syncService = SyncService.getInstance();
    
    const handleStatusUpdate = (newStatus: any) => {
      setStatus({
        isOnline: newStatus.isOnline,
        isSyncing: newStatus.isSyncing,
        lastSync: newStatus.lastSync,
      });
    };

    syncService.addListener(handleStatusUpdate);
    setStatus(syncService.getStatus());

    return () => {
      syncService.removeListener(handleStatusUpdate);
    };
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <div className="flex items-center justify-between p-4 bg-white border-b border-gray-200">
      <div className="flex items-center gap-3">
        {/* Online Status */}
        <div className="flex items-center gap-2">
          {status.isOnline ? (
            <Wifi className="h-4 w-4 text-green-500" />
          ) : (
            <WifiOff className="h-4 w-4 text-red-500" />
          )}
          <span className={`text-xs font-medium ${
            status.isOnline ? 'text-green-600' : 'text-red-600'
          }`}>
            {status.isOnline ? 'Online' : 'Offline'}
          </span>
        </div>

        {/* Last Sync */}
        {status.lastSync && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="h-3 w-3" />
            <span>
              Last sync {formatDistanceToNow(status.lastSync, { addSuffix: true })}
            </span>
          </div>
        )}

        {/* Syncing Indicator */}
        {status.isSyncing && (
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="flex items-center gap-2 text-xs text-blue-600"
          >
            <RefreshCw className="h-3 w-3" />
            <span>Syncing...</span>
          </motion.div>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2">
        {/* Reset Button (if stuck) */}
        {status.isSyncing && (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              console.log('User clicked reset sync state');
              const syncService = SyncService.getInstance();
              syncService.forceResetSyncState();
            }}
            className="text-xs text-amber-600 hover:text-amber-700"
          >
            Reset
          </Button>
        )}
        
        {/* Refresh Button */}
        <Button
          size="sm"
          variant="outline"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="flex items-center gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${
            (isRefreshing || status.isSyncing) ? 'animate-spin' : ''
          }`} />
          {status.isSyncing ? 'Syncing...' : 'Refresh'}
        </Button>
      </div>
    </div>
  );
}
