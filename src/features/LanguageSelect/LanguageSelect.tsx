import React from 'react';
import { motion } from 'framer-motion';
import { Globe, Cpu } from 'lucide-react';
import { useGameStore, Language } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';
import { cn } from '@/core/cn';

/**
 * Language selection screen.
 * Minimalist industrial style with RU/EN options.
 */
export const LanguageSelect: React.FC = () => {
  const setLanguage = useGameStore((state) => state.setLanguage);
  const setScreen = useGameStore((state) => state.setScreen);

  const handleSelect = (lang: Language) => {
    soundManager.playSfx('/src/textures/Sfx/click.mp3', 0.8);
    
    // Attempt to enter fullscreen (must be triggered by user click)
    if (document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch((err) => {
        console.warn(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    }

    setLanguage(lang);
    setScreen('PRELOADER');
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-100 flex items-center justify-center bg-stone-950 font-mono overflow-hidden"
    >
      {/* Dynamic Industrial Grid */}
      <div className="absolute inset-0 bg-size-[20px_20px] bg-[radial-gradient(circle_at_1px_1px,#ffffff05_1px,transparent_0)]" />
      
      <div className="relative z-10 flex flex-col items-center gap-16">
        <div className="flex flex-col items-center gap-4">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: 64 }}
            className="h-1 bg-stone-500 mb-2"
          />
          <div className="text-center">
            <h2 className="text-stone-200 text-sm tracking-[0.4em] uppercase font-black">
              Select Language / Выберите язык
            </h2>
            <p className="text-stone-600 text-[10px] mt-2 tracking-widest uppercase">
              Select your region to establish secure link
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <LanguageButton 
            label="RU" 
            sub="Russian Interface" 
            onClick={() => handleSelect('RU')} 
          />
          <LanguageButton 
            label="EN" 
            sub="English Interface" 
            onClick={() => handleSelect('EN')} 
          />
        </div>
      </div>

      {/* Industrial corner accents */}
      <div className="absolute top-8 left-8 border-l border-t border-stone-800 w-12 h-12" />
      <div className="absolute top-8 right-8 border-r border-t border-stone-800 w-12 h-12" />
      <div className="absolute bottom-8 left-8 border-l border-b border-stone-800 w-12 h-12" />
      <div className="absolute bottom-8 right-8 border-r border-b border-stone-800 w-12 h-12" />
    </motion.div>
  );
};

interface LanguageButtonProps {
  label: string;
  sub: string;
  onClick: () => void;
}

const LanguageButton: React.FC<LanguageButtonProps> = ({ label, sub, onClick }: LanguageButtonProps) => (
  <motion.button
    onClick={onClick}
    onMouseEnter={() => soundManager.playSfx('/textures/sfx/hover.mp3', 0.4)}
    whileHover={{ x: 8 }}
    transition={{ type: "spring", stiffness: 500, damping: 30 }}
    whileTap={{ scale: 0.98 }}
    className="group relative w-64 p-4 bg-stone-900/40 border border-stone-800 flex items-center gap-4 transition-all hover:border-stone-400 hover:bg-stone-900/60 overflow-hidden"
  >
    {/* Side Accent */}
    <div className="w-1 h-8 bg-stone-800 group-hover:bg-stone-400 transition-colors" />

    {/* Content */}
    <div className="flex flex-col items-start min-w-0">
      <span className="text-xl font-black tracking-tighter text-stone-300 group-hover:text-white transition-colors">
        {label}
      </span>
      <span className="text-[10px] text-stone-600 uppercase tracking-widest group-hover:text-stone-500 transition-colors truncate">
        {sub}
      </span>
    </div>

    {/* Technical garnish */}
    <div className="ml-auto opacity-20 group-hover:opacity-40 transition-opacity">
      <Cpu size={16} className="text-stone-400" />
    </div>

    {/* Hover highlight shimmer */}
    <motion.div 
      initial={{ left: "-100%" }}
      whileHover={{ left: "100%" }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="absolute top-0 bottom-0 w-12 bg-white/5 skew-x-12 pointer-events-none"
    />
  </motion.button>
);
