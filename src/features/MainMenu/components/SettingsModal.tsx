import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Volume2, Music } from 'lucide-react';
import { useModalStore, MODAL_TYPES } from '@/core/useModalStore';
import { useGameStore } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';

/**
 * Settings Modal.
 * Controls audio volumes and other global preferences.
 */
export const SettingsModal: React.FC = () => {
  const { stack, closeModal } = useModalStore();
  const { settings, setVolume, language } = useGameStore();

  const modal = stack.find(m => m.id === MODAL_TYPES.OPTIONS);
  if (!modal) return null;

  const t = {
    title: language === 'RU' ? 'НАСТРОЙКИ СИСТЕМЫ' : 'SYSTEM SETTINGS',
    music: language === 'RU' ? 'МУЗЫКА' : 'MUSIC',
    sfx: language === 'RU' ? 'ЭФФЕКТЫ' : 'SFX',
    reset: language === 'RU' ? 'СБРОС' : 'RESET',
  };

  const handleVolumeChange = (type: 'music' | 'sfx', val: number) => {
    setVolume(type, val);
    soundManager.updateVolumes(
      type === 'music' ? val : settings.musicVolume,
      type === 'sfx' ? val : settings.sfxVolume
    );
  };

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-2000 flex items-center justify-center p-6">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => closeModal(MODAL_TYPES.OPTIONS)}
          className="absolute inset-0 bg-stone-950/90 backdrop-blur-md pointer-events-auto"
        />

        {/* Modal Window */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="relative w-full max-w-lg bg-stone-900 border border-stone-800 shadow-2xl overflow-hidden flex flex-col pointer-events-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-stone-800/50">
            <div className="flex flex-col">
              <span className="text-[10px] text-stone-600 uppercase tracking-widest leading-none mb-1">Config_Panel</span>
              <h2 className="text-xl font-black tracking-tighter text-stone-200 uppercase">
                {t.title}
              </h2>
            </div>
            <button 
              onClick={() => closeModal(MODAL_TYPES.OPTIONS)}
              className="p-2 text-stone-500 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="p-8 space-y-10">
            {/* Music Slider */}
            <div className="flex flex-col gap-6">
              <div className="flex justify-between items-end">
                <div className="flex items-center gap-3 text-stone-100">
                  <Music size={18} />
                  <span className="text-sm font-black uppercase tracking-[0.2em]">{t.music}</span>
                </div>
                <span className="text-sm font-mono text-stone-100 bg-stone-800 px-2 py-1 rounded-sm border border-stone-700 font-black">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
              <div className="relative flex items-center h-6">
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.01" 
                  value={settings.musicVolume}
                  onChange={(e) => handleVolumeChange('music', parseFloat(e.target.value))}
                  className="w-full h-2 bg-stone-800 rounded-full appearance-none cursor-pointer border border-stone-700
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
                    [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(255,255,255,0.5)]
                    [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-white 
                    [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-none"
                />
              </div>
            </div>

            {/* SFX Slider */}
            <div className="flex flex-col gap-6">
              <div className="flex justify-between items-end">
                <div className="flex items-center gap-3 text-stone-100">
                  <Volume2 size={18} />
                  <span className="text-sm font-black uppercase tracking-[0.2em]">{t.sfx}</span>
                </div>
                <span className="text-sm font-mono text-stone-100 bg-stone-800 px-2 py-1 rounded-sm border border-stone-700 font-black">
                  {Math.round(settings.sfxVolume * 100)}%
                </span>
              </div>
              <div className="relative flex items-center h-6">
                <input 
                  type="range" 
                  min="0" 
                  max="1" 
                  step="0.01" 
                  value={settings.sfxVolume}
                  onChange={(e) => handleVolumeChange('sfx', parseFloat(e.target.value))}
                  className="w-full h-2 bg-stone-800 rounded-full appearance-none cursor-pointer border border-stone-700
                    [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 
                    [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:shadow-[0_0_10px_rgba(255,255,255,0.5)]
                    [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:bg-white 
                    [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-none"
                />
              </div>
            </div>
          </div>

          {/* Footer Decoration */}
          <div className="p-6 bg-stone-950/50 flex justify-end">
            <div className="text-[10px] text-stone-700 font-mono tracking-tighter">
              BUILD: 0.1.3_STABLE // SYSTEM_VOLUME: CRITICAL
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
};
