
'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { UserSettings } from '@/lib/types';
import ApiService from '@/lib/api-service';
import SyncService from '@/lib/sync-service';
import AudioService from '@/lib/audio-service';
import {
  Settings,
  Volume2,
  VolumeX,
  Wifi,
  TestTube,
  Save,
  CheckCircle,
  AlertCircle,
} from 'lucide-react';

export function SettingsInterface() {
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'success' | 'error' | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'testing' | 'success' | 'error' | null>(null);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const response = await fetch('/api/settings');
      if (response.ok) {
        const data = await response.json();
        setSettings(data);
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSettings = async () => {
    if (!settings) return;

    setIsSaving(true);
    setSaveStatus(null);

    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      if (response.ok) {
        const updatedSettings = await response.json();
        setSettings(updatedSettings);
        
        // Update services with new settings
        const apiService = ApiService.getInstance();
        apiService.updateSettings(updatedSettings);
        
        const audioService = AudioService.getInstance();
        audioService.setEnabled(updatedSettings.audioEnabled);
        
        const syncService = SyncService.getInstance();
        if (updatedSettings.autoRefreshEnabled) {
          syncService.startAutoSync(updatedSettings.refreshInterval);
        } else {
          syncService.stopAutoSync();
        }
        
        setSaveStatus('success');
        setTimeout(() => setSaveStatus(null), 3000);
      } else {
        setSaveStatus('error');
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      setSaveStatus('error');
    } finally {
      setIsSaving(false);
    }
  };

  const [connectionError, setConnectionError] = useState<string | null>(null);

  const handleTestConnection = async () => {
    if (!settings) return;

    setConnectionStatus('testing');
    setConnectionError(null);

    try {
      const apiService = ApiService.getInstance();
      apiService.updateSettings(settings);
      
      // Test the actual API call instead of just the method
      const result = await apiService.fetchMessages();
      
      if (result.success) {
        setConnectionStatus('success');
        setTimeout(() => setConnectionStatus(null), 5000);
      } else {
        setConnectionStatus('error');
        setConnectionError(result.error || 'Connection test failed');
        setTimeout(() => {
          setConnectionStatus(null);
          setConnectionError(null);
        }, 10000);
      }
    } catch (error) {
      console.error('Connection test error:', error);
      setConnectionStatus('error');
      setConnectionError(error instanceof Error ? error.message : 'Connection test failed');
      setTimeout(() => {
        setConnectionStatus(null);
        setConnectionError(null);
      }, 10000);
    }
  };

  const [audioTesting, setAudioTesting] = useState(false);
  const [audioTestResult, setAudioTestResult] = useState<'success' | 'error' | null>(null);

  const handleTestAudio = async () => {
    setAudioTesting(true);
    setAudioTestResult(null);

    try {
      const audioService = AudioService.getInstance();
      const success = await audioService.playNotification(true);
      
      setAudioTestResult(success ? 'success' : 'error');
      setTimeout(() => setAudioTestResult(null), 3000);
    } catch (error) {
      console.error('Audio test error:', error);
      setAudioTestResult('error');
      setTimeout(() => setAudioTestResult(null), 3000);
    } finally {
      setAudioTesting(false);
    }
  };

  const handleSettingsChange = async (updatedSettings: typeof settings) => {
    const originalSettings = settings;
    setSettings(updatedSettings);
    
    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedSettings),
      });

      if (response.ok) {
        const savedSettings = await response.json();
        setSettings(savedSettings);
        
        // Update services with new settings
        const audioService = AudioService.getInstance();
        audioService.setEnabled(savedSettings.audioEnabled);
        
        const syncService = SyncService.getInstance();
        if (savedSettings.autoRefreshEnabled) {
          syncService.startAutoSync(savedSettings.refreshInterval);
        } else {
          syncService.stopAutoSync();
        }
        
        console.log('Settings auto-saved successfully');
      } else {
        console.error('Failed to save settings');
        setSettings(originalSettings);
      }
    } catch (error) {
      console.error('Error saving settings:', error);
      setSettings(originalSettings);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="mx-auto mb-4"
          >
            <Settings className="h-12 w-12 text-blue-600" />
          </motion.div>
          <p className="text-muted-foreground">Loading settings...</p>
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="p-4">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6">
            <div className="flex items-center gap-3">
              <AlertCircle className="h-6 w-6 text-red-600" />
              <div>
                <h3 className="font-semibold text-red-900">Error</h3>
                <p className="text-red-700">Failed to load settings</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-2xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Configure your messaging experience and preferences
        </p>
      </div>

      {/* API Configuration */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wifi className="h-5 w-5" />
            API Configuration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="apiEndpoint">API Endpoint</Label>
            <Input
              id="apiEndpoint"
              type="url"
              value={settings.apiEndpoint}
              onChange={(e) =>
                setSettings({ ...settings, apiEndpoint: e.target.value })
              }
              placeholder="https://your-api-endpoint.vercel.app/api/messages?retrieve=true"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Make sure to include "?retrieve=true" at the end of the URL
            </p>
          </div>

          <div>
            <Label htmlFor="authToken">Community Pull API Key</Label>
            <Input
              id="authToken"
              type="password"
              value={settings.authToken || ''}
              onChange={(e) =>
                setSettings({ ...settings, authToken: e.target.value })
              }
              placeholder="Your unique Community Pull API Key (e.g., 8ad8e...5d377)"
            />
            <p className="text-xs text-muted-foreground mt-1">
              This is the unique key generated for your community in Base44
            </p>
          </div>

          <div>
            <Label htmlFor="bypassKey">Vercel Protection Bypass Key</Label>
            <Input
              id="bypassKey"
              type="text"
              value={settings.bypassKey}
              onChange={(e) =>
                setSettings({ ...settings, bypassKey: e.target.value })
              }
              placeholder="Protection bypass key"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Default: fnaShBFeVz2cqc3TYpvAOpWgLevv23kq
            </p>
          </div>

          <Button
            onClick={handleTestConnection}
            disabled={connectionStatus === 'testing'}
            variant="outline"
            className="w-full"
          >
            <TestTube className={`h-4 w-4 mr-2 ${
              connectionStatus === 'testing' ? 'animate-spin' : ''
            }`} />
            Test Connection
          </Button>

          {connectionStatus && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`flex items-center gap-2 p-3 rounded-lg ${
                connectionStatus === 'success'
                  ? 'bg-green-50 text-green-700'
                  : 'bg-red-50 text-red-700'
              }`}
            >
              {connectionStatus === 'success' ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <div className="text-sm">
                {connectionStatus === 'success' ? (
                  'Connection successful!'
                ) : (
                  <div>
                    <div className="font-medium">Connection failed</div>
                    {connectionError && (
                      <div className="mt-1 text-xs opacity-90">{connectionError}</div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* Notification Settings */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Volume2 className="h-5 w-5" />
            Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Audio Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Play sound when new messages arrive
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={settings.audioEnabled}
                onCheckedChange={(checked) => {
                  const updatedSettings = { ...settings, audioEnabled: checked };
                  handleSettingsChange(updatedSettings);
                }}
              />
              {settings.audioEnabled ? (
                <Volume2 className="h-4 w-4 text-green-600" />
              ) : (
                <VolumeX className="h-4 w-4 text-gray-400" />
              )}
            </div>
          </div>

          {settings.audioEnabled && (
            <div className="space-y-2">
              <Button
                onClick={handleTestAudio}
                variant="outline"
                size="sm"
                disabled={audioTesting}
                className={
                  audioTestResult === 'success' 
                    ? 'border-green-500 text-green-600' 
                    : audioTestResult === 'error'
                    ? 'border-red-500 text-red-600'
                    : ''
                }
              >
                {audioTesting ? (
                  <>
                    <Volume2 className="h-3 w-3 mr-2 animate-pulse" />
                    Testing...
                  </>
                ) : (
                  <>
                    <Volume2 className="h-3 w-3 mr-2" />
                    Test Audio
                  </>
                )}
              </Button>
              
              {audioTestResult && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`text-xs flex items-center gap-1 ${
                    audioTestResult === 'success' 
                      ? 'text-green-600' 
                      : 'text-red-600'
                  }`}
                >
                  {audioTestResult === 'success' ? (
                    <>
                      <CheckCircle className="h-3 w-3" />
                      Audio test successful!
                    </>
                  ) : (
                    <>
                      <AlertCircle className="h-3 w-3" />
                      Audio test failed - check browser permissions
                    </>
                  )}
                </motion.div>
              )}
            </div>
          )}

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Push Notifications</Label>
              <p className="text-sm text-muted-foreground">
                Receive notifications when app is closed
              </p>
            </div>
            <Switch
              checked={settings.pushEnabled}
              onCheckedChange={(checked) => {
                const updatedSettings = { ...settings, pushEnabled: checked };
                handleSettingsChange(updatedSettings);
              }}
            />
          </div>
        </CardContent>
      </Card>

      {/* Sync Settings */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle>Auto-Refresh</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enable Auto-Refresh</Label>
              <p className="text-sm text-muted-foreground">
                Automatically check for new messages
              </p>
            </div>
            <Switch
              checked={settings.autoRefreshEnabled}
              onCheckedChange={(checked) => {
                const updatedSettings = { ...settings, autoRefreshEnabled: checked };
                handleSettingsChange(updatedSettings);
              }}
            />
          </div>

          {settings.autoRefreshEnabled && (
            <div>
              <Label htmlFor="refreshInterval">
                Refresh Interval (minutes)
              </Label>
              <Input
                id="refreshInterval"
                type="number"
                min="1"
                max="1440"
                value={settings.refreshInterval}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    refreshInterval: parseInt(e.target.value) || 60,
                  })
                }
              />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="sticky bottom-4">
        <Button
          onClick={handleSaveSettings}
          disabled={isSaving}
          className="w-full"
          size="lg"
        >
          <Save className={`h-4 w-4 mr-2 ${isSaving ? 'animate-spin' : ''}`} />
          {isSaving ? 'Saving...' : 'Save Settings'}
        </Button>

        {saveStatus && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-3 flex items-center gap-2 p-3 rounded-lg ${
              saveStatus === 'success'
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {saveStatus === 'success' ? (
              <CheckCircle className="h-4 w-4" />
            ) : (
              <AlertCircle className="h-4 w-4" />
            )}
            <span className="text-sm">
              {saveStatus === 'success'
                ? 'Settings saved successfully!'
                : 'Failed to save settings. Please try again.'}
            </span>
          </motion.div>
        )}
      </div>
    </div>
  );
}
