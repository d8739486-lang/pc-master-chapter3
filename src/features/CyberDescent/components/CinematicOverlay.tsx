import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface ICinematicOverlayProps {
  isBlinking: boolean;
  showLetterbox: boolean;
}

/**
 * CinematicOverlay - Handles letterboxing and blinking "eyelid" effects.
 */
export const CinematicOverlay: React.FC<ICinematicOverlayProps> = ({ 
  isBlinking, 
  showLetterbox 
}) => {
  return (
    <>
      {/* Letterboxes */}
      <AnimatePresence>
        {showLetterbox && (
          <>
            <motion.div 
              initial={{ height: 0 }}
              animate={{ height: '12vh' }}
              exit={{ height: 0 }}
              className="fixed top-0 left-0 w-full bg-black z-100"
            />
            <motion.div 
              initial={{ height: 0 }}
              animate={{ height: '12vh' }}
              exit={{ height: 0 }}
              className="fixed bottom-0 left-0 w-full bg-black z-100"
            />
          </>
        )}
      </AnimatePresence>

      {/* Blinking / Eye Closure effect */}
      <AnimatePresence>
        {isBlinking && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black z-200"
          />
        )}
      </AnimatePresence>

      {/* Vignette Overlay for immersion */}
      <div className="fixed inset-0 pointer-events-none z-80 shadow-[inset_0_0_150px_rgba(0,0,0,1)]" />
    </>
  );
};
