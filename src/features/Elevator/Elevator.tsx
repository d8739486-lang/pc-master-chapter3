import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, MeshReflectorMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { useGameStore } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';
import { motion, AnimatePresence } from 'framer-motion';
import { Gamepad2 } from 'lucide-react';
import { EffectComposer, Bloom, Noise, Vignette, Outline, Selection, Select } from '@react-three/postprocessing';

// ═══════════════════════════════════════════════
// SHARED GAME STATE (ref-based for 3D perf)
// ═══════════════════════════════════════════════

type EncounterPhase = 'NONE' | 'SLOWMO' | 'CHOOSING' | 'HIDE' | 'ATTACK' | 'WAIT' | 'RESULT';

interface IMetroState {
  chaseStarted: boolean;
  trainVisible: boolean;
  trainDepartZ: number;
  cameraOnTrain: boolean;
  columnFallen: boolean;
  columnFallProgress: number;
  nearDoor: boolean;
  doorOpen: boolean;
  controlsDisabled: boolean;
  shakeIntensity: number;
  enteredRoom: boolean;
  encounterPhase: EncounterPhase;
  choiceTimer: number;
  choiceMade: 'hide' | 'attack' | 'wait' | null;
  choiceSuccess: boolean | null;
}

const defaultMetroState: IMetroState = {
  chaseStarted: false,
  trainVisible: true,
  trainDepartZ: 0,
  cameraOnTrain: false,
  columnFallen: false,
  columnFallProgress: 0,
  nearDoor: false,
  doorOpen: false,
  controlsDisabled: false,
  shakeIntensity: 0,
  enteredRoom: false,
  encounterPhase: 'NONE',
  choiceTimer: 10,
  choiceMade: null,
  choiceSuccess: null,
};

// ═══════════════════════════════════════════════
// FPS CONTROLLER WITH COLLISION
// ═══════════════════════════════════════════════

interface IFpsControlsProps {
  active: boolean;
  arrived: boolean;
  metroState: React.MutableRefObject<IMetroState>;
  onMetroEvent: (event: string) => void;
}

const FpsControls: React.FC<IFpsControlsProps> = ({ active, arrived, metroState, onMetroEvent }) => {
  const { camera, gl } = useThree();
  const rotation = useRef({ yaw: Math.PI, pitch: 0 });
  const targetRotation = useRef({ yaw: Math.PI, pitch: 0 });
  const isLocked = useRef(false);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (!isLocked.current) return;
      if (metroState.current.controlsDisabled) return;

      const sensitivity = 0.0015; // Slightly lower for smoother control
      targetRotation.current.yaw -= e.movementX * sensitivity;
      targetRotation.current.pitch -= e.movementY * sensitivity;

      // Vertical clamp (standard FPS limits)
      targetRotation.current.pitch = Math.max(-Math.PI / 2.2, Math.min(Math.PI / 2.2, targetRotation.current.pitch));
      
      // Horizontal clamp (180 degrees total = +/- 90 degrees from center, which is now Math.PI)
      targetRotation.current.yaw = Math.max(Math.PI - Math.PI / 2, Math.min(Math.PI + Math.PI / 2, targetRotation.current.yaw));
    };

    const handleLockChange = () => {
      isLocked.current = document.pointerLockElement === gl.domElement;
    };

    const handleRequestLock = () => {
      if (active && !isLocked.current) {
        gl.domElement.requestPointerLock();
      }
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('pointerlockchange', handleLockChange);
    gl.domElement.addEventListener('click', handleRequestLock);

    // Initial lock attempt (might be blocked but we try)
    if (active) handleRequestLock();

    return () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('pointerlockchange', handleLockChange);
      gl.domElement.removeEventListener('click', handleRequestLock);
    };
  }, [active, gl.domElement, metroState]);

  useFrame(() => {
    if (!active) return;
    const ms = metroState.current;
    
    // Cinematic smoothing (lower factor = more inertia)
    const lerpFactor = 0.07;
    rotation.current.yaw = THREE.MathUtils.lerp(rotation.current.yaw, targetRotation.current.yaw, lerpFactor);
    rotation.current.pitch = THREE.MathUtils.lerp(rotation.current.pitch, targetRotation.current.pitch, lerpFactor);

    // Apply rotations (YXZ order is crucial for FPS)
    camera.rotation.order = 'YXZ';
    camera.rotation.y = rotation.current.yaw;
    camera.rotation.x = rotation.current.pitch;

    // Maintain height and add elevator shake
    const targetY = 1.6;
    const shake = ms.shakeIntensity > 0
      ? (Math.random() - 0.5) * ms.shakeIntensity * 0.06
      : 0;

    camera.position.y = targetY + shake;

    // Track rotation delta for motion blur effect
    const deltaYaw = Math.abs(rotation.current.yaw - targetRotation.current.yaw);
    const deltaPitch = Math.abs(rotation.current.pitch - targetRotation.current.pitch);
    (metroState.current as any).rotationVelocity = deltaYaw + deltaPitch;
  });

  return null;
};

