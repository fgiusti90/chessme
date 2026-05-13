import * as THREE from 'three';
import type { PieceSymbol, Color } from 'chess.js';
import { pieceMaterial } from './materials';

const SEGMENTS = 48;

/** Build a LatheGeometry from a list of [radius, height] points. */
function lathe(profile: [number, number][]): THREE.LatheGeometry {
  const points = profile.map(([x, y]) => new THREE.Vector2(x, y));
  const geom = new THREE.LatheGeometry(points, SEGMENTS);
  geom.computeVertexNormals();
  return geom;
}

const PAWN_PROFILE: [number, number][] = [
  [0.00, 0.00],
  [0.30, 0.00],
  [0.32, 0.04],
  [0.30, 0.08],
  [0.22, 0.12],
  [0.17, 0.20],
  [0.16, 0.30],
  [0.20, 0.34],
  [0.16, 0.38],
  [0.13, 0.44],
  [0.13, 0.48],
  [0.20, 0.54],
  [0.22, 0.60],
  [0.22, 0.66],
  [0.18, 0.72],
  [0.10, 0.76],
  [0.00, 0.78],
];

const ROOK_PROFILE: [number, number][] = [
  [0.00, 0.00],
  [0.34, 0.00],
  [0.36, 0.04],
  [0.34, 0.08],
  [0.26, 0.14],
  [0.24, 0.20],
  [0.23, 0.55],
  [0.26, 0.58],
  [0.30, 0.62],
  [0.30, 0.66],
  [0.27, 0.70],
  [0.27, 0.78],
  [0.00, 0.78],
];

const BISHOP_PROFILE: [number, number][] = [
  [0.00, 0.00],
  [0.32, 0.00],
  [0.34, 0.04],
  [0.32, 0.08],
  [0.22, 0.14],
  [0.18, 0.24],
  [0.16, 0.34],
  [0.21, 0.38],
  [0.16, 0.42],
  [0.14, 0.50],
  [0.18, 0.58],
  [0.22, 0.66],
  [0.22, 0.74],
  [0.18, 0.82],
  [0.12, 0.88],
  [0.06, 0.92],
  [0.00, 0.94],
];

const QUEEN_PROFILE: [number, number][] = [
  [0.00, 0.00],
  [0.36, 0.00],
  [0.38, 0.04],
  [0.36, 0.08],
  [0.26, 0.14],
  [0.22, 0.24],
  [0.20, 0.36],
  [0.25, 0.40],
  [0.20, 0.44],
  [0.17, 0.52],
  [0.20, 0.62],
  [0.24, 0.72],
  [0.28, 0.82],
  [0.30, 0.88],
  [0.34, 0.91],
  [0.32, 0.95],
  [0.20, 0.95],
  [0.18, 0.99],
  [0.00, 0.99],
];

const KING_PROFILE: [number, number][] = [
  [0.00, 0.00],
  [0.38, 0.00],
  [0.40, 0.04],
  [0.38, 0.08],
  [0.28, 0.14],
  [0.24, 0.24],
  [0.22, 0.38],
  [0.27, 0.42],
  [0.22, 0.46],
  [0.19, 0.54],
  [0.22, 0.64],
  [0.26, 0.74],
  [0.30, 0.84],
  [0.34, 0.92],
  [0.38, 0.96],
  [0.36, 1.00],
  [0.22, 1.00],
  [0.20, 1.04],
  [0.00, 1.04],
];

const KNIGHT_HEIGHT = 0.86;

function knightShape(): THREE.Shape {
  const s = new THREE.Shape();
  // Side profile of a stylized horse head, facing +X (right).
  // Coordinates are (x = forward-back, y = up-down). Drawn counter-clockwise.
  s.moveTo(-0.28, 0.00);
  s.lineTo(0.30, 0.00);
  s.lineTo(0.34, 0.06);
  s.lineTo(0.30, 0.12);
  s.lineTo(0.22, 0.16);
  s.lineTo(0.18, 0.22);
  s.lineTo(0.22, 0.30);    // jaw
  s.lineTo(0.34, 0.36);    // chin under muzzle
  s.lineTo(0.40, 0.44);    // muzzle tip
  s.lineTo(0.38, 0.52);    // upper muzzle
  s.lineTo(0.30, 0.58);    // nose ridge
  s.lineTo(0.24, 0.62);    // brow
  s.lineTo(0.26, 0.70);    // forehead
  s.lineTo(0.22, 0.76);    // ear front
  s.lineTo(0.18, KNIGHT_HEIGHT - 0.02); // ear tip front
  s.lineTo(0.12, KNIGHT_HEIGHT);        // ear tip
  s.lineTo(0.06, 0.78);    // ear back
  s.lineTo(-0.02, 0.74);   // mane peak
  s.lineTo(-0.10, 0.70);   // mane
  s.lineTo(-0.16, 0.62);   // neck back upper
  s.lineTo(-0.20, 0.48);   // neck back mid
  s.lineTo(-0.24, 0.30);   // neck back lower
  s.lineTo(-0.30, 0.16);   // back lower
  s.lineTo(-0.32, 0.08);
  s.lineTo(-0.28, 0.00);
  return s;
}

