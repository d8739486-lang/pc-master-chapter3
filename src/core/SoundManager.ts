/**
 * Standard Sound Manager for PC Master Chapter 3.
 * Plays MP3 files and handles gapless looping.
 */
class SoundManager {
  private ambient: HTMLAudioElement | null = null;
  private music: HTMLAudioElement | null = null;
  private sfxVolume = 0.8;
  private musicVolume = 1.0;
  private cache: Map<string, HTMLAudioElement> = new Map();

  // Dual-buffer for seamless looping
  private activeBuffer: HTMLAudioElement | null = null;
  private loopTimer: number | null = null;
  
  // Track specific volume multipliers (so global settings don't override them)
  private musicVolumeMultiplier = 1.0;
  private activeBufferMultiplier = 1.0;

  constructor() {
    this.initGlobalClickListener();
  }

  /**
   * Automatically play click.mp3 when ANY button is clicked.
   */
  private initGlobalClickListener() {
    if (typeof window !== 'undefined') {
      window.addEventListener('click', (e) => {
        const target = e.target as HTMLElement;
        if (target.closest('button') || target.closest('[role="button"]')) {
          this.playSfx('/src/textures/Sfx/main/click.mp3', 0.8);
        }
      }, true); // Use capture phase so we catch it before React handlers
    }
  }

  updateVolumes(music: number, sfx: number) {
    this.musicVolume = music;
    this.sfxVolume = sfx;
    if (this.music) this.music.volume = music * this.musicVolumeMultiplier;
    if (this.ambient) this.ambient.volume = sfx * 0.5;
    if (this.activeBuffer) this.activeBuffer.volume = sfx * this.activeBufferMultiplier;
  }

  async preload(paths: string[]): Promise<void> {
    const promises = paths.map(path => {
      return new Promise<void>((resolve) => {
        const audio = new Audio();
        audio.src = path;
        audio.preload = 'auto';
        
        const onCanPlay = () => {
          this.cache.set(path, audio);
          cleanup();
          resolve();
        };
        
        const onError = () => {
          console.warn(`[SoundManager] Missing or broken asset: ${path}`);
          cleanup();
          resolve(); // Resolve immediately to prevent preloader freezing
        };

        const cleanup = () => {
          audio.removeEventListener('canplaythrough', onCanPlay);
          audio.removeEventListener('error', onError);
        };

        audio.addEventListener('canplaythrough', onCanPlay);
        audio.addEventListener('error', onError);
        audio.load();
      });
    });
    
    // Strict timeout so the game doesn't freeze on bad assets
    const timeoutPromise = new Promise<void>(resolve => setTimeout(resolve, 3000));
    await Promise.race([Promise.all(promises), timeoutPromise]);
  }

  playSfx(path: string, volume = 1.0) {
    const cached = this.cache.get(path);
    const audio = cached ? (cached.cloneNode() as HTMLAudioElement) : new Audio(path);
    audio.volume = this.sfxVolume * volume;
    audio.play().catch(e => console.warn(`SFX play blocked for ${path}:`, e));
  }

  startSeamlessLoop(path: string, volume = 0.6) {
    this.stopSeamlessLoop();
    this.activeBufferMultiplier = volume;
    
    const playTrack = () => {
      const cached = this.cache.get(path);
      const audio = cached ? (cached.cloneNode() as HTMLAudioElement) : new Audio(path);
      audio.volume = this.sfxVolume * this.activeBufferMultiplier;
      this.activeBuffer = audio;
      
      audio.play().catch(e => console.warn(`Loop start blocked for ${path}:`, e));

      const monitor = () => {
        if (!audio || this.activeBuffer !== audio) return;
        if (isNaN(audio.duration)) {
          this.loopTimer = requestAnimationFrame(monitor);
          return;
        }
        
        if (audio.currentTime >= audio.duration - 0.2) {
          const oldBuffer = audio;
          playTrack(); // Recursively start the next buffer early
          
          // Fade out the old buffer safely
          const fadeOut = setInterval(() => {
             try {
               const nextVol = oldBuffer.volume - 0.05;
               if (nextVol > 0) {
                 oldBuffer.volume = nextVol;
               } else {
                 oldBuffer.pause();
                 clearInterval(fadeOut);
               }
             } catch (e) {
               oldBuffer.pause();
               clearInterval(fadeOut);
             }
          }, 30);
        } else {
          this.loopTimer = requestAnimationFrame(monitor);
        }
      };
      
      this.loopTimer = requestAnimationFrame(monitor);
    };

    playTrack();
  }

  stopSeamlessLoop() {
    if (this.loopTimer) cancelAnimationFrame(this.loopTimer);
    if (this.activeBuffer) this.activeBuffer.pause();
    this.activeBuffer = null;
  }

  startMusic(path: string, volume = 1.0, loop = true) {
    if (this.music) {
      this.music.pause();
      this.music.currentTime = 0;
    }
    this.musicVolumeMultiplier = volume;
    const cached = this.cache.get(path);
    this.music = cached ? (cached.cloneNode() as HTMLAudioElement) : new Audio(path);
    this.music.loop = loop;
    this.music.currentTime = 0; // Absolute start
    this.music.volume = this.musicVolume * this.musicVolumeMultiplier;
    this.music.play().catch(e => console.warn("Music play blocked:", e));
  }

  stopMusic(fadeDuration = 1000) {
    if (!this.music) return;
    const audio = this.music;
    const startVol = audio.volume;
    const steps = 20;
    const interval = fadeDuration / steps;
    
    let currentStep = 0;
    const fadeTimer = setInterval(() => {
      currentStep++;
      const newVol = startVol * (1 - currentStep / steps);
      if (newVol > 0) {
        audio.volume = newVol;
      } else {
        audio.pause();
        audio.currentTime = 0;
        clearInterval(fadeTimer);
      }
    }, interval);
  }

  stopAll() {
    this.stopSeamlessLoop();
    this.stopMusic(500);
  }
}

export const soundManager = new SoundManager();
