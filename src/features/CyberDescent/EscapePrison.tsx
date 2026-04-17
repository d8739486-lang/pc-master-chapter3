import React, { useRef, useEffect, useState, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Text, MeshReflectorMaterial, PerspectiveCamera } from '@react-three/drei';
import { EffectComposer, Bloom, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGameStore } from '@/core/useGameStore';
import { soundManager } from '@/core/SoundManager';
import { EscapeUI } from './components/EscapeUI';
import { SecurityGuard } from './components/SecurityGuard';

// ═══ TYPES ═══
type ScenePhase = 'LYING' | 'STANDING' | 'MOBILE';
type LevelType = 'PRISON' | 'FALLING' | 'BLACKOUT' | 'BACKROOMS' | 'RUINS';

// ═══ SUB-COMPONENTS (STATIC) ═══

const FpsControls: React.FC<{ active: boolean; phase: ScenePhase }> = ({ active, phase }) => {
  const { camera, gl } = useThree();
  const rotation = useRef({ pitch: 0, yaw: 0 });
  const keys = useRef<{ [key: string]: boolean }>({});
  const velocity = useRef(new THREE.Vector3());

  useEffect(() => {
    if (!active) return;

    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== gl.domElement) return;
      rotation.current.yaw -= e.movementX * 0.002;
      rotation.current.pitch -= e.movementY * 0.002;
      rotation.current.pitch = THREE.MathUtils.clamp(rotation.current.pitch, -Math.PI / 2.5, Math.PI / 2.5);
    };

    const onKeyDown = (e: KeyboardEvent) => keys.current[e.code] = true;
    const onKeyUp = (e: KeyboardEvent) => keys.current[e.code] = false;

    gl.domElement.addEventListener('click', () => gl.domElement.requestPointerLock());
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [active, gl.domElement]);

  useFrame((_, delta) => {
    if (phase === 'LYING') {
        camera.rotation.set(-0.2, 0, 0.1);
        return;
    }
    if (phase === 'STANDING') return;

    camera.rotation.order = 'YXZ';
    camera.rotation.y = THREE.MathUtils.lerp(camera.rotation.y, rotation.current.yaw, 0.15);
    camera.rotation.x = THREE.MathUtils.lerp(camera.rotation.x, rotation.current.pitch, 0.15);
    camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, 0, 0.15);

    const speed = 2.5;
    const targetDirection = new THREE.Vector3();
    const frontVector = new THREE.Vector3(0, 0, Number(keys.current['KeyS'] || 0) - Number(keys.current['KeyW'] || 0));
    const sideVector = new THREE.Vector3(Number(keys.current['KeyA'] || 0) - Number(keys.current['KeyD'] || 0), 0, 0);

    const moveVector = new THREE.Vector3().subVectors(frontVector, sideVector);
    
    if (moveVector.lengthSq() > 0) {
      targetDirection.copy(moveVector).normalize().multiplyScalar(speed);
    }
    
    const moveEuler = new THREE.Euler(0, camera.rotation.y, 0, 'YXZ');
    targetDirection.applyEuler(moveEuler);
    
    velocity.current.lerp(targetDirection, 0.1);
    camera.position.x += velocity.current.x * delta;
    camera.position.z += velocity.current.z * delta;
    
    // Smooth transition for camera height if coming from standing
    if (Math.abs(camera.position.y - 1.4) > 0.01) {
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, 1.4, 0.1);
    }

    const isDoorOpen = (window as any).isEscapeDoorOpen;
    const currentBoundX = camera.position.z > 1.8 ? 5.8 : 1.8;
    camera.position.x = THREE.MathUtils.clamp(camera.position.x, -currentBoundX, currentBoundX);
    const maxZ = isDoorOpen ? 9.8 : 1.65;
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, -1.8, maxZ);
  });

  return null;
};

