import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gamepad2 } from 'lucide-react';
import { useGameStore } from '@/core/useGameStore';

interface IEscapeUIProps {
  phase: 'LYING' | 'STANDING' | 'MOBILE';
  subtitle: string | null;
  showControlHint: boolean;
  infoStep: number;
  hasKey1: boolean;
  hasKey2: boolean;
  visible?: boolean;
}

/**
 * EscapeUI - Overlay for the prison escape scene.
 * Displays control hints and subtitles.
 */
export const EscapeUI: React.FC<IEscapeUIProps> = ({ 
  phase, 
  subtitle,
  showControlHint,
  infoStep,
  hasKey1,
  hasKey2,
  visible = true
}) => {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 pointer-events-none z-50 select-none">
      
      <ControlHint visible={showControlHint} step={infoStep} />
      
      {/* Info Panel is now handled by ControlHint below */}

      {/* Subtitles (Bottom) */}
      <AnimatePresence>
        {subtitle && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-24 left-1/2 -translate-x-1/2 w-full text-center px-10"
          >
            <p className="text-white text-xl font-mono drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)] max-w-2xl mx-auto">
              {subtitle}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Key Status (Bottom Right) */}
      <div className="absolute bottom-10 right-10 flex gap-4">
        <KeyBadge level={1} active={hasKey1} />
        <KeyBadge level={2} active={hasKey2} />
      </div>

      {/* Cinematic Vignette */}
      <div className="absolute inset-0 shadow-[inset_0_0_150px_rgba(0,0,0,0.8)]" />
    </div>
  );
};

const KeyBadge: React.FC<{ level: number; active: boolean }> = ({ level, active }) => (
  <motion.div 
    initial={false}
    animate={{ 
      opacity: active ? 1 : 0.3,
      scale: active ? 1.1 : 1,
      borderColor: active ? (level === 1 ? '#00ff88' : '#00ffff') : '#444'
    }}
    className={`w-14 h-8 border-2 flex items-center justify-center rounded bg-black/40 backdrop-blur-sm transition-colors duration-500`}
  >
    <span className={`text-[10px] font-bold ${active ? 'text-white' : 'text-gray-500'}`}>L{level}</span>
  </motion.div>
);

/**
 * ControlHint - Glitchy UI overlay for game info and controls.
 * Ported from the elevator scene for consistency.
 */
const ControlHint: React.FC<{ visible: boolean; step: number }> = ({ visible, step }) => {
  const language = useGameStore(s => s.language);
  
  const messages = [
    {
      ru: 'WASD — ХОДИТЬ, Е — ДЕЙСТВИЕ, МЫШЬ — СМОТРЕТЬ',
      en: 'WASD TO WALK, E TO INTERACT, MOUSE TO LOOK',
      icon: <Gamepad2 size={40} />,
      color: 'border-cyan-500',
      labelColor: 'text-cyan-400'
    },
    {
      ru: 'ОШИБКА СИСТЕМЫ... ПЕРЕЗАГРУЗКА...',
      en: 'SYSTEM ERROR... REBOOTING...',
      icon: <Gamepad2 size={40} />,
      color: 'border-red-600',
      labelColor: 'text-red-500',
      glitch: true
    },
    {
      ru: 'ЖЕЛАЮ ПРИЯТНОЙ ИГРЫ',
      en: 'HAVE A NICE GAME',
      icon: <Gamepad2 size={40} />,
      color: 'border-white',
      labelColor: 'text-white'
    }
  ];

  const current = messages[step] || messages[0];
  const text = language === 'RU' ? current.ru : current.en;

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          key={step}
          initial={{ x: '120%', opacity: 0 }}
          animate={{ 
            x: current.glitch ? [0, 5, -5, 3, -3, 0] : 0, 
            opacity: 1,
            rotate: current.glitch ? [0, 2, -2, 1, -1, 0] : 0,
          }}
          exit={{ x: '120%', opacity: 0 }}
          transition={{ 
            duration: 0.3, 
            ease: "easeOut",
            rotate: { repeat: current.glitch ? Infinity : 0, duration: 0.1 },
            x: { repeat: current.glitch ? Infinity : 0, duration: 0.1 }
          }}
          className={`absolute top-10 right-10 z-100 flex items-center gap-6 p-4 bg-black/80 border-l-4 ${current.color} backdrop-blur-xl shadow-2xl`}
        >
          <div className="flex flex-col items-end gap-1">
            <span className={`text-[10px] font-mono ${current.labelColor} tracking-[0.3em] opacity-60 uppercase`}>
              {current.glitch ? 'CRITICAL ERROR' : 'SYSTEM INFO'}
            </span>
            <p className="text-white font-black italic tracking-wider text-sm sm:text-lg">
              {text}
            </p>
          </div>
          
          <div className="relative">
            <motion.div
              animate={{ 
                rotate: [0, 5, -5, 0],
                scale: [1, 1.1, 1],
                color: current.glitch ? ['#ef4444', '#fff', '#ef4444'] : '#22d3ee'
              }}
              transition={{ repeat: Infinity, duration: current.glitch ? 0.2 : 3, ease: "easeInOut" }}
              className={`${current.labelColor} drop-shadow-[0_0_10px_rgba(34,211,238,0.5)] min-w-[40px] flex justify-center`}
            >
              {current.icon}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