/**
 * VelocityEffects - Dynamic post-processing based on movement speed.
 */
const VelocityEffects: React.FC<{ cameraVelocity: React.MutableRefObject<IMetroState> }> = ({ cameraVelocity }) => {
  const [offset, setOffset] = useState(new THREE.Vector2(0, 0));
  
  useFrame(() => {
    const velocity = (cameraVelocity.current as any).rotationVelocity || 0;
    const strength = Math.min(0.005, velocity * 0.05);
    setOffset(new THREE.Vector2(strength, strength));
  });

  return (
    null // ChromaticAberration removed as per user request to avoid "glitchy outline"
  );
};

// ═══════════════════════════════════════════════
// 3D COMPONENTS
// ═══════════════════════════════════════════════

const Billboard: React.FC<{ position: [number, number, number]; text: string }> = ({ position, text }) => (
  <group position={position}>
    <mesh>
      <boxGeometry args={[4, 2.5, 0.15]} />
      <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
    </mesh>
    <mesh position={[0, 0, 0.08]}>
      <planeGeometry args={[3.6, 2.1]} />
      <meshStandardMaterial color="#0a0f14" emissive="#1a2a3a" emissiveIntensity={0.3} />
    </mesh>
    <Text
      position={[0, 0, 0.1]}
      fontSize={0.22}
      color="#e8c44a"
      font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYMZhrib2Bg-4.ttf"
      maxWidth={3.4}
      lineHeight={1.6}
      textAlign="left"
    >
      {text}
    </Text>
    <mesh position={[0, 0, -0.02]}>
      <boxGeometry args={[4.3, 2.8, 0.05]} />
      <meshStandardMaterial color="#555" metalness={0.7} roughness={0.3} />
    </mesh>
  </group>
);

const Train: React.FC<{ metroState: React.MutableRefObject<IMetroState> }> = ({ metroState }) => {
  const groupRef = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (!groupRef.current) return;
    const ms = metroState.current;
    groupRef.current.position.z = 80 + ms.trainDepartZ;
    if (ms.trainDepartZ > 0) {
      ms.trainDepartZ += delta * ms.trainDepartZ * 0.8 + delta * 5;
    }
  });
  if (!metroState.current.trainVisible) return null;
  return (
    <group ref={groupRef} position={[-12, -3.5, 80]}>
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[3.5, 3, 25]} />
        <meshStandardMaterial color="#c8c8c8" roughness={0.4} metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.5, 13]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[2.5, 2.5, 3]} />
        <meshStandardMaterial color="#b0b0b0" roughness={0.3} metalness={0.7} />
      </mesh>
      <group position={[0, -0.2, 0]}>
        {[-8, -3, 3, 8].map((z, i) => (
          <group key={i} position={[0, 0, z]}>
            <mesh position={[-1.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.5, 0.5, 0.3, 8]} />
              <meshStandardMaterial color="#333" metalness={0.9} />
            </mesh>
            <mesh position={[1.5, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.5, 0.5, 0.3, 8]} />
              <meshStandardMaterial color="#333" metalness={0.9} />
            </mesh>
          </group>
        ))}
      </group>
      <pointLight position={[0, 1.5, 14]} intensity={15} color="#fffbd1" distance={20} />
    </group>
  );
};

const TrainTunnel: React.FC = () => {
  return (
    <group position={[-8, -5, 175]}>
      {/* Tunnel walls */}
      <mesh position={[0, 7.5, 0]}>
        <boxGeometry args={[14, 15, 60]} />
        <meshStandardMaterial color="#1a1510" side={THREE.BackSide} roughness={0.9} />
      </mesh>
      {/* Solid black cap at the end of tunnel */}
      <mesh position={[0, 7.5, 29]}>
        <planeGeometry args={[14, 15]} />
        <meshBasicMaterial color="#000" />
      </mesh>
    </group>
  );
};

