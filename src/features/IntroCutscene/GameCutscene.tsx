import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';
import { DirectorScene } from './components/DirectorScene';

/**
 * Strict sequential phases for the new cutscene.
 */
export type CutscenePhase =
  | 'CUT_1'           // 0-1s: Fast train, camera zooms in
  | 'CUT_2'           // 1-2s: Camera close to front
  | 'BLACK_TEXT'      // 2-4s: Black screen + Friend text
  | 'CUT_3'           // 4-7s: Train starts, camera switching
  | 'BAM'             // 7-12s: Train breaks billboard and letterboxes
  | 'DONE';           // 12s: Cutscene ends

/**
 * GameCutscene - Strict Cinematic Orchestrator.
 * Handles the absolute linear timing of the Director cutscene.
 */
export const GameCutscene: React.FC = () => {
  const { language, setScreen } = useGameStore();
  const [phase, setPhase] = useState<CutscenePhase>('CUT_1');

  useEffect(() => {
    // Start train soundtrack for the cinematic sequence
    soundManager.startMusic('/src/textures/Sfx/cutscene/train.mp3', 0.6, false);

    const timers: ReturnType<typeof setTimeout>[] = [];
    const schedule = (fn: () => void, ms: number) => {
      timers.push(setTimeout(fn, ms));
    };

    // 0.0s - 1.0s: CUT_1 starts immediately
    
    // 1.0s - 2.0s: CUT_2 (close up)
    schedule(() => setPhase('CUT_2'), 1000);
    
    // 2.0s - 5.0s: BLACK_TEXT
    schedule(() => setPhase('BLACK_TEXT'), 2000);
    
    // 5.0s - 8.0s: CUT_3 (train moves, camera alternates)
    schedule(() => setPhase('CUT_3'), 5000);
    
    // 8.0s - 13.0s: BAM (breaks billboard)
    schedule(() => setPhase('BAM'), 8000);
    
    // 13.0s: End cutscene and move to elevator gameplay
    schedule(() => {
        setPhase('DONE');
        soundManager.stopMusic(1500); // Smooth exit
        setScreen('ELEVATOR');
    }, 13000);

    return () => {
        timers.forEach(clearTimeout);
    };
  }, [setScreen]);

  const friendText = language === 'RU'
    ? 'Друг: надо срочно на поезд!!!'
    : 'Friend: we need to catch the train!!!';

  // We only show the 3D scene when we are NOT in the text phase or done
  const show3D = phase === 'CUT_1' || phase === 'CUT_2' || phase === 'CUT_3' || phase === 'BAM';

  return (
    <div className="fixed inset-0 z-9999 bg-black overflow-hidden select-none">
      
      {/* ═══ LAYER 1: 3D DIRECTOR SCENE ═══ */}
      {/* 3D scene receives the phase and handles all visuals, cameras, and 3D letterboxes internally */}
      {show3D && (
        <div className="absolute inset-0 z-10">
          <DirectorScene phase={phase} />
        </div>
      )}

      {/* ═══ LAYER 2: HTML TEXT OVERLAYS ═══ */}
      <AnimatePresence>
        {phase === 'BLACK_TEXT' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0 }} // INSTANT change as requested
            className="absolute inset-0 z-50 bg-black flex items-center justify-center"
          >
            <p className="text-white text-lg sm:text-2xl font-mono tracking-[0.3em] uppercase">
              {friendText}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Note: The '3 ГЛАВА' text and letterboxes are handled inside the 3D DirectorScene 
          so the train can break through them visually! */}
    </div>
  );
};
