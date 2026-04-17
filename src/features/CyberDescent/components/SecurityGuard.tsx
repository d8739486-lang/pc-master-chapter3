import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ISecurityGuardProps {
  isLeaving: boolean;
  position?: [number, number, number];
}

/**
 * SecurityGuard - Primitive-based NPC for the prison scene.
 */
export const SecurityGuard: React.FC<ISecurityGuardProps> = ({ 
  isLeaving, 
  position = [0, 0, -2.5] 
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (!groupRef.current) return;

    // Movement when leaving
    if (isLeaving) {
      groupRef.current.position.z += 0.08;
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, Math.PI, 0.1);
    }

    // Subtle breathing / head movement
    if (!isLeaving && headRef.current) {
      headRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
      groupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.5) * 0.015;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Head with a security visor */}
      <mesh ref={headRef} position={[0, 1.7, 0]}>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#111" roughness={0.3} metalness={0.8} />
        {/* Visor */}
        <mesh position={[0, 0.05, 0.15]}>
          <boxGeometry args={[0.25, 0.05, 0.1]} />
          <meshStandardMaterial color="#00ffff" emissive="#00ffff" emissiveIntensity={2} />
        </mesh>
      </mesh>
      
      {/* Torso (Security Armor) */}
      <mesh position={[0, 1.2, 0]}>
        <boxGeometry args={[0.6, 0.8, 0.3]} />
        <meshStandardMaterial color="#222" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Arms */}
      <mesh position={[-0.4, 1.2, 0]} rotation={[0, 0, 0.1]}>
        <boxGeometry args={[0.15, 0.7, 0.15]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0.4, 1.2, 0]} rotation={[0, 0, -0.1]}>
        <boxGeometry args={[0.15, 0.7, 0.15]} />
        <meshStandardMaterial color="#111" />
      </mesh>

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
