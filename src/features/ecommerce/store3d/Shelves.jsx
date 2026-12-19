import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { HALF } from './layout';
import { Garment, ShoePair } from './Item';
import { glowTexture, photoTexture, signTexture } from './textures';
import { offPercent, rupees } from '../utils/pricing';

const folded = new RoundedBoxGeometry(0.3, 0.05, 0.26, 2, 0.02);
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
      <mesh position={[0.6, 1.03, 0.07]} rotation-x={-0.12}><planeGeometry args={[0.76, 0.249]} /><meshBasicMaterial map={map} toneMapped={false} /></mesh>
      {sticker && <mesh position={[0.76, 2.02, 0.11]} rotation-z={-0.06}><planeGeometry args={[0.38, 0.125]} /><meshBasicMaterial map={sticker} toneMapped={false} /></mesh>}
    </>
  );
}

// Wall space of one product, left to right: up to three colours, then the photo.
const SPREAD = 0.34;
const pieceX = (i, n) => -0.47 + (i - (n - 1) / 2) * SPREAD;
const SHOE_SHELVES = [1.46, 0.93, 0.4];

/** One pickable piece. Its invisible tap box never overlaps the next one's. */
function Piece({ product, colour, side, z, walker, hidden, at, box, boxAt, rest = 0, scale = 1, lift = 0.16, onPick, children }) {
  const ref = useRef();
  const [hover, setHover] = useState(false);
  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g || Math.abs(z - walker.z) > 9) return;
    const near = Math.exp(-(((z - walker.z) / 1.6) ** 2));
    // Clothes stir as you walk past them.
    const stir = MathUtils.clamp(walker.speed * 0.11, -0.5, 0.5) * near * side;
    g.rotation.y = MathUtils.damp(g.rotation.y, rest * (hover ? 0.2 : 1) + stir + Math.sin(clock.elapsedTime * 0.8 + z + at[0] * 4) * 0.025, 6, dt);
    g.position.z = MathUtils.damp(g.position.z, at[2] + (hover ? lift : 0), 8, dt);
  });
  useEffect(() => () => { document.body.style.cursor = ''; }, []);
  return (
    <group>
      <group ref={ref} position={at} rotation-y={rest} scale={scale} visible={!hidden}>{children}</group>
      <mesh
        position={boxAt}
        onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onPick(product, colour.name); }}
        onPointerOver={(e) => { e.stopPropagation(); setHover(true); document.body.style.cursor = 'pointer'; }}
        onPointerOut={() => { setHover(false); document.body.style.cursor = ''; }}
      >
        <boxGeometry args={box} /><meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
    </group>
  );
}

function Slot({ slot, walker, held, onPick }) {
  const { product, side, z } = slot;
  const shoes = product.type === 'shoes';
  const { colours } = product;
  const hanging = colours.slice(0, 3);
  const isHeld = (c) => held?.product.id === product.id && held.colourName === c.name;
  const common = { product, side, z, walker, onPick };

  return (
    <group position={[side * HALF, 0, z]} rotation-y={-side * Math.PI / 2}>
      {/* wash of light on the wall */}
      <mesh position={[0, 1.75, 0.012]}><planeGeometry args={[2.5, 2.7]} /><meshBasicMaterial map={glowTexture()} color="#ffdca6" transparent opacity={0.3} depthWrite={false} /></mesh>

      <group onClick={(e) => { e.stopPropagation(); if (e.delta < 8) onPick(product); }} onPointerOver={() => { document.body.style.cursor = 'pointer'; }} onPointerOut={() => { document.body.style.cursor = ''; }}>
        <Photo src={product.images[0]} width={0.66} height={0.825} position={[0.6, 1.64, 0.05]} />
        <PriceCard product={product} />
      </group>

      {shoes ? SHOE_SHELVES.map((y, i) => {
        const colour = colours[i % colours.length];
        return (
          <group key={y}>
            <mesh position={[-0.42, y, 0.22]}><boxGeometry args={[0.96, 0.035, 0.44]} /><meshStandardMaterial color="#b88450" roughness={0.6} /></mesh>
            <mesh position={[-0.42, y - 0.022, 0.43]}><boxGeometry args={[0.94, 0.01, 0.012]} /><meshBasicMaterial color="#ffe2ad" toneMapped={false} /></mesh>
            <Piece {...common} colour={colour} hidden={i < colours.length && isHeld(colour)} at={[-0.42, y + 0.02, 0.22]} scale={1.65} rest={-0.8} box={[0.96, 0.5, 0.5]} boxAt={[-0.42, y + 0.23, 0.24]}>
              <ShoePair product={product} colour={colour.hex} />
            </Piece>
          </group>
        );
      }) : (
        <>
          {hanging.map((c, i) => (
            <group key={c.name}>
              <mesh position={[pieceX(i, hanging.length), 2.17, 0.2]} rotation-x={Math.PI / 2}><cylinderGeometry args={[0.009, 0.009, 0.4, 8]} /><meshStandardMaterial {...BRASS} /></mesh>
              <Piece {...common} colour={c} hidden={isHeld(c)} at={[pieceX(i, hanging.length), 1.995, 0.34]} scale={0.84} rest={hanging.length > 1 ? 1.02 : 0} lift={0.3}
                box={[hanging.length > 1 ? SPREAD : 0.8, 1, 0.5]} boxAt={[pieceX(i, hanging.length), 1.68, 0.36]}>
                <Garment product={product} colour={c.hex} />
              </Piece>
            </group>
          ))}
          <mesh position={[0, 0.5, 0.24]}><boxGeometry args={[1.86, 0.045, 0.46]} /><meshStandardMaterial color="#b88450" roughness={0.6} /></mesh>
          {[-0.69, -0.23, 0.23, 0.69].map((x, n) => {
            const c = colours[n % colours.length];
            return (
              <Piece key={x} {...common} colour={c} at={[x, 0.55, 0.24]} lift={0.08} box={[0.46, 0.36, 0.5]} boxAt={[x, 0.66, 0.26]}>
                {Array.from({ length: 4 - (n % 2) }, (_, i) => (
                  <mesh key={i} geometry={folded} position={[0, i * 0.052, 0]} rotation-y={((i * 7 + n) % 3 - 1) * 0.03}><meshStandardMaterial color={c.hex} roughness={0.9} /></mesh>
                ))}
              </Piece>
            );
          })}
        </>
      )}
    </group>
  );
}

export default function Shelves({ plan, walker, held, onPick }) {
  return (
    <>
      {plan.slots.map((s) => <Slot key={s.product.id} slot={s} walker={walker} held={held} onPick={onPick} />)}
      {/* one long brass rail per wall section */}
      {plan.zones.filter((z) => z.id !== 'shoes').flatMap((z) => [[-1, z.men], [1, z.women]].filter(([, n]) => n).map(([side, n]) => (
        <mesh key={`${z.id}${side}`} position={[side * (HALF - 0.06), 2.17, z.from - n]} rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.016, 0.016, n * 2, 8]} /><meshStandardMaterial {...BRASS} />
        </mesh>
      )))}
    </>
  );
}