const OfficeFurniture: React.FC<{ position: [number, number, number]; rotation?: number }> = ({ position, rotation = 0 }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh position={[0, 0.38, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.4, 0.04, 0.7]} />
      <meshStandardMaterial color="#1a1a1a" metalness={0.3} roughness={0.6} />
    </mesh>
    {[[-0.65, 0, -0.3], [0.65, 0, -0.3], [-0.65, 0, 0.3], [0.65, 0, 0.3]].map((pos, i) => (
      <mesh key={i} position={[pos[0], 0.19, pos[2]]} castShadow>
        <boxGeometry args={[0.03, 0.38, 0.03]} />
        <meshStandardMaterial color="#333" metalness={0.6} roughness={0.3} />
      </mesh>
    ))}
    <mesh position={[0, 0.65, -0.15]} castShadow>
      <boxGeometry args={[0.55, 0.35, 0.02]} />
      <meshStandardMaterial color="#000" />
    </mesh>
    <mesh position={[0, 0.65, -0.139]}>
      <planeGeometry args={[0.5, 0.3]} />
      <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={2} />
    </mesh>
    <mesh position={[0, 0.45, -0.15]}>
      <boxGeometry args={[0.06, 0.1, 0.06]} />
      <meshStandardMaterial color="#222" metalness={0.8} roughness={0.2} />
    </mesh>
    <mesh position={[0, 0.25, 0.4]}>
      <boxGeometry args={[0.45, 0.04, 0.45]} />
      <meshStandardMaterial color="#111" />
    </mesh>
    <mesh position={[0, 0.5, 0.62]}>
      <boxGeometry args={[0.45, 0.5, 0.04]} />
      <meshStandardMaterial color="#111" />
    </mesh>
    <mesh position={[0, 0.12, 0.4]}>
      <cylinderGeometry args={[0.02, 0.02, 0.24, 8]} />
      <meshStandardMaterial color="#333" metalness={0.7} />
    </mesh>
  </group>
);

const CellProp: React.FC<{ position: [number, number, number]; rotation?: number; type: 'TOILET' | 'SINK' }> = ({ position, rotation = 0, type }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh castShadow receiveShadow>
      {type === 'TOILET' ? (
        <cylinderGeometry args={[0.2, 0.25, 0.4, 16]} />
      ) : (
        <boxGeometry args={[0.5, 0.1, 0.4]} />
      )}
      <meshStandardMaterial color="#222" roughness={0.4} metalness={0.6} />
    </mesh>
    {type === 'SINK' && (
      <mesh position={[0, 0.1, 0]}>
        <boxGeometry args={[0.4, 0.05, 0.3]} />
        <meshStandardMaterial color="#111" />
      </mesh>
    )}
  </group>
);

const AccessDevice: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; status: 'LOCKED' | 'GRANTED' }> = ({ position, rotation = [0, 0, 0], status }) => (
  <group position={position} rotation={rotation}>
    <mesh castShadow>
      <boxGeometry args={[0.1, 0.2, 0.05]} />
      <meshStandardMaterial color="#222" />
    </mesh>
    <mesh position={[0, 0, 0.03]}>
      <planeGeometry args={[0.06, 0.06]} />
      <meshStandardMaterial 
        color={status === 'GRANTED' ? "#00ff00" : "#ff0000"} 
        emissive={status === 'GRANTED' ? "#00ff00" : "#ff0000"} 
        emissiveIntensity={4} 
      />
    </mesh>
    <pointLight position={[0, 0, 0.1]} intensity={0.5} color={status === 'GRANTED' ? "#00ff00" : "#ff0000"} distance={1} />
  </group>
);

const BedsideTable: React.FC<{ position: [number, number, number]; rotation?: number; isDrawerOpen: boolean }> = ({ position, rotation = 0, isDrawerOpen }) => {
  const drawerRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (drawerRef.current) {
        drawerRef.current.position.z = THREE.MathUtils.lerp(drawerRef.current.position.z, isDrawerOpen ? 0.3 : 0, 0.1);
    }
  });
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      <group ref={drawerRef} position={[0, 0.35, 0]}>
        <mesh position={[0, 0, 0.01]} castShadow>
          <boxGeometry args={[0.45, 0.15, 0.45]} />
          <meshStandardMaterial color="#222" />
        </mesh>
        <mesh position={[0, 0, 0.24]}>
          <boxGeometry args={[0.1, 0.02, 0.02]} />
          <meshStandardMaterial color="#444" />
        </mesh>
      </group>
    </group>
  );
};

