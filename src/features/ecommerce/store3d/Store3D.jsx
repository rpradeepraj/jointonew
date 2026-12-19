import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { PMREMGenerator } from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { planStore } from './layout';
import CameraRig, { createWalker, walkerActions } from './CameraRig';
import Interior from './Interior';
import Shelves from './Shelves';
import HeldItem from './HeldItem';
import ShoppingBag from './ShoppingBag';

function Lights() {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.3;
    pmrem.dispose();
    return () => { scene.environment = null; env.dispose(); };
  }, [gl, scene]);
  return (
    <>
      <hemisphereLight args={['#fff1da', '#6b4a30', 0.8]} />
      {/* one lamp aimed at each wall, one from the front */}
      <directionalLight position={[6, 4.5, 7]} intensity={1.7} color="#ffe9c9" />
      <directionalLight position={[-6, 4.5, 7]} intensity={1.7} color="#ffe9c9" />
      <directionalLight position={[0, 4, -10]} intensity={0.5} />
    </>
  );
}

/**
 * The walk-in shop. `controls` receives { enter, visit, visitProduct, looks, counter, face, ahead, step }.
 */
export default function Store3D({ products, looks, controls, held, onPick, onLook, onCounter, onPlace, onFail, paused, bag, showBag, onBag }) {
  const plan = useMemo(() => planStore(products, looks), [products, looks]);
  const walker = useRef(null);
  if (!walker.current) walker.current = createWalker();
  const w = walker.current;
  w.plan = plan;
  const actions = useMemo(() => walkerActions(w), [w]);
  const box = useRef(null);
  // Leaving the view also drops the WebGL context; only report a loss while on screen.
  const live = useRef(true);
  useEffect(() => { live.current = true; return () => { live.current = false; }; }, []);

  useEffect(() => { controls.current = actions; return () => { controls.current = null; }; }, [controls, actions]);

  useEffect(() => {
    const el = box.current;
    let last = null;
    const down = (e) => { last = [e.clientX, e.clientY]; };
    const move = (e) => {
      if (!last || (e.pointerType === 'mouse' && !e.buttons)) return;
      if (w.inside) actions.drag(e.clientX - last[0], e.clientY - last[1]);
      last = [e.clientX, e.clientY];
    };
    const up = () => { last = null; };
    const wheel = (e) => { e.preventDefault(); if (w.inside) actions.wheel(Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX); };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    el.addEventListener('wheel', wheel, { passive: false });
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      el.removeEventListener('wheel', wheel);
    };
  }, [actions, w]);

  return (
    <div className="ks-stage" ref={box} aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={paused ? 'never' : 'always'}
        camera={{ fov: 50, near: 0.1, far: 60 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => gl.domElement.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (live.current) onFail(); })}
      >
        <color attach="background" args={['#0c1d17']} />
        <fog attach="fog" args={['#1c2b22', 14, 46]} />
        <Lights />
        <CameraRig walker={w} onPlace={onPlace} />
        <Interior plan={plan} walker={w} onLook={onLook} onCounter={onCounter} />
        <Shelves plan={plan} walker={w} heldId={held?.product.id} onPick={onPick} />
        {(showBag || held?.drop) && <ShoppingBag lines={bag} open={!!held?.drop} walker={w} onOpen={onBag} />}
        {held && (
          <HeldItem product={held.product} colour={held.colour} drop={held.drop} walker={w} slot={plan.slots.find((s) => s.product.id === held.product.id)} />
        )}
      </Canvas>
    </div>
  );
}
