import * as THREE from 'three';
import type { Square, Move } from 'chess.js';
import { squareToWorld } from './Board';

const MOVE_COLOR = '#7ed957';
const CAPTURE_COLOR = '#e85a3a';
const SELECT_COLOR = '#d4a058';
const CHECK_COLOR = '#ff3a3a';

export class Highlights {
  readonly group = new THREE.Group();
  private discs: THREE.Mesh[] = [];
  private selectRing: THREE.Mesh | null = null;
  private checkRing: THREE.Mesh | null = null;

  private moveDiscGeom = new THREE.CircleGeometry(0.18, 32);
  private captureRingGeom = new THREE.RingGeometry(0.36, 0.45, 32);
  private selectRingGeom = new THREE.RingGeometry(0.44, 0.50, 32);

  private moveMat = new THREE.MeshBasicMaterial({
    color: MOVE_COLOR,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
  });
  private captureMat = new THREE.MeshBasicMaterial({
    color: CAPTURE_COLOR,
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
  });
  private selectMat = new THREE.MeshBasicMaterial({
    color: SELECT_COLOR,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  private checkMat = new THREE.MeshBasicMaterial({
    color: CHECK_COLOR,
    transparent: true,
    opacity: 0.75,
    depthWrite: false,
  });

  showLegalMoves(from: Square, moves: Move[]) {
    this.clearMoves();

    const selPos = squareToWorld(from);
    const ring = new THREE.Mesh(this.selectRingGeom, this.selectMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(selPos.x, 0.06, selPos.z);
    this.group.add(ring);
    this.selectRing = ring;

    for (const m of moves) {
      const p = squareToWorld(m.to as Square);
      const isCap = m.flags.includes('c') || m.flags.includes('e');
      const mesh = new THREE.Mesh(
        isCap ? this.captureRingGeom : this.moveDiscGeom,
        isCap ? this.captureMat : this.moveMat,
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(p.x, 0.06, p.z);
      this.group.add(mesh);
      this.discs.push(mesh);
    }
  }

  clearMoves() {
    if (this.selectRing) {
      this.group.remove(this.selectRing);
      this.selectRing = null;
    }
    for (const d of this.discs) this.group.remove(d);
    this.discs = [];
  }

  showCheck(kingSquare: Square | null) {
    if (this.checkRing) {
      this.group.remove(this.checkRing);
      this.checkRing = null;
    }
    if (!kingSquare) return;
    const p = squareToWorld(kingSquare);
    const ring = new THREE.Mesh(this.selectRingGeom, this.checkMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(p.x, 0.058, p.z);
    this.group.add(ring);
    this.checkRing = ring;
  }
}
