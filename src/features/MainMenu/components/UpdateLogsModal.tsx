import React from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X, History, Terminal, Bug, Cpu, Music } from 'lucide-react';
import { useModalStore, MODAL_TYPES } from '@/core/useModalStore';
import { useGameStore } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';

/**
 * UpdateLogsModal - Shows the historical development of the project.
 */
export const UpdateLogsModal: React.FC = () => {
  const stack = useModalStore((state) => state.stack);
  const closeModal = useModalStore((state) => state.closeModal);
  const language = useGameStore((state) => state.language);
  
  const isOpen = stack.some(m => m.id === MODAL_TYPES.UPDATE_LOGS);
  if (!isOpen) return null;

  const logs = [
    {
      version: "1.5",
      date: "2026-04-17",
      title: language === 'RU' ? "Побег в Backrooms" : "The Backrooms Descent",
      changes: [
        language === 'RU' ? "Масштабный поворот сюжета: побег из тюрьмы ведет в бесконечные Backrooms" : "Major plot twist: escaping the prison leads to the infinite Backrooms",
        language === 'RU' ? "Новая локация: Процедурно генерируемые уровни 10x10" : "New Location: Procedurally generated 10x10 levels",
        language === 'RU' ? "Механика падения: резкий переход сквозь текстуры с новыми эффектами" : "Falling Mechanic: sharp transition through textures with new effects",
        language === 'RU' ? "Полная звуковая библиотека: крики, удары, эмбиент и звуки пульта" : "Full Audio Suite: screams, hits, ambient, and remote sounds",
        language === 'RU' ? "Секретный финал: найдите пульт управления для сцены разрушения (шанс 25%)" : "Secret Ending: find the reality remote for the destruction scene (25% chance)",
        language === 'RU' ? "Глобальный ребаланс света: устранение пересветов и настройка Bloom" : "Global Lighting Rebalance: fixed over-exposure and tuned Bloom",
      ],
      icon: <Terminal className="w-4 h-4 text-yellow-400" />
    },
    {
      version: "1.4",
      date: "2026-04-17",
      title: language === 'RU' ? "Кинематографичное обновление" : "Cinematic Update",
      changes: [
        language === 'RU' ? "Добавлена сцена допроса с Digital Dreams лого" : "Added Interrogation scene with Digital Dreams logo",
        language === 'RU' ? "Обновлена сцена лифта: тряска камеры, затухания" : "Updated Elevator scene: camera shake, fades",
        language === 'RU' ? "Новые плавные переходы между экранами" : "New smooth screen transitions",
        language === 'RU' ? "Удалены глитч-эффекты текста по запросу" : "Removed text glitch effects by request",
        language === 'RU' ? "Старые мини-игры (Drone chase, Metro и др.) полностью удалены для оптимизации" : "Old mini-games (Drone chase, Metro, etc.) completely removed for optimization",
      ],
      icon: <Cpu className="w-4 h-4 text-cyan-400" />
    },
    {
      version: "1.3",
      date: "2026-04-16",
      title: language === 'RU' ? "Глава 3: Аркадные режимы" : "Chapter 3: Arcade Modes",
      changes: [
        language === 'RU' ? "Режим погони на дронах (3 полосы, стрельба)" : "Drone chase mode (3 lanes, shooting)",
        language === 'RU' ? "Мини-игра в метро: аркадный заезд" : "Metro mini-game: arcade race",
        language === 'RU' ? "Редизайн главного меню (High-Contrast UI)" : "Main Menu redesign (High-Contrast UI)",
      ],
      icon: <Terminal className="w-4 h-4 text-red-500" />
    },
    {
      version: "1.2",
      date: "2026-04-09",
      title: language === 'RU' ? "Стабильность и Звук" : "Stability & Audio",
      changes: [
        language === 'RU' ? "Исправлен баг черного экрана при рестарте" : "Fixed black screen bug on restart",
        language === 'RU' ? "Новая система SoundManager (бесшовные петли)" : "New SoundManager (seamless loops)",
        language === 'RU' ? "Оптимизация текстур и загрузки ассетов" : "Texture and asset loading optimization",
      ],
      icon: <Bug className="w-4 h-4 text-green-500" />
    },
    {
      version: "1.1",
      date: "2026-04-07",
      title: language === 'RU' ? "Расширение контента" : "Content Expansion",
      changes: [
        language === 'RU' ? "Добавлены уровни Главы 1 и 2" : "Added Chapter 1 & 2 levels",
        language === 'RU' ? "Система выбора языка" : "Language selection system",
        language === 'RU' ? "Интеграция Supabase для логов ошибок" : "Supabase integration for error logs",
      ],
      icon: <Music className="w-4 h-4 text-purple-400" />
    },
    {
      version: "1.0",
      date: "2026-04-01",
      title: language === 'RU' ? "Прототип" : "Initial Prototype",
      changes: [
        language === 'RU' ? "Базовая архитектура движка" : "Base engine architecture",
        language === 'RU' ? "Терминальная система команд" : "Terminal command system",
        language === 'RU' ? "Начальные спрайты и UI-фреймворк" : "Initial sprites and UI framework",
      ],
      icon: <History className="w-4 h-4 text-yellow-500" />
    }
  ];

  return createPortal(
    <div className="fixed inset-0 z-2000 flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => closeModal(MODAL_TYPES.UPDATE_LOGS)}
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
      />

      <motion.div
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.9, opacity: 0, y: 20 }}
        className="relative w-full max-w-2xl bg-[#0a0a0a] border border-white/10 rounded-2xl overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-white/2">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-cyan-500/10 rounded-lg">
              <History className="w-5 h-5 text-cyan-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white tracking-tight leading-tight">
                {language === 'RU' ? 'ЖУРНАЛ ОБНОВЛЕНИЙ' : 'UPDATE LOGS'}
              </h2>
              <p className="text-xs text-stone-500 font-mono mt-1">
                SYSTEM_VERSION: 1.5.0_STABLE
              </p>
            </div>
          </div>
          <button 
            onClick={() => {
              soundManager.playSfx('/src/textures/Sfx/main/click.mp3', 0.5);
              closeModal(MODAL_TYPES.UPDATE_LOGS);
            }}
            className="p-2 hover:bg-white/5 rounded-full transition-colors group"
          >
            <X className="w-5 h-5 text-stone-400 group-hover:text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 max-h-[60vh] overflow-y-auto scrollbar-hide space-y-8">
          {logs.map((log, i) => (
            <motion.div 
              key={log.version}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.1 }}
              className="relative pl-8 border-l border-white/10"
            >
              <div className="absolute -left-3 top-0 p-1 bg-[#0a0a0a] border border-white/10 rounded-full">
                {log.icon}
              </div>
              
              <div className="flex items-baseline justify-between mb-2">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <span className="text-cyan-400 font-mono text-sm">v{log.version}</span>
                  {log.title}
                </h3>
                <span className="text-[10px] font-mono text-stone-600 uppercase tracking-widest">{log.date}</span>
              </div>

              <ul className="space-y-1.5">
                {log.changes.map((change, j) => (
                  <li key={j} className="text-sm text-stone-400 flex items-start gap-2">
                    <span className="mt-1.5 w-1 h-px bg-cyan-500/50 shrink-0" />
                    {change}
                  </li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/5 bg-white/1 flex justify-end">
          <button
            onClick={() => closeModal(MODAL_TYPES.UPDATE_LOGS)}
            className="px-6 py-2 bg-white text-black text-sm font-bold rounded-lg hover:bg-cyan-400 transition-colors uppercase tracking-widest"
          >
            {language === 'RU' ? 'ПОНЯТНО' : 'GOT IT'}
          </button>
        </div>
      </motion.div>
    </div>,
    document.body
  );
};