const ComputerCase: React.FC<{ position: [number, number, number]; rotation?: number; hasKey?: boolean }> = ({ position, rotation = 0, hasKey = false }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh castShadow receiveShadow>
      <boxGeometry args={[0.2, 0.5, 0.5]} />
      <meshStandardMaterial color="#0a0a0a" metalness={0.8} roughness={0.2} />
    </mesh>
    {hasKey && (
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.15, 0.4, 0.4]} />
        <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={1} transparent opacity={0.4} />
        <pointLight intensity={1.5} color="#ffffff" distance={2} />
      </mesh>
    )}
  </group>
);

const ArmoredDoor: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; isOpen: boolean }> = ({ position, rotation = [0, 0, 0], isOpen }) => {
  const meshRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (meshRef.current) {
        meshRef.current.position.y = THREE.MathUtils.lerp(meshRef.current.position.y, isOpen ? position[1] + 2.5 : position[1], 0.05);
    }
  });
  return (
    <group ref={meshRef} position={position} rotation={rotation}>
      <mesh castShadow>
        <boxGeometry args={[3, 2.8, 0.2]} />
        <meshStandardMaterial color="#111" metalness={0.9} roughness={0.1} />
      </mesh>
      <mesh position={[0, 1.2, 0.11]}>
        <boxGeometry args={[3, 0.1, 0.01]} />
        <meshStandardMaterial color="#fcd34d" emissive="#fcd34d" emissiveIntensity={0.5} />
      </mesh>
    </group>
  );
};

const CeilingPanel: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[2.4, 2.4]} />
      <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
    </mesh>
    <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[1.8, 0.08]} />
      <meshStandardMaterial emissive="#ffffff" emissiveIntensity={1.5} color="#fff" />
    </mesh>
    <spotLight 
      position={[0, -0.1, 0]} 
      angle={Math.PI / 3} 
      intensity={3} 
      color="#e8e4dd" 
      castShadow 
      shadow-bias={-0.001}
    />
  </group>
);

const GlassWall: React.FC<{ position: [number, number, number]; rotation?: [number, number, number]; size?: [number, number]; isOpen?: boolean }> = ({ position, rotation = [0, 0, 0], size = [4, 2.8], isOpen = false }) => {
  const meshRef = useRef<THREE.Group>(null);
  useFrame(() => {
    if (meshRef.current) {
        meshRef.current.position.x = THREE.MathUtils.lerp(meshRef.current.position.x, isOpen ? position[0] + 3 : position[0], 0.05);
    }
  });
  return (
    <group ref={meshRef} position={position} rotation={rotation}>
      <mesh>
        <planeGeometry args={size} />
        <meshPhysicalMaterial color="#88ccee" transparent opacity={0.15} metalness={0.1} roughness={0.05} transmission={0.85} thickness={0.02} envMapIntensity={1} />
      </mesh>
      {[size[1]/2, -size[1]/2].map((y, i) => (
        <mesh key={i} position={[0, y, 0]}>
          <boxGeometry args={[size[0] + 0.06, 0.06, 0.04]} />
          <meshStandardMaterial color="#333" />
        </mesh>
      ))}
      {[-size[0]/2, size[0]/2].map((x, i) => (
        <mesh key={i} position={[x, 0, 0]}>
          <boxGeometry args={[0.06, size[1], 0.04]} />
          <meshStandardMaterial color="#333" />
        </mesh>
      ))}
    </group>
  );
};

// ═══ ENVIRONMENT COMPONENTS ═══

