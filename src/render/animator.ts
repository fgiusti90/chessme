import * as THREE from 'three';
import { Tween, Easing, Group as TweenGroup } from '@tweenjs/tween.js';

const group = new TweenGroup();

/** Drive all active tweens — call once per render frame. */
export function updateAnimator(time: number) {
  group.update(time);
}

/** Move a piece along an arched path from its current position to `to`. */
export function tweenMove(mesh: THREE.Object3D, to: THREE.Vector3, durationMs = 380): Promise<void> {
  const from = mesh.position.clone();
  const peak = Math.max(0.6, from.distanceTo(to) * 0.25);
  const state = { t: 0 };

  return new Promise((resolve) => {
    new Tween(state, group)
      .to({ t: 1 }, durationMs)
      .easing(Easing.Cubic.InOut)
      .onUpdate(() => {
        const u = state.t;
        mesh.position.x = THREE.MathUtils.lerp(from.x, to.x, u);
        mesh.position.z = THREE.MathUtils.lerp(from.z, to.z, u);
        // Parabolic lift: 4*u*(1-u) peaks at u=0.5
        mesh.position.y = 4 * u * (1 - u) * peak;
      })
      .onComplete(() => {
        mesh.position.set(to.x, 0, to.z);
        resolve();
      })
      .start();
  });
}

/** Fade a mesh's materials and shrink it, then resolve when finished. */
export function tweenCapture(mesh: THREE.Object3D, durationMs = 320): Promise<void> {
  const state = { t: 0 };
  // Collect all materials so we can fade them uniformly.
  const mats: { mat: THREE.Material & { opacity: number; transparent: boolean }; orig: number }[] = [];
  mesh.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of ms) {
        const mat = m.clone() as THREE.Material & { opacity: number; transparent: boolean };
        mat.transparent = true;
        if (Array.isArray(obj.material)) {
          // skip array case to keep things simple
        } else {
          obj.material = mat;
        }
        mats.push({ mat, orig: mat.opacity ?? 1 });
      }
    }
  });

  const initialScale = mesh.scale.clone();

  return new Promise((resolve) => {
    new Tween(state, group)
      .to({ t: 1 }, durationMs)
      .easing(Easing.Quadratic.Out)
      .onUpdate(() => {
        const u = state.t;
        for (const { mat, orig } of mats) mat.opacity = orig * (1 - u);
        const s = 1 - u * 0.4;
        mesh.scale.set(initialScale.x * s, initialScale.y * s, initialScale.z * s);
      })
      .onComplete(() => resolve())
      .start();
  });
}

/** Quick "pop in" used when a promoted piece appears. */
export function tweenSpawn(mesh: THREE.Object3D, durationMs = 280): Promise<void> {
  mesh.scale.set(0.01, 0.01, 0.01);
  const state = { t: 0 };
  return new Promise((resolve) => {
    new Tween(state, group)
      .to({ t: 1 }, durationMs)
      .easing(Easing.Back.Out)
      .onUpdate(() => {
        const s = state.t;
        mesh.scale.set(s, s, s);
      })
      .onComplete(() => {
        mesh.scale.set(1, 1, 1);
        resolve();
      })
      .start();
  });
}
