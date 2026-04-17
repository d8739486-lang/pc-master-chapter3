import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { VoidBackground } from './components/VoidBackground';
import { useGameStore } from '@/core/useGameStore';
import { useModalStore, MODAL_TYPES } from '@/core/useModalStore';
import { soundManager } from '@/core/SoundManager';
import { cn } from '@/core/cn';

/**
 * Ultra-Premium Main Menu Screen.
 * Polished to the maximum with advanced animations and lighting.
 */
export const MainMenu: React.FC = () => {
  const [tilt, setTilt] = useState({ rotate: 0, skew: 0 });
  const language = useGameStore((state) => state.language);
  const setScreen = useGameStore((state) => state.setScreen);
  const openModal = useModalStore((state) => state.openModal);

  useEffect(() => {
    // AS REQUESTED: Music starts immediately during the entry fade (black screen)
    soundManager.startMusic('/src/textures/Soundtracks/Menu/menu.mp3', 0.5);
    soundManager.startSeamlessLoop('/src/textures/Sfx/menu_ambient.mp3', 0.4);

    // Synchronized UI Sound Play (1.2s delay matches the synchronized fade-in)
    const uiTimer = setTimeout(() => {
      soundManager.playSfx('/src/textures/Sfx/cutscene/intro/menu_ui.mp3', 0.8);
    }, 1200);

    return () => {
      clearTimeout(uiTimer);
    };
  }, []);

  const t = {
    start: language === 'RU' ? 'НАЧАТЬ' : 'START',
    options: language === 'RU' ? 'НАСТРОЙКИ' : 'SETTINGS',
    updates: 'UPDATE LOGS',
    chapter: language === 'RU' ? 'ГЛАВА 3: ПАДЕНИЕ (ФИНАЛ)' : 'CHAPTER 3: DESCENT (FINAL)'
  };

  const handleHover = (side: 'left' | 'right' | 'none') => {
    if (side !== 'none') {
      setTilt({ 
        rotate: side === 'left' ? -0.3 : 0.3, 
        skew: side === 'left' ? -0.5 : 0.5 
      });
      // hover.mp3 removed from project
    } else {
      setTilt({ rotate: 0, skew: 0 });
    }
  };

  const entranceTransition = { 
    duration: 2, 
    ease: [0.16, 1, 0.3, 1]
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 1.5 }}
      className="relative w-full h-full bg-[#010101] overflow-hidden flex flex-col justify-center px-10 sm:px-32"
    >
      {/* Background with Slow Perspective Tilt */}
      <motion.div 
        animate={{ 
          rotateX: tilt.rotate * 8, 
          rotateY: tilt.skew * 8,
          scale: 1.05
        }}
        transition={{ type: "spring", stiffness: 30, damping: 25 }}
        className="fixed inset-0 pointer-events-none perspective-3000"
      >
        <VoidBackground />
      </motion.div>

      {/* Cinematic High-Contrast Overlay */}
      <div className="fixed inset-0 pointer-events-none z-20 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.8)_100%)]" />

      {/* Main UI Container */}
      <div className="relative z-30 flex flex-col gap-10 max-w-6xl">
        
        <header className="flex flex-col gap-6">
          <motion.div
            initial={{ opacity: 0, filter: "blur(20px)" }}
            animate={{ opacity: 1, filter: "blur(0px)" }}
            transition={entranceTransition}
            className="flex flex-col relative"
          >
            {/* Ghost layering for chromatic aberration feel */}
            <motion.h1 
              animate={{ x: [1, -1, 0.5, -0.5, 0], opacity: [0.3, 0.5, 0.3] }}
              transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
              className="absolute inset-0 text-5xl sm:text-[7.2rem] font-black italic tracking-tighter text-cyan-500/10 -z-10 blur-[1px]"
            >
              PC MASTER
            </motion.h1>
            
            <motion.span 
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              transition={{ delay: 1.2, duration: 1.5 }}
              className="text-[10px] text-cyan-400 font-mono tracking-[1.5em] uppercase mb-1"
            >
              Digital Interactive Logic
            </motion.span>
            <h1 className="text-5xl sm:text-[7.2rem] font-black italic tracking-tighter text-white leading-none drop-shadow-[0_0_30px_rgba(255,255,255,0.15)]">
              PC MASTER
            </h1>
            
            <div className="flex items-center gap-8 mt-6">
              <motion.div 
                initial={{ scaleX: 0 }}
                animate={{ scaleX: 1 }}
                transition={{ ...entranceTransition, delay: 1.0, duration: 1.5 }}
                className="h-px w-48 bg-linear-to-r from-red-600 to-transparent origin-left"
              />
              <motion.span 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2, duration: 1.5 }}
                className="text-red-500 text-[10px] sm:text-[11px] font-black font-mono tracking-[0.8em] uppercase whitespace-nowrap drop-shadow-[0_0_10px_rgba(255,0,0,0.8)]"
              >
                {t.chapter}
              </motion.span>
            </div>
          </motion.div>
        </header>

        {/* NAVIGATION: Large Vertical Actions */}
        <nav className="flex flex-col items-start gap-6 mt-2">
          <MenuLink 
            label={t.start} 
            index={0}
            onClick={() => {
              soundManager.stopAll();
              soundManager.playSfx('/src/textures/Sfx/main/click.mp3', 0.8);
              setScreen('ELEVATOR');
            }}
            onMouseEnter={() => handleHover('right')}
            onMouseLeave={() => handleHover('none')}
          />
          <MenuLink 
            label={t.options} 
            index={1}
            onClick={() => {
              soundManager.playSfx('/src/textures/Sfx/main/click.mp3', 0.8);
              openModal(MODAL_TYPES.OPTIONS);
            }}
            onMouseEnter={() => handleHover('right')}
            onMouseLeave={() => handleHover('none')}
          />
          <MenuLink 
            label={t.updates} 
            index={2}
            onClick={() => {
              soundManager.playSfx('/src/textures/Sfx/main/click.mp3', 0.8);
              openModal(MODAL_TYPES.UPDATE_LOGS);
            }}
            onMouseEnter={() => handleHover('left')}
            onMouseLeave={() => handleHover('none')}
          />
        </nav>

        {/* SYSTEM STATUS FOOTER */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 2 }}
          className="mt-16 flex items-center gap-12 text-[9px] font-mono text-stone-500 uppercase tracking-widest"
        >
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 bg-cyan-500 animate-pulse" />
              <span>LINK: ESTABLISHED</span>
            </div>
            <span>STABILITY: [99.8%]</span>
          </div>
          <div className="w-px h-8 bg-stone-800" />
          <div className="flex flex-col gap-1.5 italic">
            <span>FALL_RATE: 400 MB/S</span>
            <span>OS_REV: NEURAL_BETA_3</span>
          </div>
        </motion.div>
      </div>

      {/* COPYRIGHT OVERLAY */}
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2, duration: 2 }}
        className="absolute bottom-12 right-12 text-right font-mono text-[9px] text-stone-600 uppercase tracking-widest leading-relaxed"
      >
        <span>© 2026 DIGITAL DREAMS RESEARCH</span>
        <br />
        <span>SECURED PROX-V4</span>
      </motion.div>

      {/* VERSION INDICATOR (Bottom-Left as requested) */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 1.2, duration: 2 }}
        className="absolute bottom-4 left-6 flex flex-col items-start font-mono"
      >
        <span className="text-[9px] text-cyan-500/80 font-bold tracking-widest">VERSION: 1.5.0_STABLE</span>
        <div className="h-0.5 w-8 bg-cyan-500/20 mt-1" />
      </motion.div>
    </motion.div>
  );
};

