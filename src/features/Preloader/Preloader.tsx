import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';

/**
 * Cinematic Preloader Component.
 * Real-time asset loading and buffering.
 */
export const Preloader: React.FC = () => {
  const [progress, setProgress] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const { language, setScreen } = useGameStore();

  const addLog = (msg: string) => setLog(prev => [...prev.slice(-4), msg]);

  useEffect(() => {
    const assets = [
      // Soundtracks
      '/src/textures/Soundtracks/Menu/menu.mp3',
      
      // Main UI
      '/src/textures/Sfx/main/click.mp3',
      
      // Cutscene - Interrogation
      '/src/textures/Sfx/cutscene/interrogation/interrogation.mp3',
      
      // Cutscene - Elevator 1
      '/src/textures/Sfx/cutscene/elevator1/elevator.mp3',
      '/src/textures/Sfx/cutscene/elevator1/elevator_ride.mp3',
      '/src/textures/Sfx/cutscene/elevator1/bell.mp3',
      '/src/textures/Sfx/cutscene/elevator1/crash1.mp3',
      '/src/textures/Sfx/cutscene/elevator1/crash2.mp3',
      '/src/textures/Sfx/cutscene/elevator1/crash3.mp3',
      '/src/textures/Sfx/cutscene/elevator1/clue_appear.mp3',
      '/src/textures/Sfx/cutscene/elevator1/clue_delete.mp3',
      '/src/textures/Sfx/cutscene/elevator1/fall.mp3',
      '/src/textures/Sfx/cutscene/elevator1/background.mp3',
      '/src/textures/Sfx/cutscene/elevator1/fade.mp3',
      
      // Intro Cutscene (Menu UI sounds triggered later)
      '/src/textures/Sfx/cutscene/intro/menu_ui.mp3'
    ];

    const loadAssets = async () => {
      addLog(language === 'RU' ? 'ИНСТАЛЛЯЦИЯ АУДИО-ЯДРА...' : 'INSTALLING AUDIO ENGINE...');
      await new Promise(r => setTimeout(r, 800));
      
      let loadedCount = 0;
      
      const preloadPromises = assets.map(async (path) => {
        try {
          await soundManager.preload([path]);
          loadedCount++;
          setProgress((loadedCount / assets.length) * 100);
          addLog(`${language === 'RU' ? 'ЗАГРУЗКА' : 'FETCHING'}: ${path.split('/').pop()}`);
        } catch (e) {
          console.error(e);
        }
      });

      await Promise.all(preloadPromises);
      
      addLog(language === 'RU' ? 'СИНХРОНИЗАЦИЯ ЗАВЕРШЕНА' : 'SYNC COMPLETE');
      await new Promise(r => setTimeout(r, 1000));
      setScreen('MENU');
    };

    loadAssets();
  }, [language, setScreen]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-9999 bg-stone-950 flex flex-col items-center justify-center p-12 font-mono overflow-hidden"
    >
      {/* Background Grid */}
      <div className="absolute inset-0 bg-size-[20px_20px] bg-[radial-gradient(circle_at_1px_1px,#ffffff05_1px,transparent_0)]" />

      <motion.div className="relative z-100 w-full max-w-xs flex flex-col gap-4">
        {/* Header */}
        <div className="flex justify-between items-end">
          <div className="flex flex-col gap-1">
            <span className="text-[10px] text-stone-600 tracking-[0.4em] uppercase">SYSTEM_LINK</span>
            <h3 className="text-stone-300 text-lg font-black tracking-tighter">
              {language === 'RU' ? 'ИНИЦИАЛИЗАЦИЯ' : 'BOOTING'}
            </h3>
          </div>
          <span className="text-stone-500 text-sm font-bold">{Math.round(progress)}%</span>
        </div>

        {/* Progress Bar */}
        <div className="relative w-full h-1 bg-stone-900 overflow-hidden border border-stone-800">
          <motion.div 
            animate={{ width: `${progress}%` }}
            transition={{ type: "spring", stiffness: 100, damping: 20 }}
            className="h-full bg-stone-100 shadow-[0_0_15px_rgba(255,255,255,0.3)]"
          />
        </div>

        {/* Real-time Logs */}
        <div className="flex flex-col gap-1 h-20">
          <AnimatePresence mode="popLayout">
            {log.map((entry, i) => (
              <motion.div 
                key={entry + i}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 0.5, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                className="text-[10px] text-stone-400 uppercase tracking-widest flex items-center gap-2"
              >
                <div className="w-1 h-1 bg-stone-600 rounded-full" />
                {entry}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Decorative Corners */}
      <div className="absolute top-10 left-10 w-4 h-4 border-t-2 border-l-2 border-stone-800" />
      <div className="absolute bottom-10 right-10 w-4 h-4 border-b-2 border-r-2 border-stone-800" />
    </motion.div>
  );
};