function buildKnight(color: Color): THREE.Group {
  const group = new THREE.Group();
  const mat = pieceMaterial(color);

  // Base — small cylinder so the knight sits like the other pieces.
  const baseProfile: [number, number][] = [
    [0.00, 0.00],
    [0.34, 0.00],
    [0.36, 0.04],
    [0.34, 0.08],
    [0.26, 0.14],
    [0.22, 0.18],
    [0.00, 0.18],
  ];
  const base = new THREE.Mesh(lathe(baseProfile), mat);
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Head — extruded side profile, centered side-to-side.
  const headGeom = new THREE.ExtrudeGeometry(knightShape(), {
    depth: 0.36,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 12,
  });
  headGeom.translate(0, 0.12, -0.18); // sit on top of base, center on z
  headGeom.computeVertexNormals();
  const head = new THREE.Mesh(headGeom, mat);
  head.castShadow = true;
  head.receiveShadow = true;
  group.add(head);

  return group;
}

function buildRook(color: Color): THREE.Group {
  const group = new THREE.Group();
  const mat = pieceMaterial(color);

  const body = new THREE.Mesh(lathe(ROOK_PROFILE), mat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // 4 battlements on top
  const merlonGeom = new THREE.BoxGeometry(0.10, 0.08, 0.10);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const m = new THREE.Mesh(merlonGeom, mat);
    m.position.set(Math.cos(angle) * 0.18, 0.82, Math.sin(angle) * 0.18);
    m.castShadow = true;
    group.add(m);
  }
  return group;
}

function buildPiece(profile: [number, number][], color: Color, finial?: THREE.Object3D): THREE.Group {
  const group = new THREE.Group();
  const mat = pieceMaterial(color);
  const body = new THREE.Mesh(lathe(profile), mat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  if (finial) group.add(finial);
  return group;
}

function bishopFinial(color: Color): THREE.Mesh {
  const mat = pieceMaterial(color);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 16), mat);
  ball.position.y = 0.97;
  ball.castShadow = true;
  return ball;
}

function queenCrown(color: Color): THREE.Group {
  const g = new THREE.Group();
  const mat = pieceMaterial(color);
  const ballGeom = new THREE.SphereGeometry(0.045, 16, 16);
  // 7 points around + 1 in center
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const m = new THREE.Mesh(ballGeom, mat);
    m.position.set(Math.cos(angle) * 0.20, 1.02, Math.sin(angle) * 0.20);
    m.castShadow = true;
    g.add(m);
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 16), mat);
  center.position.y = 1.05;
  center.castShadow = true;
  g.add(center);
  return g;
}

function kingCross(color: Color): THREE.Group {
  const g = new THREE.Group();
  const mat = pieceMaterial(color);
  const vert = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.05), mat);
  vert.position.y = 1.12;
  vert.castShadow = true;
  const horiz = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.05, 0.05), mat);
  horiz.position.y = 1.13;
  horiz.castShadow = true;
  g.add(vert, horiz);
  return g;
}

/** Build a piece mesh-group oriented so it sits on the board (y=0). */
export function buildPiece3D(type: PieceSymbol, color: Color): THREE.Group {
  switch (type) {
    case 'p': return buildPiece(PAWN_PROFILE, color);
    case 'r': return buildRook(color);
    case 'b': return buildPiece(BISHOP_PROFILE, color, bishopFinial(color));
    case 'n': return buildKnight(color);
    case 'q': return buildPiece(QUEEN_PROFILE, color, queenCrown(color));
    case 'k': return buildPiece(KING_PROFILE, color, kingCross(color));
  }
}
