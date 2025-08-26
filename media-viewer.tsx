
'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { MediaAttachment } from '@/lib/types';
import { X, Download, Share2 } from 'lucide-react';

interface MediaViewerProps {
  attachment: MediaAttachment | null;
  onClose: () => void;
}

export function MediaViewer({ attachment, onClose }: MediaViewerProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [imageUrl, setImageUrl] = useState<string>('');

  useEffect(() => {
    if (attachment) {
      console.log('MediaViewer opened with attachment:', attachment);
      setIsLoading(true);
      setError(false);
      setImageUrl(attachment.url);
    }
  }, [attachment]);

  const handleShare = async () => {
    if (!attachment) return;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: attachment.name || attachment.filename || 'Media File',
          url: attachment.url,
        });
      } catch (err) {
        console.log('Error sharing:', err);
      }
    } else {
      // Fallback: Copy to clipboard
      try {
        await navigator.clipboard.writeText(attachment.url);
      } catch (err) {
        console.log('Could not copy to clipboard:', err);
      }
    }
  };

  const handleDownload = () => {
    if (!attachment) return;
    
    const link = document.createElement('a');
    link.href = attachment.url;
    link.download = attachment.name || attachment.filename || 'download';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!attachment) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.9, opacity: 0 }}
          className="relative max-w-full max-h-full"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header Controls */}
          <div className="absolute top-4 right-4 z-10 flex gap-2">
            <Button
              size="icon"
              variant="secondary"
              className="bg-black/50 hover:bg-black/70 text-white"
              onClick={handleShare}
            >
              <Share2 className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              className="bg-black/50 hover:bg-black/70 text-white"
              onClick={handleDownload}
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              size="icon"
              variant="secondary"
              className="bg-black/50 hover:bg-black/70 text-white"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Media Content */}
          <div className="flex items-center justify-center min-h-[50vh]">
            {attachment.type?.includes('image') && (
              <div className="relative flex items-center justify-center">
                {isLoading && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="animate-pulse bg-gray-700 rounded-lg w-96 h-96 flex items-center justify-center">
                      <p className="text-gray-300">Loading image...</p>
                    </div>
                  </div>
                )}
                {error ? (
                  <div className="bg-gray-800 text-white p-8 rounded-lg text-center max-w-md">
                    <p className="mb-4">Failed to load image</p>
                    <p className="text-gray-400 text-sm mb-2">Original URL: {attachment.url}</p>
                    <p className="text-gray-400 text-xs mb-4">
                      Tried both direct loading and proxy. This may be due to authentication or CORS restrictions.
                    </p>
                    <Button onClick={handleDownload} className="mt-4">
                      <Download className="h-4 w-4 mr-2" />
                      Download Instead
                    </Button>
                  </div>
                ) : (
                  <img
                    src={imageUrl}
                    alt={attachment.name || attachment.filename || 'Image'}
                    className={`max-w-[90vw] max-h-[80vh] object-contain rounded-lg shadow-2xl ${
                      isLoading ? 'opacity-0' : 'opacity-100'
                    } transition-opacity duration-300`}
                    onLoad={() => {
                      console.log('Image loaded successfully:', imageUrl);
                      setIsLoading(false);
                    }}
                    onError={(e) => {
                      console.error('Direct image failed to load, trying proxy:', imageUrl);
                      // Try loading through proxy if direct load fails
                      if (!imageUrl.includes('/api/proxy/image')) {
                        const proxyUrl = `/api/proxy/image?url=${encodeURIComponent(attachment.url)}`;
                        console.log('Attempting proxy load:', proxyUrl);
                        setImageUrl(proxyUrl);
                      } else {
                        console.error('Proxy also failed, showing error');
                        setError(true);
                        setIsLoading(false);
                      }
                    }}
                  />
                )}
              </div>
            )}

            {attachment.type?.includes('video') && (
              <video
                controls
                className="max-w-[90vw] max-h-[80vh] rounded-lg shadow-2xl"
                onLoadStart={() => setIsLoading(false)}
                onError={() => setError(true)}
              >
                <source src={attachment.url} />
                Your browser does not support the video tag.
              </video>
            )}

            {attachment.type?.includes('audio') && (
              <div className="bg-gray-800 p-8 rounded-lg min-w-96">
                <h3 className="text-white mb-4">
                  {attachment.name || attachment.filename || 'Audio File'}
                </h3>
                <audio
                  controls
                  className="w-full"
                  onLoadStart={() => setIsLoading(false)}
                  onError={() => setError(true)}
                >
                  <source src={attachment.url} />
                  Your browser does not support the audio tag.
                </audio>
              </div>
            )}

            {(attachment.type?.includes('document') || 
              attachment.type?.includes('pdf') || 
              attachment.type?.includes('text')) && (
              <div className="bg-gray-800 text-white p-8 rounded-lg min-w-96 text-center">
                <h3 className="mb-4">{attachment.name || attachment.filename || 'Document'}</h3>
                <p className="text-gray-300 mb-4">
                  Document preview not available
                </p>
                <Button onClick={handleDownload}>
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
            )}
          </div>

          {/* File Info */}
          <div className="absolute bottom-4 left-4 text-white bg-black/50 px-3 py-2 rounded">
            <p className="text-sm">
              {attachment.name || attachment.filename || `${attachment.type} file`}
              {attachment.size && ` (${(attachment.size / 1024 / 1024).toFixed(2)} MB)`}
            </p>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
