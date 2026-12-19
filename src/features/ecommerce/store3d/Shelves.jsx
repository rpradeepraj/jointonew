import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { HALF } from './layout';
import { Garment, ShoePair } from './Item';
import { glowTexture, photoTexture, signTexture } from './textures';
import { offPercent, rupees } from '../utils/pricing';

const folded = new RoundedBoxGeometry(0.3, 0.05, 0.26, 2, 0.02);
const shoeBox = new RoundedBoxGeometry(0.34, 0.12, 0.22, 1, 0.006);
const BRASS = { color: '#c99d52', metalness: 0.85, roughness: 0.32 };

export function Photo({ src, width, height, position, frame = '#c99d52', onClick, children }) {
  const [map, setMap] = useState(null);
  useEffect(() => {
    let live = true;
    photoTexture(src).then((t) => { if (live) setMap(t); });
    return () => { live = false; };
  }, [src]);
  return (
    <group position={position} onClick={onClick}>
      <mesh><boxGeometry args={[width + 0.05, height + 0.05, 0.03]} /><meshStandardMaterial color={frame} metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0, 0, 0.018]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial key={map ? 'photo' : 'blank'} map={map} color={map ? '#ffffff' : '#d9d2c3'} toneMapped={false} />
      </mesh>
      {children}
    </group>
  );
}

function PriceCard({ product }) {
  const { map, sticker } = useMemo(() => {
    const price = product.was ? `${rupees(product.price)}   was ${rupees(product.was)}` : rupees(product.price);
    const tag = product.stock <= 0 ? 'SOLD OUT' : product.was ? `${offPercent(product)}% OFF` : '';
    return {
      map: signTexture(`card:${product.id}:${price}`, 512, 168, '#fbf6ea', [[product.name, 46, '#1d2b24', 600], [price, 50, product.was ? '#b3321f' : '#1d2b24', 700]]),
      sticker: tag && signTexture(`tag:${tag}`, 256, 84, product.stock <= 0 ? '#33363a' : '#c8371f', [[tag, 46, '#ffffff', 700]])
    };
  }, [product]);
  return (
    <>
      <mesh position={[0.52, 0.98, 0.07]} rotation-x={-0.12}><planeGeometry args={[0.8, 0.2625]} /><meshBasicMaterial map={map} toneMapped={false} /></mesh>
      {sticker && <mesh position={[0.73, 2.03, 0.11]} rotation-z={-0.06}><planeGeometry args={[0.38, 0.125]} /><meshBasicMaterial map={sticker} toneMapped={false} /></mesh>}
    </>
  );
}

