import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';

// ═══════════════════════════════════════════════
// TYPES & PROPS
// ═══════════════════════════════════════════════

type Phase = 'CUT_1' | 'CUT_2' | 'BLACK_TEXT' | 'CUT_3' | 'BAM' | 'DONE';

interface IDirectorProps {
  phase: Phase;
}

// ═══════════════════════════════════════════════
// BASIC TRAIN MODEL (Reused / Adapted)
// ═══════════════════════════════════════════════

const TrainModel: React.FC<{ speedMultiplier: number }> = ({ speedMultiplier }) => {
  const time = useRef(0);
  
  useFrame((_, delta) => {
    time.current += delta;
  });

  const metalColor = '#1a1a2e';
  const detailColor = '#0a0a0a';

  return (
    <group position={[0, 0.8, 0]}>
      {/* Locomotive */}
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[8, 2.2, 2.8]} />
        <meshStandardMaterial color={metalColor} roughness={0.6} />
      </mesh>
      
      {/* Front Battering Ram */}
      <mesh position={[4.5, 0.3, 0]} rotation={[0, 0, -0.15]}>
        <boxGeometry args={[1.5, 2, 3]} />
        <meshStandardMaterial color="#2a0a0a" roughness={0.4} />
      </mesh>
      
      {/* Cabin */}
      <mesh position={[-1, 2.2, 0]}>
        <boxGeometry args={[2.5, 1.2, 2.2]} />
        <meshStandardMaterial color={detailColor} roughness={0.7} />
      </mesh>
      
      {/* Glowing Windows */}
      <mesh position={[-1, 2.4, 1.11]}>
         <boxGeometry args={[1.8, 0.5, 0.05]} />
         <meshBasicMaterial color="#ff3300" />
      </mesh>
      <mesh position={[-1, 2.4, -1.11]}>
         <boxGeometry args={[1.8, 0.5, 0.05]} />
         <meshBasicMaterial color="#ff3300" />
      </mesh>
      
      {/* Headlights */}
      <pointLight position={[5.5, 1, 0]} intensity={8} color="#fff" distance={20} />
      <mesh position={[5.25, 1, 0]}>
         <sphereGeometry args={[0.3]} />
         <meshBasicMaterial color="#fff" />
      </mesh>
    </group>
  );
};

// ═══════════════════════════════════════════════
// SCENERY
// ═══════════════════════════════════════════════

const Scenery: React.FC<{ speed: number }> = ({ speed }) => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((_, delta) => {
    if (!meshRef.current) return;
    meshRef.current.position.x -= speed * delta;
    if (meshRef.current.position.x <= -100) {
      meshRef.current.position.x = 0;
    }
  });

  return (
    <group>
      {/* Ground */}
      <mesh rotation={[-Math.PI/2, 0, 0]} position={[0, -0.5, 0]}>
        <planeGeometry args={[500, 50]} />
        <meshStandardMaterial color="#050505" />
      </mesh>
      
      {/* Moving Track/Stripes for speed illusion */}
      <mesh ref={meshRef} position={[0, -0.4, 0]}>
        <boxGeometry args={[400, 0.1, 4]} />
        <meshStandardMaterial color="#111" />
      </mesh>

      {/* Dynamic light passing by */}
      <pointLight position={[10, 5, 5]} intensity={2} color="#00ffcc" distance={30} />
    </group>
  );
};

// ═══════════════════════════════════════════════
// 3D LETTERBOXES & BAM EFFECT
// ═══════════════════════════════════════════════

/**
 * Camera attached rigid body overlay.
 * Uses planes parented to the camera to ensure they render as screen-space letterboxes,
 * while allowing other rigid 3D objects (like the train) to pierce through them if they get close enough.
 */
