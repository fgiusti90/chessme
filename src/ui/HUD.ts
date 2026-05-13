import type { Move, Color, PieceSymbol } from 'chess.js';
import type { GameStatus } from '../game/ChessGame';

export type Mode = 'ai' | 'hotseat';

export interface HudHandlers {
  onNew: () => void;
  onUndo: () => void;
  onFlip: () => void;
  onModeChange: (mode: Mode) => void;
  onLevelChange: (level: number) => void;
}

const WHITE_GLYPH: Record<PieceSymbol, string> = {
  k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙',
};
const BLACK_GLYPH: Record<PieceSymbol, string> = {
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

const LEVEL_NAMES: Array<[number, string]> = [
  [0, 'Principiante'],
  [3, 'Aficionado'],
  [7, 'Casual'],
  [11, 'Intermedio'],
  [15, 'Avanzado'],
  [19, 'Maestro'],
  [20, 'Élite'],
];

function levelName(n: number): string {
  let name = LEVEL_NAMES[0][1];
  for (const [thresh, label] of LEVEL_NAMES) {
    if (n >= thresh) name = label;
  }
  return name;
}

function clearChildren(el: Element) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export class HUD {
  private turnEl = document.getElementById('turn-label')!;
  private turnContainer = document.querySelector('#hud-top .turn') as HTMLElement;
  private statusEl = document.getElementById('status-msg')!;
  private capByWhiteEl = document.getElementById('captured-by-white')!;
  private capByBlackEl = document.getElementById('captured-by-black')!;
  private moveListEl = document.getElementById('move-list')!;
  private levelInput = document.getElementById('ai-level') as HTMLInputElement;
  private levelNameEl = document.getElementById('level-name')!;
  private levelNumEl = document.getElementById('level-num')!;
  private aiPanel = document.getElementById('ai-panel')!;
  private modeBtns = document.querySelectorAll<HTMLButtonElement>('.seg-btn');
  private endDialog = document.getElementById('end-dialog')!;
  private endTitle = document.getElementById('end-title')!;
  private endBody = document.getElementById('end-body')!;

  constructor(handlers: HudHandlers) {
    document.getElementById('btn-new')!.addEventListener('click', () => handlers.onNew());
    document.getElementById('btn-undo')!.addEventListener('click', () => handlers.onUndo());
    document.getElementById('btn-flip')!.addEventListener('click', () => handlers.onFlip());
    document.getElementById('end-new')!.addEventListener('click', () => {
      this.endDialog.classList.add('hidden');
      handlers.onNew();
    });

    this.modeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.modeBtns.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const mode = btn.dataset.mode as Mode;
        this.aiPanel.classList.toggle('hidden', mode !== 'ai');
        handlers.onModeChange(mode);
      });
    });

    this.levelInput.addEventListener('input', () => {
      const v = parseInt(this.levelInput.value, 10);
      this.levelNameEl.textContent = levelName(v);
      this.levelNumEl.textContent = `(${v})`;
      handlers.onLevelChange(v);
    });
    const initLevel = parseInt(this.levelInput.value, 10);
    this.levelNameEl.textContent = levelName(initLevel);
    this.levelNumEl.textContent = `(${initLevel})`;
  }

  setTurn(turn: Color, status: GameStatus) {
    this.turnEl.textContent = `Turno: ${turn === 'w' ? 'Blancas' : 'Negras'}`;
    this.turnContainer.classList.toggle('black', turn === 'b');
    if (status.kind === 'ongoing') {
      this.statusEl.textContent = status.inCheck ? '¡Jaque!' : '';
    } else {
      this.statusEl.textContent = '';
    }
  }

  setBusy(busy: boolean, msg = 'IA pensando…') {
    if (busy) {
      this.statusEl.textContent = msg;
      this.statusEl.style.color = 'var(--accent)';
    } else {
      this.statusEl.style.color = '';
    }
  }

  setHistory(history: Move[]) {
    const byWhite: PieceSymbol[] = [];
    const byBlack: PieceSymbol[] = [];
    for (const m of history) {
      if (!m.captured) continue;
      if (m.color === 'w') byWhite.push(m.captured);
      else byBlack.push(m.captured);
    }
    const sortPieces = (arr: PieceSymbol[]) => {
      const order: Record<PieceSymbol, number> = { q: 0, r: 1, b: 2, n: 3, p: 4, k: 5 };
      return arr.slice().sort((a, b) => order[a] - order[b]);
    };
    this.capByWhiteEl.textContent = sortPieces(byWhite).map((p) => BLACK_GLYPH[p]).join('');
    this.capByBlackEl.textContent = sortPieces(byBlack).map((p) => WHITE_GLYPH[p]).join('');

    clearChildren(this.moveListEl);
    for (let i = 0; i < history.length; i += 2) {
      const num = i / 2 + 1;
      const numLi = document.createElement('li');
      numLi.className = 'num';
      numLi.textContent = `${num}.`;
      const whiteLi = document.createElement('li');
      whiteLi.textContent = history[i].san;
      const blackLi = document.createElement('li');
      blackLi.textContent = history[i + 1]?.san ?? '';
      this.moveListEl.append(numLi, whiteLi, blackLi);
    }
    this.moveListEl.scrollTop = this.moveListEl.scrollHeight;
  }

  showEnd(status: GameStatus) {
    if (status.kind === 'ongoing') return;
    this.endDialog.classList.remove('hidden');
    if (status.kind === 'checkmate') {
      this.endTitle.textContent = '¡Jaque mate!';
      this.endBody.textContent = `Ganaron las ${status.winner === 'w' ? 'blancas' : 'negras'}.`;
    } else if (status.kind === 'stalemate') {
      this.endTitle.textContent = 'Ahogado';
      this.endBody.textContent = 'La partida termina en tablas por ahogado.';
    } else {
      this.endTitle.textContent = 'Tablas';
      const reason = {
        'fifty-move': 'por regla de 50 movimientos',
        'threefold': 'por triple repetición',
        'insufficient': 'por material insuficiente',
        'other': '',
      }[status.reason];
      this.endBody.textContent = `La partida termina en tablas ${reason}`.trim() + '.';
    }
  }

  hideEnd() {
    this.endDialog.classList.add('hidden');
  }
}
