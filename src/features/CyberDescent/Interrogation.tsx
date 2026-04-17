import React, { useEffect, useState, useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, Float, PerspectiveCamera, Image, MeshReflectorMaterial } from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import { useGameStore } from '../../core/useGameStore';
import { soundManager } from '../../core/SoundManager';
import { CinematicOverlay } from './components/CinematicOverlay';
import { Interrogator } from './components/Interrogator';

// ═══ TYPES ═══
type CutscenePhase = 
  | 'WAKING_UP'
  | 'DIALOGUE_1' 
  | 'DIALOGUE_2' 
  | 'DIALOGUE_3' 
  | 'DIALOGUE_4' 
  | 'END';

// ═══ SUB-COMPONENTS ═══

const InterrogationRoom: React.FC<{ isBanging: boolean, isLeaving: boolean }> = ({ 
  isBanging, 
  isLeaving
}) => {
  return (
    <>
      {/* Significantly increased ambient light for base visibility */}
      <ambientLight intensity={1.2} />
      
      <spotLight 
        position={[0, 4, 0]} 
        angle={0.5} 
        penumbra={0.3} 
        intensity={isBanging ? 25 : 15} 
        color="#fff" 
        castShadow 
      />
      
      {/* Table with reflections */}
      <mesh position={[0, 0.7, -1]} receiveShadow castShadow>
        <boxGeometry args={[1.5, 0.1, 1]} />
        <MeshReflectorMaterial
          blur={[300, 100]}
          resolution={512}
          mixBlur={1}
          mixStrength={15}
          roughness={0.8}
          depthScale={1.2}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          color="#111"
          metalness={0.9}
          mirror={1}
        />
      </mesh>
      
      {/* Digital Dreams Logo */}
      <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
        <group position={[0, 2, -4]}>
          <Image 
            url="/src/textures/Sprites/DD.png" 
            transparent 
            opacity={0.8}
            scale={[2, 2]}
          />
          <Text
            fontSize={0.2}
            color="#00ffff"
            textAlign="center"
            position={[0, -0.6, 0]}
          >
            DIGITAL DREAMS
            <meshStandardMaterial emissive="#00ffff" emissiveIntensity={2} color="#00ffff" />
          </Text>
        </group>
      </Float>

      <Interrogator isBanging={isBanging} isLeaving={isLeaving} />

      {/* Moved fog further back to keep scene visible */}
      <fog attach="fog" args={["#000", 6, 18]} />
    </>
  );
};

/**
 * CameraRig - Automated cinematic camera with pre-defined motion.
 */
const CameraRig: React.FC<{ camY: number, dizziness: number, shakeIntensity: number }> = ({ camY, dizziness, shakeIntensity }) => {
  const cameraRef = useRef<THREE.PerspectiveCamera>(null);
  
  useFrame((state) => {
    if (!cameraRef.current) return;
    
    const time = state.clock.elapsedTime;
    
    // Constant light sway (Cinematic)
    const swayX = Math.sin(time * 0.4) * 0.04 * dizziness;
    const swayY = Math.cos(time * 0.6) * 0.02 * dizziness;
    const swayZ = Math.sin(time * 0.3) * 0.02 * dizziness;

    // Table hit shake
    const shakeX = (Math.random() - 0.5) * shakeIntensity;
    const shakeY = (Math.random() - 0.5) * shakeIntensity;

    cameraRef.current.position.x = swayX + shakeX;
    cameraRef.current.position.y = camY + swayY + shakeY;
    cameraRef.current.rotation.z = swayZ;
  });

  return <PerspectiveCamera ref={cameraRef} makeDefault position={[0, 1.1, 1.2]} fov={65} />;
};

// ═══ MAIN COMPONENT ═══

