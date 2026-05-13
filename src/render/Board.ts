import * as THREE from 'three';
import type { Square } from 'chess.js';

export const SQUARE_SIZE = 1;
export const BOARD_HALF = 4 * SQUARE_SIZE;
export const BOARD_TOP_Y = 0;

const LIGHT_WOOD = '#e6c79c';
const DARK_WOOD = '#5b3a22';
const FRAME = '#2a1810';
const FRAME_TRIM = '#3a2418';

/** Convert (file 0-7, rank 0-7) to algebraic square. */
export function toSquare(file: number, rank: number): Square {
  return (String.fromCharCode(97 + file) + (rank + 1)) as Square;
}

/** Convert algebraic square to (file, rank) ints. */
export function fromSquare(sq: Square): { file: number; rank: number } {
  return { file: sq.charCodeAt(0) - 97, rank: parseInt(sq[1], 10) - 1 };
}

/** World-space position of a square center on the board surface. */
export function squareToWorld(sq: Square): THREE.Vector3 {
  const { file, rank } = fromSquare(sq);
  return new THREE.Vector3(file - 3.5, BOARD_TOP_Y, 3.5 - rank);
}

export class Board {
  readonly group = new THREE.Group();
  readonly squareMeshes = new Map<Square, THREE.Mesh>();

  constructor() {
    this.buildFrame();
    this.buildSquares();
    this.buildCoordinates();
  }

  private buildFrame() {
    const frameMat = new THREE.MeshStandardMaterial({
      color: FRAME,
      roughness: 0.6,
      metalness: 0.1,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: FRAME_TRIM,
      roughness: 0.5,
      metalness: 0.15,
    });

    // Base slab under the squares.
    const baseGeom = new THREE.BoxGeometry(10, 0.4, 10);
    const base = new THREE.Mesh(baseGeom, frameMat);
    base.position.y = -0.2;
    base.receiveShadow = true;
    this.group.add(base);

    // Inner trim ring at board level.
    const trimW = 1;
    const sides = [
      { x: 0, z: -4.5, w: 10, d: trimW },
      { x: 0, z: 4.5, w: 10, d: trimW },
      { x: -4.5, z: 0, w: trimW, d: 8 },
      { x: 4.5, z: 0, w: trimW, d: 8 },
    ];
    for (const s of sides) {
      const g = new THREE.BoxGeometry(s.w, 0.05, s.d);
      const m = new THREE.Mesh(g, trimMat);
      m.position.set(s.x, 0.025, s.z);
      m.receiveShadow = true;
      this.group.add(m);
    }
  }

  private buildSquares() {
    const lightMat = new THREE.MeshStandardMaterial({
      color: LIGHT_WOOD,
      roughness: 0.45,
      metalness: 0.0,
    });
    const darkMat = new THREE.MeshStandardMaterial({
      color: DARK_WOOD,
      roughness: 0.55,
      metalness: 0.0,
    });

    const sqGeom = new THREE.BoxGeometry(SQUARE_SIZE, 0.05, SQUARE_SIZE);

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const isLight = (f + r) % 2 === 1;
        const mat = isLight ? lightMat : darkMat;
        const mesh = new THREE.Mesh(sqGeom, mat);
        mesh.position.set(f - 3.5, 0.025, 3.5 - r);
        mesh.receiveShadow = true;
        const sq = toSquare(f, r);
        mesh.userData.square = sq;
        mesh.userData.kind = 'boardSquare';
        this.squareMeshes.set(sq, mesh);
        this.group.add(mesh);
      }
    }
  }

  private buildCoordinates() {
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    const ranks = ['1', '2', '3', '4', '5', '6', '7', '8'];

    for (let f = 0; f < 8; f++) {
      this.group.add(this.makeLabel(files[f], f - 3.5, 4.3));
      this.group.add(this.makeLabel(files[f], f - 3.5, -4.3));
    }
    for (let r = 0; r < 8; r++) {
      this.group.add(this.makeLabel(ranks[r], -4.3, 3.5 - r));
      this.group.add(this.makeLabel(ranks[r], 4.3, 3.5 - r));
    }
  }

  private makeLabel(text: string, x: number, z: number): THREE.Mesh {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = 'rgba(212, 160, 88, 0.85)';
    ctx.font = 'bold 80px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.set(x, 0.055, z);
    return plane;
  }

  /** All square meshes for raycasting. */
  getPickableSquares(): THREE.Mesh[] {
    return Array.from(this.squareMeshes.values());
  }
}
