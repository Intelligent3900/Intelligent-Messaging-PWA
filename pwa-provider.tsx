
'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { PWABeforeInstallPromptEvent } from '@/lib/types';

interface PWAContextType {
  isInstallable: boolean;
  isInstalled: boolean;
  installPrompt: PWABeforeInstallPromptEvent | null;
  installApp: () => Promise<void>;
}

const PWAContext = createContext<PWAContextType | undefined>(undefined);

export function PWAProvider({ children }: { children: React.ReactNode }) {
  const [isInstallable, setIsInstallable] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [installPrompt, setInstallPrompt] = useState<PWABeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    // Check if app is already installed
    const checkInstallStatus = () => {
      const isStandalone = 'standalone' in window.navigator && (window.navigator as any).standalone;
      const isStandaloneDisplay = window.matchMedia('(display-mode: standalone)').matches;
      const isInstalled = isStandalone || isStandaloneDisplay;
      
      console.log('PWA install status:', { isStandalone, isStandaloneDisplay, isInstalled });
      setIsInstalled(isInstalled);
    };

    checkInstallStatus();

    // Register service worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js')
        .then((registration) => {
          console.log('SW registered: ', registration);
        })
        .catch((registrationError) => {
          console.log('SW registration failed: ', registrationError);
        });
    }

    // Listen for install prompt
    const handleBeforeInstallPrompt = (e: Event) => {
      console.log('beforeinstallprompt event received');
      e.preventDefault();
      const installEvent = e as PWABeforeInstallPromptEvent;
      setInstallPrompt(installEvent);
      setIsInstallable(true);
      console.log('PWA install prompt available');
    };

    // Listen for app installed
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallable(false);
      setInstallPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const installApp = async () => {
    console.log('installApp called:', { installPrompt, isInstallable });
    
    if (!installPrompt) {
      console.log('No install prompt available');
      throw new Error('No install prompt available');
    }

    try {
      console.log('Showing install prompt...');
      await installPrompt.prompt();
      const { outcome } = await installPrompt.userChoice;
      
      console.log('Install prompt outcome:', outcome);
      
      if (outcome === 'accepted') {
        setIsInstalled(true);
        console.log('App installation accepted');
      } else {
        console.log('App installation dismissed');
      }
      
      setIsInstallable(false);
      setInstallPrompt(null);
    } catch (error) {
      console.error('Install failed:', error);
      throw error;
    }
  };

  return (
    <PWAContext.Provider
      value={{
        isInstallable,
        isInstalled,
        installPrompt,
        installApp,
      }}
    >
      {children}
    </PWAContext.Provider>
  );
}

export function usePWA() {
  const context = useContext(PWAContext);
  if (context === undefined) {
    throw new Error('usePWA must be used within a PWAProvider');
  }
  return context;
}
