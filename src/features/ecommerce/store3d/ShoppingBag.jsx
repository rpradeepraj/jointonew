import React, { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DoubleSide, MathUtils, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { signTexture } from './textures';

export const BAG_DIST = 1.2;
const W = 0.3, H = 0.34, D = 0.15;
const PAPER = '#e4cfa4';
const goal = new Vector3();
const cloth = new RoundedBoxGeometry(0.24, 0.12, 0.045, 2, 0.018);
const box = new RoundedBoxGeometry(0.22, 0.1, 0.09, 1, 0.004);

/** Where the bag sits in front of the camera: at your side, or held open to receive something. */
export function bagPose(camera, size, open) {
  const vh = 2 * BAG_DIST * Math.tan(MathUtils.degToRad(camera.fov / 2));
  const vw = vh * (size.width / size.height);
  const wide = size.width >= 820;
  if (open) return { x: 0, y: -vh * (wide ? 0.3 : 0.2), s: wide ? 1.05 : 0.95 };
  return wide ? { x: vw / 2 - 0.15, y: -vh / 2 + 0.13, s: 0.55 } : { x: vw / 2 - 0.08, y: -vh / 2 + vh * 0.215, s: 0.36 };
}

/** The customer's own paper bag. It comes along, fills up, and opens the bag list when tapped. */
export default function ShoppingBag({ lines, open, walker, onOpen }) {
  const ref = useRef();
  const squash = useRef(0);
  const was = useRef(false);
  const { camera, size } = useThree();
  const logo = useMemo(() => signTexture('baglogo', 512, 300, null, [['KVP', 170, '#24483b', 600, "'Bodoni Moda', 'Times New Roman', serif"], ['Smart Shop', 62, '#24483b', 600]]), []);
  // One entry per piece, newest last, so the bag visibly fills.
  const inside = lines.flatMap((l) => Array.from({ length: Math.min(l.qty, 3) }, () => ({
    shoes: l.product.type === 'shoes', hex: l.product.colours.find((c) => c.name === l.colour)?.hex || '#999999'
  }))).slice(-6);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), g = ref.current;
    const p = bagPose(camera, size, open);
    if (was.current && !open) squash.current = 1; // something just landed
    was.current = open;
    squash.current = MathUtils.damp(squash.current, 0, 5, dt);
    const t = clock.elapsedTime;
    const bob = Math.sin(walker.steps * 4.2) * 0.012 * Math.min(1, Math.abs(walker.speed));
    goal.set(p.x, p.y + bob, -BAG_DIST);
    const k = 1 - Math.exp(-9 * dt);
    g.userData.at = (g.userData.at || goal.clone().setY(goal.y - 0.6)).lerp(goal, k);
    g.position.copy(g.userData.at).applyEuler(camera.rotation).add(camera.position);
    const s = MathUtils.lerp(g.scale.x / (g.userData.sq || 1), p.s, k);
    g.userData.sq = 1 + Math.sin(squash.current * 9) * squash.current * 0.07;
    g.scale.set(s * g.userData.sq, s * (2 - g.userData.sq), s);
    g.rotation.order = 'YXZ';
    g.rotation.set(0.24, camera.rotation.y + (open ? 0 : -0.3), Math.sin(t * 1.4) * 0.012 + MathUtils.clamp(walker.speed * 0.018, -0.09, 0.09));
  });

  const side = (at, args, turn = 0) => (
    <mesh position={at} rotation-y={turn}><planeGeometry args={args} /><meshStandardMaterial color={PAPER} roughness={0.95} side={DoubleSide} /></mesh>
  );
  return (
    <group
      ref={ref} scale={0.5}
      onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onOpen(); }}
      onPointerOver={(e) => { e.stopPropagation(); document.body.style.cursor = 'pointer'; }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      {side([0, 0, D / 2], [W, H])}
      {side([0, 0, -D / 2], [W, H])}
      {side([-W / 2, 0, 0], [D, H], Math.PI / 2)}
      {side([W / 2, 0, 0], [D, H], Math.PI / 2)}
      <mesh position={[0, -H / 2, 0]} rotation-x={Math.PI / 2}><planeGeometry args={[W, D]} /><meshStandardMaterial color="#b79f74" side={DoubleSide} /></mesh>
      <mesh position={[0, -0.02, D / 2 + 0.002]}><planeGeometry args={[0.24, 0.14]} /><meshBasicMaterial map={logo} transparent toneMapped={false} /></mesh>
      {/* a darker band inside the mouth makes it read as open */}
      <mesh position={[0, H / 2 - 0.02, -D / 2 + 0.002]}><planeGeometry args={[W, 0.06]} /><meshBasicMaterial color="#a98f61" /></mesh>
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, H / 2 - 0.01, (s * D) / 2]} rotation-x={s * 0.14}>
          <torusGeometry args={[0.07, 0.0055, 8, 24, Math.PI]} /><meshStandardMaterial color="#24483b" roughness={0.8} />
        </mesh>
      ))}
      {inside.map((it, i) => (
        <mesh key={i} geometry={it.shoes ? box : cloth}
          position={[((i * 37) % 5 - 2) * 0.012, H / 2 - 0.045 + i * 0.012, D / 2 - 0.035 - (i % 3) * 0.036]}
          rotation={[-0.1, 0, ((i * 13) % 7 - 3) * 0.045]}>
          <meshStandardMaterial color={it.hex} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
