import * as THREE from 'three';
import type { Move, Square, PieceSymbol, Color } from 'chess.js';
import { ChessGame } from '../game/ChessGame';
import { buildPiece3D } from './pieces/geometry';
import { squareToWorld } from './Board';
import { tweenMove, tweenCapture, tweenSpawn } from './animator';

export class PieceMeshes {
  readonly group = new THREE.Group();
  private meshes = new Map<Square, THREE.Group>();

  rebuildFromGame(game: ChessGame) {
    for (const m of this.meshes.values()) this.group.remove(m);
    this.meshes.clear();
    const board = game.board();
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        const cell = board[i][j];
        if (!cell) continue;
        this.spawn(cell.square, cell.type, cell.color);
      }
    }
  }

  private spawn(sq: Square, type: PieceSymbol, color: Color): THREE.Group {
    const mesh = buildPiece3D(type, color);
    mesh.userData.kind = 'piece';
    mesh.userData.square = sq;
    mesh.userData.type = type;
    mesh.userData.color = color;
    const pos = squareToWorld(sq);
    mesh.position.copy(pos);
    if (type === 'n') {
      mesh.rotation.y = color === 'w' ? -Math.PI / 2 : Math.PI / 2;
    }
    this.meshes.set(sq, mesh);
    this.group.add(mesh);
    return mesh;
  }

  /** Return all top-level meshes pickable by raycaster. */
  getPickable(): THREE.Object3D[] {
    return Array.from(this.meshes.values());
  }

  getMeshAt(sq: Square): THREE.Group | undefined {
    return this.meshes.get(sq);
  }

  /** Find the top-level piece group an Object3D belongs to. */
  resolvePiece(obj: THREE.Object3D): THREE.Group | null {
    let cur: THREE.Object3D | null = obj;
    while (cur) {
      if (cur.userData?.kind === 'piece') return cur as THREE.Group;
      cur = cur.parent;
    }
    return null;
  }

  /** Animate the move (incl. castling, en passant, promotion). */
  async applyMove(move: Move): Promise<void> {
    const fromSq = move.from as Square;
    const toSq = move.to as Square;
    const primary = this.meshes.get(fromSq);
    if (!primary) {
      console.warn('No mesh at', fromSq, 'for move', move);
      return;
    }

    const captureTasks: Promise<void>[] = [];

    // En passant: captured pawn sits on the file of `to` but on the rank of `from`.
    if (move.flags.includes('e')) {
      const epSq = (toSq[0] + fromSq[1]) as Square;
      const captured = this.meshes.get(epSq);
      if (captured) {
        this.meshes.delete(epSq);
        captureTasks.push(this.removeWithFade(captured));
      }
    } else if (move.captured) {
      const captured = this.meshes.get(toSq);
      if (captured) {
        this.meshes.delete(toSq);
        captureTasks.push(this.removeWithFade(captured));
      }
    }

    // Castling: rook also moves
    let rookTask: Promise<void> | null = null;
    if (move.flags.includes('k') || move.flags.includes('q')) {
      const rank = fromSq[1];
      const rookFrom = (move.flags.includes('k') ? `h${rank}` : `a${rank}`) as Square;
      const rookTo = (move.flags.includes('k') ? `f${rank}` : `d${rank}`) as Square;
      const rookMesh = this.meshes.get(rookFrom);
      if (rookMesh) {
        this.meshes.delete(rookFrom);
        this.meshes.set(rookTo, rookMesh);
        rookMesh.userData.square = rookTo;
        rookTask = tweenMove(rookMesh, squareToWorld(rookTo), 360);
      }
    }

    // Move primary piece
    this.meshes.delete(fromSq);
    this.meshes.set(toSq, primary);
    primary.userData.square = toSq;
    const primaryTask = tweenMove(primary, squareToWorld(toSq));

    await Promise.all([primaryTask, rookTask, ...captureTasks].filter(Boolean) as Promise<void>[]);

    // Promotion: replace primary mesh with promoted piece.
    if (move.flags.includes('p') && move.promotion) {
      this.group.remove(primary);
      this.meshes.delete(toSq);
      const color: Color = move.color;
      const replacement = this.spawn(toSq, move.promotion as PieceSymbol, color);
      await tweenSpawn(replacement);
    }
  }

  private async removeWithFade(mesh: THREE.Group): Promise<void> {
    await tweenCapture(mesh);
    this.group.remove(mesh);
    mesh.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry?.dispose?.();
      }
    });
  }
}