export const Interrogation: React.FC = () => {
  const language = useGameStore((s) => s.language);
  const setScreen = useGameStore((s) => s.setScreen);
  
  const [phase, setPhase] = useState<CutscenePhase>('WAKING_UP');
  const [isBlinking, setIsBlinking] = useState(false);
  const [isBanging, setIsBanging] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  
  // Camera anim states
  const [camY, setCamY] = useState(0.5); // Start low
  const [dizziness, setDizziness] = useState(1.5);
  const [shakeIntensity, setShakeIntensity] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const timelineAborted = useRef(false);

  // Helper for sequential timing
  const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  useEffect(() => {
    const runTimeline = async () => {
      // 0.0s - Initialization
      soundManager.startMusic('/src/textures/Sfx/cutscene/interrogation/interrogation.mp3', 0.4, true);
      
      // Wake up camera animation (0s to 3s)
      const wakeUpDuration = 3500;
      const start = Date.now();
      const animateWakeUp = () => {
        if (timelineAborted.current) return;
        const elapsed = Date.now() - start;
        const progress = Math.min(elapsed / wakeUpDuration, 1);
        setCamY(0.7 + progress * 0.4); // 0.7 to 1.1
        setDizziness(1.5 - progress * 0.5); // 1.5 to 1.0
        if (progress < 1) requestAnimationFrame(animateWakeUp);
      };
      animateWakeUp();

      await delay(5000);
      if (timelineAborted.current) return;
      setPhase('DIALOGUE_1');

      await delay(5000);
      if (timelineAborted.current) return;
      
      // 10.0s - Aggressive Dialogue + Bang
      setPhase('DIALOGUE_2');
      setIsBanging(true);
      setShakeIntensity(0.08); // STRONGER SHAKE
      soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/crash1.mp3', 0.6);
      
      await delay(500); // Bang duration
      setIsBanging(false);
      setShakeIntensity(0);
      
      await delay(2500); // 10s + 3s = 13s
      if (timelineAborted.current) return;
      setPhase('DIALOGUE_3');

      await delay(3500); // 13s + 3.5s = 16.5s
      if (timelineAborted.current) return;
      setPhase('DIALOGUE_4');
      setIsLeaving(true);

      await delay(4000); // End around 20s
      if (timelineAborted.current) return;
      setPhase('END');
      soundManager.stopMusic(1000);
      
      await delay(1000);
      setScreen('MENU'); // or 'GAME'
    };

    runTimeline();

    return () => {
      timelineAborted.current = true;
    };
  }, []);

  // Blinking loop
  useEffect(() => {
    let blinkTimer: ReturnType<typeof setTimeout>;
    const triggerBlink = () => {
      if (timelineAborted.current) return;
      setIsBlinking(true);
      setTimeout(() => setIsBlinking(false), 200);
      blinkTimer = setTimeout(triggerBlink, 4000 + Math.random() * 3000);
    };
    blinkTimer = setTimeout(triggerBlink, 2000);
    return () => clearTimeout(blinkTimer);
  }, []);

  const handlePointerLock = () => {
    if (containerRef.current) {
      containerRef.current.requestPointerLock();
    }
  };

  const dialogues = {
    DIALOGUE_1: language === 'RU' ? 'Ты хоть понимаешь, что тебя ждёт?' : 'Do you even realize what awaits you?',
    DIALOGUE_2: language === 'RU' ? 'ТЫ ВООБЩЕ МЕНЯ ПОНИМАЕШЬ, ИДИОТ?' : 'DO YOU EVEN UNDERSTAND ME, IDIOT?',
    DIALOGUE_3: language === 'RU' ? 'Ах... это бесполезно...' : 'Ah... it\'s useless...',
    DIALOGUE_4: language === 'RU' ? 'Так... что тут у нас...' : 'So... what do we have here...',
  };

  const currentText = phase.startsWith('DIALOGUE') ? dialogues[phase as keyof typeof dialogues] : null;

  if (phase === 'END') {
    return <div className="fixed inset-0 bg-black z-1000" />;
  }

  return (
    <div 
      className="relative w-full h-full bg-black overflow-hidden select-none"
    >
      
      {/* 3D SCENE */}
      <div className="absolute inset-0">
        <Canvas shadows className="w-full h-full">
            <CameraRig camY={camY} dizziness={dizziness} shakeIntensity={shakeIntensity} />
            <InterrogationRoom isBanging={isBanging} isLeaving={isLeaving} />
        </Canvas>
      </div>

      {/* SUBTITLES */}
      <AnimatePresence>
        {currentText && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute bottom-24 left-0 w-full text-center z-50 pointer-events-none"
          >
            <p className="text-white text-xl font-mono px-10 max-w-2xl mx-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.8)]">
              {currentText}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <CinematicOverlay 
        isBlinking={isBlinking} 
        showLetterbox={true} 
      />
      
    </div>
  );
};
