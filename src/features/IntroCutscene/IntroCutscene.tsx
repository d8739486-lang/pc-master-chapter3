import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';

/**
 * Story Intro: "Get ready..."
 */
export const IntroCutscene: React.FC = () => {
  const setScreen = useGameStore((state) => state.setScreen);
  const language = useGameStore((state) => state.language);
  const [show, setShow] = useState(true);

  useEffect(() => {
    // AS REQUESTED: Text "ФИНАЛ..." plays intro.mp3
    soundManager.playSfx('/src/textures/Sfx/cutscene/intro/intro.mp3', 1.0);

    // Timeline: 5 seconds total
    const t1 = setTimeout(() => setShow(false), 4000); // Start fade-out at 4s
    const t2 = setTimeout(() => setScreen('MENU'), 5000); // Switch to menu at 5s

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [setScreen]);

  return (
    <motion.div className="fixed inset-0 z-9999 bg-black flex items-center justify-center p-10 select-none">
      <AnimatePresence>
        {show && (
          <motion.div
            key="text"
            initial={{ opacity: 0, letterSpacing: "1.5em" }}
            animate={{ opacity: 1, letterSpacing: "0.5em" }}
            exit={{ opacity: 0, scale: 1.1 }}
            transition={{ duration: 4, ease: "easeOut" }}
            className="max-w-xl text-center"
          >
            <h1 className="text-white text-3xl sm:text-5xl font-black uppercase italic tracking-tighter opacity-90">
              {language === 'RU' ? 'ФИНАЛ...' : 'FINAL...'}
            </h1>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
