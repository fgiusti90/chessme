/**
 * Wraps a Stockfish web worker. The engine is loaded inside a blob worker that
 * `importScripts()` the CDN-hosted stockfish.js v10 (pure JS, ~3000 ELO).
 *
 * No build-time bundling needed. If the CDN fails, `init()` rejects and the
 * caller should disable AI mode gracefully.
 */
const STOCKFISH_CDN = 'https://cdn.jsdelivr.net/npm/stockfish.js@10.0.2/stockfish.js';

type Listener = (line: string) => void;

export class StockfishEngine {
  private worker: Worker | null = null;
  private listeners: Set<Listener> = new Set();
  private ready = false;

  async init(): Promise<void> {
    if (this.ready) return;
    const blob = new Blob(
      [`importScripts('${STOCKFISH_CDN}');`],
      { type: 'application/javascript' },
    );
    const worker = new Worker(URL.createObjectURL(blob));
    this.worker = worker;
    worker.onmessage = (e: MessageEvent) => {
      const line = typeof e.data === 'string' ? e.data : String(e.data);
      for (const l of this.listeners) l(line);
    };
    worker.onerror = (e) => {
      console.error('Stockfish worker error:', e.message || e);
    };

    await this.waitFor('uciok', () => this.send('uci'), 4000);
    await this.waitFor('readyok', () => this.send('isready'), 2000);
    this.ready = true;
  }

  private send(cmd: string) {
    this.worker?.postMessage(cmd);
  }

  private addListener(fn: Listener) {
    this.listeners.add(fn);
  }

  private removeListener(fn: Listener) {
    this.listeners.delete(fn);
  }

  private waitFor(token: string, send: () => void, timeoutMs: number): Promise<void> {
    return new Promise((resolve, reject) => {
      const onLine = (line: string) => {
        if (line.includes(token)) {
          this.removeListener(onLine);
          clearTimeout(t);
          resolve();
        }
      };
      this.addListener(onLine);
      const t = setTimeout(() => {
        this.removeListener(onLine);
        reject(new Error(`Stockfish timeout waiting for "${token}"`));
      }, timeoutMs);
      send();
    });
  }

  /**
   * Returns a UCI move string like "e2e4" or "e7e8q".
   * `skillLevel` is 0-20 (Stockfish UCI skill).
   * `thinkMs` is wall-clock think time per move.
   */
  async bestMove(fen: string, skillLevel: number, thinkMs: number): Promise<string> {
    if (!this.ready || !this.worker) {
      throw new Error('Stockfish not initialised');
    }
    const level = Math.max(0, Math.min(20, Math.round(skillLevel)));
    return new Promise<string>((resolve, reject) => {
      const onLine = (line: string) => {
        if (line.startsWith('bestmove')) {
          const move = line.split(/\s+/)[1];
          this.removeListener(onLine);
          clearTimeout(t);
          if (!move || move === '(none)') {
            reject(new Error('Stockfish returned no move'));
          } else {
            resolve(move);
          }
        }
      };
      this.addListener(onLine);
      const t = setTimeout(() => {
        this.removeListener(onLine);
        reject(new Error('Stockfish bestMove timeout'));
      }, thinkMs + 5000);
      this.send('ucinewgame');
      this.send(`setoption name Skill Level value ${level}`);
      this.send(`position fen ${fen}`);
      this.send(`go movetime ${thinkMs}`);
    });
  }

  destroy() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    this.listeners.clear();
  }
}
