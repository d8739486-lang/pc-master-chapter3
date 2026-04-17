import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Trash2, Play, X, Database } from 'lucide-react';
import { useModalStore, MODAL_TYPES } from '@/core/useModalStore';
import { useGameStore, ISave } from '@/core/useGameStore';
import { cn } from '@/core/cn';

/**
 * Load Game Modal.
 * Lists all available saves with ability to load or delete.
 */
export const LoadModal: React.FC = () => {
  const { stack, closeModal } = useModalStore();
  const { saves, deleteSave, setScreen, language } = useGameStore();

  const modal = stack.find(m => m.id === MODAL_TYPES.LOAD_GAME);
  if (!modal) return null;

  const t = {
    title: language === 'RU' ? 'ЗАГРУЗИТЬ СОХРАНЕНИЕ' : 'LOAD SAVE',
    empty: language === 'RU' ? 'Пусто...' : 'Empty...',
    load: language === 'RU' ? 'ЗАГРУЗИТЬ' : 'LOAD',
    delete: language === 'RU' ? 'УДАЛИТЬ' : 'DELETE',
  };

  const handleLoad = (save: ISave) => {
    console.log(`Loading stage: ${save.stageName}`);
    setScreen('GAME');
    closeModal(MODAL_TYPES.LOAD_GAME);
  };

  return createPortal(
    <AnimatePresence>
      <div className="fixed inset-0 z-2000 flex items-center justify-center p-4 sm:p-6">
        {/* Backdrop */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => closeModal(MODAL_TYPES.LOAD_GAME)}
          className="absolute inset-0 bg-black/80 backdrop-blur-sm"
        />

        {/* Modal Window */}
        <motion.div 
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 10 }}
          className="relative w-full max-w-2xl bg-stone-900 border border-stone-800 shadow-2xl flex flex-col max-h-[80vh] overflow-hidden"
        >
          {/* Header */}
          <div className="p-6 border-b border-stone-800 flex items-center justify-between bg-stone-950/50">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-stone-800 text-stone-300">
                <Database size={20} />
              </div>
              <div>
                <h2 className="text-xl font-black text-stone-100 uppercase tracking-tighter">
                  {t.title}
                </h2>
                <p className="text-[10px] text-stone-500 font-mono uppercase tracking-widest">
                  Local Storage Subsystem
                </p>
              </div>
            </div>
            <button 
              onClick={() => closeModal(MODAL_TYPES.LOAD_GAME)}
              className="p-2 text-stone-500 hover:text-white transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
            {saves.length === 0 ? (
              <div className="h-40 flex flex-col items-center justify-center gap-2 border border-dashed border-stone-800 opacity-40">
                <span className="text-xs uppercase tracking-[0.3em] text-stone-500">
                  {t.empty}
                </span>
              </div>
            ) : (
              saves.map((save) => (
                <div 
                  key={save.id}
                  className="group relative bg-stone-800/50 border border-stone-700/50 p-4 flex items-center justify-between hover:border-stone-500 transition-all"
                >
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-stone-200 font-bold truncate tracking-wide">
                      {save.stageLabel[language]}
                    </span>
                    <span className="text-stone-500 text-[10px] uppercase font-mono mt-1">
                      {new Intl.DateTimeFormat(language === 'RU' ? 'ru-RU' : 'en-US', {
                        dateStyle: 'medium',
                        timeStyle: 'short'
                      }).format(save.timestamp)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 ml-4 shrink-0">
                    <button 
                      onClick={() => handleLoad(save)}
                      className="p-2 bg-stone-700 text-stone-300 hover:bg-stone-100 hover:text-stone-900 transition-all flex items-center gap-2 text-xs font-bold px-4"
                    >
                      <Play size={14} />
                      <span className="hidden sm:inline">{t.load}</span>
                    </button>
                    <button 
                      onClick={() => deleteSave(save.id)}
                      className="p-2 text-stone-600 hover:text-red-500 transition-colors"
                      title={t.delete}
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  {/* Shimmer effect on hover */}
                  <div className="absolute inset-0 pointer-events-none bg-linear-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:animate-shimmer" />
                </div>
              ))
            )}
          </div>

          {/* Footer Decoration */}
          <div className="h-1 bg-stone-800 w-full overflow-hidden">
            <motion.div 
              animate={{ x: ["-100%", "100%"] }}
              transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
              className="w-1/3 h-full bg-stone-400 opacity-20"
            />
          </div>
        </motion.div>
      </div>
    </AnimatePresence>,
    document.body
  );
};