const LongCorridor: React.FC<{ metroState: React.MutableRefObject<IMetroState> }> = ({ metroState }) => {
  const doorRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (!doorRef.current) return;
    const ms = metroState.current;
    if (ms.doorOpen) {
      // Slide open horizontally
      doorRef.current.position.z = THREE.MathUtils.lerp(doorRef.current.position.z, -3.8, 3 * delta);
    }
  });

  return (
    <group position={[25, -5, 80]}>
      {/* Door frame */}
      <mesh position={[0.01, 2, 0]}>
        <boxGeometry args={[0.5, 4.5, 4]} />
        <meshStandardMaterial color="#6a6560" roughness={0.85} />
      </mesh>
      
      {/* Sliding Door */}
      <group position={[0.05, 0, 0]}>
        <mesh ref={doorRef} position={[0.1, 2, 0]}>
          <boxGeometry args={[0.12, 4, 4.2]} />
          <meshStandardMaterial color="#3a2a1a" roughness={0.9} metalness={0.1} />
        </mesh>
      </group>

      {/* Corridor Floor & Ceiling (X=25 to X=105 world -> local X=0 to 80) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[40, 0.02, 0]}>
        <planeGeometry args={[80, 8]} />
        <meshStandardMaterial color="#5a5550" roughness={0.95} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[40, 4, 0]}>
        <planeGeometry args={[80, 8]} />
        <meshStandardMaterial color="#7a7570" roughness={0.9} />
      </mesh>
      
      {/* Left Wall (from player perspective looking down corridor, so local Z = -4) */}
      <mesh position={[40, 2, -4]}>
        <planeGeometry args={[80, 4]} />
        <meshStandardMaterial color="#8a8278" roughness={0.85} />
      </mesh>
      
      {/* Right Wall (local Z = +4) */}
      <mesh position={[40, 2, 4]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[80, 4]} />
        <meshStandardMaterial color="#8a8278" roughness={0.85} />
      </mesh>
      
      {/* End Wall */}
      <mesh position={[80, 2, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial color="#6a6560" roughness={0.9} />
      </mesh>

      {/* Corridor Lights */}
      {Array.from({ length: 6 }).map((_, i) => (
        <group key={i} position={[5 + i * 14, 3.8, 0]}>
           <mesh><boxGeometry args={[1, 0.1, 0.4]} /><meshStandardMaterial color="#fffbd1" emissiveIntensity={0.6} /></mesh>
           <pointLight intensity={3} color="#fffbd1" distance={10} />
        </group>
      ))}
    </group>
  );
};

const CinematicCamera: React.FC<{ metroState: React.MutableRefObject<IMetroState> }> = ({ metroState }) => {
  const { camera } = useThree();
  useFrame((_, delta) => {
    const ms = metroState.current;
    if (ms.cameraOnTrain) {
      const trainPos = new THREE.Vector3(-12, -1.5, 80 + ms.trainDepartZ + 15);
      const targetQuat = new THREE.Quaternion();
      const lookMatrix = new THREE.Matrix4().lookAt(camera.position, trainPos, new THREE.Vector3(0, 1, 0));
      targetQuat.setFromRotationMatrix(lookMatrix);
      camera.quaternion.slerp(targetQuat, 3 * delta);
    }
    if (ms.encounterPhase === 'SLOWMO' || ms.encounterPhase === 'CHOOSING') {
      const humanPos = new THREE.Vector3(100, 1.6, 95);
      const targetQuat = new THREE.Quaternion();
      const lookMatrix = new THREE.Matrix4().lookAt(camera.position, humanPos, new THREE.Vector3(0, 1, 0));
      targetQuat.setFromRotationMatrix(lookMatrix);
      camera.quaternion.slerp(targetQuat, 1.5 * delta);
    }
  });
  return null;
};

const MetroEnvironment: React.FC<{ metroState: React.MutableRefObject<IMetroState> }> = ({ metroState }) => {
  const language = useGameStore((s) => s.language);
  return (
    <group position={[0, 5, 15]}>
      {/* ═══ PLATFORM FLOOR ═══ */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -5.02, 80]}>
        <planeGeometry args={[70, 210]} />
        <meshStandardMaterial color="#8a8278" roughness={0.85} metalness={0.05} />
      </mesh>
      {/* ═══ CEILING ═══ */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 10, 80]}>
        <planeGeometry args={[70, 210]} />
        <meshStandardMaterial color="#9a9590" roughness={0.9} />
      </mesh>
      {/* ═══ WALLS ═══ */}
      <mesh position={[-20.02, 2.5, 80]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[210, 15]} />
        <meshStandardMaterial color="#b5ada5" roughness={0.85} />
      </mesh>
      {/* Right wall — split into 2 segments with doorway gap at local Z [76..84] = world Z [91..99] */}
      {/* Segment 1: from Z=-25 to Z=76 (before doorway) */}
      <mesh position={[25.02, 2.5, 25.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[101, 15]} />
        <meshStandardMaterial color="#b5ada5" roughness={0.85} />
      </mesh>
      {/* Segment 2: from Z=84 to Z=185 (after doorway) */}
      <mesh position={[25.02, 2.5, 134.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[101, 15]} />
        <meshStandardMaterial color="#b5ada5" roughness={0.85} />
      </mesh>
      {/* Lintel above doorway (Z=76..84, only upper part) */}
      <mesh position={[25.02, 9, 80]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[8, 5]} />
        <meshStandardMaterial color="#b5ada5" roughness={0.85} />
      </mesh>
      <mesh position={[0, 2.5, -25.02]}>
        <planeGeometry args={[70, 15]} />
        <meshStandardMaterial color="#a5a09a" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.5, 185.02]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[70, 15]} />
        <meshStandardMaterial color="#a5a09a" roughness={0.9} />
      </mesh>

      {Array.from({ length: 16 }).map((_, i) => (
        <group key={i} position={[0, -5, i * 12 + 15]}>
          <mesh position={[-8, 7.5, 0]}><boxGeometry args={[1.2, 15, 1.2]} /><meshStandardMaterial color="#9a9590" /></mesh>
          <mesh position={[8, 7.5, 0]}><boxGeometry args={[1.2, 15, 1.2]} /><meshStandardMaterial color="#9a9590" /></mesh>
          <mesh position={[0, 14.8, 0]}><boxGeometry args={[6, 0.15, 0.5]} /><meshStandardMaterial color="#fffbd1" emissiveIntensity={0.6} /></mesh>
          <pointLight position={[0, 14, 0]} intensity={5} color="#fffbd1" distance={18} />
        </group>
      ))}

      <group position={[-12, -5, 80]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
          <planeGeometry args={[6, 210]} />
          <meshStandardMaterial color="#4a4540" />
        </mesh>
        {Array.from({ length: 100 }).map((_, i) => (
          <mesh key={i} position={[0, 0.05, -105 + i * 2.1]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[5, 0.3]} /><meshStandardMaterial color="#5a5040" />
          </mesh>
        ))}
        {/* Yellow line */}
        <mesh position={[4.5, 0.52, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.3, 210]} /><meshStandardMaterial color="#d4a000" />
        </mesh>
      </group>

      <Billboard position={[-5, 5, 40]} text={language === 'RU' ? 'РЕЙС 07:42\nОТПРАВЛЕНИЕ' : 'DEPARTURE 07:42'} />
      <Billboard position={[10, 5, 75]} text={language === 'RU' ? 'РЕЙС 08:15\nОЖИДАНИЕ' : 'WAITING 08:15'} />

      <Train metroState={metroState} />
      <TrainTunnel />
      <LongCorridor metroState={metroState} />
      <fog attach="fog" args={["#d4cfc8", 40, 140]} />
    </group>
  );
};