const PrisonEnvironment: React.FC<{ 
  isLeaving: boolean; hasKey1: boolean; hasKey2: boolean;
  isCellDoorOpen: boolean; isArmorDoorOpen: boolean;
  isDrawerOpen: boolean; key2Index: number; visible?: boolean;
}> = ({ isLeaving, hasKey1, hasKey2, isCellDoorOpen, isArmorDoorOpen, isDrawerOpen, key2Index, visible = true }) => {
  if (!visible) return null;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <MeshReflectorMaterial 
          blur={[400, 200]} 
          resolution={1024} 
          mixBlur={1} 
          mixStrength={1.5} 
          roughness={0.6} 
          depthScale={1.5} 
          color="#ffffff" 
          metalness={0.3} 
          mirror={0.1} 
        />
      </mesh>
      {/* Outer Shell */}
      <mesh position={[0, 10, -10]}><boxGeometry args={[40, 20, 0.5]} /><meshStandardMaterial color="#000" /></mesh>
      <mesh position={[0, 10, 20]}><boxGeometry args={[40, 20, 0.5]} /><meshStandardMaterial color="#000" /></mesh>
      <mesh position={[-20, 10, 0]}><boxGeometry args={[0.5, 20, 40]} /><meshStandardMaterial color="#000" /></mesh>
      <mesh position={[20, 10, 0]}><boxGeometry args={[0.5, 20, 40]} /><meshStandardMaterial color="#000" /></mesh>

      <group position={[0, 1.4, 0]}>
        <GlassWall position={[0, 0, -2]} />
        <GlassWall position={[-2, 0, 0]} rotation={[0, Math.PI / 2, 0]} />
        <GlassWall position={[2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} />
        <GlassWall position={[0, 0, 2]} rotation={[0, Math.PI, 0]} isOpen={isCellDoorOpen} />
      </group>
      <AccessDevice position={[2.1, 1.2, 1.9]} rotation={[0, -Math.PI / 2, 0]} status={isCellDoorOpen ? 'GRANTED' : 'LOCKED'} />
      <BedsideTable position={[-1.7, 0, 1.7]} rotation={Math.PI} isDrawerOpen={isDrawerOpen} />
      <CellProp position={[1.6, 0.2, -1.6]} type="TOILET" />
      <CellProp position={[1.7, 1.0, -1.0]} type="SINK" rotation={-Math.PI/2} />
      {isDrawerOpen && !hasKey1 && (
        <group position={[-1.7, 0.38, 1.85]}>
           <mesh rotation={[0, Math.PI/4, 0]}><boxGeometry args={[0.08, 0.005, 0.12]} /><meshStandardMaterial color="#00ff88" emissive="#00ff88" emissiveIntensity={3} /></mesh>
           <pointLight intensity={1} color="#00ff88" distance={1} />
        </group>
      )}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 2.8, 0]}><planeGeometry args={[40, 40]} /><meshStandardMaterial color="#ffffff" roughness={0.1} metalness={0.9} /></mesh>
      {[0, -5, 5].map((x, i) => <CeilingPanel key={i} position={[x, 2.78, 0]} />)}
      {[[-6, 1.4, 0], [6, 1.4, 0]].map((pos, i) => (
        <mesh key={i} position={pos as [number, number, number]}><boxGeometry args={[0.2, 2.8, 20]} /><meshStandardMaterial color="#ffffff" metalness={0.8} roughness={0.1} /></mesh>
      ))}
      <ArmoredDoor position={[0, 1.4, 10]} isOpen={isArmorDoorOpen} />
      {[[-5.2, 0, -3], [-5.2, 0, 0], [-5.2, 0, 3], [5.2, 0, -2], [5.2, 0, 2]].map((pos, i) => (
        <group key={i}>
          <OfficeFurniture position={pos as [number, number, number]} rotation={pos[0] > 0 ? -Math.PI/2 : Math.PI/2} />
          <ComputerCase position={[pos[0] + (pos[0] > 0 ? -0.4 : 0.4), 0.65, pos[2] - 0.2]} rotation={pos[0] > 0 ? -Math.PI/2 : Math.PI/2} hasKey={!hasKey2 && i === key2Index} />
        </group>
      ))}
      <ambientLight intensity={0.15} />
      <pointLight position={[-4, 2.5, 5]} intensity={1} color="#ffffff" distance={15} />
      <pointLight position={[4, 2.5, -5]} intensity={1} color="#ffffff" distance={15} />
      <spotLight 
        position={[0, 2.7, 0]} 
        angle={1.1} 
        intensity={3} 
        color="#fff" 
        castShadow 
        shadow-bias={-0.001}
      />
      <fog attach="fog" args={["#000", 5, 25]} />
    </group>
  );
};

