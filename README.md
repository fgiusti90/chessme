# chessme

Un juego de ajedrez 3D que corre en el navegador, con piezas Staunton clásicas, oponente IA (Stockfish) y modo dos jugadores en la misma máquina.

## Requisitos

- Node.js 18+ (usa la versión LTS)
- Un navegador moderno (Chrome, Firefox, Edge, Safari)
- Conexión a internet la primera vez (descarga Stockfish desde CDN)

## Cómo correrlo

```bash
npm install
npm run dev
```

Abrí `http://localhost:5173` en el navegador.

## Cómo jugar

- **Click** en una pieza propia para seleccionarla. Las casillas legales se iluminan en verde; las capturas, en rojo.
- **Click** en una casilla iluminada para mover.
- **Click derecho + drag** o **drag** sobre el fondo para orbitar la cámara. **Scroll** para hacer zoom.
- **Promoción**: cuando un peón llega a la última fila, se abre un diálogo para elegir la pieza.

### Controles del panel lateral

- **vs IA / 2 jugadores**: alterna entre jugar contra Stockfish o pasar el mouse entre dos jugadores.
- **Nivel IA**: del 0 (Principiante) al 20 (Élite).
- **Nueva partida**: reinicia el tablero.
- **Deshacer**: en modo IA deshace dos jugadas (la tuya y la de la IA); en hot-seat deshace una.
- **Girar tablero**: cambia el punto de vista al otro lado.

## Arquitectura

- `src/game/ChessGame.ts` — wrapper sobre `chess.js` (reglas, FEN, historial, status).
- `src/game/StockfishEngine.ts` — Stockfish 10 corriendo en Web Worker via CDN.
- `src/render/Scene.ts` — escena Three.js, cámara, luces, OrbitControls.
- `src/render/Board.ts` — tablero 8×8 con marco y coordenadas.
- `src/render/pieces/geometry.ts` — piezas Staunton procedurales (LatheGeometry + ExtrudeGeometry para el caballo).
- `src/render/PieceMeshes.ts` — sincronización entre estado de ajedrez y meshes 3D.
- `src/render/Highlights.ts` — overlays de movimientos legales / jaque.
- `src/render/animator.ts` — tweens de movimiento, captura, promoción.
- `src/input/PickingController.ts` — raycasting para clicks.
- `src/ui/HUD.ts` + `src/ui/PromotionDialog.ts` — DOM overlay.
- `src/main.ts` — ensambla todo.

## Build

```bash
npm run build      # type-check + build estático en dist/
npm run preview    # servir dist/ localmente
```

## Por qué Stockfish via CDN

Stockfish se carga desde `cdn.jsdelivr.net` dentro de un Web Worker generado en tiempo de ejecución (sin bundler hacks, sin archivos a copiar). Si no hay internet, el modo IA se desactiva con un aviso y podés seguir jugando hot-seat.

## Licencia

MIT
