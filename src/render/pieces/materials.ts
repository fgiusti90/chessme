import * as THREE from 'three';
import type { Color } from 'chess.js';

const WHITE_COLOR = '#ead8b0';
const BLACK_COLOR = '#2c1a10';

const whiteMat = new THREE.MeshStandardMaterial({
  color: WHITE_COLOR,
  roughness: 0.42,
  metalness: 0.05,
});

const blackMat = new THREE.MeshStandardMaterial({
  color: BLACK_COLOR,
  roughness: 0.48,
  metalness: 0.08,
});

const whiteHighlight = new THREE.MeshStandardMaterial({
  color: WHITE_COLOR,
  roughness: 0.42,
  metalness: 0.05,
  emissive: new THREE.Color('#d4a058'),
  emissiveIntensity: 0.35,
});

const blackHighlight = new THREE.MeshStandardMaterial({
  color: BLACK_COLOR,
  roughness: 0.48,
  metalness: 0.08,
  emissive: new THREE.Color('#d4a058'),
  emissiveIntensity: 0.45,
});

export function pieceMaterial(color: Color, highlighted = false): THREE.Material {
  if (highlighted) return color === 'w' ? whiteHighlight : blackHighlight;
  return color === 'w' ? whiteMat : blackMat;
}