const BackroomPit: React.FC<{ position: [number, number, number] }> = ({ position }) => (
  <group position={position}>
    <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.5, 5, 64]} /><meshStandardMaterial color="#000" /></mesh>
    <mesh position={[0, -5, 0]}><cylinderGeometry args={[1.5, 1.4, 10, 64, 10, true]} /><meshStandardMaterial color="#050505" /></mesh>
    <pointLight position={[0, -1, 0]} intensity={2} distance={5} />
  </group>
);

const BackroomsRuins: React.FC = () => (
    <group>
        <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[100, 100]} /><meshStandardMaterial color="#222" /></mesh>
        {Array.from({ length: 40 }).map((_, i) => (
            <mesh key={i} position={[Math.random() * 60 - 30, 0.1, Math.random() * 60 - 30]} rotation={[Math.random() * 3, Math.random() * 3, 0]}>
                <boxGeometry args={[Math.random() * 2, 0.1, Math.random() * 5]} /><meshStandardMaterial color="#444" />
            </mesh>
        ))}
        {Array.from({ length: 10 }).map((_, i) => (
            <pointLight key={i} position={[Math.random() * 40 - 20, 1, Math.random() * 40 - 20]} intensity={5} color="#ff4400" distance={10} />
        ))}
        <ambientLight intensity={0.1} color="#ff3300" />
    </group>
);

const BackroomsGenerator: React.FC<{ onPickRemote: () => void }> = ({ onPickRemote }) => {
    const { camera } = useThree();
    const [chunks, setChunks] = useState<any[]>([]);
    const [hasRemote, setHasRemote] = useState(false);
    const [remotePos] = useState(() => Math.random() < 0.25 ? [Math.random() * 20 - 10, 0.2, 30] : null);
    const [startTime] = useState(Date.now());
    const [pitSpawned, setPitSpawned] = useState(false);
    const [pitPos] = useState<[number, number, number]>([0, 0, 80]);

    useEffect(() => {
        const initial = [];
        for (let x = -1; x <= 1; x++) for (let z = -1; z <= 5; z++) initial.push({ x, z, id: `${x}-${z}` });
        setChunks(initial);
    }, []);

    useFrame(() => {
        const cx = Math.floor(camera.position.x / 10);
        const cz = Math.floor(camera.position.z / 10);
        if (chunks.some(c => Math.abs(c.x - cx) > 4 || Math.abs(c.z - cz) > 6)) {
            const next = [];
            for (let x = cx - 2; x <= cx + 2; x++) for (let z = cz - 2; z <= cz + 6; z++) next.push({ x, z, id: `${x}-${z}` });
            setChunks(next);
        }
        if (remotePos && !hasRemote && camera.position.distanceTo(new THREE.Vector3(...remotePos)) < 1.5) {
            setHasRemote(true);
            soundManager.playSfx('/src/textures/Sfx/main/click.mp3', 0.6);
        }
        if (!pitSpawned && Date.now() - startTime > 10000) setPitSpawned(true);
        if (hasRemote && (window as any).isETriggered) { 
            onPickRemote(); 
            (window as any).isETriggered = false; 
        }
    });

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => { if (e.code === 'KeyE') (window as any).isETriggered = true; };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <group>
            {chunks.map(chunk => (
                <group key={chunk.id} position={[chunk.x * 10, 0, chunk.z * 10]}>
                    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#6e633d" /></mesh>
                    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 3, 0]}><planeGeometry args={[10, 10]} /><meshStandardMaterial color="#c4bca2" /></mesh>
                    <pointLight position={[0, 2.8, 0]} intensity={1} color="#fff1c7" distance={8} />
                    {chunk.z % 2 === 0 && <mesh position={[4.9, 1.5, 0]}><boxGeometry args={[0.2, 3, 10]} /><meshStandardMaterial color="#c2b280" /></mesh>}
                    {chunk.x % 2 === 0 && <mesh position={[0, 1.5, 4.9]}><boxGeometry args={[10, 3, 0.2]} /><meshStandardMaterial color="#c2b280" /></mesh>}
                </group>
            ))}
            {remotePos && !hasRemote && (
                <group position={remotePos as [number, number, number]}>
                   <mesh castShadow><boxGeometry args={[0.2, 0.05, 0.4]} /><meshStandardMaterial color="#333" /></mesh>
                   <Text position={[0, 0.4, 0]} fontSize={0.2} color="white">E - PICK UP REMOTE</Text>
                </group>
            )}
            {hasRemote && <pointLight position={[camera.position.x, camera.position.y, camera.position.z]} intensity={2} color="red" />}
            {pitSpawned && <BackroomPit position={pitPos} />}
            <ambientLight intensity={0.3} />
        </group>
    );
};

