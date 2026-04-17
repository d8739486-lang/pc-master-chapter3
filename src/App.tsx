import React from 'react';
import { AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/core/useGameStore';
import { LanguageSelect } from '@/features/LanguageSelect/LanguageSelect';
import { Preloader } from '@/features/Preloader/Preloader';
import { MainMenu } from '@/features/MainMenu/MainMenu';
import { IntroCutscene } from '@/features/IntroCutscene/IntroCutscene';
import { GameCutscene } from '@/features/IntroCutscene/GameCutscene';
import { Elevator } from '@/features/Elevator/Elevator';
import { LoadModal } from '@/features/MainMenu/components/LoadModal';
import { SettingsModal } from '@/features/MainMenu/components/SettingsModal';
import { UpdateLogsModal } from '@/features/MainMenu/components/UpdateLogsModal';
import { EscapePrison } from './features/CyberDescent/EscapePrison';
import { soundManager } from '@/core/SoundManager';
import { useEffect } from 'react';


/**
 * Main Application Component.
 * Orchestrates screen transitions based on game state.
 */
const App: React.FC = () => {
  const screen = useGameStore((state: { screen: any }) => state.screen);
  const settings = useGameStore((state: { settings: any }) => state.settings);

  useEffect(() => {
    soundManager.updateVolumes(settings.musicVolume, settings.sfxVolume);
  }, []); // Run only on initial mount to sync persisted values

  return (
    <main 
      onContextMenu={(e) => e.preventDefault()}
      className="w-full h-screen overflow-hidden bg-stone-950"
    >
      <AnimatePresence mode="wait">
        {screen === 'LANGUAGE' && <LanguageSelect key="lang" />}
        {screen === 'PRELOADER' && <Preloader key="preload" />}
        {screen === 'CUTSCENE' && <IntroCutscene key="cutscene" />}
        {screen === 'MENU' && <MainMenu key="menu" />}
        {screen === 'ELEVATOR' && <Elevator key="elevator" />}
        {screen === 'INTERROGATION' && <EscapePrison key="escape-prison" />}
        {screen === 'NEW_GAME_CUTSCENE' && <GameCutscene key="game-cutscene" />}

        {screen === 'GAME' && (
          <div key="game-placeholder" className="flex items-center justify-center h-full text-white font-mono uppercase tracking-[0.5em] opacity-50">
            System Initializing...
          </div>
        )}
      </AnimatePresence>
      
      {/* Global Modals */}
      <LoadModal />
      <SettingsModal />
      <UpdateLogsModal />
      
      {/* Global Background Ambience / Post-processing */}
      <div className="fixed inset-0 pointer-events-none z-100 border-20 border-stone-950/20" />
    </main>
  );
};

export default App;
