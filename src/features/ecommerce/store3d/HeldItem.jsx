import React, { useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';
import { HALF } from './layout';
import { Garment, ShoePair } from './Item';
import { BAG_DIST, bagPose } from './ShoppingBag';

const goal = new Vector3();

/** The item in your hands: lifts off the rail, floats to you, and turns when dragged. */
export default function HeldItem({ product, colour, slot, walker, drop }) {
  const ref = useRef(); // follows the camera
  const item = useRef(); // turns in your hands
  const veil = useRef();
  const fall = useRef(0); // seconds since it was let go over the bag
  const { camera, size } = useThree();
  const shoes = product.type === 'shoes';

  useLayoutEffect(() => {
    walker.held = true;
    walker.spin = 0;
    walker.tilt = 0;
    const g = ref.current;
    if (slot) g.position.set(slot.side * (HALF - 0.5), shoes ? 1.2 : 1.96, slot.z);
    else g.position.copy(camera.position);
    g.rotation.set(0, camera.rotation.y, 0);
    item.current.rotation.set(0, slot ? -slot.side * Math.PI / 2 - camera.rotation.y : 0, 0);
    return () => { walker.held = false; };
    // Restart the lift only when a different product is picked up.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.id]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05), g = ref.current;
    const dist = 1.5;
    const vh = 2 * dist * Math.tan(MathUtils.degToRad(camera.fov / 2));
    const vw = vh * (size.width / size.height);
    const wide = size.width >= 820;
    // Centre it in the space the product panel leaves free.
    const x = wide ? -vw * (220 / size.width) : 0;
    const centre = wide ? -vh * 0.03 : vh * 0.23;
    const scale = (wide ? Math.min(1, vw * 0.62) : Math.min(vh * 0.36, vw * 0.85)) * (shoes ? 2.1 : 1);
    const y = centre + (shoes ? -0.08 * scale : 0.265 * scale) + Math.sin(clock.elapsedTime * 1.3) * 0.008;

    fall.current = drop ? fall.current + dt : 0;
    if (drop) {
      // Over the open bag first, then down inside it.
      const b = bagPose(camera, size, true);
      const small = b.s * (shoes ? 0.75 : 0.27);
      const inside = fall.current > 0.42;
      goal.set(b.x, b.y + b.s * (inside ? (shoes ? -0.1 : 0.06) : (shoes ? 0.3 : 0.5)), -BAG_DIST).applyEuler(camera.rotation).add(camera.position);
      const q = 1 - Math.exp(-(inside ? 13 : 10) * dt);
      g.position.lerp(goal, q);
      g.scale.setScalar(MathUtils.lerp(g.scale.x, small, q));
    } else {
      goal.set(x, y, -dist).applyEuler(camera.rotation).add(camera.position);
      const k = 1 - Math.exp(-5.5 * dt);
      g.position.lerp(goal, k);
      g.scale.setScalar(MathUtils.lerp(g.scale.x, scale, k));
    }
    const rest = drop ? 0 : walker.spin + Math.sin(clock.elapsedTime * 0.7) * 0.22 + (shoes ? -0.75 : 0);
    g.rotation.y = camera.rotation.y;
    const r = item.current.rotation;
    r.y = MathUtils.damp(r.y, rest, 6, dt);
    r.x = MathUtils.damp(r.x, (shoes ? 0.42 : 0) + (drop ? 0 : walker.tilt * (shoes ? 1 : 0.35)), 7, dt);

    veil.current.position.set(0, 0, -2.6).applyEuler(camera.rotation).add(camera.position);
    veil.current.rotation.copy(camera.rotation);
    veil.current.material.opacity = MathUtils.damp(veil.current.material.opacity, drop ? 0.3 : 0.62, 4, dt);
  });

  return (
    <>
      <mesh ref={veil} renderOrder={20}><planeGeometry args={[14, 9]} /><meshBasicMaterial color="#06120d" transparent opacity={0} depthWrite={false} fog={false} toneMapped={false} /></mesh>
      <group ref={ref}>
        <group ref={item}>{shoes ? <ShoePair product={product} colour={colour} /> : <Garment product={product} colour={colour} />}</group>
      </group>
    </>
  );
}