const PrisonInteractionDispatcher: React.FC<any> = ({ 
    phase, language, hasKey1, setHasKey1, hasKey2, setHasKey2, isDrawerOpen, setIsDrawerOpen, 
    isCellDoorOpen, setIsCellDoorOpen, isArmorDoorOpen, setIsArmorDoorOpen, key2Index, setSubtitle,
    level, onExitCell 
}) => {
    const { camera } = useThree();
    const lastFailTime = useRef(0);

    useFrame((state, delta) => {
        if (level === 'PRISON' && isCellDoorOpen && camera.position.z > 1.9) onExitCell();
        if (level === 'FALLING') {
            camera.position.y -= 15 * delta; // Much faster fall
        }
    });
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (phase !== 'MOBILE') return;
            if (e.code === 'KeyE') {
                const pos = camera.position;
                if (level === 'PRISON') {
                    // 1. Bedside Table (Drawer)
                    if (pos.x < -1 && pos.z > 1) {
                        if (!isDrawerOpen) { 
                            setIsDrawerOpen(true); 
                            soundManager.playSfx('/src/textures/Sfx/office/shell_open.mp3', 0.8); 
                        }
                        else if (!hasKey1) { 
                            setHasKey1(true); 
                            soundManager.playSfx('/src/textures/Sfx/office/key.mp3', 0.8);
                            setSubtitle(language === 'RU' ? 'КЛЮЧ УРОВНЯ 1 ПОЛУЧЕН' : 'LEVEL 1 KEY ACQUIRED'); 
                            setTimeout(() => setSubtitle(null), 3000); 
                        }
                    }
                    // 2. Reader Device
                    if (pos.x > 1.2 && pos.z > 1.2 && !isCellDoorOpen) {
                        if (hasKey1) {
                            setIsCellDoorOpen(true); 
                            soundManager.playSfx('/src/textures/Sfx/office/pass.mp3', 0.8);
                            setSubtitle(language === 'RU' ? 'ДОСТУП РАЗРЕШЕН - УРОВЕНЬ 1' : 'ACCESS GRANTED - LEVEL 1'); 
                            setTimeout(() => setSubtitle(null), 3000);
                        } else {
                            const now = Date.now();
                            if (now - lastFailTime.current > 1000) {
                                soundManager.playSfx('/src/textures/Sfx/office/pass_dont.mp3', 0.6);
                                lastFailTime.current = now;
                                setSubtitle(language === 'RU' ? 'ТРЕБУЕТСЯ КЛЮЧ УРОВНЯ 1' : 'LEVEL 1 KEY REQUIRED');
                                setTimeout(() => setSubtitle(null), 2000);
                            }
                        }
                    }
                    // 3. Computer Cases (Search for Key 2)
                    const pcPositions = [[-3.5, 0, -3], [-3.5, 0, 0], [-3.5, 0, 3], [3.5, 0, -2], [3.5, 0, 2]];
                    pcPositions.forEach((pcPos, i) => {
                        const dist = Math.sqrt((pos.x - pcPos[0])**2 + (pos.z - pcPos[2])**2);
                        if (dist < 1.2 && isCellDoorOpen) {
                            if (i === key2Index && !hasKey2) { 
                                setHasKey2(true); 
                                soundManager.playSfx('/src/textures/Sfx/office/key.mp3', 0.8);
                                setSubtitle(language === 'RU' ? 'КЛЮЧ УРОВНЯ 2 ПОЛУЧЕН' : 'LEVEL 2 KEY ACQUIRED'); 
                                setTimeout(() => setSubtitle(null), 3000); 
                            }
                            else if (i !== key2Index && !hasKey2) { 
                                setSubtitle(language === 'RU' ? 'ЗДЕСЬ НИЧЕГО НЕТ' : 'NOTHING HERE'); 
                                setTimeout(() => setSubtitle(null), 1500); 
                            }
                        }
                    });
                    // 4. Armored Door
                    if (pos.z > 8.5 && !isArmorDoorOpen) {
                        if (hasKey2) {
                            setIsArmorDoorOpen(true); 
                            soundManager.playSfx('/src/textures/Sfx/office/pass.mp3', 0.8);
                            setSubtitle(language === 'RU' ? 'ПРИЯТНОГО ПУТЕШЕСТВИЯ' : 'HAVE A NICE TRIP'); 
                            setTimeout(() => setSubtitle(null), 5000);
                        } else {
                            const now = Date.now();
                            if (now - lastFailTime.current > 1000) {
                                soundManager.playSfx('/src/textures/Sfx/office/pass_dont.mp3', 0.6);
                                lastFailTime.current = now;
                                setSubtitle(language === 'RU' ? 'ТРЕБУЕТСЯ КЛЮЧ УРОВНЯ 2' : 'LEVEL 2 KEY REQUIRED'); 
                                setTimeout(() => setSubtitle(null), 2000);
                            }
                        }
                    }
                }
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [phase, language, hasKey1, hasKey2, isDrawerOpen, isCellDoorOpen, isArmorDoorOpen, key2Index, camera, level]);
    return null;
};

