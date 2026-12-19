import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MathUtils } from 'three';
import { DOOR_Z, HALF } from './layout';
import { floorTexture, glowTexture, signTexture } from './textures';
import { Photo } from './Shelves';
import { SHOP } from '../config';

const H = 3.5;
const MEN = '#24483b';
const WOMEN = '#8c4a3b';
const CREAM = '#efe6d4';
const DISPLAY = "'Bodoni Moda', 'Times New Roman', serif";

const Box = ({ at, size, color, ...m }) => (
  <mesh position={at}><boxGeometry args={size} /><meshStandardMaterial color={color} roughness={0.85} {...m} /></mesh>
);
const Sign = ({ map, at, size, turn = 0 }) => (
  <mesh position={at} rotation-y={turn}><planeGeometry args={size} /><meshBasicMaterial map={map} transparent toneMapped={false} /></mesh>
);

function Doors({ walker }) {
  const l = useRef(), r = useRef();
  useFrame((_, dt) => {
    const open = walker.inside && Math.abs(walker.z - DOOR_Z) < 5.2 ? 1.12 : 0;
    l.current.position.x = MathUtils.damp(l.current.position.x, -0.6 - open, 3.4, dt);
    r.current.position.x = MathUtils.damp(r.current.position.x, 0.6 + open, 3.4, dt);
  });
  const leaf = (ref, s) => (
    <group ref={ref} position={[0.6 * s, 1.3, DOOR_Z]}>
      <mesh><planeGeometry args={[1.16, 2.56]} /><meshStandardMaterial color="#cfe9df" transparent opacity={0.16} roughness={0.05} metalness={0.3} side={DoubleSide} depthWrite={false} /></mesh>
      {[-0.58, 0.58].map((x) => <Box key={x} at={[x, 0, 0]} size={[0.035, 2.6, 0.05]} color="#c99d52" metalness={0.8} roughness={0.35} />)}
      {[-1.28, 1.28].map((y) => <Box key={y} at={[0, y, 0]} size={[1.16, 0.045, 0.05]} color="#c99d52" metalness={0.8} roughness={0.35} />)}
      <Box at={[-0.46 * s, 0, 0.05]} size={[0.028, 0.6, 0.028]} color="#f0d08c" metalness={0.8} roughness={0.25} />
    </group>
  );
  return <>{leaf(l, -1)}{leaf(r, 1)}</>;
}

function Front() {
  const name = useMemo(() => signTexture('front', 1024, 200, null, [[SHOP.name, 128, '#ffe7b4', 600, DISPLAY]]), []);
  const z = DOOR_Z;
  return (
    <group>
      <Box at={[0, 3.35, z]} size={[16, 1.5, 0.3]} color="#17332a" />
      <Sign map={name} at={[0, 2.98, z + 0.17]} size={[2.7, 0.527]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box at={[s * 1.32, 1.3, z]} size={[0.24, 2.6, 0.3]} color="#17332a" />
          <Box at={[s * 2.55, 0.24, z]} size={[2.3, 0.48, 0.3]} color="#17332a" />
          <mesh position={[s * 2.55, 1.54, z]}><planeGeometry args={[2.25, 2.12]} /><meshStandardMaterial color="#cfe9df" transparent opacity={0.1} roughness={0.05} side={DoubleSide} depthWrite={false} /></mesh>
          <Box at={[s * 5.9, 1.3, z]} size={[4.4, 2.6, 0.3]} color="#17332a" />
          <Planter at={[s * 1.95, 0, z + 0.75]} />
          <mesh position={[s * 2.6, 2.2, z + 0.17]}><planeGeometry args={[3, 3]} /><meshBasicMaterial map={glowTexture()} color="#ffcf87" transparent opacity={0.16} depthWrite={false} /></mesh>
        </group>
      ))}
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.01, z + 8]}><planeGeometry args={[40, 16]} /><meshStandardMaterial color="#3a4a45" roughness={0.95} /></mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, z + 1.6]}><planeGeometry args={[5, 4]} /><meshBasicMaterial map={glowTexture()} color="#ffd694" transparent opacity={0.5} depthWrite={false} /></mesh>
    </group>
  );
}

