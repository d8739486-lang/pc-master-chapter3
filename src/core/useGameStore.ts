import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Language = 'RU' | 'EN';
export type Screen = 'LANGUAGE' | 'PRELOADER' | 'CUTSCENE' | 'MENU' | 'ELEVATOR' | 'GAME' | 'NEW_GAME_CUTSCENE' | 'INTERROGATION';

export interface ISave {
  id: string;
  stageName: string;
  timestamp: number;
  // Metadata for rendering
  stageLabel: {
    RU: string;
    EN: string;
  };
}

interface IGameState {
  language: Language;
  screen: Screen;
  saves: ISave[];
  settings: {
    musicVolume: number;
    sfxVolume: number;
  };
  
  // Actions
  setLanguage: (lang: Language) => void;
  setScreen: (screen: Screen) => void;
  setVolume: (type: 'music' | 'sfx', value: number) => void;
  addSave: (stageName: string, labelRU: string, labelEN: string) => void;
  deleteSave: (id: string) => void;
}

/**
 * Global game state store using Zustand.
 * Manages language, current screen, and core settings.
 */
export const useGameStore = create<IGameState>()(
  persist(
    (set) => ({
      language: 'EN',
      screen: 'LANGUAGE',
      saves: [],
      settings: {
        musicVolume: 1.0,
        sfxVolume: 0.8,
      },

      setLanguage: (lang: Language) => set({ language: lang }),
      setScreen: (screen: Screen) => set({ screen: screen }),
      setVolume: (type, value) => set((state) => ({
        settings: { ...state.settings, [`${type}Volume`]: value }
      })),

      addSave: (stageName, labelRU, labelEN) => set((state) => ({
        saves: [
          ...state.saves,
          {
            id: crypto.randomUUID(),
            stageName,
            timestamp: Date.now(),
            stageLabel: { RU: labelRU, EN: labelEN }
          }
        ]
      })),

      deleteSave: (id) => set((state) => ({
        saves: state.saves.filter(s => s.id !== id)
      })),
    }),
    {
      name: 'pcmaster-ch3-storage',
      partialize: (state) => ({ 
        language: state.language, 
        saves: state.saves,
        settings: state.settings
      }),
    }
  )
);