const CinematicOverlay: React.FC<{ active: boolean, language: string }> = ({ active, language }) => {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const textRef = useRef<THREE.Group>(null);

  // Bind the group to the camera directly
  useEffect(() => {
    if (groupRef.current) {
      camera.add(groupRef.current);
    }
    return () => {
      if (groupRef.current) camera.remove(groupRef.current);
    };
  }, [camera]);

  useFrame((state, delta) => {
     if (textRef.current && active) {
         // Subtle text pulse
         const scale = 1 + Math.sin(state.clock.elapsedTime * 6) * 0.05;
         textRef.current.scale.set(scale, scale, scale);
     }
  });

  // Calculate sizes for a plane exactly 1 unit in front of the camera
  // For FoV 60, height at z=-1 is 2 * Math.tan(30 degrees) = 1.154
  const camZ = -2; 
  const cam = camera as THREE.PerspectiveCamera;
  const h = 2 * Math.abs(camZ) * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
  const w = h * cam.aspect;

  return (
    <group ref={groupRef} position={[0, 0, camZ]}>
      {active && (
        <>
          {/* Top Letterbox */}
          <mesh position={[0, h / 2 - h * 0.1, 0]}>
            <planeGeometry args={[w, h * 0.2]} />
            <meshBasicMaterial color="black" depthTest={true} depthWrite={true} />
          </mesh>

          {/* Bottom Letterbox */}
          <mesh position={[0, -h / 2 + h * 0.1, 0]}>
            <planeGeometry args={[w, h * 0.2]} />
            <meshBasicMaterial color="black" depthTest={true} depthWrite={true} />
          </mesh>

          {/* Glowing Chapter Text suspended in the middle */}
          <group ref={textRef} position={[0, 0, 0.1]}>
             <Text 
                fontSize={0.25} 
                color="#ff2200" 
                font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYMZhrib2Bg-4.ttf"
                anchorX="center" 
                anchorY="middle"
                outlineWidth={0.01}
                outlineColor="#ff0000"
             >
                {language === 'RU' ? '3 ГЛАВА' : 'CHAPTER 3'}
             </Text>
          </group>
        </>
      )}
    </group>
  );
};

// ═══════════════════════════════════════════════
// CORE ORCHESTRATION & CAMERA RIG
// ═══════════════════════════════════════════════

