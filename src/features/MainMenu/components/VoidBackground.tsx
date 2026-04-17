import React from 'react';
import { motion } from 'framer-motion';

/**
 * Classic Digital Void Background.
 * Focused on smooth vertical lines, deep glows, and abstract particles.
 */
export const VoidBackground: React.FC = () => {
  return (
    <div className="absolute inset-0 overflow-hidden bg-[#020202]">
      
      {/* 1. Deep Atmospheric Glows */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] bg-cyan-900/10 blur-[150px] rounded-full animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-[600px] h-[600px] bg-blue-900/10 blur-[150px] rounded-full" />
      </div>

      {/* 2. Vertical Smooth Lines (Flying downwards) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(25)].map((_, i) => (
          <motion.div
            key={`line-${i}`}
            className="absolute w-px bg-linear-to-b from-transparent via-cyan-500/40 to-transparent"
            style={{
              left: `${Math.random() * 100}%`,
              height: `${300 + Math.random() * 500}px`,
              opacity: 0.1 + Math.random() * 0.3
            }}
            animate={{ y: ["-100vh", "150vh"] }}
            transition={{
              duration: 5 + Math.random() * 10,
              repeat: Infinity,
              ease: "linear",
              delay: -(Math.random() * 20)
            }}
          />
        ))}
      </div>

      {/* 3. Floating Digital Dust Particles */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(40)].map((_, i) => (
          <motion.div
            key={`dust-${i}`}
            initial={{ 
              x: Math.random() * 100 + "%", 
              y: Math.random() * 100 + "%", 
              opacity: 0 
            }}
            animate={{ 
              y: ["-10%", "110%"],
              opacity: [0, 0.4, 0]
            }}
            transition={{
              duration: 10 + Math.random() * 20,
              repeat: Infinity,
              ease: "linear",
              delay: Math.random() * 10
            }}
            className="absolute w-0.5 h-0.5 bg-cyan-400 rounded-full"
          />
        ))}
      </div>

      {/* 4. Subtle Horizon Flare */}
      <div className="absolute bottom-0 left-0 right-0 h-1 bg-cyan-500/20 blur-[60px]" />

      {/* 5. Scanline Overlay */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.05] bg-size-[100%_4px] bg-[linear-gradient(rgba(0,0,0,0)_50%,rgba(0,0,0,0.5)_50%)]" />
      
      {/* 6. Static Vignette */}
      <div className="absolute inset-0 pointer-events-none shadow-[inset_0_0_200px_rgba(0,0,0,1)]" />
    </div>
  );
};
