import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import { DOOR_Z, EYE, HALF, SLOT, START_Z } from './layout';

/**
 * Shared, mutable walking state. React reads it through `onPlace`; everything
 * that moves every frame reads it directly.
 */
export function createWalker() {
  return { z: START_Z, x: 0, yaw: 0, speed: 0, steps: 0, tz: START_Z, look: 0, mode: 'walk', side: -1, inside: false, held: false, spin: 0, tilt: 0, plan: null, wide: 1 };
}

const clampZ = (w) => {
  const { slots, counterZ } = w.plan;
  if (w.mode === 'wall' && slots.length) {
    const mine = slots.filter((s) => s.side === w.side);
    const pool = mine.length ? mine : slots;
    return MathUtils.clamp(w.tz, Math.min(...pool.map((s) => s.z)) - 0.3, Math.max(...pool.map((s) => s.z)) + 0.3);
  }
  return MathUtils.clamp(w.tz, counterZ + 3, w.inside ? DOOR_Z - 1.2 : START_Z);
};

export const walkerActions = (w) => ({
  enter() { w.inside = true; w.mode = 'walk'; w.look = 0; w.tz = DOOR_Z - 1.2; },
  visit(type) {
    let { side } = w;
    const zone = w.plan.zones.find((z) => z.id === type);
    if (!zone) return;
    const count = side < 0 ? zone.men : zone.women;
    if (!count) side = -side;
    w.inside = true; w.mode = 'wall'; w.side = side; w.look = 0;
    const shown = Math.min(side < 0 ? zone.men || zone.women : zone.women || zone.men, w.wide);
    w.tz = zone.from - (SLOT * shown) / 2;
  },
  visitProduct(id) {
    const slot = w.plan.slots.find((s) => s.product.id === id);
    if (!slot) return;
    w.inside = true; w.mode = 'wall'; w.side = slot.side; w.look = 0; w.tz = slot.z;
  },
  looks() { if (w.plan.lookZ === null) return; w.inside = true; w.mode = 'walk'; w.look = 0; w.tz = w.plan.lookZ + 1.6; },
  counter() { w.inside = true; w.mode = 'walk'; w.look = 0; w.tz = w.plan.counterZ + 3.2; },
  face(side) {
    if (w.mode === 'wall' && w.side === side) { w.mode = 'walk'; w.look = 0; return; }
    w.mode = 'wall'; w.side = side;
    // Line up with the nearest section, so you never face a bare wall.
    const gap = (z) => Math.max(w.z - z.from, z.to - w.z, 0);
    const near = w.plan.zones.filter((z) => (side < 0 ? z.men : z.women)).sort((a, b) => gap(a) - gap(b))[0];
    if (near) {
      const count = side < 0 ? near.men : near.women;
      const half = (SLOT * Math.min(count, w.wide)) / 2;
      w.tz = MathUtils.clamp(w.tz, near.from - count * SLOT + half, near.from - half);
    }
    w.tz = clampZ(w);
  },
  ahead() { w.mode = 'walk'; w.look = 0; },
  /** dir: +1 deeper into the shop / next product to the right, -1 the other way. */
  step(dir) {
    w.tz += w.mode === 'wall' ? dir * SLOT * w.side : -dir * 2.4;
    w.tz = clampZ(w);
  },
  drag(dx, dy) {
    if (w.held) { w.spin += dx * 0.011; w.tilt = MathUtils.clamp(w.tilt + dy * 0.011, -2.1, 1.1); return; }
    if (w.mode === 'wall') w.tz -= dx * 0.009 * w.side;
    else { w.look = MathUtils.clamp(w.look + dx * 0.0032, -1.1, 1.1); w.tz += dy * 0.016; }
    w.tz = clampZ(w);
  },
  wheel(dy) {
    if (w.held) return;
    w.tz -= MathUtils.clamp(dy, -120, 120) * 0.009;
    w.tz = clampZ(w);
  }
});

export default function CameraRig({ walker: w, onPlace }) {
  const { camera, size } = useThree();

  useEffect(() => {
    const aspect = size.width / size.height;
    w.wide = aspect > 1.3 ? 4 : aspect > 0.85 ? 2 : 1;
    camera.fov = aspect < 0.85 ? 58 : 50;
    camera.updateProjectionMatrix();
  }, [size, camera, w]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const gap = w.tz - w.z;
    const move = MathUtils.clamp(gap * (1 - Math.exp(-3 * dt)), -6.5 * dt, 6.5 * dt);
    w.z += move;
    w.speed = MathUtils.damp(w.speed, move / dt, 6, dt);
    w.steps += Math.abs(move);

    const wall = w.mode === 'wall';
    // Look where you're going on long walks, then turn to the shelf on arrival.
    const turn = wall ? (gap < -2.6 ? 0.22 : 1) : 0;
    const yaw = wall ? -w.side * (Math.PI / 2) * turn : w.look;
    w.yaw = MathUtils.damp(w.yaw, yaw, 3.6, dt);
    w.x = MathUtils.damp(w.x, wall ? -w.side * (w.wide === 1 ? 0.75 : HALF - 1.5) * turn : 0, 3, dt);

    const bob = Math.min(1, Math.abs(w.speed) / 2.5);
    camera.position.set(w.x, EYE + Math.sin(w.steps * 4.2) * 0.022 * bob, w.z);
    camera.rotation.set(0, w.yaw, Math.sin(w.steps * 2.1) * 0.003 * bob, 'YXZ');

    const zone = w.plan.zones.find((z) => w.z <= z.from + 0.7 && w.z > z.to - 0.7);
    const place = !w.inside ? 'outside'
      : w.z < w.plan.counterZ + 4.4 ? 'counter'
        : w.plan.lookZ !== null && w.z < w.plan.lookZ + 2 ? 'looks'
          : zone?.id || 'entrance';
    const tag = `${place}|${w.mode}|${w.side}`;
    if (tag !== w.tag) { w.tag = tag; onPlace({ place, mode: w.mode, side: w.side }); }
  });
  return null;
}