const ElevatorCabin: React.FC<{
  currentFloor: number;
  arrived: boolean;
  metroState: React.MutableRefObject<IMetroState>;
}> = ({ currentFloor, arrived, metroState }) => {
  const { camera } = useThree();
  const cabGroupRef = useRef<THREE.Group>(null);
  const leftDoorRef = useRef<THREE.Mesh>(null);
  const rightDoorRef = useRef<THREE.Mesh>(null);
  const [departed, setDeparted] = useState(false);
  const [hasOpenedSound, setHasOpenedSound] = useState(false);
  const doorOpenProgress = useRef(0);

  useFrame((_, delta) => {
    if (arrived && !departed && camera.position.z > 2.0) {
      setDeparted(true);
      soundManager.playSfx('/src/textures/Sfx/main/click.mp3', 1.0);
    }
    if (arrived && leftDoorRef.current && rightDoorRef.current) {
      if (!departed) {
        if (!hasOpenedSound) {
          soundManager.playSfx('/src/textures/Sfx/main/elevator_open.mp3', 1.0);
          setHasOpenedSound(true);
        }
        doorOpenProgress.current = Math.min(1.0, doorOpenProgress.current + delta / 2);
        leftDoorRef.current.position.x = THREE.MathUtils.lerp(-0.75, -1.8, doorOpenProgress.current);
        rightDoorRef.current.position.x = THREE.MathUtils.lerp(0.75, 1.8, doorOpenProgress.current);
      } else {
        leftDoorRef.current.position.x = THREE.MathUtils.lerp(leftDoorRef.current.position.x, -0.75, 4 * delta);
        rightDoorRef.current.position.x = THREE.MathUtils.lerp(rightDoorRef.current.position.x, 0.75, 4 * delta);
        if (Math.abs(leftDoorRef.current.position.x - -0.75) < 0.1 && cabGroupRef.current) {
          cabGroupRef.current.position.y -= 5 * delta;
        }
      }
    }
  });

  return (
    <group>
      {arrived && <MetroEnvironment metroState={metroState} />}
      <Selection>
        <group ref={cabGroupRef}>
          <Select enabled={true}>
            <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[3, 3]} />
              <MeshReflectorMaterial
                blur={[300, 100]}
                resolution={512}
                mixBlur={1}
                mixStrength={40}
                roughness={1}
                depthScale={1.2}
                minDepthThreshold={0.4}
                maxDepthThreshold={1.4}
                color="#151515"
                metalness={0.5}
                mirror={1}
              />
            </mesh>
          </Select>
        <mesh position={[0, 3, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3, 3]} /><meshStandardMaterial color="#8a8580" />
          <pointLight position={[0, -0.2, 0]} intensity={20} color="#fffbd1" distance={10} />
        </mesh>
          <Select enabled={true}>
            <mesh position={[-1.5, 1.5, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[3, 3]} /><meshStandardMaterial color="#6a6560" /></mesh>
            <mesh position={[1.5, 1.5, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[3, 3]} /><meshStandardMaterial color="#6a6560" /></mesh>
            <mesh position={[0, 1.5, -1.5]}><planeGeometry args={[3, 3]} /><meshStandardMaterial color="#6a6560" /></mesh>
            <mesh ref={leftDoorRef} position={[-0.75, 1.5, 1.51]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.5, 3]} /><meshStandardMaterial color="#555" /></mesh>
            <mesh ref={rightDoorRef} position={[0.75, 1.5, 1.51]} rotation={[0, Math.PI, 0]}><planeGeometry args={[1.5, 3]} /><meshStandardMaterial color="#555" /></mesh>
          </Select>
        
        {/* Panel (Moved to Side Wall for visibility) */}
        <group position={[1.48, 1.5, 0.5]} rotation={[0, -Math.PI / 2, 0]}>
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[0.6, 1.2, 0.05]} />
            <meshStandardMaterial color="#1a1a1a" metalness={0.7} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.4, 0.03]}>
            <boxGeometry args={[0.4, 0.15, 0.01]} />
            <meshBasicMaterial color="#000" />
          </mesh>
          <Text position={[0, 0.4, 0.04]} fontSize={0.1} color="#cc3300"
            font="https://fonts.gstatic.com/s/inter/v12/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuGKYMZhrib2Bg-4.ttf">
            {currentFloor.toString().padStart(3, '0')}
          </Text>
          {[-0.15, 0.15].map((x, col) => (
            [-0.3, -0.1, 0.1].map((y, row) => {
              const id = row * 2 + col;
              return (
                <mesh key={id} position={[x, y, 0.03]}>
                  <boxGeometry args={[0.1, 0.1, 0.02]} />
                  <meshStandardMaterial color="#222" metalness={0.8} />
                </mesh>
              );
            })
          ))}
        </group>
        </group>
      </Selection>
    </group>
  );
};

