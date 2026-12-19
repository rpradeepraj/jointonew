import React, { useMemo } from 'react';
import { Color, DoubleSide } from 'three';
import { garmentFor, hangerParts, shoeFor } from './garments';
import { printTexture } from './textures';

/** One garment on its hanger, neck at the origin. */
export function Garment({ product, colour, withHanger = true }) {
  const g = useMemo(() => garmentFor(product), [product]);
  const h = useMemo(hangerParts, []);
  const map = useMemo(() => printTexture(product.style, colour), [product.style, colour]);
  const edge = useMemo(() => {
    const c = new Color(map ? '#ffffff' : colour);
    return c.getHSL({}).l < 0.16 ? c.offsetHSL(0, 0, 0.06) : c.multiplyScalar(0.8);
  }, [map, colour]);
  return (
    <group>
      <mesh geometry={g.edge} renderOrder={1}>
        <meshStandardMaterial key={map ? 'print' : 'plain'} map={map} color={edge} roughness={0.86} side={DoubleSide} />
      </mesh>
      <mesh geometry={g.fabric}>
        <meshStandardMaterial key={map ? 'print' : 'plain'} map={map} color={map ? '#ffffff' : colour} roughness={0.86} side={DoubleSide} />
      </mesh>
      {g.trim && <mesh geometry={g.trim} renderOrder={2}><meshStandardMaterial color="#efe9dc" roughness={0.4} /></mesh>}
      {withHanger && (
        <>
          <mesh geometry={h.wood}><meshStandardMaterial color="#b98249" roughness={0.6} /></mesh>
          <mesh geometry={h.metal}><meshStandardMaterial color="#d8d3c8" metalness={0.9} roughness={0.3} /></mesh>
        </>
      )}
    </group>
  );
}

function Shoe({ product, colour, mirror }) {
  const g = useMemo(() => shoeFor(product), [product]);
  const grip = useMemo(() => {
    const c = new Color(g.soleColour);
    return c.getHSL({}).l < 0.3 ? c.offsetHSL(0, 0, 0.16) : c.multiplyScalar(0.55);
  }, [g]);
  return (
    <group scale={[1, 1, mirror ? -1 : 1]}>
      {g.upper && <mesh geometry={g.upper}><meshStandardMaterial color={colour} roughness={0.42} side={DoubleSide} /></mesh>}
      {g.sole && <mesh geometry={g.sole}><meshStandardMaterial color={g.soleColour} roughness={0.7} side={DoubleSide} /></mesh>}
      {g.tread && <mesh geometry={g.tread}><meshStandardMaterial color={grip} roughness={0.9} side={DoubleSide} /></mesh>}
      {g.dark && <mesh geometry={g.dark}><meshStandardMaterial color="#1a1512" roughness={1} side={DoubleSide} /></mesh>}
    </group>
  );
}

export function ShoePair({ product, colour }) {
  return (
    <group>
      <group position={[-0.03, 0, 0.07]}><Shoe product={product} colour={colour} /></group>
      <group position={[0.05, 0, -0.07]} rotation-y={0.12}><Shoe product={product} colour={colour} mirror /></group>
    </group>
  );
}