interface MenuLinkProps {
  label: string;
  index: number;
  onClick: () => void;
  onMouseEnter: () => void;
  onMouseLeave: () => void;
}

const MenuLink: React.FC<MenuLinkProps> = ({ label, index, onClick, onMouseEnter, onMouseLeave }) => (
  <motion.button
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    transition={{ duration: 1.2, delay: 1.2, ease: "linear" }}
    whileHover={{ x: 20 }}
    onClick={onClick}
    onMouseEnter={onMouseEnter}
    onMouseLeave={onMouseLeave}
    className="group relative flex items-center gap-6 cursor-pointer"
  >
    {/* Left glowing marker */}
    <div className="w-px h-0 group-hover:h-8 bg-cyan-400 transition-all duration-300 opacity-0 group-hover:opacity-100 shadow-[0_0_15px_cyan]" />
    
    <div className="flex flex-col">
      <span className="text-3xl sm:text-5xl font-black italic tracking-tighter text-stone-500 group-hover:text-white transition-all duration-300 uppercase leading-none">
        {label}
      </span>
      {/* Glitch underline animated */}
      <motion.div 
        className="h-[2px] bg-cyan-500 mt-1 origin-left"
        initial={{ scaleX: 0 }}
        whileHover={{ scaleX: 1 }}
        transition={{ type: "spring", stiffness: 200, damping: 20 }}
      />
    </div>

    {/* Hover sound glow artifact */}
    <div className="absolute -inset-4 bg-cyan-500/5 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
  </motion.button>
);


