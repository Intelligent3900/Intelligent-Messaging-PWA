
'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Message, MediaAttachment } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { Eye, EyeOff, Image, Video, File, Calendar } from 'lucide-react';

interface MessageCardProps {
  message: Message;
  isRead: boolean;
  onMarkRead: (messageId: string) => void;
  onMediaClick: (attachment: MediaAttachment) => void;
}

export function MessageCard({ message, isRead, onMarkRead, onMediaClick }: MessageCardProps) {
  const [imageError, setImageError] = useState(false);
  
  const handleMarkRead = async () => {
    if (!isRead) {
      onMarkRead(message.id);
    }
  };

  const renderMediaAttachment = (attachment: MediaAttachment, index: number) => {
    const attachmentKey = attachment.id || `${message.id}-media-${index}`;
    const fileName = attachment.name || attachment.filename || `${attachment.type} file`;
    
    // If it's an image, display it directly
    if (attachment.type?.includes('image')) {
      return (
        <div key={attachmentKey} className="mt-3">
          <div className="relative aspect-video bg-muted rounded-lg overflow-hidden max-w-md">
            <img
              src={attachment.url}
              alt={fileName}
              className="object-cover w-full h-full cursor-pointer hover:scale-105 transition-transform duration-200"
              onClick={() => onMediaClick(attachment)}
              onError={(e) => {
                console.error('Image failed to load:', attachment.url);
                setImageError(true);
              }}
            />
          </div>
          <p className="text-xs text-muted-foreground mt-1 truncate">{fileName}</p>
        </div>
      );
    }
    
    // For other media types, show as button
    const iconMap = {
      video: Video,
      audio: File,
      document: File,
    };
    
    const Icon = iconMap[attachment.type as keyof typeof iconMap] || File;

    return (
      <Button
        key={attachmentKey}
        variant="outline"
        size="sm"
        className="flex items-center gap-2 mt-2"
        onClick={() => onMediaClick(attachment)}
      >
        <Icon className="h-4 w-4" />
        {fileName}
      </Button>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card 
        className={`mb-4 transition-all duration-200 hover:shadow-md ${
          !isRead ? 'border-l-4 border-l-blue-500 bg-blue-50/50' : 'border-l-4 border-l-gray-200'
        }`}
        onClick={handleMarkRead}
      >
        <CardContent className="p-4">
          {/* Community Badge */}
          <div className="flex items-center justify-between mb-2">
            <span
              className="px-2 py-1 rounded-full text-xs font-medium text-white"
              style={{ backgroundColor: message.community_color }}
            >
              {message.community_name}
            </span>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {formatDistanceToNow(new Date(message.timestamp), { addSuffix: true })}
            </div>
          </div>

          {/* Message Title */}
          <h3 className={`font-semibold mb-2 ${!isRead ? 'text-gray-900' : 'text-gray-700'}`}>
            {message.title}
          </h3>

          {/* Message Content */}
          <p className="text-sm text-gray-600 mb-3 line-clamp-3">
            {message.content}
          </p>

          {/* Media Attachments */}
          {message.media_attachments && message.media_attachments.length > 0 && (
            <div className="space-y-2">
              {message.media_attachments.map((attachment, index) => renderMediaAttachment(attachment, index))}
            </div>
          )}

          {/* Read Status */}
          <div className="flex items-center justify-between mt-3">
            <div className="flex items-center gap-2">
              {isRead ? (
                <>
                  <Eye className="h-4 w-4 text-green-500" />
                  <span className="text-xs text-green-600">Read</span>
                </>
              ) : (
                <>
                  <EyeOff className="h-4 w-4 text-blue-500" />
                  <span className="text-xs text-blue-600">Unread</span>
                </>
              )}
            </div>
            
            <Button
              size="sm"
              variant={isRead ? "outline" : "default"}
              onClick={(e) => {
                e.stopPropagation();
                handleMarkRead();
              }}
            >
              {isRead ? 'Read' : 'Mark Read'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
