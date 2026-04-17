import React, { useRef, useMemo, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';

// ═══════════════════════════════════════════════
// SPARKS PARTICLE SYSTEM
// ═══════════════════════════════════════════════

interface ISparksProps {
  /** Whether sparks are actively spawning */
  active: boolean;
  /** Origin position of sparks */
  origin: [number, number, number];
  /** Intensity multiplier */
  intensity: number;
}

/** Sparks flying from wheels during burnout */
const Sparks: React.FC<ISparksProps> = ({ active, origin, intensity }) => {
  const count = 200;
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const particles = useMemo(() => {
    return Array.from({ length: count }, () => ({
      position: new THREE.Vector3(...origin),
      velocity: new THREE.Vector3(
        (Math.random() - 0.5) * 8,
        Math.random() * 6 + 2,
        (Math.random() - 0.5) * 4
      ),
      life: 0,
      maxLife: 0.4 + Math.random() * 0.8,
      active: false,
    }));
  }, [origin]);

  const spawnIndex = useRef(0);

  useFrame((_, delta) => {
    if (!meshRef.current) return;

    // Spawn new sparks
    if (active) {
      const toSpawn = Math.floor(intensity * 15);
      for (let s = 0; s < toSpawn; s++) {
        const p = particles[spawnIndex.current % count];
        p.position.set(
          origin[0] + (Math.random() - 0.5) * 2,
          origin[1] + Math.random() * 0.3,
          origin[2] + (Math.random() - 0.5) * 1.5
        );
        p.velocity.set(
          (Math.random() - 0.5) * 10 * intensity,
          Math.random() * 8 * intensity + 1,
          (Math.random() - 0.5) * 6 * intensity
        );
        p.life = 0;
        p.maxLife = 0.3 + Math.random() * 0.6;
        p.active = true;
        spawnIndex.current++;
      }
    }

    // Update particles
    for (let i = 0; i < count; i++) {
      const p = particles[i];
      if (!p.active) {
        dummy.position.set(0, -100, 0);
        dummy.scale.set(0, 0, 0);
      } else {
        p.life += delta;
        if (p.life > p.maxLife) {
          p.active = false;
          dummy.position.set(0, -100, 0);
          dummy.scale.set(0, 0, 0);
        } else {
          p.position.add(p.velocity.clone().multiplyScalar(delta));
          p.velocity.y -= 15 * delta; // gravity
          dummy.position.copy(p.position);
          const fade = 1 - p.life / p.maxLife;
          const sz = 0.03 + fade * 0.05;
          dummy.scale.set(sz, sz, sz);
        }
      }
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <sphereGeometry args={[1, 4, 4]} />
      <meshBasicMaterial color="#ffaa22" toneMapped={false} />
    </instancedMesh>
  );
};

// ═══════════════════════════════════════════════
// ARMORED TRAIN (Low-Poly Procedural)
// ═══════════════════════════════════════════════

interface ITrainProps {
  /** Current animation phase */
  phase: 'BURNOUT' | 'LAUNCH' | 'IDLE';
  /** Callback when train exits the scene */
  onTrainExit?: () => void;
}

/** Heavy armored train built from box geometries */
const ArmoredTrain: React.FC<ITrainProps> = ({ phase, onTrainExit }) => {
  const groupRef = useRef<THREE.Group>(null);
  const posX = useRef(0);
  const speed = useRef(0);
  const shakeOffset = useRef(0);
  const hasExited = useRef(false);

  useFrame((_, delta) => {
    if (!groupRef.current) return;

    if (phase === 'BURNOUT') {
      // Train vibrates in place aggressively
      shakeOffset.current = Math.sin(Date.now() * 0.05) * 0.15;
      groupRef.current.position.x = posX.current + shakeOffset.current;
      groupRef.current.position.y = Math.sin(Date.now() * 0.08) * 0.05;
      // Slowly build speed
      speed.current = Math.min(speed.current + delta * 0.5, 1);
    } else if (phase === 'LAUNCH') {
      // Explosive acceleration
      speed.current += delta * 25;
      posX.current += speed.current * delta;
      groupRef.current.position.x = posX.current;

      // Check if train has left the view
      if (posX.current > 40 && !hasExited.current) {
        hasExited.current = true;
        onTrainExit?.();
      }
    }
  });

  const metalColor = '#1a1a2e';
  const accentColor = '#2a0a0a';
  const detailColor = '#0a0a0a';

  return (
    <group ref={groupRef} position={[0, 0.8, 0]}>
      {/* Main Body - Locomotive */}
      <mesh position={[0, 0.6, 0]}>
        <boxGeometry args={[8, 2.2, 2.8]} />
        <meshStandardMaterial color={metalColor} metalness={0.9} roughness={0.3} />
      </mesh>

      {/* Armored Plating - Top */}
      <mesh position={[0, 1.8, 0]}>
        <boxGeometry args={[7, 0.3, 2.6]} />
        <meshStandardMaterial color={accentColor} metalness={0.95} roughness={0.2} />
      </mesh>

      {/* Front Plow / Battering Ram */}
      <mesh position={[4.5, 0.3, 0]} rotation={[0, 0, -0.15]}>
        <boxGeometry args={[1.5, 2, 3]} />
        <meshStandardMaterial color="#220000" metalness={0.95} roughness={0.15} />
      </mesh>

      {/* Cabin */}
      <mesh position={[-1, 2.2, 0]}>
        <boxGeometry args={[2.5, 1.2, 2.2]} />
        <meshStandardMaterial color={detailColor} metalness={0.85} roughness={0.4} />
      </mesh>

      {/* Cabin Windows (glowing) */}
      <mesh position={[-1, 2.4, 1.11]}>
        <boxGeometry args={[1.8, 0.5, 0.05]} />
        <meshBasicMaterial color="#ff3300" toneMapped={false} />
      </mesh>
      <mesh position={[-1, 2.4, -1.11]}>
        <boxGeometry args={[1.8, 0.5, 0.05]} />
        <meshBasicMaterial color="#ff3300" toneMapped={false} />
      </mesh>

      {/* Exhaust Stacks */}
      <mesh position={[1.5, 2.3, 0.8]}>
        <cylinderGeometry args={[0.15, 0.2, 1, 6]} />
        <meshStandardMaterial color={detailColor} metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[1.5, 2.3, -0.8]}>
        <cylinderGeometry args={[0.15, 0.2, 1, 6]} />
        <meshStandardMaterial color={detailColor} metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Wheels (4 sets) */}
      {[-3, -1, 1, 3].map((x, i) => (
        <group key={i}>
          <mesh position={[x, -0.3, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.2, 12]} />
            <meshStandardMaterial color="#111" metalness={0.95} roughness={0.1} />
          </mesh>
          <mesh position={[x, -0.3, -1.5]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.2, 12]} />
            <meshStandardMaterial color="#111" metalness={0.95} roughness={0.1} />
          </mesh>
        </group>
      ))}

      {/* Cargo Cars (2 behind locomotive) */}
      {[-9, -16].map((x, i) => (
        <group key={`car-${i}`}>
          <mesh position={[x, 0.5, 0]}>
            <boxGeometry args={[6, 1.8, 2.6]} />
            <meshStandardMaterial color={metalColor} metalness={0.88} roughness={0.35} />
          </mesh>
          <mesh position={[x, 1.5, 0]}>
            <boxGeometry args={[5.5, 0.2, 2.4]} />
            <meshStandardMaterial color={accentColor} metalness={0.9} roughness={0.3} />
          </mesh>
          {/* Wheels */}
          {[-2, 0, 2].map((wx, wi) => (
            <group key={`cw-${wi}`}>
              <mesh position={[x + wx, -0.3, 1.5]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.45, 0.45, 0.15, 10]} />
                <meshStandardMaterial color="#111" metalness={0.95} roughness={0.1} />
              </mesh>
              <mesh position={[x + wx, -0.3, -1.5]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.45, 0.45, 0.15, 10]} />
                <meshStandardMaterial color="#111" metalness={0.95} roughness={0.1} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Red warning lights */}
      <pointLight position={[5, 1, 0]} color="#ff2200" intensity={5} distance={8} />
      <pointLight position={[-4, 2.5, 0]} color="#ff4400" intensity={3} distance={6} />
    </group>
  );
};

// ═══════════════════════════════════════════════
// RAILS
// ═══════════════════════════════════════════════

/** Railroad tracks stretching into distance */
const Rails: React.FC = () => {
  return (
    <group>
      {/* Rail tracks */}
      {[-1.3, 1.3].map((z, i) => (
        <mesh key={i} position={[0, -0.1, z]}>
          <boxGeometry args={[200, 0.1, 0.1]} />
          <meshStandardMaterial color="#333" metalness={0.95} roughness={0.2} />
        </mesh>
      ))}
      {/* Sleepers */}
      {Array.from({ length: 80 }, (_, i) => (
        <mesh key={`s-${i}`} position={[-40 + i * 1, -0.2, 0]}>
          <boxGeometry args={[0.2, 0.1, 3.2]} />
          <meshStandardMaterial color="#1a1008" roughness={0.9} />
        </mesh>
      ))}
      {/* Ground plane */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
        <planeGeometry args={[200, 40]} />
        <meshStandardMaterial color="#080808" roughness={0.95} />
      </mesh>
    </group>
  );
};

// ═══════════════════════════════════════════════
// CAMERA CONTROLLER (NFS-style)
// ═══════════════════════════════════════════════

interface ICameraControllerProps {
  phase: 'BURNOUT' | 'LAUNCH' | 'IDLE';
}

/** NFS-style camera with shake, drift, and dramatic angles */
const CameraController: React.FC<ICameraControllerProps> = ({ phase }) => {
  const { camera } = useThree();
  const shakeIntensity = useRef(0);
  const time = useRef(0);

  useEffect(() => {
    // Starting position - looking at the train from the side
    camera.position.set(8, 3, 8);
    camera.lookAt(0, 1, 0);
  }, [camera]);

  useFrame((_, delta) => {
    time.current += delta;

    if (phase === 'BURNOUT') {
      // Camera trembles from the train's vibration
      shakeIntensity.current = 0.08 + Math.sin(time.current * 3) * 0.04;

      const shakeX = (Math.random() - 0.5) * shakeIntensity.current;
      const shakeY = (Math.random() - 0.5) * shakeIntensity.current * 0.5;

      camera.position.set(
        8 + shakeX,
        3 + shakeY + Math.sin(time.current * 0.5) * 0.1,
        8
      );
      camera.lookAt(0, 1, 0);

    } else if (phase === 'LAUNCH') {
      // Camera tries to follow the train but with dramatic lag
      // NFS-style: camera pulls back, then whips forward
      const followSpeed = Math.min(time.current * 2, 8);

      // Massive screen shake during launch
      const launchShake = Math.max(0, 0.3 - time.current * 0.03);
      const sx = (Math.random() - 0.5) * launchShake;
      const sy = (Math.random() - 0.5) * launchShake * 0.6;

      // Camera slowly rotates to follow the departing train
      const lookAhead = Math.min(followSpeed * 3, 30);

      camera.position.set(
        8 + sx + Math.min(followSpeed * 0.5, 5),
        3 + sy,
        8 - Math.min(time.current * 0.8, 3)
      );
      camera.lookAt(lookAhead, 1, 0);
    }
  });

  return null;
};

// ═══════════════════════════════════════════════
// STATION SCENE (Main Export)
// ═══════════════════════════════════════════════

interface IStationSceneProps {
  /** Current phase of the cutscene */
  phase: 'BURNOUT' | 'LAUNCH' | 'IDLE';
  /** Called when the train exits the viewport */
  onTrainExit?: () => void;
}

/**
 * StationScene - Full 3D cutscene of the armored train.
 * Renders inside a Canvas. Features sparks, camera shake, and dramatic lighting.
 */
export const StationScene: React.FC<IStationSceneProps> = ({ phase, onTrainExit }) => {
  return (
    <Canvas
      camera={{ fov: 55, near: 0.1, far: 200 }}
      gl={{ antialias: false, powerPreference: 'low-power' }}
      dpr={[1, 1.5]}
      style={{ background: '#000' }}
    >
      {/* Lighting */}
      <ambientLight intensity={0.15} color="#334" />
      <directionalLight position={[10, 15, 5]} intensity={0.4} color="#aabbff" />

      {/* Atmospheric fog */}
      <fog attach="fog" args={['#000', 15, 60]} />

      {/* Scene Objects */}
      <Rails />
      <ArmoredTrain phase={phase} onTrainExit={onTrainExit} />

      {/* Sparks from burnout */}
      <Sparks
        active={phase === 'BURNOUT'}
        origin={[-3, 0, 0]}
        intensity={phase === 'BURNOUT' ? 2 : 0}
      />
      <Sparks
        active={phase === 'BURNOUT'}
        origin={[3, 0, 0]}
        intensity={phase === 'BURNOUT' ? 1.5 : 0}
      />

      {/* Camera */}
      <CameraController phase={phase} />
    </Canvas>
  );
};
