import React, { useRef, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Sky } from '@react-three/drei';
import * as THREE from 'three';

// ═══════════════════════════════════════════════
// HIGHSPEED RUSTY TRAIN
// ═══════════════════════════════════════════════

/** Heavy armored train with rusty colors */
const RustyTrain: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);
  const time = useRef(0);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    time.current += delta;
    
    // Train vibrates slightly up/down due to high speed
    groupRef.current.position.y = Math.sin(time.current * 40) * 0.03;
  });

  const rustColor = '#8b2500';
  const darkRustColor = '#5c1600';
  const detailColor = '#1a0a00';

  return (
    <group ref={groupRef} position={[0, 0.8, 0]}>
      {/* Main Body - Locomotive */}
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[8, 2.2, 2.8]} />
        <meshStandardMaterial color={rustColor} metalness={0.6} roughness={0.8} />
      </mesh>

      {/* Armored Plating - Top */}
      <mesh position={[0, 1.8, 0]}>
        <boxGeometry args={[7, 0.3, 2.6]} />
        <meshStandardMaterial color={darkRustColor} metalness={0.7} roughness={0.7} />
      </mesh>

      {/* Front Plow / Battering Ram */}
      <mesh position={[4.5, 0.3, 0]} rotation={[0, 0, -0.15]}>
        <boxGeometry args={[1.5, 2, 3]} />
        <meshStandardMaterial color="#4a0f00" metalness={0.8} roughness={0.6} />
      </mesh>

      {/* Cabin */}
      <mesh position={[-1, 2.2, 0]}>
        <boxGeometry args={[2.5, 1.2, 2.2]} />
        <meshStandardMaterial color={detailColor} metalness={0.6} roughness={0.9} />
      </mesh>

      {/* Cabin Windows (glowing brightly now due to speed/heat) */}
      <mesh position={[-1, 2.4, 1.11]}>
        <boxGeometry args={[1.8, 0.5, 0.05]} />
        <meshBasicMaterial color="#ffbb00" toneMapped={false} />
      </mesh>
      <mesh position={[-1, 2.4, -1.11]}>
        <boxGeometry args={[1.8, 0.5, 0.05]} />
        <meshBasicMaterial color="#ffbb00" toneMapped={false} />
      </mesh>

      {/* Wheels (4 sets) */}
      {[-3, -1, 1, 3].map((x, i) => (
        <group key={i}>
          <mesh position={[x, -0.3, 1.5]} rotation={[time.current * 20, 0, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.2, 12]} />
            <meshStandardMaterial color="#222" metalness={0.8} roughness={0.5} />
          </mesh>
          <mesh position={[x, -0.3, -1.5]} rotation={[time.current * 20, 0, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.2, 12]} />
            <meshStandardMaterial color="#222" metalness={0.8} roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Cargo Cars (2 behind locomotive) */}
      {[-9, -16].map((x, i) => (
        <group key={`car-${i}`}>
          <mesh position={[x, 0.5, 0]}>
            <boxGeometry args={[6, 1.8, 2.6]} />
            <meshStandardMaterial color={rustColor} metalness={0.5} roughness={0.8} />
          </mesh>
          <mesh position={[x, 1.5, 0]}>
            <boxGeometry args={[5.5, 0.2, 2.4]} />
            <meshStandardMaterial color={darkRustColor} metalness={0.6} roughness={0.7} />
          </mesh>
          {/* Wheels */}
          {[-2, 0, 2].map((wx, wi) => (
            <group key={`cw-${wi}`}>
              <mesh position={[x + wx, -0.3, 1.5]} rotation={[time.current * 20, 0, 0]}>
                <cylinderGeometry args={[0.45, 0.45, 0.15, 10]} />
                <meshStandardMaterial color="#222" metalness={0.8} roughness={0.5} />
              </mesh>
              <mesh position={[x + wx, -0.3, -1.5]} rotation={[time.current * 20, 0, 0]}>
                <cylinderGeometry args={[0.45, 0.45, 0.15, 10]} />
                <meshStandardMaterial color="#222" metalness={0.8} roughness={0.5} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
};

// ═══════════════════════════════════════════════
// MOTION BLURRED SCENERY
// ═══════════════════════════════════════════════

/** Ground moving extremely fast backward */
const SpeedGround: React.FC = () => {
  const meshRef = useRef<THREE.Mesh>(null);
  
  useFrame((_, delta) => {
    if (!meshRef.current) return;
    // Move ground pattern backward rapidly
    meshRef.current.position.x -= 200 * delta;
    if (meshRef.current.position.x <= -100) {
      meshRef.current.position.x = 0;
    }
  });

  return (
    <group>
      {/* Striped high-speed track */}
      <mesh ref={meshRef} position={[0, -0.1, 0]}>
        <boxGeometry args={[800, 0.1, 6]} />
        <meshStandardMaterial color="#222" roughness={0.9} />
      </mesh>
      
      {/* Fast moving sleepers/stripes to convey speed */}
      <mesh position={[0, 0, 0]}>
         {/* Very cheap hack: a textured plane or simple colored lines could be here, but we will use the position wrapping of sleep lines */}
      </mesh>
    </group>
  );
};

const SpeedPillars: React.FC = () => {
   const groupRef = useRef<THREE.Group>(null);
   useFrame((_, delta) => {
     if (!groupRef.current) return;
     groupRef.current.children.forEach(child => {
        child.position.x -= 150 * delta;
        if (child.position.x < -60) {
            child.position.x += 160;
        }
     });
   });
   
   return (
       <group ref={groupRef}>
           {Array.from({ length: 8 }, (_, i) => (
                <mesh key={i} position={[-40 + i * 20, 3, 5]}>
                    <boxGeometry args={[0.5, 6, 0.5]} />
                    <meshStandardMaterial color="#333" />
                </mesh>
           ))}
           {Array.from({ length: 8 }, (_, i) => (
                <mesh key={`b-${i}`} position={[-40 + i * 20, 3, -5]}>
                    <boxGeometry args={[0.5, 6, 0.5]} />
                    <meshStandardMaterial color="#333" />
                </mesh>
           ))}
       </group>
   )
}

// ═══════════════════════════════════════════════
// CINEMATIC MULTI-CAMERA CONTROLLER
// ═══════════════════════════════════════════════

const MultiCameraController: React.FC = () => {
  const { camera } = useThree();
  const time = useRef(0);
  const currentCut = useRef(-1);

  useFrame((_, delta) => {
    time.current += delta;
    
    // Calculate which cut we are in (approx 1.5 seconds per cut)
    const cutIndex = Math.floor(time.current / 1.5) % 4;

    // Apply intense camera shake depending on distance
    const baseShake = 0.05 + Math.sin(time.current * 50) * 0.02;

    if (cutIndex !== currentCut.current) {
      currentCut.current = cutIndex;
      // Reset or snap camera position on cut
      switch (cutIndex) {
        case 0:
          // Front wide low angle - oncoming train
          camera.position.set(15, 0.5, 4);
          camera.lookAt(0, 1, 0);
          break;
        case 1:
          // Overhead tracking - drone style
          camera.position.set(-5, 8, -6);
          camera.lookAt(-5, 0, 0);
          break;
        case 2:
          // Close up on sparks/wheels
          camera.position.set(-2, 0, 3.5);
          camera.lookAt(-2, 0, 0);
          break;
        case 3:
          // Side profile pan
          camera.position.set(0, 3, -12);
          camera.lookAt(0, 2, 0);
          break;
      }
    }

    // Dynamic movement inside the cut
    const sx = (Math.random() - 0.5) * baseShake;
    const sy = (Math.random() - 0.5) * baseShake;
    
    switch (cutIndex) {
        case 0:
            // Camera tracks slightly backwards as train approaches
            camera.position.z += delta * 0.5;
            camera.position.x += sx;
            camera.position.y += sy;
            camera.lookAt(0, 1, 0);
            break;
        case 1:
            // Top down pan
            camera.position.x += delta * 2;
            camera.position.x += sx;
            camera.lookAt(camera.position.x, 0, 0);
            break;
        case 2:
            // Shaky close up
            camera.position.x += sx * 2;
            camera.position.y += sy * 2;
            break;
        case 3:
            // Smooth side profile pushing in
            camera.position.z += delta * 3;
            camera.lookAt(0, 2, 0);
            break;
    }
  });

  return null;
};

// ═══════════════════════════════════════════════
// MAIN EXPORT
// ═══════════════════════════════════════════════

export const TransitScene: React.FC = () => {
  return (
    <Canvas
      camera={{ fov: 60, near: 0.1, far: 500 }}
      gl={{ antialias: false, powerPreference: 'low-power' }}
      dpr={[1, 1.5]}
    >
      {/* Brilliant Daytime Skybox */}
      <Sky sunPosition={[100, 20, 100]} turbidity={0.5} rayleigh={1.5} mieCoefficient={0.005} mieDirectionalG={0.8} />

      {/* Intense Lighting */}
      <ambientLight intensity={1.5} color="#fff" />
      <directionalLight position={[100, 50, 50]} intensity={4} color="#ffd4aa" castShadow={false} />

      {/* Speeding Environment */}
      <SpeedGround />
      <SpeedPillars />
      
      {/* The Train */}
      <RustyTrain />

      {/* Dynamic Cinematic Cameras */}
      <MultiCameraController />
    </Canvas>
  );
};
