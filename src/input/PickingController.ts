import * as THREE from 'three';
import type { Square } from 'chess.js';
import type { Scene } from '../render/Scene';
import type { Board } from '../render/Board';
import type { PieceMeshes } from '../render/PieceMeshes';

export type PickEvent =
  | { kind: 'square'; square: Square }
  | { kind: 'empty' };

export class PickingController {
  private raycaster = new THREE.Raycaster();
  private mouse = new THREE.Vector2();
  private downAt = { x: 0, y: 0 };
  private enabled = true;
  private handler: (e: PickEvent) => void = () => {};

  constructor(
    private scene: Scene,
    private board: Board,
    private pieces: PieceMeshes,
  ) {
    const canvas = scene.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handleDown);
    canvas.addEventListener('pointerup', this.handleUp);
  }

  onPick(handler: (e: PickEvent) => void) {
    this.handler = handler;
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private handleDown = (ev: PointerEvent) => {
    this.downAt.x = ev.clientX;
    this.downAt.y = ev.clientY;
  };

  private handleUp = (ev: PointerEvent) => {
    if (!this.enabled) return;
    // Only treat as a click if pointer didn't drag significantly (orbit controls).
    const dx = ev.clientX - this.downAt.x;
    const dy = ev.clientY - this.downAt.y;
    if (Math.hypot(dx, dy) > 5) return;
    if (ev.button !== 0) return;

    const rect = this.scene.renderer.domElement.getBoundingClientRect();
    this.mouse.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.mouse, this.scene.camera);

    // Pieces first (so clicking a piece selects its square even if it's tall).
    const pieceHits = this.raycaster.intersectObjects(this.pieces.getPickable(), true);
    if (pieceHits.length > 0) {
      const piece = this.pieces.resolvePiece(pieceHits[0].object);
      if (piece) {
        this.handler({ kind: 'square', square: piece.userData.square as Square });
        return;
      }
    }

    const squareHits = this.raycaster.intersectObjects(this.board.getPickableSquares(), false);
    if (squareHits.length > 0) {
      const sq = squareHits[0].object.userData.square as Square;
      this.handler({ kind: 'square', square: sq });
      return;
    }

    this.handler({ kind: 'empty' });
  };
}