// ═══ MAIN COMPONENT ═══

export const EscapePrison: React.FC = () => {
    const language = useGameStore((s) => s.language);
    const [phase, setPhase] = useState<ScenePhase>('LYING');
    const [subtitle, setSubtitle] = useState<string | null>(null);
    const [isLeaving, setIsLeaving] = useState(false);
    const [cameraHeight, setCameraHeight] = useState(0.5);
    const [hasKey1, setHasKey1] = useState(false);
    const [hasKey2, setHasKey2] = useState(false);
    const [isDrawerOpen, setIsDrawerOpen] = useState(false);
    const [isCellDoorOpen, setIsCellDoorOpen] = useState(false);
    const [isArmorDoorOpen, setIsArmorDoorOpen] = useState(false);
    const [key2Index] = useState(() => Math.floor(Math.random() * 5));
    const [showControlHint, setShowControlHint] = useState(false);
    const [infoStep, setInfoStep] = useState(0);
    const [level, setLevel] = useState<LevelType>('PRISON');
    const [blackoutOpacity, setBlackoutOpacity] = useState(0);

    useEffect(() => { (window as any).isEscapeDoorOpen = isCellDoorOpen; }, [isCellDoorOpen]);

    useEffect(() => {
        if (level === 'BLACKOUT') {
            const sequence = async () => {
                await new Promise(r => setTimeout(r, 3000));
                setLevel('BACKROOMS');
                
                // Start Backrooms music
                soundManager.stopMusic();
                soundManager.startMusic('/src/textures/Sfx/backrooms/backrooms_BG.mp3', 0.4, true);

                let op = 1;
                const fade = setInterval(() => { op -= 0.02; setBlackoutOpacity(Math.max(op, 0)); if (op <= 0) clearInterval(fade); }, 20);
            };
            sequence();
        }
    }, [level]);

    useEffect(() => {
        const runLogic = async () => {
            soundManager.startMusic('/src/textures/Sfx/office/panic.mp3', 0.5, true);
            await new Promise(r => setTimeout(r, 1000));
            setSubtitle(language === 'RU' ? 'Посиди-ка тут, криминал...' : 'Sit tight here, criminal...');
            await new Promise(r => setTimeout(r, 3000));
            setIsLeaving(true); setSubtitle(null);
            await new Promise(r => setTimeout(r, 1000));
            setPhase('STANDING');
            setTimeout(async () => {
                setShowControlHint(true); setInfoStep(0);
                await new Promise(r => setTimeout(r, 3000));
                setInfoStep(1);
                await new Promise(r => setTimeout(r, 800));
                setShowControlHint(false);
                await new Promise(r => setTimeout(r, 500));
                setInfoStep(2); setShowControlHint(true);
                await new Promise(r => setTimeout(r, 5000));
                setShowControlHint(false);
            }, 2000);
            const duration = 2000;
            const start = Date.now();
            const animate = () => {
                const elapsed = Date.now() - start;
                const progress = Math.min(elapsed / duration, 1);
                setCameraHeight(0.5 + progress * 0.9);
                if (progress < 1) requestAnimationFrame(animate);
                else setPhase('MOBILE');
            };
            animate();
        };
        runLogic();
    }, []);

    return (
        <div className="relative w-full h-full bg-black overflow-hidden select-none cursor-crosshair">
            <Canvas shadows>
                <PerspectiveCamera makeDefault position={[0, cameraHeight, 0]} fov={65} />
                <FpsControls active={phase === 'MOBILE' && level !== 'FALLING'} phase={phase} />
                <PrisonInteractionDispatcher 
                    phase={phase} language={language}
                    hasKey1={hasKey1} setHasKey1={setHasKey1}
                    hasKey2={hasKey2} setHasKey2={setHasKey2}
                    isDrawerOpen={isDrawerOpen} setIsDrawerOpen={setIsDrawerOpen}
                    isCellDoorOpen={isCellDoorOpen} setIsCellDoorOpen={setIsCellDoorOpen}
                    isArmorDoorOpen={isArmorDoorOpen} setIsArmorDoorOpen={setIsArmorDoorOpen}
                    key2Index={key2Index} setSubtitle={setSubtitle}
                    level={level}
                    onExitCell={async () => {
                        if (level !== 'PRISON') return;
                        setLevel('FALLING');
                        
                        // Sounds
                        soundManager.playSfx('/src/textures/Sfx/backrooms/scream.mp3', 0.8);
                        setTimeout(() => {
                             soundManager.playSfx('/src/textures/Sfx/backrooms/hit.mp3', 1.0);
                        }, 500);
                        
                        // Start blackout sequence (1s fast transition)
                        let op = 0;
                        const fade = setInterval(() => {
                            op += 0.1; // Faster fade
                            setBlackoutOpacity(Math.min(op, 1));
                            if (op >= 1) {
                                clearInterval(fade);
                                setLevel('BLACKOUT');
                            }
                        }, 100);
                    }}
                />
                <PrisonEnvironment 
                    isLeaving={isLeaving} hasKey1={hasKey1} hasKey2={hasKey2} 
                    isCellDoorOpen={isCellDoorOpen} isArmorDoorOpen={isArmorDoorOpen}
                    isDrawerOpen={isDrawerOpen} key2Index={key2Index}
                    visible={level === 'PRISON' || level === 'FALLING'}
                />
                {level === 'BACKROOMS' && (
                    <BackroomsGenerator 
                        onPickRemote={() => {
                            setLevel('RUINS');
                            soundManager.stopMusic();
                            // No ruins music yet, just sounds
                            soundManager.playSfx('/src/textures/Sfx/cutscene/elevator1/crash_3.mp3', 1.0);
                        }} 
                    />
                )}
                {level === 'RUINS' && <BackroomsRuins />}
                <EffectComposer enableNormalPass={false}>
                    <Bloom luminanceThreshold={0.8} mipmapBlur intensity={0.08} />
                    <Noise opacity={0.005} />
                    <Vignette darkness={0.75} offset={0.45} />
                </EffectComposer>
            </Canvas>
            <div className="absolute inset-0 bg-black pointer-events-none z-1000" style={{ opacity: blackoutOpacity }} />
            <EscapeUI phase={phase} subtitle={subtitle} showControlHint={showControlHint} infoStep={infoStep} hasKey1={hasKey1} hasKey2={hasKey2} visible={level === 'PRISON' || level === 'BACKROOMS'} />
        </div>
    );
};
