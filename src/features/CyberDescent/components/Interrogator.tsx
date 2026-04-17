import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface IInterrogatorProps {
  isBanging: boolean;
  isLeaving: boolean;
  position?: [number, number, number];
}

/**
 * Interrogator - A primitive-based character for the scene.
 */
export const Interrogator: React.FC<IInterrogatorProps> = ({ 
  isBanging, 
  isLeaving, 
  position = [0, 0, -1.5] 
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const armRef = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (!groupRef.current) return;

    // Movement when leaving
    if (isLeaving) {
      groupRef.current.position.z -= 0.05;
      groupRef.current.rotation.y = Math.PI; // Face the other way
    }

    // Arm banging animation
    if (isBanging && armRef.current) {
      armRef.current.rotation.x = -Math.PI / 4 + Math.sin(state.clock.elapsedTime * 20) * 0.5;
    } else if (armRef.current) {
      armRef.current.rotation.x = -Math.PI / 4;
    }

    // Subtle breathing/sway
    if (!isLeaving) {
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 0.02;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Head */}
      <mesh position={[0, 1.7, 0]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#333" roughness={0.5} />
      </mesh>
      
      {/* Torso */}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.6, 0.8, 0.3]} />
        <meshStandardMaterial color="#111" />
      </mesh>

      {/* Arm (for banging) */}
      <group position={[0.3, 1.4, 0.1]} ref={armRef}>
        <mesh position={[0, -0.3, 0.1]}>
          <boxGeometry args={[0.15, 0.6, 0.15]} />
          <meshStandardMaterial color="#222" />
        </mesh>
      </group>

      {/* Legs */}
      <mesh position={[-0.15, 0.4, 0]}>
        <boxGeometry args={[0.2, 0.8, 0.2]} />
         <meshStandardMaterial color="#0a0a0a" />
      </mesh>
      <mesh position={[0.15, 0.4, 0]}>
        <boxGeometry args={[0.2, 0.8, 0.2]} />
         <meshStandardMaterial color="#0a0a0a" />
      </mesh>
    </group>
  );
};
