import { Chess, type Move, type Square, type PieceSymbol, type Color } from 'chess.js';

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export type GameStatus =
  | { kind: 'ongoing'; inCheck: boolean }
  | { kind: 'checkmate'; winner: Color }
  | { kind: 'stalemate' }
  | { kind: 'draw'; reason: 'fifty-move' | 'threefold' | 'insufficient' | 'other' };

export interface BoardCell {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

export class ChessGame {
  private chess = new Chess();

  fen(): string {
    return this.chess.fen();
  }

  turn(): Color {
    return this.chess.turn();
  }

  /** 8x8 grid: board()[rank=0..7 from rank 8 down][file=0..7 a..h] */
  board(): (BoardCell | null)[][] {
    return this.chess.board() as (BoardCell | null)[][];
  }

  /** Legal destination squares for a piece at `from`, with metadata. */
  legalMoves(from: Square): Move[] {
    return this.chess.moves({ square: from, verbose: true }) as Move[];
  }

  /** Returns true if a pawn move from→to would trigger promotion. */
  isPromotion(from: Square, to: Square): boolean {
    return this.legalMoves(from).some((m) => m.to === to && m.flags.includes('p'));
  }

  /** Try to make a move; returns the Move if legal, or null. */
  makeMove(from: Square, to: Square, promotion?: PromotionPiece): Move | null {
    try {
      return this.chess.move({ from, to, promotion }) as Move;
    } catch {
      return null;
    }
  }

  /** Returns the move that was undone, or null. */
  undo(): Move | null {
    return this.chess.undo() as Move | null;
  }

  reset() {
    this.chess.reset();
  }

  history(): Move[] {
    return this.chess.history({ verbose: true }) as Move[];
  }

  status(): GameStatus {
    if (this.chess.isCheckmate()) {
      // Whoever is NOT to move just delivered mate.
      const winner: Color = this.chess.turn() === 'w' ? 'b' : 'w';
      return { kind: 'checkmate', winner };
    }
    if (this.chess.isStalemate()) return { kind: 'stalemate' };
    if (this.chess.isInsufficientMaterial()) return { kind: 'draw', reason: 'insufficient' };
    if (this.chess.isThreefoldRepetition()) return { kind: 'draw', reason: 'threefold' };
    if (this.chess.isDraw()) return { kind: 'draw', reason: 'fifty-move' };
    return { kind: 'ongoing', inCheck: this.chess.inCheck() };
  }
}
