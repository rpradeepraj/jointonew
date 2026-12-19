import React, { useEffect, useLayoutEffect, useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { Garment } from '../store3d/Item';
import { fitTop } from './fitted';
import { disposeUniforms, photoUniforms, wearOn } from './bodyMaterial';

/** Orthographic camera where one unit is one photo pixel. */
function PhotoCamera({ width, height }) {
  const { camera, size, invalidate } = useThree();
  useLayoutEffect(() => {
    camera.zoom = size.width / width;
    camera.position.set(width / 2, height / 2, 4000);
    camera.near = 1; camera.far = 9000;
    camera.updateProjectionMatrix();
    invalidate();
  }, [camera, size, width, height, invalidate]);
  return null;
}

export default function FitCanvas({ body, canvas, top, fit, onReady }) {
  const shape = useMemo(() => (top ? fitTop(body, top.product, fit) : null), [body, top, fit]);
  useEffect(() => () => { shape?.fabric.dispose(); shape?.edge.dispose(); shape?.trim?.dispose(); }, [shape]);
  const uniforms = useMemo(() => photoUniforms(body, canvas), [body, canvas]);
  useEffect(() => () => disposeUniforms(uniforms), [uniforms]);
  const patch = useMemo(() => wearOn(uniforms), [uniforms]);
  if (shape) {
    uniforms.uArmR.value = shape.armRadius;
    uniforms.uArms.value.forEach((v, i) => { if (shape.arms[i]) v.copy(shape.arms[i]); else v.set(-9e4, -9e4, -9e4, -9e4); });
  }
  return (
    <Canvas
      orthographic flat frameloop="demand" dpr={[1, 2]} gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }}
      onCreated={({ gl }) => onReady(gl.domElement)}
    >
      <PhotoCamera width={body.width} height={body.height} />
      <hemisphereLight args={['#ffffff', '#a39a90', 1.9]} />
      <directionalLight position={[-900, 1400, 1300]} intensity={1.7} />
      {shape && <group position={[fit.x, fit.y, 0]}><Garment key={top.product.id} patch={patch} product={top.product} colour={top.hex} shape={shape} withHanger={false} /></group>}
    </Canvas>
  );
}
