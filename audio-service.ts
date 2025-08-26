
'use client';

class AudioService {
  private static instance: AudioService;
  private audioContext?: AudioContext;
  private isEnabled = true;
  private hasUserGesture = false;

  private preloadedAudio?: HTMLAudioElement;

  private constructor() {
    if (typeof window !== 'undefined') {
      this.initializeAudioContext();
      this.setupUserGestureHandler();
      this.preloadAudio();
    }
  }

  private preloadAudio() {
    try {
      this.preloadedAudio = new Audio('/notification-sound.mp3');
      this.preloadedAudio.volume = 0.7;
      this.preloadedAudio.load(); // Preload the audio
      console.log('Audio preloaded');
    } catch (error) {
      console.warn('Failed to preload audio:', error);
    }
  }

  static getInstance(): AudioService {
    if (!AudioService.instance) {
      AudioService.instance = new AudioService();
    }
    return AudioService.instance;
  }

  private async initializeAudioContext() {
    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch (error) {
      console.warn('Web Audio API not supported:', error);
    }
  }

  private setupUserGestureHandler() {
    const handleUserGesture = () => {
      this.hasUserGesture = true;
      console.log('User gesture detected, enabling audio');
      
      if (this.audioContext?.state === 'suspended') {
        this.audioContext.resume();
      }
      
      // Prepare preloaded audio for future playback
      if (this.preloadedAudio) {
        try {
          // Prime the audio for autoplay by playing and immediately pausing
          const playPromise = this.preloadedAudio.play();
          if (playPromise) {
            playPromise.then(() => {
              this.preloadedAudio!.pause();
              this.preloadedAudio!.currentTime = 0;
              console.log('Audio primed for autoplay');
            }).catch(() => {
              // Ignore errors during priming
            });
          }
        } catch (error) {
          // Ignore errors during priming
        }
      }
      
      document.removeEventListener('click', handleUserGesture);
      document.removeEventListener('touchstart', handleUserGesture);
    };

    document.addEventListener('click', handleUserGesture);
    document.addEventListener('touchstart', handleUserGesture);
  }

  private async createNotificationSound(): Promise<AudioBuffer | null> {
    if (!this.audioContext) return null;

    try {
      const sampleRate = this.audioContext.sampleRate;
      const duration = 0.3;
      const buffer = this.audioContext.createBuffer(1, sampleRate * duration, sampleRate);
      const channelData = buffer.getChannelData(0);

      // Create a pleasant notification tone
      for (let i = 0; i < channelData.length; i++) {
        const t = i / sampleRate;
        const frequency1 = 800;
        const frequency2 = 1000;
        const envelope = Math.exp(-t * 3);
        channelData[i] = envelope * (Math.sin(2 * Math.PI * frequency1 * t) + 0.5 * Math.sin(2 * Math.PI * frequency2 * t)) * 0.1;
      }

      return buffer;
    } catch (error) {
      console.error('Error creating notification sound:', error);
      return null;
    }
  }

  async playNotification(force = false): Promise<boolean> {
    console.log('playNotification called:', { isEnabled: this.isEnabled, hasUserGesture: this.hasUserGesture, force });
    
    if (!this.isEnabled && !force) {
      console.log('Audio disabled and not forced');
      return false;
    }

    // Check if we need user gesture and don't have it
    if (!this.hasUserGesture && !force) {
      console.warn('No user gesture available for audio playback, trying anyway...');
    }

    try {
      // Mark as having user gesture when force is true (for test button)
      if (force) {
        this.hasUserGesture = true;
      }

      // Try to use preloaded audio first for better browser compatibility
      let audio = this.preloadedAudio;
      
      if (!audio) {
        // Fallback to creating new audio instance
        console.log('No preloaded audio, creating new instance with file: /notification-sound.mp3');
        audio = new Audio('/notification-sound.mp3');
        audio.volume = 0.7;
        
        // Add event listeners for debugging
        audio.addEventListener('canplay', () => console.log('Audio can play'));
        audio.addEventListener('error', (e) => console.error('Audio error:', e));
        audio.addEventListener('loadstart', () => console.log('Audio load start'));
        audio.addEventListener('loadeddata', () => console.log('Audio loaded data'));
      } else {
        console.log('Using preloaded audio');
      }
      
      console.log('Attempting to play audio...');
      // Reset audio to beginning and play
      audio.currentTime = 0;
      const playPromise = audio.play();
      
      if (playPromise !== undefined) {
        await playPromise;
      }
      
      console.log('Audio notification played successfully');
      return true;
    } catch (error) {
      console.error('Error playing notification with HTML5 Audio:', error);
      
      // Fallback to Web Audio API if HTML5 Audio fails
      try {
        if (!this.audioContext) {
          console.log('No audio context available, initializing...');
          await this.initializeAudioContext();
          if (!this.audioContext) return false;
        }

        if (this.audioContext.state === 'suspended') {
          console.log('Resuming suspended audio context');
          await this.audioContext.resume();
        }

        const buffer = await this.createNotificationSound();
        if (!buffer) {
          console.log('Failed to create fallback notification sound buffer');
          return false;
        }

        const source = this.audioContext.createBufferSource();
        const gainNode = this.audioContext.createGain();

        source.buffer = buffer;
        source.connect(gainNode);
        gainNode.connect(this.audioContext.destination);

        gainNode.gain.value = 0.5;
        source.start();
        console.log('Fallback audio notification played successfully');
        return true;
      } catch (fallbackError) {
        console.error('Fallback audio also failed:', fallbackError);
        return false;
      }
    }
  }

  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  isAudioEnabled(): boolean {
    return this.isEnabled;
  }

  async requestPermission(): Promise<boolean> {
    if (!this.audioContext) return false;

    try {
      if (this.audioContext.state === 'suspended') {
        await this.audioContext.resume();
      }
      this.hasUserGesture = true;
      return true;
    } catch {
      return false;
    }
  }
}

export default AudioService;