export const Elevator: React.FC = () => {
  const { setScreen } = useGameStore();
  const language = useGameStore((s) => s.language);
  const [currentFloor, setCurrentFloor] = useState(1);
  const [locked, setLocked] = useState(true);
  const [arrived, setArrived] = useState(false);
  const [blackout, setBlackout] = useState(false);
  const [dangerPhase, setDangerPhase] = useState(false);
  const [stageStarted, setStageStarted] = useState(false);
  const [showEPrompt, setShowEPrompt] = useState(false);
  const [chaseUI, setChaseUI] = useState(false);
  const [encounterUI, setEncounterUI] = useState<EncounterPhase>('NONE');
  const [choiceTimer, setChoiceTimer] = useState(10);
  const [resultText, setResultText] = useState('');
  const [showControlHint, setShowControlHint] = useState(false);
  const [infoStep, setInfoStep] = useState(0);
  const metroState = useRef<IMetroState>({ ...defaultMetroState });

  useEffect(() => {
    const poll = setInterval(() => {
      const ms = metroState.current;
      setShowEPrompt(ms.nearDoor && !ms.doorOpen);
      setChaseUI(ms.chaseStarted && ms.encounterPhase === 'NONE');
      setEncounterUI(ms.encounterPhase);
      setChoiceTimer(Math.ceil(ms.choiceTimer));
    }, 100);
    return () => clearInterval(poll);
  }, []);

  useEffect(() => {
    if (encounterUI !== 'CHOOSING') return;
    const timer = setInterval(() => {
      const ms = metroState.current;
      ms.choiceTimer -= 0.1;
      if (ms.choiceTimer <= 0) handleChoice('wait');
    }, 100);
    return () => clearInterval(timer);
  }, [encounterUI]);

  useEffect(() => {
    // Small delay to ensure Menu music FadeOut finishes and AudioContext is clear
    const t = setTimeout(() => {
      soundManager.startMusic('/src/textures/Sfx/cutscene/elevator1/elevator.mp3', 0.5, false);
      soundManager.startSeamlessLoop('/src/textures/Sfx/cutscene/elevator1/elevator_ride.mp3', 0.4);
    }, 200);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    let tick = 0;
    const t = setInterval(() => {
      tick++;
      if (tick <= 31) {
         setCurrentFloor(prev => prev + 1);
      }
      
      const ms = metroState.current;
      
      if (tick === 1) {
         setShowControlHint(true);
         setInfoStep(0);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/clue_appear.mp3', 0.8);
      }
      
      if (tick === 6) {
         setInfoStep(1);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/clue_appear.mp3', 0.6);
      }

      if (tick === 11) {
         setInfoStep(2);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/clue_appear.mp3', 0.6);
      }

      if (tick === 16) {
         setInfoStep(3);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/clue_appear.mp3', 0.6);
      }

      if (tick === 21) {
         setInfoStep(4);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/clue_appear.mp3', 0.6);
      }

      if (tick === 26) {
         setInfoStep(5);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/clue_appear.mp3', 0.6);
      }

      if (tick === 31) {
         setShowControlHint(false);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/clue_delete.mp3', 0.8);
      }

      if (tick === 31) {
         setDangerPhase(true); // Red lights, shaking begins
         soundManager.stopSeamlessLoop();
         soundManager.playSfx('/src/textures/Sfx/main/click.mp3', 1.0);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/bell.mp3', 1.0);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/fall.mp3', 1.0);
         soundManager.startMusic('/src/textures/Sfx/cutscene/elevator1/background.mp3', 0.8, false);
         ms.shakeIntensity = 2.0; 
      }

      if (tick === 32) {
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/fade.mp3', 1.0);
      }
      
      if (tick > 31 && tick < 34) {
         setCurrentFloor(prev => prev - Math.floor(Math.random() * 5 + 1));
         ms.shakeIntensity += 0.8; 
      }
      
      if (tick === 34) {
         setDangerPhase(false);
         setBlackout(true);
         soundManager.stopAll();
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/crash1.mp3', 1.0);
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/crash2.mp3', 1.0);
      }

      if (tick === 35) {
         soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/crash3.mp3', 1.0);
      }
      
      if (tick === 37) {
         setScreen('INTERROGATION');
      }

    }, 1000);
    return () => clearInterval(t);
  }, [setScreen]);

  const handleChoice = useCallback((choice: 'hide' | 'attack' | 'wait') => {
    const ms = metroState.current;
    if (ms.choiceMade) return;
    ms.choiceMade = choice;
    const successRates = { hide: 78, attack: 65, wait: 89 };
    const roll = Math.random() * 100;
    const success = roll < (successRates as any)[choice];
    ms.choiceSuccess = success;
    ms.encounterPhase = choice.toUpperCase() as EncounterPhase;
    setTimeout(() => {
      ms.encounterPhase = 'RESULT';
      setResultText(success ? (language === 'RU' ? '✓ Успех' : '✓ Success') : (language === 'RU' ? '✗ Провал' : '✗ Failure'));
    }, 3000);
  }, [language]);

  const handleMetroEvent = useCallback((event: string) => {
    const ms = metroState.current;
    if (event === 'NEAR_TRAIN' && !ms.chaseStarted) {
      ms.chaseStarted = true; ms.controlsDisabled = true; ms.cameraOnTrain = true;
      soundManager.stopMusic(500);
      setTimeout(() => { ms.trainDepartZ = 0.1; }, 2000);
      setTimeout(() => { ms.cameraOnTrain = false; ms.controlsDisabled = false; soundManager.startMusic('/src/textures/Soundtracks/1_stage.mp3', 1.0); }, 4000);
    }
    if (event === 'E_PRESSED' && ms.nearDoor && !ms.doorOpen) { ms.doorOpen = true; soundManager.playSfx('/src/textures/Sfx/main/click.mp3'); }
    if (event === 'ENTERED_ROOM' && !ms.enteredRoom) { ms.enteredRoom = true; ms.controlsDisabled = true; ms.encounterPhase = 'SLOWMO'; soundManager.stopMusic(800); setTimeout(() => { ms.encounterPhase = 'CHOOSING'; }, 2000); }
  }, []);

  return (
    <motion.div 
      initial={{ opacity: 0 }} 
      animate={{ opacity: 1 }} 
      transition={{ duration: 2.0, ease: "easeInOut" }}
      className="relative w-full h-full bg-black select-none"
    >
      <Canvas camera={{ position: [0, 1.6, 0], fov: 75 }} gl={{ antialias: false }}>
        <ambientLight intensity={dangerPhase ? 0.7 : 2.5} color={dangerPhase ? "#ff0000" : "#fffbd1"} />
        {dangerPhase && <pointLight position={[0, 1.5, 0.5]} intensity={15} color="#ff0000" distance={5} />}
        <ElevatorCabin currentFloor={currentFloor} arrived={arrived} metroState={metroState} />
        <FpsControls active={locked} arrived={arrived} metroState={metroState} onMetroEvent={handleMetroEvent} />
        <CinematicCamera metroState={metroState} />
        
        <EffectComposer enableNormalPass={false}>
          <Bloom luminanceThreshold={0.5} mipmapBlur intensity={0.5} />
          <VelocityEffects cameraVelocity={metroState} />
          <Noise opacity={0.03} />
          <Vignette darkness={0.5} offset={0.5} />
          <Outline blur edgeStrength={2.5} width={1000} visibleEdgeColor={0x00ffff} />
        </EffectComposer>
      </Canvas>
      <AnimatePresence>
        {encounterUI !== 'NONE' && (
          <><motion.div initial={{ height: 0 }} animate={{ height: 80 }} exit={{ height: 0 }} transition={{ duration: 1.5 }} className="absolute top-0 left-0 right-0 z-50 bg-black" />
          <motion.div initial={{ height: 0 }} animate={{ height: 80 }} exit={{ height: 0 }} transition={{ duration: 1.5 }} className="absolute bottom-0 left-0 right-0 z-50 bg-black" /></>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {encounterUI === 'CHOOSING' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-60 flex items-end justify-center pb-28 pointer-events-auto">
            <div className="flex flex-col items-center gap-4">
              <div className="text-white/60 font-mono text-sm uppercase tracking-widest">{language === 'RU' ? 'ВРЕМЯ НА РЕШЕНИЕ' : 'DECIDE NOW'}: {choiceTimer}s</div>
              <div className="flex gap-4">
                <button type="button" onClick={() => handleChoice('hide')} className="cursor-pointer px-6 py-4 bg-black/80 border border-white/20 hover:border-green-400">HIDE (78%)</button>
                <button type="button" onClick={() => handleChoice('attack')} className="cursor-pointer px-6 py-4 bg-black/80 border border-white/20 hover:border-red-400">ATTACK (65%)</button>
                <button type="button" onClick={() => handleChoice('wait')} className="cursor-pointer px-6 py-4 bg-black/80 border border-white/20 hover:border-blue-400">WAIT (89%)</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {encounterUI === 'RESULT' && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 z-60 flex items-center justify-center text-white font-mono text-4xl">{resultText}</motion.div>}
      </AnimatePresence>
      {encounterUI === 'NONE' && (
        <AnimatePresence>
          {stageStarted && <div className="absolute bottom-10 left-0 right-0 z-30 flex flex-col items-center pointer-events-none text-red-500 font-mono text-2xl tracking-[0.5em]">FATAL ERROR</div>}
        </AnimatePresence>
      )}
      <AnimatePresence>{chaseUI && <motion.div className="absolute top-20 left-0 right-0 z-30 flex justify-center text-red-500 font-mono text-lg uppercase tracking-widest animate-pulse">{language === 'RU' ? '⚠ ДОГОНИ ПОЕЗД!' : '⚠ CATCH THE TRAIN!'}</motion.div>}</AnimatePresence>
      <AnimatePresence>{showEPrompt && <motion.div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 bg-black/70 border border-white/20 px-6 py-3 text-white">E - OPEN DOOR</motion.div>}</AnimatePresence>
      
      {/* Cinematic Letterboxes during dangerPhase */}
      <AnimatePresence>
        {dangerPhase && (
          <>
            <motion.div 
              initial={{ height: 0 }} 
              animate={{ height: '50vh' }} 
              exit={{ opacity: 0 }} 
              transition={{ duration: 25, ease: 'linear' }} 
              className="absolute top-0 left-0 right-0 z-50 bg-black pointer-events-none" 
            />
            <motion.div 
              initial={{ height: 0 }} 
              animate={{ height: '50vh' }} 
              exit={{ opacity: 0 }} 
              transition={{ duration: 25, ease: 'linear' }} 
              className="absolute bottom-0 left-0 right-0 z-50 bg-black pointer-events-none" 
            />
          </>
        )}
      </AnimatePresence>

      {/* Sudden blackout overlay */}
      <AnimatePresence>
        {blackout && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0 }} className="absolute inset-0 z-999 bg-black pointer-events-auto" />}
      </AnimatePresence>

      <ControlHint visible={showControlHint} step={infoStep} />
    </motion.div>
  );
};

/**
 * ControlHint - Glitchy UI overlay for game info and controls.
 */
const ControlHint: React.FC<{ visible: boolean; step: number }> = ({ visible, step }) => {
  const language = useGameStore(s => s.language);
  
  const messages = [
    {
      ru: 'ДВИГАЙТЕ МЫШЬЮ, ЧТОБЫ ОСМОТРЕТЬСЯ',
      en: 'MOVE MOUSE TO LOOK AROUND',
      icon: <Gamepad2 size={40} />
    },
    {
      ru: 'ИГРА СОЗДАНА ДАВИДОМ',
      en: 'GAME MADE BY DAVID',
      icon: <div className="text-2xl font-black">DV</div>
    },
    {
      ru: 'РАЗРАБОТАНО ДЛЯ БРАУЗЕРОВ',
      en: 'DEVELOPED FOR BROWSERS',
      icon: <div className="text-2xl font-black italic">WEB</div>
    },
    {
      ru: '3 ГЛАВА',
      en: 'CHAPTER 3',
      icon: <div className="text-2xl font-black">III</div>
    },
    {
      ru: 'ПРАВДА ВНУТРИ...',
      en: 'TRUTH IS INSIDE...',
      icon: <div className="text-2xl font-black opacity-30">?</div>
    },
    {
      ru: 'ЖЕЛАЮ ПРИЯТНОЙ ИГРЫ!',
      en: 'HAVE A PLEASANT GAMEPLAY!',
      icon: <div className="text-2xl font-black">♥</div>
    }
  ];

  const current = messages[step] || messages[0];
  const text = language === 'RU' ? current.ru : current.en;

  return (
    <AnimatePresence mode="wait">
      {visible && (
        <motion.div
          key={step}
          initial={{ x: '120%', opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: '120%', opacity: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="absolute top-10 right-10 z-100 flex items-center gap-6 p-4 bg-black/60 border-l-4 border-cyan-500 backdrop-blur-md"
        >
          <div className="flex flex-col items-end gap-1">
            <span className="text-[10px] font-mono text-cyan-400 tracking-[0.3em] opacity-60">SYSTEM INFO</span>
            <p className="text-white font-black italic tracking-wider text-sm sm:text-lg">
              {text}
            </p>
          </div>
          
          <div className="relative">
            <motion.div
              animate={{ 
                rotate: [0, 5, -5, 0],
                scale: [1, 1.1, 1],
              }}
              transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
              className="text-cyan-400 drop-shadow-[0_0_10px_rgba(34,211,238,0.5)] min-w-[40px] flex justify-center"
            >
              {current.icon}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
