import type { Square } from 'chess.js';
import { ChessGame, type GameStatus, type PromotionPiece } from './game/ChessGame';
import { StockfishEngine } from './game/StockfishEngine';
import { Scene } from './render/Scene';
import { Board } from './render/Board';
import { PieceMeshes } from './render/PieceMeshes';
import { Highlights } from './render/Highlights';
import { updateAnimator } from './render/animator';
import { PickingController } from './input/PickingController';
import { HUD, type Mode } from './ui/HUD';
import { PromotionDialog } from './ui/PromotionDialog';

const canvas = document.getElementById('scene') as HTMLCanvasElement;
const scene = new Scene(canvas);
const game = new ChessGame();
const board = new Board();
const pieces = new PieceMeshes();
const highlights = new Highlights();
const picking = new PickingController(scene, board, pieces);
const promotion = new PromotionDialog();

scene.scene.add(board.group);
scene.scene.add(pieces.group);
scene.scene.add(highlights.group);

pieces.rebuildFromGame(game);

let mode: Mode = 'ai';
let aiLevel = 5;
let selected: Square | null = null;
let busy = false;
let aiThinkMs = 800;

const stockfish = new StockfishEngine();
let stockfishReady = false;
stockfish.init().then(() => {
  stockfishReady = true;
}).catch((err) => {
  console.warn('Stockfish unavailable:', err);
  // Fall back to hot-seat-only mode
  if (mode === 'ai') {
    const hotseatBtn = document.querySelector<HTMLButtonElement>('.seg-btn[data-mode="hotseat"]');
    hotseatBtn?.click();
    hud.setBusy(true, 'IA no disponible — modo 2 jugadores');
    setTimeout(() => hud.setBusy(false), 4000);
  }
});

const hud = new HUD({
  onNew: () => {
    game.reset();
    pieces.rebuildFromGame(game);
    highlights.clearMoves();
    highlights.showCheck(null);
    selected = null;
    busy = false;
    hud.setTurn(game.turn(), game.status());
    hud.setHistory(game.history());
    hud.hideEnd();
  },
  onUndo: () => {
    if (busy) return;
    // Undo: in AI mode, undo two plies so it remains the player's turn.
    game.undo();
    if (mode === 'ai' && game.history().length > 0) game.undo();
    pieces.rebuildFromGame(game);
    selected = null;
    highlights.clearMoves();
    refreshAfter();
  },
  onFlip: () => scene.flipCamera(),
  onModeChange: (m) => {
    mode = m;
    selected = null;
    highlights.clearMoves();
    // If it's already AI's turn after switching to AI mode, kick it off
    if (mode === 'ai' && game.turn() === 'b') maybeAiMove();
  },
  onLevelChange: (n) => {
    aiLevel = n;
    aiThinkMs = 300 + n * 80;
  },
});

hud.setTurn(game.turn(), game.status());
hud.setHistory(game.history());

picking.onPick(async (e) => {
  if (busy) return;
  if (mode === 'ai' && game.turn() === 'b') return;

  if (e.kind !== 'square') {
    clearSelection();
    return;
  }
  const sq = e.square;
  const cell = findCell(sq);

  if (selected === null) {
    if (cell && cell.color === game.turn()) selectSquare(sq);
    return;
  }

  // selected !== null
  if (sq === selected) {
    clearSelection();
    return;
  }
  // Try move from selected → sq
  const legal = game.legalMoves(selected).find((m) => m.to === sq);
  if (legal) {
    await executePlayerMove(selected, sq);
    return;
  }
  // Switched selection?
  if (cell && cell.color === game.turn()) {
    selectSquare(sq);
  } else {
    clearSelection();
  }
});

function findCell(sq: Square) {
  const b = game.board();
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      if (b[i][j]?.square === sq) return b[i][j];
    }
  }
  return null;
}

function findKingSquare(color: 'w' | 'b'): Square | null {
  const b = game.board();
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 8; j++) {
      const c = b[i][j];
      if (c && c.type === 'k' && c.color === color) return c.square;
    }
  }
  return null;
}

function selectSquare(sq: Square) {
  selected = sq;
  highlights.showLegalMoves(sq, game.legalMoves(sq));
}

function clearSelection() {
  selected = null;
  highlights.clearMoves();
}

async function executePlayerMove(from: Square, to: Square) {
  busy = true;
  highlights.clearMoves();
  selected = null;

  let promo: PromotionPiece | undefined;
  if (game.isPromotion(from, to)) {
    promo = await promotion.ask();
  }

  const move = game.makeMove(from, to, promo);
  if (!move) {
    busy = false;
    return;
  }
  await pieces.applyMove(move);

  refreshAfter();
  busy = false;

  if (game.status().kind === 'ongoing' && mode === 'ai' && game.turn() === 'b') {
    maybeAiMove();
  }
}

async function maybeAiMove() {
  if (mode !== 'ai') return;
  if (game.status().kind !== 'ongoing') return;
  if (!stockfishReady) return;

  busy = true;
  hud.setBusy(true, 'IA pensando…');
  try {
    const uci = await stockfish.bestMove(game.fen(), aiLevel, aiThinkMs);
    const from = uci.slice(0, 2) as Square;
    const to = uci.slice(2, 4) as Square;
    const promo = uci.length > 4 ? (uci[4] as PromotionPiece) : undefined;
    const move = game.makeMove(from, to, promo);
    if (move) await pieces.applyMove(move);
  } catch (err) {
    console.error('AI move failed:', err);
  } finally {
    hud.setBusy(false);
    refreshAfter();
    busy = false;
  }
}

function refreshAfter() {
  const status = game.status();
  hud.setTurn(game.turn(), status);
  hud.setHistory(game.history());
  if (status.kind === 'ongoing' && status.inCheck) {
    const king = findKingSquare(game.turn());
    highlights.showCheck(king);
  } else {
    highlights.showCheck(null);
  }
  if (status.kind !== 'ongoing') hud.showEnd(status as GameStatus);
}

let lastFrame = 0;
function loop(t: number) {
  requestAnimationFrame(loop);
  updateAnimator(t);
  scene.render();
  lastFrame = t;
}
requestAnimationFrame(loop);
void lastFrame; // referenced for future delta-time use