const ActionRig: React.FC<{ phase: Phase, language: string }> = ({ phase, language }) => {
  const { camera } = useThree();
  const trainRef = useRef<THREE.Group>(null);
  const time = useRef(0);
  const lastPhase = useRef<Phase | null>(null);
  const bamInitialized = useRef(false);
  
  // Billboard smash effect
  const billboardRef = useRef<THREE.Mesh>(null);
  const smashed = useRef(false);
  const hitSoundPlayed = useRef(false);

  useFrame((_, delta) => {
    time.current += delta;
    
    if (!trainRef.current) return;

    // Detect phase change for initialization
    if (phase !== lastPhase.current) {
        if (phase === 'BAM') {
            trainRef.current.position.x = -15; // Start far back
            smashed.current = false;
            hitSoundPlayed.current = false;
            bamInitialized.current = false;
        }
        lastPhase.current = phase;
    }

    if (phase === 'CUT_1') {
      // Fast zoom. Train is zooming in
      camera.position.set(20, 2, 8);
      camera.lookAt(0, 1, 0);
      trainRef.current.position.set(0, 0, 0);
      
    } else if (phase === 'CUT_2') {
      // Extremely close to the front side
      camera.position.set(6, 1.5, 2);
      camera.lookAt(8, 0, 0);
      trainRef.current.position.set(0, 0, 0);
      
    } else if (phase === 'BLACK_TEXT') {
      // Handled by HTML overlay
      
    } else if (phase === 'CUT_3') {
      // Moving back and forth, jumping angles rapidly
      const cut = Math.floor(time.current * 2) % 3;
      if (cut === 0) {
        camera.position.set(8, 0.5, 6);
        camera.lookAt(0, 2, 0);
      } else if (cut === 1) {
        camera.position.set(-6, 3, 5);
        camera.lookAt(4, 0, 0);
      } else {
        camera.position.set(2, 6, -8);
        camera.lookAt(2, 0, 0);
      }
      
      // Train is shaking
      trainRef.current.position.y = Math.sin(time.current * 40) * 0.05;

    } else if (phase === 'BAM') {
      // Set camera position ONLY on first BAM frame (not every frame!)
      if (!bamInitialized.current) {
        bamInitialized.current = true;
        camera.position.set(12, 1, 0);
        camera.lookAt(0, 1, 0);
      }
      
      // Train rushes towards the camera along X axis
      trainRef.current.position.x += 45 * delta;

      if (trainRef.current.position.x > 8 && !smashed.current) {
          smashed.current = true;
      }
      
      // Massive screen shake and fly-away effect during the breakthrough
      if (smashed.current) {
          // Play hit sound exactly once
          if (!hitSoundPlayed.current) {
              hitSoundPlayed.current = true;
              soundManager.playSfx('/src/textures/Sfx/cutscene/train_hit.mp3', 1.0);
          }

          const flyProgress = (trainRef.current.position.x - 8); 
          if (flyProgress > 0) {
            // "Fly away" hard: accelerating velocity and chaotic tumble rotation
            const intensity = Math.min(1, flyProgress * 0.3);
            camera.position.x += 100 * delta * intensity;
            camera.position.y += 40 * delta * intensity;
            camera.position.z += (Math.random() - 0.5) * 15 * delta;
            
            camera.rotation.z += 20 * delta;
            camera.rotation.x += 10 * delta;
            camera.rotation.y += 5 * delta;
          } else {
            // Initial impact screen shake (before fly-away)
            camera.position.x += (Math.random() - 0.5) * 1.2 * delta * 60;
            camera.position.y += (Math.random() - 0.5) * 1.2 * delta * 60;
            camera.position.z += (Math.random() - 0.5) * 1.2 * delta * 60;
          }
      }
      
      // Billboard breaks
      if (billboardRef.current) {
          const mat = billboardRef.current.material as THREE.MeshStandardMaterial;
          if (smashed.current) {
             billboardRef.current.position.x += 5 * delta;
             billboardRef.current.position.y -= 10 * delta;
             billboardRef.current.rotation.z += 5 * delta;
             mat.opacity -= 1.5 * delta;
          } else {
             billboardRef.current.position.set(10.5, 2, 0);
             billboardRef.current.rotation.set(0, Math.PI/2, 0);
             mat.opacity = 1;
          }
      }
    }
  });

  return (
    <group>
      <group ref={trainRef}>
         <TrainModel speedMultiplier={1} />
      </group>
      
      {/* Breakable Billboard */}
      <mesh ref={billboardRef} visible={phase === 'BAM'} material-transparent={true}>
         <boxGeometry args={[0.2, 5, 8]} />
         <meshStandardMaterial color="#00ffaa" emissive="#004422" />
      </mesh>
      
      <Scenery speed={phase === 'BAM' ? 0 : 200} />
      
      {/* 3D Letterboxes (Only activate during BAM) */}
      <CinematicOverlay active={phase === 'BAM'} language={language} />
    </group>
  );
};

// ═══════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════

export const DirectorScene: React.FC<{ phase: Phase }> = ({ phase }) => {
  const { language } = useGameStore();

  return (
    <Canvas
      camera={{ fov: 60, near: 0.1, far: 500 }}
      gl={{ antialias: false, powerPreference: 'low-power' }}
      dpr={[1, 1.5]}
    >
      <ambientLight intensity={0.5} color="#fff" />
      <directionalLight position={[10, 20, 10]} intensity={2} color="#abcdef" />
      
      {/* Fog to hide boundaries */}
      <fog attach="fog" args={['#000', 10, 60]} />

      <ActionRig phase={phase} language={language} />
    </Canvas>
  );
};