function Planter({ at }) {
  return (
    <group position={at}>
      <mesh position-y={0.24}><cylinderGeometry args={[0.22, 0.17, 0.48, 18]} /><meshStandardMaterial color="#c26a4a" roughness={0.9} /></mesh>
      {Array.from({ length: 11 }, (_, i) => {
        const a = i * 2.4, tilt = 0.18 + (i % 4) * 0.14;
        return (
          <group key={i} position-y={0.46} rotation={[0, a, 0]}>
            <mesh position={[Math.sin(tilt) * 0.34, Math.cos(tilt) * 0.34, 0]} rotation-z={-tilt} scale={[0.075, 0.36, 0.018]}>
              <sphereGeometry args={[1, 8, 8]} /><meshStandardMaterial color={i % 2 ? '#3f7a56' : '#2f6446'} roughness={0.8} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Counter({ z, onCounter }) {
  const sign = useMemo(() => signTexture('desk', 1024, 220, null, [[SHOP.name, 130, '#ffe7b4', 600, DISPLAY]]), []);
  const screen = useMemo(() => signTexture('pos', 256, 160, '#0d2a20', [['Tap to', 40, '#8fe0a6', 600], ['check out', 40, '#8fe0a6', 600]]), []);
  return (
    <group position={[0, 0, z]}>
      <group
        onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onCounter(); }}
        onPointerOver={() => { document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { document.body.style.cursor = ''; }}
      >
        <Box at={[0, 0.5, 0]} size={[3.4, 1, 0.7]} color="#1d3e32" />
        {Array.from({ length: 22 }, (_, i) => <Box key={i} at={[-1.62 + i * 0.154, 0.5, 0.36]} size={[0.05, 0.96, 0.03]} color="#2c5848" />)}
        <Box at={[0, 1.02, 0]} size={[3.6, 0.06, 0.84]} color="#b88450" roughness={0.5} />
        <group position={[0.75, 1.05, 0]} rotation-y={-0.25}>
          <Box at={[0, 0.12, -0.05]} size={[0.06, 0.24, 0.04]} color="#26282b" />
          <Box at={[0, 0.36, 0]} size={[0.56, 0.37, 0.035]} color="#26282b" />
          <mesh position={[0, 0.36, 0.02]}><planeGeometry args={[0.52, 0.325]} /><meshBasicMaterial map={screen} toneMapped={false} /></mesh>
        </group>
        {[-1.1, -0.72].map((x, i) => (
          <group key={x} position={[x, 1.05, 0.02]} rotation-y={0.2 - i * 0.35}>
            <Box at={[0, 0.19 - i * 0.03, 0]} size={[0.3, 0.38 - i * 0.06, 0.15]} color={i ? '#c8573b' : '#e8dcc0'} />
            <mesh position={[0, 0.38 - i * 0.06, 0]}><torusGeometry args={[0.065, 0.006, 6, 18, Math.PI]} /><meshStandardMaterial color="#4b3524" /></mesh>
          </group>
        ))}
      </group>
      <Sign map={sign} at={[0, 2.5, -2.1]} size={[4.4, 0.94]} />
      <mesh position={[0, 2.4, -2.15]}><planeGeometry args={[7, 3]} /><meshBasicMaterial map={glowTexture()} color="#ffd08a" transparent opacity={0.28} depthWrite={false} /></mesh>
    </group>
  );
}

export default function Interior({ plan, walker, onLook, onCounter }) {
  const len = DOOR_Z - plan.endZ;
  const mid = (DOOR_Z + plan.endZ) / 2;
  const floor = useMemo(floorTexture, []);
  const banner = (text) => signTexture(`zone${text}`, 1024, 200, '#17332a', [[text, 120, '#ffe7b4', 600, DISPLAY]]);

  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, mid]}><planeGeometry args={[HALF * 2, len]} /><meshStandardMaterial map={floor} roughness={0.55} /></mesh>
      {/* runner carpet */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.006, mid + 0.8]}><planeGeometry args={[1.7, len - 5]} /><meshStandardMaterial color="#2c5646" roughness={1} /></mesh>
      {[-0.8, 0.8].map((x) => <mesh key={x} rotation-x={-Math.PI / 2} position={[x, 0.009, mid + 0.8]}><planeGeometry args={[0.03, len - 5]} /><meshStandardMaterial color="#d8b472" roughness={1} /></mesh>)}

      <Box at={[-HALF - 0.05, H / 2, mid]} size={[0.1, H, len]} color={MEN} />
      <Box at={[HALF + 0.05, H / 2, mid]} size={[0.1, H, len]} color={WOMEN} />
      <Box at={[0, H / 2, plan.endZ]} size={[HALF * 2, H, 0.1]} color="#17332a" />
      <Box at={[0, H + 0.05, mid]} size={[HALF * 2, 0.1, len]} color={CREAM} emissive={CREAM} emissiveIntensity={0.42} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <Box at={[s * (HALF - 0.02), 0.09, mid]} size={[0.04, 0.18, len]} color={CREAM} />
          <Box at={[s * (HALF - 0.12), 2.82, mid]} size={[0.24, 0.05, len]} color="#b88450" />
          <mesh position={[s * (HALF - 0.16), 2.785, mid]}><boxGeometry args={[0.1, 0.012, len]} /><meshBasicMaterial color="#ffe6b8" toneMapped={false} /></mesh>
          <mesh position={[s * 1.7, H - 0.02, mid]}><boxGeometry args={[0.09, 0.02, len - 0.6]} /><meshBasicMaterial color="#fff2d6" toneMapped={false} /></mesh>
        </group>
      ))}

      {plan.zones.map((z) => (
        <group key={z.id}>
          <group position={[0, 2.86, z.from + 0.55]}>
            {[-0.8, 0.8].map((x) => <Box key={x} at={[x, 0.42, 0]} size={[0.012, 0.5, 0.012]} color="#c99d52" metalness={0.8} />)}
            <Box at={[0, 0, 0]} size={[2.14, 0.44, 0.04]} color="#c99d52" metalness={0.7} roughness={0.4} />
            <Sign map={banner(z.label)} at={[0, 0, 0.025]} size={[2.08, 0.38]} />
          </group>
          {[[-1, z.men, 'Men'], [1, z.women, 'Women']].filter(([, n]) => n).map(([s, n, who]) => (
            <Sign key={who} turn={-s * Math.PI / 2} at={[s * (HALF - 0.02), 3.12, z.from - n]} size={[2.6, 0.42]}
              map={signTexture(`who${who}${z.id}`, 1024, 166, null, [[`${who}’s ${z.label}`, 104, '#f7e6c4', 600, DISPLAY]])} />
          ))}
          {[-1, 1].map((s) => <Planter key={s} at={[s * (HALF - 0.45), 0, z.to - 0.7]} />)}
        </group>
      ))}

      {plan.frames.map((f) => (
        <group key={f.look.id} position={[f.side * HALF, 0, f.z]} rotation-y={-f.side * Math.PI / 2}>
          <mesh position={[0, 1.6, 0.012]}><planeGeometry args={[2.6, 3]} /><meshBasicMaterial map={glowTexture()} color="#ffdca6" transparent opacity={0.35} depthWrite={false} /></mesh>
          <Photo src={f.look.photo} width={1.3} height={1.733} position={[0, 1.6, 0.06]} onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onLook(f.look.id); }} />
          <Sign map={signTexture(`look${f.look.id}${f.look.name}`, 512, 96, '#fbf6ea', [[f.look.name, 46, '#1d2b24', 600]])} at={[0, 0.5, 0.08]} size={[0.96, 0.18]} />
        </group>
      ))}

      <Counter z={plan.counterZ} onCounter={onCounter} />
      <Front />
      <Doors walker={walker} />
    </group>
  );
}
