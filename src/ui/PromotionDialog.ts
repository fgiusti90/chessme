import type { PromotionPiece } from '../game/ChessGame';

export class PromotionDialog {
  private el = document.getElementById('promotion-dialog')!;

  constructor() {
    this.el.querySelectorAll<HTMLButtonElement>('.promo-options button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const piece = btn.dataset.piece as PromotionPiece;
        this.resolve?.(piece);
      });
    });
  }

  private resolve?: (piece: PromotionPiece) => void;

  ask(): Promise<PromotionPiece> {
    this.el.classList.remove('hidden');
    return new Promise((resolve) => {
      this.resolve = (piece) => {
        this.el.classList.add('hidden');
        this.resolve = undefined;
        resolve(piece);
      };
    });
  }
}