function Slot({ slot, walker, heldId, onPick }) {
  const { product, side, z } = slot;
  const front = useRef();
  const behind = useRef();
  const [hover, setHover] = useState(false);
  const shoes = product.type === 'shoes';
  const held = heldId === product.id;
  const main = product.colours[0].hex;
  const alt = (i) => product.colours[i % product.colours.length].hex;

  useFrame(({ clock }, dt) => {
    if (!front.current || Math.abs(z - walker.z) > 9) return;
    const near = Math.exp(-(((z - walker.z) / 1.6) ** 2));
    const t = clock.elapsedTime;
    // Clothes stir as you walk past them.
    const stir = MathUtils.clamp(walker.speed * 0.11, -0.5, 0.5) * near * side;
    const f = front.current;
    f.rotation.y = MathUtils.damp(f.rotation.y, (hover ? Math.sin(t * 2.4) * 0.3 : Math.sin(t * 0.8 + z) * 0.025) + stir + (shoes ? -0.8 : 0), 5, dt);
    f.position.z = MathUtils.damp(f.position.z, (shoes ? 0.24 : 0.5) + (hover ? 0.14 : 0), 7, dt);
    if (behind.current) behind.current.rotation.y = MathUtils.damp(behind.current.rotation.y, stir * 0.7, 4, dt);
  });

  const pick = (e) => { e.stopPropagation(); if (e.delta < 8) onPick(product); };
  const over = (e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; };
  const out = () => { setHover(false); document.body.style.cursor = ''; };
  useEffect(() => () => { document.body.style.cursor = ''; }, []);

  return (
    <group position={[side * HALF, 0, z]} rotation-y={-side * Math.PI / 2}>
      {/* wash of light on the wall */}
      <mesh position={[0, 1.75, 0.012]}><planeGeometry args={[2.5, 2.7]} /><meshBasicMaterial map={glowTexture()} color="#ffdca6" transparent opacity={0.3} depthWrite={false} /></mesh>

      <group onClick={pick} onPointerOver={over} onPointerOut={out}>
        <mesh position={[0, 1.35, 0.35]}><boxGeometry args={[1.9, 1.75, 0.6]} /><meshBasicMaterial colorWrite={false} depthWrite={false} /></mesh>
        <Photo src={product.images[0]} width={0.72} height={0.9} position={[0.52, 1.62, 0.05]} />
        <PriceCard product={product} />

        {shoes ? (
          <>
            {[1.2, 0.62].map((y) => (
              <group key={y} position={[-0.42, y, 0.2]}>
                <mesh><boxGeometry args={[0.92, 0.035, 0.42]} /><meshStandardMaterial color="#b88450" roughness={0.6} /></mesh>
                <mesh position={[0, -0.022, 0.2]}><boxGeometry args={[0.9, 0.01, 0.012]} /><meshBasicMaterial color="#ffe2ad" toneMapped={false} /></mesh>
              </group>
            ))}
            <group ref={front} position={[-0.42, 1.22, 0.24]} scale={1.75} visible={!held}><ShoePair product={product} colour={main} /></group>
            {[0, 1].map((i) => (
              <group key={i} position={[-0.64 + i * 0.44, 0.64, 0.22]} rotation-y={-0.75}><ShoePair product={product} colour={alt(i + 1)} /></group>
            ))}
            {[0, 1, 2, 3].map((i) => (
              <mesh key={i} geometry={shoeBox} position={[-0.6 + (i % 2) * 0.37, 0.07 + Math.floor(i / 2) * 0.125, 0.2]}><meshStandardMaterial color={i % 3 ? '#e6dcc6' : '#2c5646'} roughness={0.9} /></mesh>
            ))}
          </>
        ) : (
          <>
            <mesh position={[-0.42, 2.17, 0.3]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.011, 0.011, 0.6, 8]} /><meshStandardMaterial {...BRASS} /></mesh>
            <group ref={front} position={[-0.42, 1.96, 0.5]} visible={!held}><Garment product={product} colour={main} /></group>
            <group ref={behind} position={[-0.42, 1.96, 0]}>
              <group position-z={0.31}><Garment product={product} colour={alt(1)} /></group>
              <group position-z={0.14}><Garment product={product} colour={alt(2)} /></group>
            </group>
            <mesh position={[0, 0.5, 0.24]}><boxGeometry args={[1.86, 0.045, 0.46]} /><meshStandardMaterial color="#b88450" roughness={0.6} /></mesh>
            {[-0.66, -0.26, 0.26, 0.66].map((x, s) => Array.from({ length: 4 - (s % 2) }, (_, i) => (
              <mesh key={`${s}${i}`} geometry={folded} position={[x, 0.55 + i * 0.052, 0.24]} rotation-y={((i * 7 + s) % 3 - 1) * 0.03}>
                <meshStandardMaterial color={alt(s)} roughness={0.9} />
              </mesh>
            )))}
          </>
        )}
      </group>
    </group>
  );
}

export default function Shelves({ plan, walker, heldId, onPick }) {
  return (
    <>
      {plan.slots.map((s) => <Slot key={s.product.id} slot={s} walker={walker} heldId={heldId} onPick={onPick} />)}
      {/* one long brass rail per wall section */}
      {plan.zones.filter((z) => z.id !== 'shoes').flatMap((z) => [[-1, z.men], [1, z.women]].filter(([, n]) => n).map(([side, n]) => (
        <mesh key={`${z.id}${side}`} position={[side * (HALF - 0.06), 2.17, z.from - n]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.016, 0.016, n * 2, 8]} /><meshStandardMaterial {...BRASS} />
        </mesh>
      )))}
    </>
  );
}
