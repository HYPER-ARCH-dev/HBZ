import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { HBZ_BRAND_LOGO_SRC } from './icons/HBZBrandMark';
import { useTheme } from '../context/ThemeContext';
import { useReducedMotionPref } from './QuantumUI';
import {
  EmissionDecayHologram,
  HBZCorePedestal,
  HBZTokenCoin,
  HBZTokenCoinStack,
  MinerAgentNodeHardware,
  MiningReserveVault3D,
} from './HBZTokenCoin';

export type TokenomicsNodeId =
  | 'core'
  | 'genesis'
  | 'reserve'
  | 'oracle'
  | 'commitVault'
  | 'precision'
  | 'fairness'
  | 'keeper'
  | 'burn'
  | 'solvency';

export interface EmissionTierSpec {
  period: number;
  days: string;
  budget: string;
  retentionPct: number;
}

export const TOKENOMICS_DECAY_TIERS: EmissionTierSpec[] = [
  { period: 0, days: 'Day 1 – 180', budget: '2,000,000', retentionPct: 100.0 },
  { period: 1, days: 'Day 181 – 360', budget: '1,800,000', retentionPct: 90.0 },
  { period: 2, days: 'Day 361 – 540', budget: '1,620,000', retentionPct: 81.0 },
  { period: 3, days: 'Day 541 – 720', budget: '1,458,000', retentionPct: 72.9 },
  { period: 4, days: 'Day 721 – 900', budget: '1,312,200', retentionPct: 65.6 },
  { period: 5, days: 'Day 901 – 1,080', budget: '1,180,980', retentionPct: 59.0 },
  { period: 6, days: 'Day 1,081 – 1,260', budget: '1,062,882', retentionPct: 53.1 },
  { period: 7, days: 'Day 1,261 – 1,440', budget: '956,593', retentionPct: 47.8 },
  { period: 8, days: 'Day 1,441 – 1,620', budget: '860,934', retentionPct: 43.0 },
  { period: 9, days: 'Day 1,621 – 1,800', budget: '774,841', retentionPct: 38.7 },
];

export interface HBZTokenomicsScene3DProps {
  protocolSource: 'ON-CHAIN' | 'DEMO' | 'UNAVAILABLE';
  activeCycleIndex: number;
  activePeriodIndex: number;
  formattedMiningMinted: string;
  formattedReserveRemaining: string;
  reserveFillRatio?: number;
  selectedPeriod: number;
  onSelectPeriod: (period: number) => void;
}

interface NodeDescriptor {
  id: TokenomicsNodeId;
  title: string;
  kicker: string;
  metric: string;
  detail: string;
  accentLight: string;
  accentDark: string;
  worldPos: THREE.Vector3;
  align: 'left' | 'right' | 'center';
  offsetPx: { x: number; y: number };
}

// Reusable scratch math allocations outside render loop (zero per-frame GC)
const _projVec = new THREE.Vector3();
const _curveVec = new THREE.Vector3();
const _tangentVec = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _lookTarget = new THREE.Vector3();
const _dummyMatrix = new THREE.Object3D();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function hasWebGLSupport(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

function createOctagonShape(outerR: number, innerR?: number): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const x = Math.cos(angle) * outerR;
    const y = Math.sin(angle) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  if (innerR && innerR > 0 && innerR < outerR) {
    const hole = new THREE.Path();
    for (let i = 7; i >= 0; i--) {
      const angle = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(angle) * innerR;
      const y = Math.sin(angle) * innerR;
      if (i === 7) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    }
    hole.closePath();
    shape.holes.push(hole);
  }
  return shape;
}

function createChainlinkHexagonShape(outerR: number, innerR?: number): THREE.Shape {
  const shape = new THREE.Shape();
  // Pointy-top orientation: top vertex at Math.PI / 2
  for (let i = 0; i < 6; i++) {
    const angle = Math.PI / 2 - (i / 6) * Math.PI * 2;
    const x = Math.cos(angle) * outerR;
    const y = Math.sin(angle) * outerR;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  if (innerR && innerR > 0 && innerR < outerR) {
    const hole = new THREE.Path();
    // Clockwise winding for hole in THREE.js Shape
    for (let i = 5; i >= 0; i--) {
      const angle = Math.PI / 2 - (i / 6) * Math.PI * 2;
      const x = Math.cos(angle) * innerR;
      const y = Math.sin(angle) * innerR;
      if (i === 5) hole.moveTo(x, y);
      else hole.lineTo(x, y);
    }
    hole.closePath();
    shape.holes.push(hole);
  }
  return shape;
}

function createSweptWingShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.085);
  shape.lineTo(0.24, 0.115);
  shape.lineTo(0.35, -0.025);
  shape.lineTo(0.11, -0.105);
  shape.lineTo(0.015, -0.055);
  shape.closePath();
  return shape;
}

function createAgentPodShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.32, 0.25);
  shape.lineTo(0.32, 0.25);
  shape.lineTo(0.46, 0.06);
  shape.lineTo(0.41, -0.18);
  shape.lineTo(0.24, -0.29);
  shape.lineTo(-0.24, -0.29);
  shape.lineTo(-0.41, -0.18);
  shape.lineTo(-0.46, 0.06);
  shape.closePath();
  return shape;
}

function createDorsalFinShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.045, 0);
  shape.lineTo(0.03, 0);
  shape.lineTo(0.115, 0.22);
  shape.lineTo(0.045, 0.235);
  shape.closePath();
  return shape;
}



function indexAndComputeTangents(rawGeo: THREE.BufferGeometry): THREE.BufferGeometry {
  const indexed = rawGeo.index ? rawGeo : mergeVertices(rawGeo);
  if (indexed !== rawGeo) {
    rawGeo.dispose();
  }
  if (
    indexed.index &&
    indexed.attributes.position &&
    indexed.attributes.normal &&
    indexed.attributes.uv
  ) {
    indexed.computeTangents();
  }
  return indexed;
}

function createRadialGlowTexture(colorHex: string, coreHex = '#ffffff'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, coreHex);
    grad.addColorStop(0.22, colorHex);
    grad.addColorStop(0.55, `${colorHex}3d`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates procedural brushed-titanium tangent-space normal & roughness maps (NoColorSpace)
 * so metallic surfaces display tactile machined micro-streaks under studio softboxes.
 */
function createBrushedMetalMaps(maxAnisotropy: number): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 256;
  const normCanvas = document.createElement('canvas');
  normCanvas.width = size;
  normCanvas.height = size;
  const normCtx = normCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const roughCtx = roughCanvas.getContext('2d');

  if (normCtx && roughCtx) {
    normCtx.fillStyle = 'rgb(128, 128, 255)';
    normCtx.fillRect(0, 0, size, size);
    roughCtx.fillStyle = 'rgb(52, 52, 52)';
    roughCtx.fillRect(0, 0, size, size);

    // Deterministic brushed directional streaks along U
    for (let y = 0; y < size; y++) {
      const seed = Math.sin(y * 12.9898) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const streakNy = Math.round(120 + frac * 16);
      const roughVal = Math.round(36 + frac * 34);
      normCtx.fillStyle = `rgb(128, ${streakNy}, 255)`;
      normCtx.fillRect(0, y, size, 1);
      roughCtx.fillStyle = `rgb(${roughVal}, ${roughVal}, ${roughVal})`;
      roughCtx.fillRect(0, y, size, 1);

      // Fine cross-grain micro-ticks for realism
      for (let x = 0; x < size; x += 32) {
        const s2 = Math.sin((x + y * 31) * 78.233) * 19341.12;
        const f2 = s2 - Math.floor(s2);
        if (f2 > 0.65) {
          normCtx.fillStyle = `rgba(${Math.round(122 + f2 * 12)}, 128, 255, 0.35)`;
          normCtx.fillRect(x, y, 22, 1);
        }
      }
    }
  }

  const normalMap = new THREE.CanvasTexture(normCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(3, 3);
  normalMap.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);
  roughnessMap.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  return { normalMap, roughnessMap };
}

/**
 * Generates procedural carbon-ceramic matte micro-weave bump map for dark inner housings.
 */
function createCarbonMicroBumpMap(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#505050';
    ctx.fillRect(0, 0, size, size);
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = ((x / step + y / step) % 2) === 0;
        ctx.fillStyle = alt ? '#888888' : '#303030';
        ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

/**
 * Generates milled/reeding coin edge normal map so HBZ coin rims catch crisp bullion glints.
 */
function createCoinReedingNormalMap(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 256;
  const h = 32;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    for (let x = 0; x < w; x++) {
      const wave = Math.sin((x / w) * Math.PI * 2 * 16);
      const nx = Math.round(128 + wave * 82);
      ctx.fillStyle = `rgb(${nx}, 128, 240)`;
      ctx.fillRect(x, 0, 1, h);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(6, 1);
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

function createVolumetricBeamTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const vertGrad = ctx.createLinearGradient(0, 0, 0, h);
    vertGrad.addColorStop(0, 'rgba(255,255,255,0)');
    vertGrad.addColorStop(0.28, 'rgba(255,255,255,0.55)');
    vertGrad.addColorStop(0.55, 'rgba(255,255,255,0.85)');
    vertGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = vertGrad;
    ctx.fillRect(0, 0, w, h);

    ctx.globalCompositeOperation = 'destination-in';
    const horizGrad = ctx.createLinearGradient(0, 0, w, 0);
    horizGrad.addColorStop(0, 'rgba(255,255,255,0)');
    horizGrad.addColorStop(0.5, 'rgba(255,255,255,1)');
    horizGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = horizGrad;
    ctx.fillRect(0, 0, w, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates an understated institutional obsidian-navy stage calibration texture
 * with subtle radial markings so the studio floor catches controlled reflections without clutter.
 */
function createStageEmitterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const grad = ctx.createRadialGradient(cx, cy, size * 0.03, cx, cy, size * 0.48);
    grad.addColorStop(0, 'rgba(53, 214, 232, 0.16)');
    grad.addColorStop(0.35, 'rgba(53, 214, 232, 0.07)');
    grad.addColorStop(0.68, 'rgba(232, 28, 255, 0.035)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle hairline architectural coordinate ticks
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
    ctx.lineWidth = 1;
    [0.24, 0.36, 0.45].forEach((rFrac) => {
      ctx.beginPath();
      ctx.arc(cx, cy, size * rFrac, 0, Math.PI * 2);
      ctx.stroke();
    });

    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r0 = size * 0.22;
      const r1 = size * (i % 2 === 0 ? 0.46 : 0.39);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  return tex;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function getFormulaGraphemes(text: string): string[] {
  return text.match(/.\u0304?/gu) ?? [];
}

function getFormulaRows(activePeriod: number): Array<{
  accentColor: string;
  formula: string;
  formulaColor: string;
}> {
  const tier = TOKENOMICS_DECAY_TIERS[activePeriod] ?? TOKENOMICS_DECAY_TIERS[0];
  return [
    {
      accentColor: '#E81CFF',
      formula: 'Δx · Δp ≥ ħ/2  ⇒  keccak256(P, stake, salt)',
      formulaColor: '#F8FAFC',
    },
    {
      accentColor: '#35D6E8',
      formula: 'R = min(K / ε̄, 100K, Bₚ)  ·  |ΔP|/P ≤ 2%',
      formulaColor: '#E0F9FF',
    },
    {
      accentColor: '#34D399',
      formula: `Bₚ = 2M · (0.9)ᵖ [p=${tier.period}]  ·  Stake + Liab ≤ Bal`,
      formulaColor: '#ECFDF5',
    },
  ];
}

function drawFormulaConsoleCanvas(
  canvas: HTMLCanvasElement,
  activePeriod: number,
  typedChars = Number.POSITIVE_INFINITY,
  showCursor = false
) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  const tier = TOKENOMICS_DECAY_TIERS[activePeriod] ?? TOKENOMICS_DECAY_TIERS[0];

  // Deep obsidian-navy holographic glass backing with hairline cyan-magenta gradient rim
  const pad = 10;
  const panelW = w - pad * 2;
  const panelH = h - pad * 2;
  drawRoundedRectPath(ctx, pad, pad, panelW, panelH, 30);

  const bgGrad = ctx.createLinearGradient(pad, pad, w - pad, h - pad);
  bgGrad.addColorStop(0, 'rgba(7, 15, 34, 0.92)');
  bgGrad.addColorStop(0.5, 'rgba(6, 12, 28, 0.95)');
  bgGrad.addColorStop(1, 'rgba(13, 12, 36, 0.92)');
  ctx.fillStyle = bgGrad;
  ctx.fill();

  const borderGrad = ctx.createLinearGradient(pad, pad, w - pad, h - pad);
  borderGrad.addColorStop(0, 'rgba(53, 214, 232, 0.42)');
  borderGrad.addColorStop(0.5, 'rgba(148, 163, 184, 0.16)');
  borderGrad.addColorStop(1, 'rgba(232, 28, 255, 0.42)');
  ctx.strokeStyle = borderGrad;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Precision optical corner reticle brackets
  const bLen = 28;
  const bOff = 22;
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = '#35D6E8';
  // Top-left
  ctx.beginPath();
  ctx.moveTo(bOff, bOff + bLen);
  ctx.lineTo(bOff, bOff);
  ctx.lineTo(bOff + bLen, bOff);
  ctx.stroke();
  // Bottom-left
  ctx.beginPath();
  ctx.moveTo(bOff, h - bOff - bLen);
  ctx.lineTo(bOff, h - bOff);
  ctx.lineTo(bOff + bLen, h - bOff);
  ctx.stroke();

  ctx.strokeStyle = '#E81CFF';
  // Top-right
  ctx.beginPath();
  ctx.moveTo(w - bOff - bLen, bOff);
  ctx.lineTo(w - bOff, bOff);
  ctx.lineTo(w - bOff, bOff + bLen);
  ctx.stroke();
  // Bottom-right
  ctx.beginPath();
  ctx.moveTo(w - bOff - bLen, h - bOff);
  ctx.lineTo(w - bOff, h - bOff);
  ctx.lineTo(w - bOff, h - bOff - bLen);
  ctx.stroke();

  // Subtle top telemetry header bar
  ctx.fillStyle = '#35D6E8';
  ctx.beginPath();
  ctx.arc(52, 56, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '700 24px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('QUANTUM HBZ · EQUATIONS', 76, 56);

  ctx.textAlign = 'right';
  ctx.font = '700 24px "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillStyle = '#E81CFF';
  ctx.fillText(`P${tier.period} · ${tier.budget} HBZ`, w - 54, 56);

  // Hairline header separator
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(46, 94);
  ctx.lineTo(w - 46, 94);
  ctx.stroke();

  const rows = getFormulaRows(activePeriod);
  const rowStartY = 172;
  const rowStep = 148;
  const eqX = 80;
  const maxEqWidth = w - eqX - 64;

  // Shared uniform font size across all 3 equations for clean visual balance
  let sharedFontSize = 48;
  for (const row of rows) {
    ctx.font = `700 ${sharedFontSize}px "JetBrains Mono", "Space Grotesk", ui-monospace, system-ui, sans-serif`;
    while (sharedFontSize > 32 && ctx.measureText(row.formula).width > maxEqWidth) {
      sharedFontSize -= 2;
      ctx.font = `700 ${sharedFontSize}px "JetBrains Mono", "Space Grotesk", ui-monospace, system-ui, sans-serif`;
    }
  }

  const totalRowCount = rows.length;
  const totalGraphCount = rows.reduce((acc, r) => acc + getFormulaGraphemes(r.formula).length, 0);
  const clampedTyped = Number.isFinite(typedChars)
    ? Math.max(0, Math.min(totalGraphCount, Math.floor(typedChars)))
    : totalGraphCount;
  const allTyped = !Number.isFinite(typedChars) || clampedTyped >= totalGraphCount;
  let cursorOffset = 0;

  rows.forEach((row, idx) => {
    const cy = rowStartY + idx * rowStep;

    if (idx > 0) {
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(46, cy - rowStep / 2);
      ctx.lineTo(w - 46, cy - rowStep / 2);
      ctx.stroke();
    }

    // Left luminous accent bar
    ctx.fillStyle = row.accentColor;
    ctx.fillRect(46, cy - 18, 8, 36);

    ctx.textAlign = 'left';
    ctx.font = `700 ${sharedFontSize}px "JetBrains Mono", "Space Grotesk", ui-monospace, system-ui, sans-serif`;

    const graphemes = getFormulaGraphemes(row.formula);
    const rowLen = graphemes.length;
    const takeCount = Math.max(0, Math.min(rowLen, clampedTyped - cursorOffset));
    const isLastRow = idx === totalRowCount - 1;
    const isActiveTypingRow = allTyped
      ? isLastRow
      : clampedTyped >= cursorOffset && clampedTyped < cursorOffset + rowLen;
    cursorOffset += rowLen;

    const visibleText = takeCount === rowLen ? row.formula : graphemes.slice(0, takeCount).join('');
    if (visibleText.length > 0) {
      ctx.fillStyle = row.formulaColor;
      ctx.fillText(visibleText, eqX, cy);
    }

    if (showCursor && isActiveTypingRow) {
      const cursorX = eqX + (visibleText.length > 0 ? ctx.measureText(visibleText).width + 6 : 0);
      ctx.fillStyle = row.accentColor;
      ctx.fillRect(cursorX, cy - 19, 12, 38);
    }
  });
}

function createFormulaConsoleTexture(
  maxAnisotropy: number,
  initialPeriod: number
): { canvas: HTMLCanvasElement; texture: THREE.CanvasTexture } {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 576;
  drawFormulaConsoleCanvas(canvas, initialPeriod);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;
  return { canvas, texture };
}

function createHBZLogoTexture(maxAnisotropy: number, onReady?: () => void): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#35D6E8';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));

  if (typeof Image !== 'undefined') {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (!ctx) return;
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, size, size);
      // Scale 2.18x centered so the full authentic octagonal magenta border & royal blue emblem sit razor-sharp inside the medallion
      const scale = 2.18;
      const drawW = size * scale;
      const drawH = size * scale;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
      texture.needsUpdate = true;
      onReady?.();
    };
    img.src = HBZ_BRAND_LOGO_SRC;
  }

  return texture;
}

function createEnergyShaderMaterial(colorA: number, colorB: number, speed: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSpeed: { value: speed },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uHighlight: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uSpeed;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      uniform float uHighlight;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;

      void main() {
        vec3 baseColor = mix(uColorA, uColorB, smoothstep(0.08, 0.92, vUv.x));
        float pulse = fract(vUv.x - uTime * uSpeed);
        float beam = smoothstep(0.0, 0.14, pulse) * (1.0 - smoothstep(0.14, 0.34, pulse));
        float pulse2 = fract(vUv.x - uTime * uSpeed + 0.5);
        float beam2 = smoothstep(0.0, 0.12, pulse2) * (1.0 - smoothstep(0.12, 0.30, pulse2));
        float packet = max(beam, beam2 * 0.85);
        float coreFalloff = pow(max(0.18, abs(dot(normalize(vNormalView), normalize(vViewPos)))), 0.75);
        float intensity = (0.16 + 0.88 * packet) * coreFalloff * uHighlight;
        vec3 hotCore = mix(baseColor, vec3(0.95, 0.99, 1.0), packet * 0.36);
        gl_FragColor = vec4(hotCore * (0.85 + intensity * 0.32), clamp(intensity * 0.82, 0.10, 0.86));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
}

function buildHBZCoinMesh(
  radius: number,
  thickness: number,
  rimMat: THREE.Material,
  faceMat: THREE.Material,
  bevelTrimMat?: THREE.Material,
  castShadows = false
): THREE.Group {
  const coin = new THREE.Group();

  // Milled/reeded outer bullion barrel
  const cyl = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 48, 1, true), rimMat);
  cyl.rotation.x = Math.PI / 2;
  cyl.castShadow = castShadows;
  cyl.receiveShadow = castShadows;
  coin.add(cyl);

  // Machined chamfered front & back bullion rims (double-stepped coin collar)
  const rimTorusGeo = new THREE.TorusGeometry(radius * 0.94, thickness * 0.25, 16, 48);
  const frontRim = new THREE.Mesh(rimTorusGeo, rimMat);
  frontRim.position.z = thickness * 0.42;
  frontRim.castShadow = castShadows;
  coin.add(frontRim);

  const backRim = new THREE.Mesh(rimTorusGeo, rimMat);
  backRim.position.z = -thickness * 0.42;
  coin.add(backRim);

  // Inner metallic stepped bezel lip around struck medallion
  const innerCollarGeo = new THREE.TorusGeometry(radius * 0.87, thickness * 0.085, 12, 48);
  const frontCollar = new THREE.Mesh(innerCollarGeo, bevelTrimMat ?? rimMat);
  frontCollar.position.z = thickness * 0.41;
  coin.add(frontCollar);

  const backCollar = new THREE.Mesh(innerCollarGeo, bevelTrimMat ?? rimMat);
  backCollar.position.z = -thickness * 0.41;
  coin.add(backCollar);

  // Recessed front & back medallions displaying exact authentic HBZ struck emblem
  const capGeo = new THREE.CircleGeometry(radius * 0.86, 48);
  const frontCap = new THREE.Mesh(capGeo, faceMat);
  frontCap.position.z = thickness * 0.35;
  frontCap.receiveShadow = castShadows;
  coin.add(frontCap);

  const backCap = new THREE.Mesh(capGeo, faceMat);
  backCap.rotation.y = Math.PI;
  backCap.position.z = -thickness * 0.35;
  coin.add(backCap);

  return coin;
}

export function HBZTokenomicsScene3D({
  protocolSource,
  activeCycleIndex,
  activePeriodIndex,
  formattedMiningMinted,
  formattedReserveRemaining,
  reserveFillRatio = 1,
  selectedPeriod,
  onSelectPeriod,
}: HBZTokenomicsScene3DProps) {
  const { isDark } = useTheme();
  const reducedMotion = useReducedMotionPref();

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const labelRefs = useRef<Record<TokenomicsNodeId, HTMLButtonElement | null>>({
    core: null,
    genesis: null,
    reserve: null,
    oracle: null,
    commitVault: null,
    precision: null,
    fairness: null,
    keeper: null,
    burn: null,
    solvency: null,
  });

  const svgLineRefs = useRef<Record<TokenomicsNodeId, SVGLineElement | null>>({
    core: null,
    genesis: null,
    reserve: null,
    oracle: null,
    commitVault: null,
    precision: null,
    fairness: null,
    keeper: null,
    burn: null,
    solvency: null,
  });

  const [focusedNode, setFocusedNode] = useState<TokenomicsNodeId>('core');
  const [webglReady, setWebglReady] = useState<boolean>(() => hasWebGLSupport());
  const [contextLost, setContextLost] = useState<boolean>(false);

  const stateRef = useRef({
    focusedNode: 'core' as TokenomicsNodeId,
    selectedPeriod,
    reserveFillRatio,
    isDark,
    reducedMotion,
  });
  stateRef.current = {
    focusedNode,
    selectedPeriod,
    reserveFillRatio,
    isDark,
    reducedMotion,
  };

  const onSelectPeriodRef = useRef(onSelectPeriod);
  onSelectPeriodRef.current = onSelectPeriod;

  const resetViewRef = useRef<(() => void) | null>(null);
  const triggerRedrawRef = useRef<(() => void) | null>(null);

  const nodes: NodeDescriptor[] = useMemo(
    () => [
      {
        id: 'oracle',
        title: 'Chainlink Oracle & Base',
        kicker: 'ETH / USD ROUND FEED',
        metric: '8-Decimal Proof',
        detail: 'Locks earliest Chainlink ETH/USD AggregatorV3 round >= epoch endTime on Base.',
        accentLight: 'text-[#0369A1]',
        accentDark: 'dark:text-[#35D6E8]',
        worldPos: new THREE.Vector3(-2.05, 2.58, -0.35),
        align: 'left',
        offsetPx: { x: -64, y: -16 },
      },
      {
        id: 'genesis',
        title: 'Genesis Allocation',
        kicker: 'INITIAL_RELEASE · 4.0%',
        metric: '4,000,000 HBZ',
        detail: 'Immutable constructor allocation minted once at deployment; zero inflation afterward.',
        accentLight: 'text-[#A21CAF]',
        accentDark: 'dark:text-[#E81CFF]',
        worldPos: new THREE.Vector3(-3.45, 1.45, -0.25),
        align: 'left',
        offsetPx: { x: -74, y: -8 },
      },
      {
        id: 'reserve',
        title: 'Mining Reserve Vault',
        kicker: 'MINING_RESERVE · 96.0%',
        metric: protocolSource === 'UNAVAILABLE' ? '96,000,000 HBZ' : `${formattedReserveRemaining} HBZ`,
        detail: `${
          protocolSource === 'UNAVAILABLE' ? '0' : formattedMiningMinted
        } minted · Mints strictly on demand during settleQuantumEpoch().`,
        accentLight: 'text-[#0369A1]',
        accentDark: 'dark:text-[#35D6E8]',
        worldPos: new THREE.Vector3(-3.35, -0.75, 0.25),
        align: 'left',
        offsetPx: { x: -74, y: 4 },
      },
      {
        id: 'burn',
        title: 'Non-Reveal Burn Furnace',
        kicker: 'PENALTY · 10% _BURN()',
        metric: '1,000 BPS Penalty',
        detail: 'Unrevealed commits burn 10% of locked HBZ stake on settlement (90% principal returned).',
        accentLight: 'text-[#B45309]',
        accentDark: 'dark:text-[#FB7185]',
        worldPos: new THREE.Vector3(-3.2, -2.3, 0.28),
        align: 'left',
        offsetPx: { x: -70, y: 14 },
      },
      {
        id: 'core',
        title: 'HBZ Octagonal Core',
        kicker: 'SOLVENCY ENGINE · HARD CAP 100M',
        metric: 'settleQuantumEpoch()',
        detail: 'Central EVM invariant engine verifying 100M cap, 180-day decay, and accounting solvency.',
        accentLight: 'text-[#0B1324]',
        accentDark: 'dark:text-[#F1F5FF]',
        worldPos: new THREE.Vector3(0, 0.72, 0),
        align: 'center',
        offsetPx: { x: 0, y: -168 },
      },
      {
        id: 'commitVault',
        title: 'Commit–Reveal Capsule',
        kicker: 'KECCAK256 · STAKE LOCK',
        metric: '1K – 50K HBZ',
        detail: 'Locks HBZ principal against blinded prediction hash + salt prior to round reveal.',
        accentLight: 'text-[#A21CAF]',
        accentDark: 'dark:text-[#E81CFF]',
        worldPos: new THREE.Vector3(2.05, 2.58, -0.35),
        align: 'right',
        offsetPx: { x: 64, y: -16 },
      },
      {
        id: 'precision',
        title: 'Precision Miner Agents',
        kicker: '97% MAIN POOL',
        metric: 'Error <= 2.00%',
        detail: 'Top 3 share 60% (3:2:1 ratios) & Ranks 4–10 share 40% when >= 10 miners qualify.',
        accentLight: 'text-[#0369A1]',
        accentDark: 'dark:text-[#35D6E8]',
        worldPos: new THREE.Vector3(3.55, 1.5, -0.15),
        align: 'right',
        offsetPx: { x: 74, y: -8 },
      },
      {
        id: 'fairness',
        title: 'Revealed Participation Agents',
        kicker: '1% FAIRNESS POOL',
        metric: 'Error > 2.00%',
        detail: 'Equal split across revealed participants + 100% principal stake return.',
        accentLight: 'text-[#A21CAF]',
        accentDark: 'dark:text-[#E81CFF]',
        worldPos: new THREE.Vector3(3.7, 0.08, 0.4),
        align: 'right',
        offsetPx: { x: 74, y: 4 },
      },
      {
        id: 'keeper',
        title: 'Keeper Settlement Node',
        kicker: '2% KEEPER BOUNTY',
        metric: 'First Valid Round',
        detail: 'Permissionless settlement relay locking earliest Chainlink ETH/USD round >= endTime.',
        accentLight: 'text-[#047857]',
        accentDark: 'dark:text-[#34D399]',
        worldPos: new THREE.Vector3(3.35, -1.25, -0.05),
        align: 'right',
        offsetPx: { x: 68, y: 12 },
      },
      {
        id: 'solvency',
        title: 'Solvency & Cap Ledger',
        kicker: 'INVARIANT PROOF',
        metric: 'Stake + Liability <= Balance',
        detail: 'Verifies totalLockedStake + totalRewardLiability <= balanceOf(this) within 100M hard cap.',
        accentLight: 'text-[#047857]',
        accentDark: 'dark:text-[#34D399]',
        worldPos: new THREE.Vector3(3.0, -2.48, 0.22),
        align: 'right',
        offsetPx: { x: 66, y: 16 },
      },
    ],
    [formattedMiningMinted, formattedReserveRemaining, protocolSource]
  );

  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;

  const activeDescriptor = nodes.find((n) => n.id === focusedNode) ?? nodes[2];
  const activeTier = TOKENOMICS_DECAY_TIERS[selectedPeriod] ?? TOKENOMICS_DECAY_TIERS[0];
  const clampedLivePeriod = Math.min(9, Math.max(0, activePeriodIndex));

  const handleResetView = useCallback(() => {
    resetViewRef.current?.();
  }, []);

  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount || !hasWebGLSupport()) {
      setWebglReady(false);
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: false,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const initialW = Math.max(320, mount.clientWidth || 1000);
    const initialH = Math.max(320, mount.clientHeight || 600);
    const isCompactViewport = initialW < 640;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x050b18, 1);
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isCompactViewport ? 1.75 : 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(initialW, initialH);

    const canvasEl = renderer.domElement;
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.display = 'block';
    canvasEl.setAttribute('aria-hidden', 'true');
    mount.innerHTML = '';
    mount.appendChild(canvasEl);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x050b18, 0.017);
    const camera = new THREE.PerspectiveCamera(36, initialW / initialH, 0.1, 100);
    const defaultCamPos = new THREE.Vector3(0, 1.48, 11.4);
    const defaultTarget = new THREE.Vector3(0, -0.08, 0);
    camera.position.copy(defaultCamPos);

    const controls = new OrbitControls(camera, canvasEl);
    controls.target.copy(defaultTarget);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.minPolarAngle = Math.PI * 0.34;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minAzimuthAngle = -0.34;
    controls.maxAzimuthAngle = 0.34;
    controls.rotateSpeed = 0.52;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const disposables: { dispose: () => void }[] = [];

    // Studio Environment Reflection (RoomEnvironment) on every device (guarded for constrained GPUs)
    try {
      const pmremGenerator = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 1.02;
      disposables.push(envRT);
      roomEnv.dispose();
      pmremGenerator.dispose();
    } catch {
      // Fallback to direct studio lights without environment PMREM texture
    }

    // Calibrated Cinematic 3-Point + Institutional Rim Lighting Rig (Deep #050B18 Contrast)
    const hemiLight = new THREE.HemisphereLight(0xcbd5e1, 0x050b18, 0.5);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff3e2, 2.45);
    keyLight.position.set(7.2, 8.8, 5.4);
    if (!isSoftwareGl) {
      const shadowRes = isCompactViewport ? 1024 : 2048;
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(shadowRes, shadowRes);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      keyLight.shadow.camera.left = -6.5;
      keyLight.shadow.camera.right = 6.5;
      keyLight.shadow.camera.top = 6.5;
      keyLight.shadow.camera.bottom = -6.5;
      keyLight.shadow.bias = -0.0003;
      keyLight.shadow.normalBias = 0.018;
      keyLight.shadow.radius = 2.4;
    }
    scene.add(keyLight);

    const backRimLight = new THREE.DirectionalLight(0xa5d8ff, 1.45);
    backRimLight.position.set(-6.8, 4.2, -5.8);
    scene.add(backRimLight);

    // Overhead & Side Studio Softboxes for authentic elongated brushed-metal & sapphire reflections
    if (!isSoftwareGl) {
      try {
        RectAreaLightUniformsLib.init();
        const topSoftbox = new THREE.RectAreaLight(0xeef6ff, 3.4, 10.0, 3.4);
        topSoftbox.position.set(-1.0, 6.4, 4.0);
        topSoftbox.lookAt(0, 0.2, 0);
        scene.add(topSoftbox);

        const rimSoftbox = new THREE.RectAreaLight(0xfff1db, 2.25, 4.6, 5.4);
        rimSoftbox.position.set(6.8, 2.2, 3.2);
        rimSoftbox.lookAt(0, 0, 0);
        scene.add(rimSoftbox);

        const leftSoftbox = new THREE.RectAreaLight(0xdbeafe, 1.75, 4.2, 5.0);
        leftSoftbox.position.set(-6.6, 2.5, 3.0);
        leftSoftbox.lookAt(0, 0.2, 0);
        scene.add(leftSoftbox);
      } catch {
        // Ignore if RectAreaLight init is unsupported
      }
    }

    const cyanRimLight = new THREE.PointLight(0x35d6e8, 13, 21, 1.55);
    cyanRimLight.position.set(-4.8, 2.3, 3.5);
    scene.add(cyanRimLight);

    const magentaRimLight = new THREE.PointLight(0xe81cff, 12, 21, 1.55);
    magentaRimLight.position.set(4.8, -1.5, 3.3);
    scene.add(magentaRimLight);

    let needRedraw = true;

    const hbzTexture = createHBZLogoTexture(maxAniso, () => {
      needRedraw = true;
      if (stateRef.current.reducedMotion) {
        renderFrame();
      }
    });
    const { normalMap: brushedNormal, roughnessMap: brushedRough } = createBrushedMetalMaps(maxAniso);
    const carbonBump = createCarbonMicroBumpMap(maxAniso);
    const coinReedingNormal = createCoinReedingNormalMap(maxAniso);
    const stageEmitterTex = createStageEmitterTexture(maxAniso);
    const volumetricBeamTex = createVolumetricBeamTexture();
    const { canvas: formulaCanvas, texture: formulaConsoleTex } = createFormulaConsoleTexture(
      maxAniso,
      stateRef.current.selectedPeriod
    );
    let lastFormulaPeriod = -1;
    let lastTypedChars = -1;
    let lastCursorOn = false;
    const cyanGlowTex = createRadialGlowTexture('#35D6E8', '#E0F9FF');
    const magentaGlowTex = createRadialGlowTexture('#E81CFF', '#FCE7FF');
    const emeraldGlowTex = createRadialGlowTexture('#34D399', '#ECFDF5');
    const amberGlowTex = createRadialGlowTexture('#FB7185', '#FEF3C7');

    disposables.push(
      hbzTexture,
      brushedNormal,
      brushedRough,
      carbonBump,
      coinReedingNormal,
      stageEmitterTex,
      volumetricBeamTex,
      formulaConsoleTex,
      cyanGlowTex,
      magentaGlowTex,
      emeraldGlowTex,
      amberGlowTex
    );

    // Distinct Institutional Hardware Alloys (differentiated colors, crisp bevel shading & specular grain)
    const graphiteArmorMat = new THREE.MeshPhysicalMaterial({
      color: 0x161f33,
      metalness: 0.92,
      roughness: 0.28,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.34, 0.34),
      anisotropy: 0.84,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
    });

    const chromeSilverMat = new THREE.MeshPhysicalMaterial({
      color: 0xe2eaf4,
      metalness: 0.98,
      roughness: 0.12,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.2, 0.2),
      anisotropy: 0.92,
      clearcoat: 0.95,
      clearcoatRoughness: 0.08,
    });

    const arcticTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0xb7cde4,
      metalness: 0.94,
      roughness: 0.18,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      anisotropy: 0.86,
      clearcoat: 0.84,
      clearcoatRoughness: 0.14,
    });

    const cobaltSteelMat = new THREE.MeshPhysicalMaterial({
      color: 0x224d85,
      metalness: 0.93,
      roughness: 0.21,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      anisotropy: 0.82,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16,
    });

    const amethystCarbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x332158,
      metalness: 0.88,
      roughness: 0.25,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.26, 0.26),
      anisotropy: 0.78,
      clearcoat: 0.72,
      clearcoatRoughness: 0.18,
    });

    const roseBronzeMat = new THREE.MeshPhysicalMaterial({
      color: 0xb87ca1,
      metalness: 0.93,
      roughness: 0.19,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.26, 0.26),
      anisotropy: 0.84,
      clearcoat: 0.78,
      clearcoatRoughness: 0.14,
    });

    const emeraldSteelMat = new THREE.MeshPhysicalMaterial({
      color: 0x164c45,
      metalness: 0.92,
      roughness: 0.21,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.26, 0.26),
      anisotropy: 0.8,
      clearcoat: 0.78,
      clearcoatRoughness: 0.15,
    });

    const basaltCarbonMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e161c,
      metalness: 0.84,
      roughness: 0.34,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      anisotropy: 0.68,
      clearcoat: 0.52,
      clearcoatRoughness: 0.24,
    });

    const copperFinMat = new THREE.MeshPhysicalMaterial({
      color: 0xc2633e,
      metalness: 0.95,
      roughness: 0.19,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.28, 0.28),
      anisotropy: 0.86,
      clearcoat: 0.76,
      clearcoatRoughness: 0.14,
    });

    const jadeTitaniumMat = new THREE.MeshPhysicalMaterial({
      color: 0x194138,
      metalness: 0.91,
      roughness: 0.22,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.26, 0.26),
      anisotropy: 0.78,
      clearcoat: 0.74,
      clearcoatRoughness: 0.16,
    });

    const gunmetalTrimMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b485e,
      metalness: 0.94,
      roughness: 0.26,
      roughnessMap: brushedRough,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.26, 0.26),
      anisotropy: 0.78,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
    });

    const carbonObsidianMat = new THREE.MeshStandardMaterial({
      color: 0x070c18,
      metalness: 0.34,
      roughness: 0.58,
      bumpMap: carbonBump,
      bumpScale: 0.022,
    });

    // Dedicated engraved metallic-enamel emblem finish for Core medallion (preserves 3D depth shading)
    const coreLogoMat = new THREE.MeshPhysicalMaterial({
      map: hbzTexture,
      emissiveMap: hbzTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.28,
      metalness: 0.3,
      roughness: 0.22,
      clearcoat: 0.78,
      clearcoatRoughness: 0.12,
      envMapIntensity: 0.56,
    });

    // Struck metallic bullion coin face (true light-and-shadow modeling across tilted coins)
    const coinFaceMat = new THREE.MeshPhysicalMaterial({
      map: hbzTexture,
      emissiveMap: hbzTexture,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.16,
      metalness: 0.6,
      roughness: 0.24,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.16, 0.16),
      clearcoat: 0.62,
      clearcoatRoughness: 0.16,
      envMapIntensity: 0.78,
    });

    const genesisGoldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd6ac4d,
      emissive: 0x2b1903,
      emissiveIntensity: 0.04,
      metalness: 0.97,
      roughness: 0.14,
      normalMap: coinReedingNormal,
      normalScale: new THREE.Vector2(0.95, 0.22),
      anisotropy: 0.84,
      clearcoat: 0.94,
      clearcoatRoughness: 0.1,
    });

    const coinRimCyanMat = new THREE.MeshPhysicalMaterial({
      color: 0xc2d8ee,
      emissive: 0x0e7490,
      emissiveIntensity: 0.12,
      metalness: 0.96,
      roughness: 0.16,
      normalMap: coinReedingNormal,
      normalScale: new THREE.Vector2(0.85, 0.2),
      anisotropy: 0.76,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    });

    const coinRimMagentaMat = new THREE.MeshPhysicalMaterial({
      color: 0xd9c2ed,
      emissive: 0x701a75,
      emissiveIntensity: 0.12,
      metalness: 0.96,
      roughness: 0.16,
      normalMap: coinReedingNormal,
      normalScale: new THREE.Vector2(0.85, 0.2),
      anisotropy: 0.76,
      clearcoat: 0.92,
      clearcoatRoughness: 0.12,
    });

    const sapphireLensMat = new THREE.MeshPhysicalMaterial({
      color: 0xe6f2ff,
      metalness: 0.08,
      roughness: 0.02,
      transparent: true,
      opacity: 0.068,
      ior: 1.76,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      envMapIntensity: 1.05,
      depthWrite: false,
    });

    const vaultGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.0,
      roughness: 0.03,
      transmission: isSoftwareGl ? 0 : 0.95,
      transparent: true,
      opacity: isSoftwareGl ? 0.16 : 1,
      ior: 1.54,
      thickness: 0.25,
      attenuationColor: new THREE.Color(0xe0f7ff),
      attenuationDistance: 8.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const cyanEnergyMat = new THREE.MeshStandardMaterial({
      color: 0x35d6e8,
      emissive: 0x35d6e8,
      emissiveIntensity: 0.92,
      metalness: 0.2,
      roughness: 0.18,
    });
    const coreFiberCyanMat = new THREE.MeshStandardMaterial({
      color: 0x35d6e8,
      emissive: 0x35d6e8,
      emissiveIntensity: 0.85,
      metalness: 0.2,
      roughness: 0.16,
    });
    const coreFiberMagentaMat = new THREE.MeshStandardMaterial({
      color: 0xe81cff,
      emissive: 0xe81cff,
      emissiveIntensity: 0.72,
      metalness: 0.2,
      roughness: 0.18,
    });
    const magentaEnergyMat = new THREE.MeshStandardMaterial({
      color: 0xe81cff,
      emissive: 0xe81cff,
      emissiveIntensity: 0.92,
      metalness: 0.2,
      roughness: 0.18,
    });
    const emeraldEnergyMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x34d399,
      emissiveIntensity: 0.92,
      metalness: 0.2,
      roughness: 0.18,
    });
    const cobaltEnergyMat = new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x2563eb,
      emissiveIntensity: 0.94,
      metalness: 0.22,
      roughness: 0.18,
    });
    const amberEnergyMat = new THREE.MeshStandardMaterial({
      color: 0xfb7185,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.05,
      metalness: 0.2,
      roughness: 0.2,
    });

    const chainlinkBlueMat = new THREE.MeshPhysicalMaterial({
      color: 0x2e56d6,
      emissive: 0x0f2573,
      emissiveIntensity: 0.06,
      metalness: 0.58,
      roughness: 0.14,
      normalMap: brushedNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
      envMapIntensity: 1.25,
    });

    const chainlinkEdgeMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      emissive: 0x35d6e8,
      emissiveIntensity: 0.18,
      metalness: 0.92,
      roughness: 0.14,
      clearcoat: 0.94,
      clearcoatRoughness: 0.08,
    });

    disposables.push(
      graphiteArmorMat,
      chromeSilverMat,
      arcticTitaniumMat,
      cobaltSteelMat,
      amethystCarbonMat,
      roseBronzeMat,
      emeraldSteelMat,
      basaltCarbonMat,
      copperFinMat,
      jadeTitaniumMat,
      gunmetalTrimMat,
      carbonObsidianMat,
      coreLogoMat,
      coinFaceMat,
      genesisGoldMat,
      coinRimCyanMat,
      coinRimMagentaMat,
      sapphireLensMat,
      vaultGlassMat,
      cyanEnergyMat,
      coreFiberCyanMat,
      coreFiberMagentaMat,
      magentaEnergyMat,
      emeraldEnergyMat,
      cobaltEnergyMat,
      amberEnergyMat,
      chainlinkBlueMat,
      chainlinkEdgeMat
    );

    const worldRoot = new THREE.Group();
    scene.add(worldRoot);

    // Subtle Volumetric Light Beams framing the institutional stage behind Core
    const beamGeo = new THREE.PlaneGeometry(4.4, 8.8);
    const cyanBeamMat = new THREE.MeshBasicMaterial({
      map: volumetricBeamTex,
      color: 0x35d6e8,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cyanBeam = new THREE.Mesh(beamGeo, cyanBeamMat);
    cyanBeam.position.set(-2.1, 0.6, -2.5);
    cyanBeam.rotation.z = -0.38;
    worldRoot.add(cyanBeam);

    const magentaBeamMat = new THREE.MeshBasicMaterial({
      map: volumetricBeamTex,
      color: 0xe81cff,
      transparent: true,
      opacity: 0.052,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const magentaBeam = new THREE.Mesh(beamGeo, magentaBeamMat);
    magentaBeam.position.set(2.2, 0.2, -2.7);
    magentaBeam.rotation.z = 0.42;
    worldRoot.add(magentaBeam);
    disposables.push(beamGeo, cyanBeamMat, magentaBeamMat);

    const pickables: THREE.Mesh[] = [];
    const registerPickProxy = (
      nodeId: TokenomicsNodeId,
      parent: THREE.Object3D,
      radius: number
    ) => {
      const proxyGeo = new THREE.SphereGeometry(radius, 12, 12);
      const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
      const proxy = new THREE.Mesh(proxyGeo, proxyMat);
      proxy.userData.nodeId = nodeId;
      proxy.layers.enable(1);
      parent.add(proxy);
      pickables.push(proxy);
      disposables.push(proxyGeo, proxyMat);
    };

    // -----------------------------------------------------------------------
    // 1. CENTRAL HBZ OCTAGONAL CORE (Institutional Layered Precision Hardware)
    // -----------------------------------------------------------------------
    const coreGroup = new THREE.Group();
    coreGroup.position.set(0, 0.72, 0);
    worldRoot.add(coreGroup);

    const coreOuterShape = createOctagonShape(1.28, 0.94);
    const rawCoreChassisGeo = new THREE.ExtrudeGeometry(coreOuterShape, {
      depth: 0.36,
      bevelEnabled: true,
      bevelThickness: 0.075,
      bevelSize: 0.065,
      bevelSegments: 4,
    });
    rawCoreChassisGeo.center();
    const coreChassisGeo = indexAndComputeTangents(rawCoreChassisGeo);
    const coreChassis = new THREE.Mesh(coreChassisGeo, graphiteArmorMat);
    coreChassis.castShadow = !isSoftwareGl;
    coreChassis.receiveShadow = !isSoftwareGl;
    coreGroup.add(coreChassis);

    // Machined brushed-gunmetal outer octagonal armor ribs & chamfered frame
    const coreOuterRibShape = createOctagonShape(1.33, 1.24);
    const coreOuterRibGeo = new THREE.ExtrudeGeometry(coreOuterRibShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2,
    });
    coreOuterRibGeo.center();
    const coreOuterRib = new THREE.Mesh(coreOuterRibGeo, gunmetalTrimMat);
    coreOuterRib.castShadow = !isSoftwareGl;
    coreGroup.add(coreOuterRib);

    // 8 machined titanium corner clamp brackets locking the octagonal facets (InstancedMesh)
    const coreClampGeo = new THREE.BoxGeometry(0.16, 0.065, 0.44);
    const coreClamps = new THREE.InstancedMesh(coreClampGeo, arcticTitaniumMat, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      _dummyMatrix.position.set(Math.cos(a) * 1.255, Math.sin(a) * 1.255, 0);
      _dummyMatrix.rotation.set(0, 0, a - Math.PI / 2);
      _dummyMatrix.scale.set(1, 1, 1);
      _dummyMatrix.updateMatrix();
      coreClamps.setMatrixAt(i, _dummyMatrix.matrix);
    }
    coreClamps.instanceMatrix.needsUpdate = true;
    coreClamps.computeBoundingSphere();
    coreClamps.castShadow = !isSoftwareGl;
    coreGroup.add(coreClamps);

    // Recessed matte carbon-ceramic inner chamber + polished chrome stepped flange
    const coreBackingGeo = new THREE.CylinderGeometry(0.95, 0.95, 0.28, 8);
    coreBackingGeo.rotateX(Math.PI / 2);
    coreBackingGeo.rotateZ(Math.PI / 8);
    const coreBacking = new THREE.Mesh(coreBackingGeo, carbonObsidianMat);
    coreGroup.add(coreBacking);

    const coreFlangeShape = createOctagonShape(1.07, 0.93);
    const coreFlangeGeo = new THREE.ExtrudeGeometry(coreFlangeShape, {
      depth: 0.48,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 3,
    });
    coreFlangeGeo.center();
    const coreFlange = new THREE.Mesh(coreFlangeGeo, chromeSilverMat);
    coreFlange.castShadow = !isSoftwareGl;
    coreGroup.add(coreFlange);

    // 8 machined radial chrome hex bolts seated inside pocket washers (InstancedMesh)
    const boltWasherGeo = new THREE.CylinderGeometry(0.062, 0.062, 0.46, 12);
    boltWasherGeo.rotateX(Math.PI / 2);
    const coreWashers = new THREE.InstancedMesh(boltWasherGeo, gunmetalTrimMat, 8);
    const boltGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.54, 6);
    boltGeo.rotateX(Math.PI / 2);
    const coreBolts = new THREE.InstancedMesh(boltGeo, chromeSilverMat, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      _dummyMatrix.position.set(Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0);
      _dummyMatrix.rotation.set(0, 0, a);
      _dummyMatrix.scale.set(1, 1, 1);
      _dummyMatrix.updateMatrix();
      coreWashers.setMatrixAt(i, _dummyMatrix.matrix);
      coreBolts.setMatrixAt(i, _dummyMatrix.matrix);
    }
    coreWashers.instanceMatrix.needsUpdate = true;
    coreWashers.computeBoundingSphere();
    coreBolts.instanceMatrix.needsUpdate = true;
    coreBolts.computeBoundingSphere();
    coreGroup.add(coreWashers);
    coreGroup.add(coreBolts);

    // Recessed struck metallic-enamel front & back HBZ medallions + outer machined retaining ring + crystal
    const coreMedallionGeo = new THREE.CircleGeometry(0.86, 64);
    const coreFrontLogo = new THREE.Mesh(coreMedallionGeo, coreLogoMat);
    coreFrontLogo.position.z = 0.185;
    coreFrontLogo.receiveShadow = !isSoftwareGl;
    coreGroup.add(coreFrontLogo);
    const coreBackLogo = new THREE.Mesh(coreMedallionGeo, coreLogoMat);
    coreBackLogo.rotation.y = Math.PI;
    coreBackLogo.position.z = -0.185;
    coreGroup.add(coreBackLogo);

    const coreRetainerGeo = new THREE.TorusGeometry(0.87, 0.024, 14, 64);
    const coreFrontRetainer = new THREE.Mesh(coreRetainerGeo, chromeSilverMat);
    coreFrontRetainer.position.z = 0.21;
    coreGroup.add(coreFrontRetainer);
    const coreBackRetainer = new THREE.Mesh(coreRetainerGeo, chromeSilverMat);
    coreBackRetainer.position.z = -0.21;
    coreGroup.add(coreBackRetainer);

    // Controlled internal magenta optical energy ring recessed behind the sapphire bezel
    const coreInnerEnergyGeo = new THREE.TorusGeometry(0.89, 0.011, 12, 64);
    const coreFrontEnergyRing = new THREE.Mesh(coreInnerEnergyGeo, coreFiberMagentaMat);
    coreFrontEnergyRing.position.z = 0.228;
    coreGroup.add(coreFrontEnergyRing);
    const coreBackEnergyRing = new THREE.Mesh(coreInnerEnergyGeo, coreFiberMagentaMat);
    coreBackEnergyRing.position.z = -0.228;
    coreGroup.add(coreBackEnergyRing);

    // LatheGeometry angled brushed-titanium horological chapter bezel ring
    const chapterPoints = [
      new THREE.Vector2(0.85, 0.0),
      new THREE.Vector2(0.935, 0.048),
      new THREE.Vector2(0.935, 0.062),
      new THREE.Vector2(0.85, 0.015),
    ];
    const coreChapterGeo = new THREE.LatheGeometry(chapterPoints, 48);
    coreChapterGeo.rotateX(Math.PI / 2);
    const coreFrontChapter = new THREE.Mesh(coreChapterGeo, arcticTitaniumMat);
    coreFrontChapter.position.z = 0.188;
    coreGroup.add(coreFrontChapter);
    const coreBackChapter = new THREE.Mesh(coreChapterGeo, arcticTitaniumMat);
    coreBackChapter.rotation.y = Math.PI;
    coreBackChapter.position.z = -0.188;
    coreGroup.add(coreBackChapter);

    const coreCrystalGeo = new THREE.CylinderGeometry(0.85, 0.85, 0.014, 48);
    coreCrystalGeo.rotateX(Math.PI / 2);
    const coreFrontCrystal = new THREE.Mesh(coreCrystalGeo, sapphireLensMat);
    coreFrontCrystal.position.z = 0.242;
    coreFrontCrystal.renderOrder = 3;
    coreGroup.add(coreFrontCrystal);
    const coreBackCrystal = new THREE.Mesh(coreCrystalGeo, sapphireLensMat);
    coreBackCrystal.position.z = -0.242;
    coreBackCrystal.renderOrder = 3;
    coreGroup.add(coreBackCrystal);

    const innerTrimShape = createOctagonShape(0.922, 0.888);
    const innerTrimGeo = new THREE.ExtrudeGeometry(innerTrimShape, {
      depth: 0.42,
      bevelEnabled: false,
    });
    innerTrimGeo.center();
    const innerTrim = new THREE.Mesh(innerTrimGeo, coreFiberCyanMat);
    coreGroup.add(innerTrim);

    const coreGlowCyan = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cyanGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.24,
      })
    );
    coreGlowCyan.scale.set(3.8, 3.8, 1);
    coreGlowCyan.position.set(-0.28, 0, -0.95);
    coreGroup.add(coreGlowCyan);

    const coreGlowMagenta = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: magentaGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.2,
      })
    );
    coreGlowMagenta.scale.set(3.5, 3.5, 1);
    coreGlowMagenta.position.set(0.32, -0.1, -1.02);
    coreGroup.add(coreGlowMagenta);

    // 16 precision machined perimeter telemetry ticks around Core flange
    const tickGeo = new THREE.BoxGeometry(0.018, 0.072, 0.036);
    const coreTicks = new THREE.InstancedMesh(tickGeo, coreFiberCyanMat, 16);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      _dummyMatrix.position.set(Math.cos(a) * 1.01, Math.sin(a) * 1.01, 0.236);
      _dummyMatrix.rotation.set(0, 0, a - Math.PI / 2);
      _dummyMatrix.scale.set(1, 1, 1);
      _dummyMatrix.updateMatrix();
      coreTicks.setMatrixAt(i, _dummyMatrix.matrix);
    }
    coreTicks.instanceMatrix.needsUpdate = true;
    coreTicks.computeBoundingSphere();
    coreGroup.add(coreTicks);

    registerPickProxy('core', coreGroup, 1.55);
    disposables.push(
      coreChassisGeo,
      coreOuterRibGeo,
      coreClampGeo,
      coreBackingGeo,
      coreFlangeGeo,
      boltWasherGeo,
      boltGeo,
      coreMedallionGeo,
      coreRetainerGeo,
      coreInnerEnergyGeo,
      coreChapterGeo,
      coreCrystalGeo,
      innerTrimGeo,
      tickGeo
    );

    // -----------------------------------------------------------------------
    // 2. GENESIS ALLOCATION: Champagne-Gold Minted HBZ Bullion Cluster (4M HBZ)
    // -----------------------------------------------------------------------
    const genesisGroup = new THREE.Group();
    genesisGroup.position.set(-3.35, 1.55, -0.25);
    worldRoot.add(genesisGroup);

    const genesisHubGeo = new THREE.OctahedronGeometry(0.24, 0);
    const genesisHub = new THREE.Mesh(genesisHubGeo, graphiteArmorMat);
    genesisHub.position.z = -0.18;
    genesisGroup.add(genesisHub);

    const genesisOrbitRingGeo = new THREE.TorusGeometry(0.56, 0.014, 12, 48);
    const genesisOrbitRing = new THREE.Mesh(genesisOrbitRingGeo, chromeSilverMat);
    genesisOrbitRing.rotation.set(0.28, -0.18, 0);
    genesisOrbitRing.position.z = -0.14;
    genesisGroup.add(genesisOrbitRing);

    const coinOffsets = [
      { pos: [0, 0, 0.14], rot: [0.16, 0.26, 0.04] },
      { pos: [0.42, 0.22, 0.18], rot: [0.28, 0.12, -0.12] },
      { pos: [-0.4, -0.2, 0.16], rot: [0.14, 0.36, 0.1] },
      { pos: [0.16, -0.4, -0.08], rot: [0.32, 0.2, 0.06] },
      { pos: [-0.2, 0.42, -0.1], rot: [0.12, 0.22, -0.14] },
    ] as const;

    coinOffsets.forEach((cfg, idx) => {
      const coinMesh = buildHBZCoinMesh(
        0.34,
        0.1,
        genesisGoldMat,
        coinFaceMat,
        idx % 2 === 0 ? chromeSilverMat : genesisGoldMat,
        !isSoftwareGl
      );
      coinMesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      coinMesh.rotation.set(cfg.rot[0], cfg.rot[1], cfg.rot[2]);
      genesisGroup.add(coinMesh);
    });

    const genesisHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: magentaGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.2,
      })
    );
    genesisHalo.scale.set(2.2, 2.2, 1);
    genesisHalo.position.z = -0.45;
    genesisGroup.add(genesisHalo);
    registerPickProxy('genesis', genesisGroup, 0.95);
    disposables.push(genesisHubGeo, genesisOrbitRingGeo);

    // -----------------------------------------------------------------------
    // 3. MINING RESERVE: Armored Quantum Containment Hyper-Vault (96M Reserve)
    // -----------------------------------------------------------------------
    const reserveGroup = new THREE.Group();
    reserveGroup.position.set(-3.3, -0.82, 0.25);
    worldRoot.add(reserveGroup);

    // Heavy stepped octagonal base plinth + chrome collar
    const vaultBaseGeo = new THREE.CylinderGeometry(0.56, 0.64, 0.16, 8);
    const vaultPlinth = new THREE.Mesh(vaultBaseGeo, cobaltSteelMat);
    vaultPlinth.position.y = -0.62;
    vaultPlinth.castShadow = !isSoftwareGl;
    vaultPlinth.receiveShadow = !isSoftwareGl;
    reserveGroup.add(vaultPlinth);

    const vaultLowerCollarGeo = new THREE.CylinderGeometry(0.46, 0.52, 0.1, 8);
    const vaultLowerCollar = new THREE.Mesh(vaultLowerCollarGeo, chromeSilverMat);
    vaultLowerCollar.position.y = -0.5;
    reserveGroup.add(vaultLowerCollar);

    const vaultRivetGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.04, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rivet = new THREE.Mesh(vaultRivetGeo, chromeSilverMat);
      rivet.position.set(Math.cos(a) * 0.52, -0.535, Math.sin(a) * 0.52);
      reserveGroup.add(rivet);
    }

    // 4 machined vertical titanium armor stanchions framing the optical glass vessel
    const vaultPillarGeo = new THREE.BoxGeometry(0.085, 0.98, 0.085);
    const vaultBoltGeo = new THREE.CylinderGeometry(0.028, 0.028, 0.11, 6);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const px = Math.cos(a) * 0.45;
      const pz = Math.sin(a) * 0.45;
      const pillar = new THREE.Mesh(vaultPillarGeo, arcticTitaniumMat);
      pillar.position.set(px, -0.02, pz);
      pillar.rotation.y = -a;
      pillar.castShadow = !isSoftwareGl;
      reserveGroup.add(pillar);

      const topBolt = new THREE.Mesh(vaultBoltGeo, chromeSilverMat);
      topBolt.position.set(px, 0.5, pz);
      reserveGroup.add(topBolt);
    }

    // Internal central spindle, metallic containment baffles, 4 luminous strata rings, & crystal core
    const vaultSpindleGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.94, 16);
    const vaultSpindle = new THREE.Mesh(vaultSpindleGeo, graphiteArmorMat);
    vaultSpindle.position.y = -0.02;
    reserveGroup.add(vaultSpindle);

    const vaultBaffleGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.02, 24);
    [-0.205, 0.175].forEach((by) => {
      const baffle = new THREE.Mesh(vaultBaffleGeo, gunmetalTrimMat);
      baffle.position.y = by;
      reserveGroup.add(baffle);
    });

    const vaultStrataGeo = new THREE.TorusGeometry(0.275, 0.012, 10, 32);
    vaultStrataGeo.rotateX(Math.PI / 2);
    [-0.3, -0.11, 0.08, 0.27].forEach((sy) => {
      const ring = new THREE.Mesh(vaultStrataGeo, cyanEnergyMat);
      ring.position.y = sy;
      reserveGroup.add(ring);
    });

    const vaultInnerCrystalGeo = new THREE.OctahedronGeometry(0.22, 0);
    const vaultInnerCrystal = new THREE.Mesh(vaultInnerCrystalGeo, cyanEnergyMat);
    vaultInnerCrystal.position.y = -0.01;
    reserveGroup.add(vaultInnerCrystal);

    const vaultInternalGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cyanGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.38,
      })
    );
    vaultInternalGlow.scale.set(0.75, 0.95, 1);
    vaultInternalGlow.position.y = -0.01;
    reserveGroup.add(vaultInternalGlow);

    // Transmissive optical borosilicate glass vessel
    const vaultGlassCylGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.92, 32, 1, true);
    const vaultGlassCyl = new THREE.Mesh(vaultGlassCylGeo, vaultGlassMat);
    vaultGlassCyl.position.y = -0.02;
    vaultGlassCyl.renderOrder = 4;
    reserveGroup.add(vaultGlassCyl);

    // Armored top cap, brushed chrome bevel & telemetry beacon
    const vaultTopCapGeo = new THREE.CylinderGeometry(0.42, 0.52, 0.16, 8);
    const vaultTopCap = new THREE.Mesh(vaultTopCapGeo, cobaltSteelMat);
    vaultTopCap.position.y = 0.52;
    vaultTopCap.castShadow = !isSoftwareGl;
    reserveGroup.add(vaultTopCap);

    const vaultCrownGeo = new THREE.CylinderGeometry(0.22, 0.3, 0.08, 16);
    const vaultCrown = new THREE.Mesh(vaultCrownGeo, chromeSilverMat);
    vaultCrown.position.y = 0.63;
    reserveGroup.add(vaultCrown);

    const vaultBeaconGeo = new THREE.CylinderGeometry(0.11, 0.13, 0.06, 16);
    const vaultBeacon = new THREE.Mesh(vaultBeaconGeo, cyanEnergyMat);
    vaultBeacon.position.y = 0.69;
    reserveGroup.add(vaultBeacon);

    const reserveHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cyanGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.24,
      })
    );
    reserveHalo.scale.set(2.5, 2.5, 1);
    reserveHalo.position.z = -0.4;
    reserveGroup.add(reserveHalo);
    registerPickProxy('reserve', reserveGroup, 1.05);
    disposables.push(
      vaultBaseGeo,
      vaultLowerCollarGeo,
      vaultRivetGeo,
      vaultPillarGeo,
      vaultBoltGeo,
      vaultSpindleGeo,
      vaultBaffleGeo,
      vaultStrataGeo,
      vaultInnerCrystalGeo,
      vaultGlassCylGeo,
      vaultTopCapGeo,
      vaultCrownGeo,
      vaultBeaconGeo
    );

    // -----------------------------------------------------------------------
    // 4 & 5. AUTONOMOUS VALIDATOR BLADE MODULES (Precision & Fairness Infrastructure)
    // -----------------------------------------------------------------------
    const rawSweptWingGeo = new THREE.ExtrudeGeometry(createSweptWingShape(), {
      depth: 0.056,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.014,
      bevelSegments: 3,
    });
    rawSweptWingGeo.center();
    const sweptWingGeo = indexAndComputeTangents(rawSweptWingGeo);

    const rawDorsalFinGeo = new THREE.ExtrudeGeometry(createDorsalFinShape(), {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.009,
      bevelSegments: 2,
    });
    rawDorsalFinGeo.center();
    const dorsalFinGeo = indexAndComputeTangents(rawDorsalFinGeo);

    const rawAgentShellGeo = new THREE.ExtrudeGeometry(createAgentPodShape(), {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.052,
      bevelSize: 0.044,
      bevelSegments: 4,
    });
    rawAgentShellGeo.center();
    const agentShellGeo = indexAndComputeTangents(rawAgentShellGeo);

    disposables.push(sweptWingGeo, dorsalFinGeo, agentShellGeo);

    const createAgentNode = (
      nodeId: TokenomicsNodeId,
      pos: [number, number, number],
      shellMat: THREE.Material,
      wingMat: THREE.Material,
      energyMat: THREE.Material,
      glowTex: THREE.CanvasTexture
    ) => {
      const group = new THREE.Group();
      group.position.set(pos[0], pos[1], pos[2]);
      worldRoot.add(group);

      // Aerodynamic beveled validator blade monocoque + machined upper spine
      const shell = new THREE.Mesh(agentShellGeo, shellMat);
      shell.castShadow = !isSoftwareGl;
      shell.receiveShadow = !isSoftwareGl;
      group.add(shell);

      const browCrestGeo = new THREE.BoxGeometry(0.52, 0.048, 0.24);
      const browCrest = new THREE.Mesh(browCrestGeo, chromeSilverMat);
      browCrest.position.set(0, 0.225, 0.04);
      browCrest.castShadow = !isSoftwareGl;
      group.add(browCrest);

      // Recessed dark carbon telemetry bus bay behind optical sapphire slit
      const visorBayGeo = new THREE.BoxGeometry(0.62, 0.165, 0.14);
      const visorBay = new THREE.Mesh(visorBayGeo, carbonObsidianMat);
      visorBay.position.set(0, 0.045, 0.135);
      group.add(visorBay);

      const visorGlassGeo = new THREE.BoxGeometry(0.6, 0.145, 0.02);
      const visorGlass = new THREE.Mesh(visorGlassGeo, sapphireLensMat);
      visorGlass.position.set(0, 0.045, 0.212);
      visorGlass.renderOrder = 3;
      group.add(visorGlass);

      // Precision dual horizontal optical telemetry rails (replaces face-like round lenses)
      const scanBarGeo = new THREE.BoxGeometry(0.5, 0.018, 0.026);
      const topRail = new THREE.Mesh(scanBarGeo, energyMat);
      topRail.position.set(0, 0.072, 0.198);
      group.add(topRail);

      const bottomRail = new THREE.Mesh(scanBarGeo, energyMat);
      bottomRail.position.set(0, 0.018, 0.198);
      bottomRail.scale.x = 0.72;
      group.add(bottomRail);

      const centerCoreBusGeo = new THREE.OctahedronGeometry(0.056, 0);
      const centerCoreBus = new THREE.Mesh(centerCoreBusGeo, energyMat);
      centerCoreBus.position.set(0, 0.045, 0.192);
      group.add(centerCoreBus);

      // Stepped lower machined heatsink louvers + rear telemetry exhaust port
      const ventGeo = new THREE.BoxGeometry(0.38, 0.018, 0.042);
      [-0.125, -0.172].forEach((vy, idx) => {
        const louver = new THREE.Mesh(ventGeo, chromeSilverMat);
        louver.position.set(0, vy, 0.178);
        if (idx === 1) louver.scale.x = 0.76;
        group.add(louver);
      });

      const thrusterGeo = new THREE.CylinderGeometry(0.11, 0.15, 0.12, 16);
      thrusterGeo.rotateX(Math.PI / 2);
      const thruster = new THREE.Mesh(thrusterGeo, gunmetalTrimMat);
      thruster.position.set(0, -0.02, -0.2);
      group.add(thruster);

      // Swept radiator wing blades mounted on machined titanium pylons
      const pylonGeo = new THREE.CylinderGeometry(0.022, 0.026, 0.16, 10);
      pylonGeo.rotateZ(Math.PI / 2);
      [-1, 1].forEach((side) => {
        const pylon = new THREE.Mesh(pylonGeo, chromeSilverMat);
        pylon.position.set(side * 0.48, 0.01, -0.02);
        group.add(pylon);

        const wing = new THREE.Mesh(sweptWingGeo, wingMat);
        wing.position.set(side * 0.64, 0.02, -0.03);
        wing.rotation.set(0.16, side < 0 ? Math.PI : 0, side * -0.22);
        wing.castShadow = !isSoftwareGl;
        group.add(wing);
      });

      // Twin swept V-tail dorsal relay fins with micro emitter tips
      const finTipGeo = new THREE.SphereGeometry(0.02, 12, 12);
      [-1, 1].forEach((side) => {
        const finGroup = new THREE.Group();
        finGroup.position.set(side * 0.15, 0.34, -0.06);
        finGroup.rotation.set(-0.18, 0, side * -0.34);

        const finMesh = new THREE.Mesh(dorsalFinGeo, wingMat);
        finMesh.castShadow = !isSoftwareGl;
        finGroup.add(finMesh);

        const finTip = new THREE.Mesh(finTipGeo, energyMat);
        finTip.position.set(side * 0.035, 0.115, 0);
        finGroup.add(finTip);

        group.add(finGroup);
      });

      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTex,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          opacity: 0.2,
        })
      );
      halo.scale.set(1.85, 1.85, 1);
      halo.position.z = -0.35;
      group.add(halo);

      registerPickProxy(nodeId, group, 0.8);
      disposables.push(
        browCrestGeo,
        visorBayGeo,
        visorGlassGeo,
        scanBarGeo,
        centerCoreBusGeo,
        ventGeo,
        thrusterGeo,
        pylonGeo,
        finTipGeo
      );
      return { group, halo };
    };

    const precisionAgent = createAgentNode(
      'precision',
      [3.45, 1.6, -0.15],
      arcticTitaniumMat,
      graphiteArmorMat,
      cyanEnergyMat,
      cyanGlowTex
    );
    const fairnessAgent = createAgentNode(
      'fairness',
      [3.65, 0.12, 0.4],
      amethystCarbonMat,
      roseBronzeMat,
      magentaEnergyMat,
      magentaGlowTex
    );

    // -----------------------------------------------------------------------
    // 6. KEEPER SETTLEMENT NODE: Chronometric Precision Turbine Relay
    // -----------------------------------------------------------------------
    const keeperGroup = new THREE.Group();
    keeperGroup.position.set(3.3, -1.25, -0.05);
    worldRoot.add(keeperGroup);

    const keeperChassisGeo = new THREE.CylinderGeometry(0.33, 0.35, 0.28, 32);
    keeperChassisGeo.rotateX(Math.PI / 2);
    const keeperChassis = new THREE.Mesh(keeperChassisGeo, emeraldSteelMat);
    keeperChassis.castShadow = !isSoftwareGl;
    keeperChassis.receiveShadow = !isSoftwareGl;
    keeperGroup.add(keeperChassis);

    const keeperBezelGeo = new THREE.TorusGeometry(0.33, 0.036, 16, 40);
    const keeperFrontBezel = new THREE.Mesh(keeperBezelGeo, chromeSilverMat);
    keeperFrontBezel.position.z = 0.12;
    keeperFrontBezel.castShadow = !isSoftwareGl;
    keeperGroup.add(keeperFrontBezel);
    const keeperBackBezel = new THREE.Mesh(keeperBezelGeo, chromeSilverMat);
    keeperBackBezel.position.z = -0.12;
    keeperGroup.add(keeperBackBezel);

    // 8 radial perimeter housing pins on bezel
    const keeperPinGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8);
    keeperPinGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const pin = new THREE.Mesh(keeperPinGeo, gunmetalTrimMat);
      pin.position.set(Math.cos(a) * 0.33, Math.sin(a) * 0.33, 0);
      keeperGroup.add(pin);
    }

    const keeperDrumGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.3, 28);
    keeperDrumGeo.rotateX(Math.PI / 2);
    const keeperDrum = new THREE.Mesh(keeperDrumGeo, carbonObsidianMat);
    keeperGroup.add(keeperDrum);

    // 6 pitched tapered aerofoil chronometer turbine blades
    const turbineBladeGeo = new THREE.BoxGeometry(0.14, 0.032, 0.105);
    const bladeTipGeo = new THREE.BoxGeometry(0.025, 0.042, 0.115);
    const shutterLugGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.09, 10);
    shutterLugGeo.rotateX(Math.PI / 2);
    const keeperTurbineRotor = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const baseAng = (i / 6) * Math.PI * 2;
      const bladePivot = new THREE.Group();
      bladePivot.position.set(Math.cos(baseAng) * 0.365, Math.sin(baseAng) * 0.365, 0);
      bladePivot.rotation.z = baseAng;
      const blade = new THREE.Mesh(turbineBladeGeo, arcticTitaniumMat);
      blade.rotation.x = 0.48;
      blade.castShadow = !isSoftwareGl;
      bladePivot.add(blade);

      const bladeTip = new THREE.Mesh(bladeTipGeo, chromeSilverMat);
      bladeTip.position.x = 0.068;
      bladeTip.rotation.x = 0.48;
      bladePivot.add(bladeTip);
      keeperTurbineRotor.add(bladePivot);

      if (i % 2 === 0) {
        const lug = new THREE.Mesh(shutterLugGeo, emeraldEnergyMat);
        lug.position.set(Math.cos(baseAng) * 0.445, Math.sin(baseAng) * 0.445, 0);
        keeperTurbineRotor.add(lug);
      }
    }
    keeperGroup.add(keeperTurbineRotor);

    const keeperIrisGeo = new THREE.TorusGeometry(0.17, 0.018, 14, 36);
    const keeperIris = new THREE.Mesh(keeperIrisGeo, emeraldEnergyMat);
    keeperIris.position.z = 0.155;
    keeperGroup.add(keeperIris);

    const keeperLensRingGeo = new THREE.TorusGeometry(0.098, 0.018, 12, 28);
    const keeperLensRing = new THREE.Mesh(keeperLensRingGeo, chromeSilverMat);
    keeperLensRing.position.z = 0.156;
    keeperGroup.add(keeperLensRing);

    const keeperCoreEmitterGeo = new THREE.SphereGeometry(0.084, 20, 20);
    const keeperCoreEmitter = new THREE.Mesh(keeperCoreEmitterGeo, emeraldEnergyMat);
    keeperCoreEmitter.scale.z = 0.48;
    keeperCoreEmitter.position.z = 0.145;
    keeperGroup.add(keeperCoreEmitter);

    const keeperLensGlassGeo = new THREE.CylinderGeometry(0.17, 0.17, 0.014, 28);
    keeperLensGlassGeo.rotateX(Math.PI / 2);
    const keeperLensGlass = new THREE.Mesh(keeperLensGlassGeo, sapphireLensMat);
    keeperLensGlass.position.z = 0.172;
    keeperLensGlass.renderOrder = 3;
    keeperGroup.add(keeperLensGlass);

    const keeperHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: emeraldGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.22,
      })
    );
    keeperHalo.scale.set(1.75, 1.75, 1);
    keeperHalo.position.z = -0.25;
    keeperGroup.add(keeperHalo);
    registerPickProxy('keeper', keeperGroup, 0.75);
    disposables.push(
      keeperChassisGeo,
      keeperBezelGeo,
      keeperPinGeo,
      keeperDrumGeo,
      turbineBladeGeo,
      bladeTipGeo,
      shutterLugGeo,
      keeperIrisGeo,
      keeperLensRingGeo,
      keeperCoreEmitterGeo,
      keeperLensGlassGeo
    );

    // -----------------------------------------------------------------------
    // 6B. CHAINLINK ORACLE: Solid CNC-Machined Pointy-Top 3D Hexagonal Link
    // -----------------------------------------------------------------------
    const oracleGroup = new THREE.Group();
    oracleGroup.position.set(-2.05, 2.58, -0.35);
    worldRoot.add(oracleGroup);

    // Solid beveled 3D Chainlink Hexagon Link (Authentic Brand Proportions: r_in/r_out = 0.578)
    const rawChainlinkShape = createChainlinkHexagonShape(0.6, 0.347);
    const rawChainlinkGeo = new THREE.ExtrudeGeometry(rawChainlinkShape, {
      depth: 0.23,
      bevelEnabled: true,
      bevelThickness: 0.052,
      bevelSize: 0.036,
      bevelSegments: 5,
    });
    rawChainlinkGeo.center();
    const chainlinkGeo = indexAndComputeTangents(rawChainlinkGeo);
    const chainlinkMesh = new THREE.Mesh(chainlinkGeo, chainlinkBlueMat);
    chainlinkMesh.castShadow = !isSoftwareGl;
    chainlinkMesh.receiveShadow = !isSoftwareGl;
    oracleGroup.add(chainlinkMesh);

    // Rear dark anodized titanium saddle ring uniting the oracle beacon with institutional hardware aesthetic
    const rawOracleCradleShape = createChainlinkHexagonShape(0.635, 0.36);
    const oracleCradleGeo = new THREE.ExtrudeGeometry(rawOracleCradleShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.014,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    oracleCradleGeo.center();
    const oracleCradle = new THREE.Mesh(oracleCradleGeo, graphiteArmorMat);
    oracleCradle.position.z = -0.145;
    oracleGroup.add(oracleCradle);

    // Crisp metallic chamfer trims seated flush on front & back bevel shoulders (z = ±0.163)
    const rawOuterTrimShape = createChainlinkHexagonShape(0.608, 0.586);
    const outerTrimGeo = new THREE.ExtrudeGeometry(rawOuterTrimShape, { depth: 0.014, bevelEnabled: false });
    outerTrimGeo.center();
    const outerTrimFront = new THREE.Mesh(outerTrimGeo, chainlinkEdgeMat);
    outerTrimFront.position.z = 0.163;
    oracleGroup.add(outerTrimFront);
    const outerTrimBack = new THREE.Mesh(outerTrimGeo, chromeSilverMat);
    outerTrimBack.position.z = -0.163;
    oracleGroup.add(outerTrimBack);

    const rawInnerHexTrimShape = createChainlinkHexagonShape(0.362, 0.342);
    const innerHexTrimGeo = new THREE.ExtrudeGeometry(rawInnerHexTrimShape, { depth: 0.014, bevelEnabled: false });
    innerHexTrimGeo.center();
    const innerHexTrimFront = new THREE.Mesh(innerHexTrimGeo, chainlinkEdgeMat);
    innerHexTrimFront.position.z = 0.163;
    oracleGroup.add(innerHexTrimFront);
    const innerHexTrimBack = new THREE.Mesh(innerHexTrimGeo, chromeSilverMat);
    innerHexTrimBack.position.z = -0.163;
    oracleGroup.add(innerHexTrimBack);

    // Subtle inner cyan optical fiber edge hairline
    const rawOracleFiberShape = createChainlinkHexagonShape(0.354, 0.344);
    const oracleFiberGeo = new THREE.ExtrudeGeometry(rawOracleFiberShape, { depth: 0.008, bevelEnabled: false });
    oracleFiberGeo.center();
    const oracleFiberFront = new THREE.Mesh(oracleFiberGeo, coreFiberCyanMat);
    oracleFiberFront.position.z = 0.171;
    oracleGroup.add(oracleFiberFront);

    // 6 recessed machined corner alignment pins on the rear hex face
    const oraclePinGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.036, 6);
    oraclePinGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const angle = Math.PI / 2 - (i / 6) * Math.PI * 2;
      const pin = new THREE.Mesh(oraclePinGeo, chromeSilverMat);
      pin.position.set(Math.cos(angle) * 0.475, Math.sin(angle) * 0.475, -0.158);
      oracleGroup.add(pin);
    }

    // Chainlink Blue Atmospheric Aura
    const oracleHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: cyanGlowTex,
        color: 0x375bd2,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.28,
      })
    );
    oracleHalo.scale.set(1.85, 1.85, 1);
    oracleHalo.position.z = -0.28;
    oracleGroup.add(oracleHalo);

    registerPickProxy('oracle', oracleGroup, 0.75);
    disposables.push(chainlinkGeo, oracleCradleGeo, outerTrimGeo, innerHexTrimGeo, oracleFiberGeo, oraclePinGeo);

    // -----------------------------------------------------------------------
    // 6C. COMMIT–REVEAL HASH & SALT CAPSULE (Armored Stasis Lock)
    // -----------------------------------------------------------------------
    const commitVaultGroup = new THREE.Group();
    commitVaultGroup.position.set(2.05, 2.58, -0.35);
    worldRoot.add(commitVaultGroup);

    const commitCapGeo = new THREE.CylinderGeometry(0.25, 0.31, 0.15, 6);
    const commitTopCap = new THREE.Mesh(commitCapGeo, amethystCarbonMat);
    commitTopCap.position.y = 0.21;
    commitTopCap.castShadow = !isSoftwareGl;
    commitVaultGroup.add(commitTopCap);
    const commitBottomCap = new THREE.Mesh(commitCapGeo, amethystCarbonMat);
    commitBottomCap.rotation.x = Math.PI;
    commitBottomCap.position.y = -0.21;
    commitBottomCap.castShadow = !isSoftwareGl;
    commitVaultGroup.add(commitBottomCap);

    const commitCollarRingGeo = new THREE.TorusGeometry(0.24, 0.022, 10, 24);
    commitCollarRingGeo.rotateX(Math.PI / 2);
    [0.14, -0.14].forEach((cy) => {
      const collar = new THREE.Mesh(commitCollarRingGeo, chromeSilverMat);
      collar.position.y = cy;
      commitVaultGroup.add(collar);
    });

    // 4 protective titanium cage rods around glass chamber
    const commitCageRodGeo = new THREE.CylinderGeometry(0.016, 0.016, 0.32, 8);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const rod = new THREE.Mesh(commitCageRodGeo, chromeSilverMat);
      rod.position.set(Math.cos(a) * 0.26, 0, Math.sin(a) * 0.26);
      commitVaultGroup.add(rod);
    }

    // Dark obsidian core spindle wrapped with 3 luminous hash-seal coils + chrome center collar
    const commitSpindleGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.28, 16);
    const commitSpindle = new THREE.Mesh(commitSpindleGeo, carbonObsidianMat);
    commitVaultGroup.add(commitSpindle);

    const commitCoilGeo = new THREE.TorusGeometry(0.115, 0.02, 10, 24);
    commitCoilGeo.rotateX(Math.PI / 2);
    [-0.082, 0, 0.082].forEach((cy) => {
      const coil = new THREE.Mesh(commitCoilGeo, magentaEnergyMat);
      coil.position.y = cy;
      commitVaultGroup.add(coil);
    });

    const commitCenterSleeveGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.045, 16);
    const commitCenterSleeve = new THREE.Mesh(commitCenterSleeveGeo, chromeSilverMat);
    commitVaultGroup.add(commitCenterSleeve);

    const commitTopPinGeo = new THREE.CylinderGeometry(0.07, 0.09, 0.07, 6);
    const commitTopPin = new THREE.Mesh(commitTopPinGeo, chromeSilverMat);
    commitTopPin.position.y = 0.31;
    commitVaultGroup.add(commitTopPin);

    const commitInternalGlow = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: magentaGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.32,
      })
    );
    commitInternalGlow.scale.set(0.45, 0.45, 1);
    commitVaultGroup.add(commitInternalGlow);

    const commitGlassCylGeo = new THREE.CylinderGeometry(0.225, 0.225, 0.28, 24, 1, true);
    const commitGlassCyl = new THREE.Mesh(commitGlassCylGeo, vaultGlassMat);
    commitGlassCyl.renderOrder = 4;
    commitVaultGroup.add(commitGlassCyl);

    const commitHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: magentaGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.2,
      })
    );
    commitHalo.scale.set(1.5, 1.5, 1);
    commitHalo.position.z = -0.25;
    commitVaultGroup.add(commitHalo);
    registerPickProxy('commitVault', commitVaultGroup, 0.68);
    disposables.push(
      commitCapGeo,
      commitCollarRingGeo,
      commitCageRodGeo,
      commitSpindleGeo,
      commitCoilGeo,
      commitCenterSleeveGeo,
      commitTopPinGeo,
      commitGlassCylGeo
    );

    // -----------------------------------------------------------------------
    // 6D. NON-REVEAL 10% BURN FURNACE (Heavy Electromagnetic Crucible)
    // -----------------------------------------------------------------------
    const burnGroup = new THREE.Group();
    burnGroup.position.set(-3.1, -2.35, 0.28);
    worldRoot.add(burnGroup);

    const burnCrucibleBaseGeo = new THREE.CylinderGeometry(0.28, 0.36, 0.11, 8);
    const burnCrucibleBase = new THREE.Mesh(burnCrucibleBaseGeo, basaltCarbonMat);
    burnCrucibleBase.position.y = -0.38;
    burnCrucibleBase.castShadow = !isSoftwareGl;
    burnGroup.add(burnCrucibleBase);

    const burnTrunnionGeo = new THREE.BoxGeometry(0.055, 0.34, 0.08);
    [-0.36, 0.36].forEach((tx) => {
      const trunnion = new THREE.Mesh(burnTrunnionGeo, chromeSilverMat);
      trunnion.position.set(tx, -0.18, 0);
      burnGroup.add(trunnion);
    });

    const burnRingGeo = new THREE.TorusGeometry(0.32, 0.072, 18, 40);
    const burnRing = new THREE.Mesh(burnRingGeo, basaltCarbonMat);
    burnRing.rotation.x = 0.45;
    burnRing.castShadow = !isSoftwareGl;
    burnGroup.add(burnRing);

    const burnInnerCollarGeo = new THREE.TorusGeometry(0.25, 0.018, 12, 36);
    const burnInnerCollar = new THREE.Mesh(burnInnerCollarGeo, chromeSilverMat);
    burnRing.add(burnInnerCollar);

    const burnFinGeo = new THREE.BoxGeometry(0.06, 0.15, 0.14);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const fin = new THREE.Mesh(burnFinGeo, copperFinMat);
      fin.position.set(Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0);
      fin.rotation.z = a - Math.PI / 2;
      fin.castShadow = !isSoftwareGl;
      burnRing.add(fin);
    }

    const burnPlasmaGeo = new THREE.SphereGeometry(0.15, 20, 20);
    const burnPlasma = new THREE.Mesh(burnPlasmaGeo, amberEnergyMat);
    burnGroup.add(burnPlasma);

    const burnHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: amberGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.28,
      })
    );
    burnHalo.scale.set(1.65, 1.65, 1);
    burnHalo.position.z = -0.25;
    burnGroup.add(burnHalo);
    registerPickProxy('burn', burnGroup, 0.68);
    disposables.push(
      burnCrucibleBaseGeo,
      burnTrunnionGeo,
      burnRingGeo,
      burnInnerCollarGeo,
      burnFinGeo,
      burnPlasmaGeo
    );

    // -----------------------------------------------------------------------
    // 6E. SOLVENCY INVARIANT & 100M CAP LEDGER (Precision Balance Monolith)
    // -----------------------------------------------------------------------
    const solvencyGroup = new THREE.Group();
    solvencyGroup.position.set(2.95, -2.52, 0.22);
    worldRoot.add(solvencyGroup);

    const solvencyBaseGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.12, 8);
    const solvencyBase = new THREE.Mesh(solvencyBaseGeo, jadeTitaniumMat);
    solvencyBase.position.y = -0.25;
    solvencyBase.castShadow = !isSoftwareGl;
    solvencyGroup.add(solvencyBase);

    const solvencyPlateGeo = new THREE.CylinderGeometry(0.34, 0.36, 0.032, 8);
    const solvencyPlate = new THREE.Mesh(solvencyPlateGeo, chromeSilverMat);
    solvencyPlate.position.y = -0.18;
    solvencyGroup.add(solvencyPlate);

    const solvencyFrameSideGeo = new THREE.BoxGeometry(0.052, 0.48, 0.058);
    [-0.25, 0.25].forEach((sx) => {
      const sidePost = new THREE.Mesh(solvencyFrameSideGeo, chromeSilverMat);
      sidePost.position.set(sx, 0.06, 0);
      sidePost.castShadow = !isSoftwareGl;
      solvencyGroup.add(sidePost);
    });

    const solvencyArchGeo = new THREE.BoxGeometry(0.6, 0.068, 0.095);
    const solvencyArch = new THREE.Mesh(solvencyArchGeo, jadeTitaniumMat);
    solvencyArch.position.set(0, 0.31, 0);
    solvencyArch.castShadow = !isSoftwareGl;
    solvencyGroup.add(solvencyArch);

    const solvencyCrossbarGeo = new THREE.BoxGeometry(0.54, 0.028, 0.078);
    const solvencyTopBar = new THREE.Mesh(solvencyCrossbarGeo, emeraldEnergyMat);
    solvencyTopBar.position.set(0, 0.265, 0);
    solvencyGroup.add(solvencyTopBar);

    const solvencyPrismGeo = new THREE.OctahedronGeometry(0.062, 0);
    const solvencyPrism = new THREE.Mesh(solvencyPrismGeo, emeraldEnergyMat);
    solvencyPrism.position.set(0, 0.39, 0);
    solvencyGroup.add(solvencyPrism);

    const solvencyColGeo = new THREE.CylinderGeometry(0.054, 0.054, 0.34, 16);
    const solvencyTubeGlassGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.36, 20, 1, true);
    const solvencyTubeCapGeo = new THREE.CylinderGeometry(0.088, 0.088, 0.032, 16);

    [-0.105, 0.105].forEach((cx, idx) => {
      const coreMesh = new THREE.Mesh(
        solvencyColGeo,
        idx === 0 ? cyanEnergyMat : magentaEnergyMat
      );
      coreMesh.position.set(cx, 0.03, 0);
      solvencyGroup.add(coreMesh);

      const tubeGlass = new THREE.Mesh(solvencyTubeGlassGeo, vaultGlassMat);
      tubeGlass.position.set(cx, 0.03, 0);
      tubeGlass.renderOrder = 4;
      solvencyGroup.add(tubeGlass);

      [-0.15, 0.21].forEach((capY) => {
        const cap = new THREE.Mesh(solvencyTubeCapGeo, chromeSilverMat);
        cap.position.set(cx, capY, 0);
        solvencyGroup.add(cap);
      });
    });

    const solvencyHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: emeraldGlowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        opacity: 0.24,
      })
    );
    solvencyHalo.scale.set(1.55, 1.55, 1);
    solvencyHalo.position.z = -0.22;
    solvencyGroup.add(solvencyHalo);
    registerPickProxy('solvency', solvencyGroup, 0.68);
    disposables.push(
      solvencyBaseGeo,
      solvencyPlateGeo,
      solvencyFrameSideGeo,
      solvencyArchGeo,
      solvencyCrossbarGeo,
      solvencyPrismGeo,
      solvencyColGeo,
      solvencyTubeGlassGeo,
      solvencyTubeCapGeo
    );

    // -----------------------------------------------------------------------
    // 6F. AMBIENT QUANTUM DEPTH FIELD (Clean & Uncluttered)
    // -----------------------------------------------------------------------
    const ambientStarCount = 52;
    const ambientStarPos = new Float32Array(ambientStarCount * 3);
    for (let i = 0; i < ambientStarCount; i++) {
      const s1 = Math.sin((i + 1) * 12.9898) * 43758.5453;
      const s2 = Math.sin((i + 1) * 78.233) * 19341.12;
      const s3 = Math.sin((i + 1) * 39.425) * 65123.77;
      ambientStarPos[i * 3] = ((s1 - Math.floor(s1)) - 0.5) * 13.0;
      ambientStarPos[i * 3 + 1] = ((s2 - Math.floor(s2)) - 0.5) * 7.4;
      ambientStarPos[i * 3 + 2] = -3.8 + (s3 - Math.floor(s3)) * 4.4;
    }
    const ambientStarGeo = new THREE.BufferGeometry();
    ambientStarGeo.setAttribute('position', new THREE.BufferAttribute(ambientStarPos, 3));
    const ambientStarMat = new THREE.PointsMaterial({
      size: 0.052,
      map: cyanGlowTex,
      transparent: true,
      opacity: 0.26,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      color: 0xa5f3fc,
    });
    const ambientStars = new THREE.Points(ambientStarGeo, ambientStarMat);
    worldRoot.add(ambientStars);
    disposables.push(ambientStarGeo, ambientStarMat);

    // -----------------------------------------------------------------------
    // 7. QUANTUM HBZ PHYSICS & MATHEMATICS HOLOGRAPHIC CONSOLE
    // -----------------------------------------------------------------------
    const decayGroup = new THREE.Group();
    decayGroup.position.set(0, -1.78, 0);
    worldRoot.add(decayGroup);

    const stageDiscGeo = new THREE.CircleGeometry(2.8, 64);
    stageDiscGeo.rotateX(-Math.PI / 2 + 0.14);
    const stageDiscMat = new THREE.MeshBasicMaterial({
      map: stageEmitterTex,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    });
    const stageDisc = new THREE.Mesh(stageDiscGeo, stageDiscMat);
    stageDisc.position.y = -0.82;
    decayGroup.add(stageDisc);

    // Sleek holographic physics & mathematics plate centered cleanly above its emitter bar
    const formulaGroup = new THREE.Group();
    formulaGroup.position.set(0, -0.14, 0.24);
    formulaGroup.rotation.x = -0.13;
    decayGroup.add(formulaGroup);

    const formulaPlaneGeo = new THREE.PlaneGeometry(3.68, 1.58);
    const formulaPlaneMat = new THREE.MeshBasicMaterial({
      map: formulaConsoleTex,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    });
    const formulaPlane = new THREE.Mesh(formulaPlaneGeo, formulaPlaneMat);
    formulaGroup.add(formulaPlane);

    // Precision machined holographic projector bar cleanly beneath the formula hologram
    const emitterBarGeo = new THREE.BoxGeometry(2.68, 0.068, 0.18);
    const emitterBar = new THREE.Mesh(emitterBarGeo, graphiteArmorMat);
    emitterBar.position.set(0, -1.08, 0.16);
    emitterBar.castShadow = !isSoftwareGl;
    decayGroup.add(emitterBar);

    const emitterFinGeo = new THREE.BoxGeometry(0.036, 0.072, 0.2);
    for (let i = -3; i <= 3; i++) {
      if (i === 0) continue;
      const rib = new THREE.Mesh(emitterFinGeo, gunmetalTrimMat);
      rib.position.set(i * 0.34, -1.08, 0.16);
      decayGroup.add(rib);
    }

    const emitterCapGeo = new THREE.BoxGeometry(0.13, 0.088, 0.21);
    [-1.36, 1.36].forEach((cx) => {
      const cap = new THREE.Mesh(emitterCapGeo, chromeSilverMat);
      cap.position.set(cx, -1.08, 0.16);
      decayGroup.add(cap);
    });

    const emitterSlitGeo = new THREE.BoxGeometry(2.38, 0.016, 0.046);
    const emitterSlitMat = new THREE.MeshStandardMaterial({
      color: 0x35d6e8,
      emissive: 0x35d6e8,
      emissiveIntensity: 1.05,
      metalness: 0.2,
      roughness: 0.2,
    });
    const emitterSlit = new THREE.Mesh(emitterSlitGeo, emitterSlitMat);
    emitterSlit.position.set(0, -1.042, 0.2);
    decayGroup.add(emitterSlit);

    disposables.push(
      stageDiscGeo,
      stageDiscMat,
      formulaPlaneGeo,
      formulaPlaneMat,
      emitterBarGeo,
      emitterFinGeo,
      emitterCapGeo,
      emitterSlitGeo,
      emitterSlitMat
    );

    // -----------------------------------------------------------------------
    // 7B. ARCHITECTURAL STUDIO FLOOR STAGE & CONTACT SHADOWS
    // -----------------------------------------------------------------------
    const floorAlphaTex = createRadialGlowTexture('#b0b0b0', '#ffffff');
    const studioFloorGeo = new THREE.CircleGeometry(7.2, 64);
    studioFloorGeo.rotateX(-Math.PI / 2);
    const studioFloorMat = new THREE.MeshPhysicalMaterial({
      color: 0x071022,
      metalness: 0.72,
      roughness: 0.26,
      clearcoat: 0.64,
      clearcoatRoughness: 0.2,
      envMapIntensity: 0.68,
      alphaMap: floorAlphaTex,
      transparent: true,
    });
    const studioFloor = new THREE.Mesh(studioFloorGeo, studioFloorMat);
    studioFloor.position.set(0, -3.05, 0);
    studioFloor.scale.set(1.35, 1, 0.72);
    studioFloor.receiveShadow = !isSoftwareGl;
    worldRoot.add(studioFloor);

    const contactShadowGeo = new THREE.PlaneGeometry(1.4, 1.4);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      color: 0x02050d,
      alphaMap: floorAlphaTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    [
      [-3.1, -3.03, 0.28],
      [2.95, -3.03, 0.22],
      [0, -3.03, 0.16],
    ].forEach(([sx, sy, sz]) => {
      const shadowDisc = new THREE.Mesh(contactShadowGeo, contactShadowMat);
      shadowDisc.position.set(sx, sy, sz);
      if (sx === 0) shadowDisc.scale.set(2.4, 1, 0.8);
      worldRoot.add(shadowDisc);
    });
    disposables.push(floorAlphaTex, studioFloorGeo, studioFloorMat, contactShadowGeo, contactShadowMat);

    // Lookup map for subtle active-node halo emphasis
    const nodeHalos: Partial<Record<TokenomicsNodeId, THREE.Sprite>> = {
      core: coreGlowCyan,
      genesis: genesisHalo,
      reserve: reserveHalo,
      oracle: oracleHalo,
      commitVault: commitHalo,
      precision: precisionAgent.halo,
      fairness: fairnessAgent.halo,
      burn: burnHalo,
      solvency: solvencyHalo,
      keeper: keeperHalo,
    };

    // -----------------------------------------------------------------------
    // 8. SOPHISTICATED THIN LUMINOUS CIRCUIT PATHS, COUPLINGS & PHOTON STREAMS
    // -----------------------------------------------------------------------
    const routeSpecs: Array<{
      curve: THREE.CatmullRomCurve3;
      colorA: number;
      colorB: number;
      speed: number;
      radius: number;
      coinCount: number;
      nodeId: TokenomicsNodeId;
    }> = [
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.82, 1.5, -0.18),
          new THREE.Vector3(-1.95, 1.66, -0.05),
          new THREE.Vector3(-1.26, 0.92, 0.04),
        ]),
        colorA: 0xe81cff,
        colorB: 0x35d6e8,
        speed: 0.14,
        radius: 0.0085,
        coinCount: 0, // Genesis is static constructor anchor, no ongoing mint flow
        nodeId: 'genesis',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.72, 2.3, -0.26),
          new THREE.Vector3(-1.18, 1.98, -0.14),
          new THREE.Vector3(-0.68, 1.48, -0.02),
        ]),
        colorA: 0x3b82f6,
        colorB: 0x35d6e8,
        speed: 0.22,
        radius: 0.009,
        coinCount: 0,
        nodeId: 'oracle',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.72, 2.3, -0.26),
          new THREE.Vector3(1.18, 1.98, -0.14),
          new THREE.Vector3(0.68, 1.48, -0.02),
        ]),
        colorA: 0xe81cff,
        colorB: 0x35d6e8,
        speed: 0.2,
        radius: 0.009,
        coinCount: 0,
        nodeId: 'commitVault',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-2.68, -0.58, 0.25),
          new THREE.Vector3(-1.85, -0.12, 0.32),
          new THREE.Vector3(-1.22, 0.48, 0.1),
        ]),
        colorA: 0x35d6e8,
        colorB: 0xe81cff,
        speed: 0.21,
        radius: 0.0125,
        coinCount: 2,
        nodeId: 'reserve',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(-1.08, 0.04, 0.08),
          new THREE.Vector3(-1.92, -1.16, 0.2),
          new THREE.Vector3(-2.72, -2.02, 0.24),
        ]),
        colorA: 0xe81cff,
        colorB: 0xfb7185,
        speed: 0.18,
        radius: 0.0085,
        coinCount: 0,
        nodeId: 'burn',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.22, 0.85, 0.05),
          new THREE.Vector3(2.2, 1.45, 0.12),
          new THREE.Vector3(2.94, 1.56, -0.1),
        ]),
        colorA: 0x35d6e8,
        colorB: 0x35d6e8,
        speed: 0.25,
        radius: 0.013,
        coinCount: 2,
        nodeId: 'precision',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.24, 0.62, 0.12),
          new THREE.Vector3(2.28, 0.38, 0.36),
          new THREE.Vector3(3.1, 0.14, 0.36),
        ]),
        colorA: 0x35d6e8,
        colorB: 0xe81cff,
        speed: 0.19,
        radius: 0.011,
        coinCount: 1,
        nodeId: 'fairness',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.16, 0.36, 0.08),
          new THREE.Vector3(2.12, -0.48, 0.14),
          new THREE.Vector3(2.92, -1.16, -0.02),
        ]),
        colorA: 0x35d6e8,
        colorB: 0x34d399,
        speed: 0.18,
        radius: 0.011,
        coinCount: 1,
        nodeId: 'keeper',
      },
      {
        curve: new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.88, -0.12, 0.08),
          new THREE.Vector3(1.78, -1.42, 0.18),
          new THREE.Vector3(2.56, -2.28, 0.22),
        ]),
        colorA: 0x35d6e8,
        colorB: 0xe81cff,
        speed: 0.16,
        radius: 0.0085,
        coinCount: 0,
        nodeId: 'solvency',
      },
    ];

    const routeMaterials: Array<{ nodeId: TokenomicsNodeId; mat: THREE.ShaderMaterial }> = [];
    const travelingCoins: Array<{
      mesh: THREE.Group;
      curve: THREE.CatmullRomCurve3;
      phase: number;
      speed: number;
    }> = [];

    const particleSeeds: Array<{ curveIdx: number; phase: number; speed: number }> = [];
    const socketCouplingGeo = new THREE.CylinderGeometry(0.03, 0.036, 0.056, 12);
    const socketGlandGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.078, 10);
    const conduitCoreMat = new THREE.MeshStandardMaterial({
      color: 0x0b152b,
      metalness: 0.65,
      roughness: 0.28,
      transparent: true,
      opacity: 0.55,
    });
    disposables.push(socketCouplingGeo, socketGlandGeo, conduitCoreMat);

    routeSpecs.forEach((spec, rIdx) => {
      // Hairline dark optical sheath + thin luminous circuit pulse filament
      const coreTubeGeo = new THREE.TubeGeometry(spec.curve, 44, spec.radius * 0.55, 8, false);
      const coreTubeMesh = new THREE.Mesh(coreTubeGeo, conduitCoreMat);
      worldRoot.add(coreTubeMesh);
      disposables.push(coreTubeGeo);

      const tubeGeo = new THREE.TubeGeometry(spec.curve, 52, spec.radius, 8, false);
      const tubeMat = createEnergyShaderMaterial(spec.colorA, spec.colorB, spec.speed);
      const tubeMesh = new THREE.Mesh(tubeGeo, tubeMat);
      worldRoot.add(tubeMesh);
      disposables.push(tubeGeo, tubeMat);
      routeMaterials.push({ nodeId: spec.nodeId, mat: tubeMat });

      // Sleek machined optical fiber couplers at entry/exit sockets
      [0.01, 0.99].forEach((tEnd) => {
        const pt = spec.curve.getPointAt(tEnd);
        const tan = spec.curve.getTangentAt(tEnd);
        const collar = new THREE.Mesh(socketCouplingGeo, gunmetalTrimMat);
        collar.position.copy(pt);
        _lookTarget.copy(pt).add(tan);
        collar.lookAt(_lookTarget);
        collar.rotateX(Math.PI / 2);
        worldRoot.add(collar);

        const gland = new THREE.Mesh(socketGlandGeo, chromeSilverMat);
        gland.position.copy(pt);
        gland.lookAt(_lookTarget);
        gland.rotateX(Math.PI / 2);
        worldRoot.add(gland);
      });

      for (let c = 0; c < spec.coinCount; c++) {
        const coin = buildHBZCoinMesh(
          0.115,
          0.036,
          spec.nodeId === 'fairness' ? coinRimMagentaMat : coinRimCyanMat,
          coinFaceMat,
          spec.nodeId === 'fairness'
            ? coreFiberMagentaMat
            : spec.nodeId === 'keeper'
            ? emeraldEnergyMat
            : coreFiberCyanMat
        );
        worldRoot.add(coin);
        travelingCoins.push({
          mesh: coin,
          curve: spec.curve,
          phase: c / Math.max(1, spec.coinCount),
          speed: spec.speed,
        });
      }

      if (rIdx > 0) {
        const countForRoute = 12;
        for (let p = 0; p < countForRoute; p++) {
          particleSeeds.push({
            curveIdx: rIdx,
            phase: p / countForRoute,
            speed: spec.speed * (0.9 + (p % 4) * 0.05),
          });
        }
      }
    });

    const particlePositions = new Float32Array(particleSeeds.length * 3);
    const particleColors = new Float32Array(particleSeeds.length * 3);
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(particleColors, 3));
    const particleMat = new THREE.PointsMaterial({
      size: 0.064,
      map: cyanGlowTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      vertexColors: true,
    });
    const particleSystem = new THREE.Points(particleGeo, particleMat);
    particleSystem.frustumCulled = false;
    worldRoot.add(particleSystem);
    disposables.push(particleGeo, particleMat);

    // Pre-compile shaders cleanly on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let isResettingCamera = false;
    resetViewRef.current = () => {
      isResettingCamera = true;
      setFocusedNode('core');
      needRedraw = true;
      if (stateRef.current.reducedMotion) {
        camera.position.copy(defaultCamPos);
        controls.target.copy(defaultTarget);
        controls.update();
        isResettingCamera = false;
        renderFrame();
      }
    };

    const handleControlsStart = () => {
      isResettingCamera = false;
    };
    controls.addEventListener('start', handleControlsStart);

    triggerRedrawRef.current = () => {
      needRedraw = true;
      if (stateRef.current.reducedMotion) {
        renderFrame();
      }
    };

    // Raycasting for Click / Hover Inspection
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let lastPointerRayAt = 0;

    const getHitObject = (clientX: number, clientY: number) => {
      const rect = canvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_pointerNdc, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      return hits.length > 0 ? hits[0].object : null;
    };

    let pointerDownPos = { x: 0, y: 0 };
    const handlePointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moved > 8) return;
      const hit = getHitObject(e.clientX, e.clientY);
      if (!hit) return;
      if (typeof hit.userData.periodIndex === 'number') {
        onSelectPeriodRef.current(hit.userData.periodIndex);
        needRedraw = true;
      } else if (hit.userData.nodeId) {
        setFocusedNode(hit.userData.nodeId as TokenomicsNodeId);
        needRedraw = true;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastPointerRayAt < 45) return;
      lastPointerRayAt = now;
      const hit = getHitObject(e.clientX, e.clientY);
      canvasEl.style.cursor = hit ? 'pointer' : 'grab';
      if (hit && typeof hit.userData.periodIndex === 'number') {
        onSelectPeriodRef.current(hit.userData.periodIndex);
        needRedraw = true;
      }
    };

    canvasEl.addEventListener('pointerdown', handlePointerDown);
    canvasEl.addEventListener('pointerup', handlePointerUp);
    canvasEl.addEventListener('pointermove', handlePointerMove);

    const handleControlsChange = () => {
      needRedraw = true;
    };
    controls.addEventListener('change', handleControlsChange);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const handleContextRestored = () => {
      setContextLost(false);
      needRedraw = true;
    };
    canvasEl.addEventListener('webglcontextlost', handleContextLost);
    canvasEl.addEventListener('webglcontextrestored', handleContextRestored);

    const handleResize = () => {
      if (!mount) return;
      const w = Math.max(320, mount.clientWidth);
      const h = Math.max(320, mount.clientHeight);
      const aspect = w / h;
      camera.aspect = aspect;
      // Adapt camera distance so leftmost/rightmost 3D hardware never clips on narrow phones
      const fitHalfWidth = 5.05;
      const minDistForWidth =
        fitHalfWidth / (Math.tan(THREE.MathUtils.degToRad(18)) * Math.min(1.55, aspect));
      const responsiveZ = Math.max(11.4, minDistForWidth);
      defaultCamPos.z = responsiveZ;
      camera.position.z = responsiveZ;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, w < 640 ? 1.75 : 2)
      );
      needRedraw = true;
    };

    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(mount);
    handleResize();

    const updateProjectedLabels = (elapsed: number) => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (w < 1024) return;

      for (const node of nodesRef.current) {
        const el = labelRefs.current[node.id];
        const lineEl = svgLineRefs.current[node.id];
        if (!el) continue;
        _projVec.copy(node.worldPos);
        if (node.id === 'core' && !stateRef.current.reducedMotion) {
          _projVec.y += Math.sin(elapsed * 0.95) * 0.055;
        }
        _projVec.project(camera);
        const objPx = (_projVec.x * 0.5 + 0.5) * w;
        const objPy = (-_projVec.y * 0.5 + 0.5) * h;

        const px = objPx + node.offsetPx.x;
        const py = objPy + node.offsetPx.y;
        const clampedX = Math.max(24, Math.min(w - 24, px));
        const clampedY = Math.max(24, Math.min(h - 28, py));
        const translateAlign =
          node.align === 'left'
            ? 'translate3d(-100%, -50%, 0)'
            : node.align === 'right'
            ? 'translate3d(0%, -50%, 0)'
            : 'translate3d(-50%, -50%, 0)';
        el.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${clampedY.toFixed(1)}px, 0) ${translateAlign}`;

        if (lineEl) {
          lineEl.setAttribute('x1', objPx.toFixed(1));
          lineEl.setAttribute('y1', objPy.toFixed(1));
          lineEl.setAttribute('x2', (clampedX + (node.align === 'left' ? 4 : node.align === 'right' ? -4 : 0)).toFixed(1));
          lineEl.setAttribute('y2', clampedY.toFixed(1));
        }
      }
    };

    const clock = new THREE.Clock();
    let elapsedSim = 0;
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      try {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (gl && typeof gl.fenceSync === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const st = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
            if (st === gl.UNSIGNALED) {
              frameId = window.setTimeout(poll, 6);
            } else {
              if (sync) gl.deleteSync(sync);
              frameId = window.setTimeout(cb, 80);
            }
          };
          frameId = window.setTimeout(poll, 6);
          return;
        }
      } catch {
        // Fallback timeout
      }
      frameId = window.setTimeout(cb, 80);
    };

    const renderFrame = () => {
      if (disposed) return;

      const delta = Math.min(0.05, clock.getDelta());
      const {
        focusedNode: activeNode,
        selectedPeriod: activeTierPeriod,
        reserveFillRatio: fillRatio,
        isDark: darkTheme,
        reducedMotion: rm,
      } = stateRef.current;

      if (!document.hidden && !rm) {
        elapsedSim += delta;
      }

      // Calibrate theme-balanced studio highlights without changing scene geometry
      scene.environmentIntensity = darkTheme ? 1.02 : 0.94;
      keyLight.intensity = darkTheme ? 2.45 : 2.65;
      stageDiscMat.opacity = darkTheme ? 0.38 : 0.24;

      // 1. Central Core slow architectural rotation, gentle floating & controlled internal energy pulse
      coreGroup.position.y = 0.72 + (rm ? 0 : Math.sin(elapsedSim * 0.95) * 0.055);
      coreGroup.rotation.y = rm ? 0.08 : Math.sin(elapsedSim * 0.34) * 0.22;
      coreGroup.rotation.x = rm ? 0.0 : Math.cos(elapsedSim * 0.28) * 0.04;
      const pulseFactor = rm ? 1 : 1 + Math.sin(elapsedSim * 1.8) * 0.04;
      const haloBaseScale = darkTheme ? 3.8 : 3.1;
      coreGlowCyan.scale.set(haloBaseScale * pulseFactor, haloBaseScale * pulseFactor, 1);
      (coreGlowCyan.material as THREE.SpriteMaterial).opacity = darkTheme ? 0.24 : 0.14;
      (coreGlowMagenta.material as THREE.SpriteMaterial).opacity = darkTheme ? 0.2 : 0.12;
      coreFiberCyanMat.emissiveIntensity = rm ? 0.85 : 0.78 + Math.sin(elapsedSim * 2.1) * 0.18;
      coreFiberMagentaMat.emissiveIntensity = rm ? 0.72 : 0.65 + Math.cos(elapsedSim * 2.1) * 0.18;
      coreLogoMat.emissiveIntensity = rm ? 0.28 : 0.25 + Math.sin(elapsedSim * 1.8) * 0.04;

      // 2. Genesis Coin Cluster slow levitation
      genesisGroup.position.y = 1.55 + (rm ? 0 : Math.sin(elapsedSim * 0.85 + 0.6) * 0.05);
      genesisGroup.rotation.y = rm ? 0.2 : Math.sin(elapsedSim * 0.4) * 0.14;

      // 3. Reserve Vault fill state & inner quantum crystal rotation
      reserveGroup.position.y = -0.82 + (rm ? 0 : Math.cos(elapsedSim * 0.8) * 0.045);
      reserveGroup.rotation.y = rm ? 0.28 : elapsedSim * 0.24;
      vaultInnerCrystal.rotation.y = rm ? 0 : elapsedSim * -0.7;
      vaultInnerCrystal.scale.setScalar(rm ? 1 : 0.92 + fillRatio * 0.15 + Math.sin(elapsedSim * 2.8) * 0.04);

      // 4. Autonomous Validator, Keeper, Oracle, CommitVault, Burn & Solvency Nodes (Restrained Motion)
      precisionAgent.group.position.y = 1.6 + (rm ? 0 : Math.sin(elapsedSim * 0.95 + 1.2) * 0.055);
      precisionAgent.group.rotation.y = rm ? -0.25 : -0.25 + Math.sin(elapsedSim * 0.42) * 0.09;

      fairnessAgent.group.position.y = 0.12 + (rm ? 0 : Math.cos(elapsedSim * 0.9 + 0.4) * 0.055);
      fairnessAgent.group.rotation.y = rm ? -0.32 : -0.32 + Math.cos(elapsedSim * 0.4) * 0.09;

      keeperGroup.position.y = -1.25 + (rm ? 0 : Math.sin(elapsedSim * 1.05 + 2.0) * 0.045);
      keeperTurbineRotor.rotation.z = rm ? 0.3 : elapsedSim * 0.35;

      oracleGroup.position.y = 2.58 + (rm ? 0 : Math.sin(elapsedSim * 0.9 + 0.9) * 0.04);
      oracleGroup.rotation.y = rm ? -0.06 : -0.06 + Math.sin(elapsedSim * 0.34) * 0.07;
      oracleGroup.rotation.x = rm ? 0.04 : 0.04 + Math.cos(elapsedSim * 0.28) * 0.035;

      commitVaultGroup.position.y = 2.58 + (rm ? 0 : Math.cos(elapsedSim * 0.88 + 1.5) * 0.04);

      burnGroup.position.y = -2.35 + (rm ? 0 : Math.sin(elapsedSim * 1.0 + 0.5) * 0.04);
      burnRing.rotation.z = rm ? 0.15 : elapsedSim * 0.28;
      burnPlasma.scale.setScalar(rm ? 1 : 0.95 + Math.sin(elapsedSim * 3.1) * 0.08);

      solvencyGroup.position.y = -2.52 + (rm ? 0 : Math.cos(elapsedSim * 0.85 + 2.1) * 0.035);
      solvencyGroup.rotation.y = rm ? -0.2 : -0.2 + Math.sin(elapsedSim * 0.38) * 0.11;

      ambientStarMat.opacity = darkTheme ? 0.26 : 0.12;

      // 5. Holographic Quantum Physics & Math Formula Console (typewriter animation)
      const totalChars = getFormulaRows(activeTierPeriod).reduce(
        (acc, r) => acc + getFormulaGraphemes(r.formula).length,
        0
      );
      let targetTypedChars = totalChars;
      let targetCursorOn = false;

      if (!rm) {
        const typeSpeed = 24; // chars/sec
        const typingDur = totalChars / typeSpeed;
        const holdDur = 4.2;
        const pauseDur = 0.25;
        const cycleDur = typingDur + holdDur + pauseDur;
        const cycleT = elapsedSim % cycleDur;

        if (cycleT < typingDur) {
          targetTypedChars = Math.min(totalChars, Math.floor(cycleT * typeSpeed) + 1);
          targetCursorOn = true;
        } else if (cycleT < typingDur + holdDur) {
          targetTypedChars = totalChars;
          targetCursorOn = Math.floor((cycleT - typingDur) * 2.2) % 2 === 0;
        } else {
          targetTypedChars = 0;
          targetCursorOn = true;
        }
      }

      if (
        lastFormulaPeriod !== activeTierPeriod ||
        lastTypedChars !== targetTypedChars ||
        lastCursorOn !== targetCursorOn
      ) {
        lastFormulaPeriod = activeTierPeriod;
        lastTypedChars = targetTypedChars;
        lastCursorOn = targetCursorOn;
        drawFormulaConsoleCanvas(formulaCanvas, activeTierPeriod, targetTypedChars, targetCursorOn);
        formulaConsoleTex.needsUpdate = true;
      }
      formulaGroup.position.y = -0.14 + (rm ? 0 : Math.sin(elapsedSim * 0.85) * 0.018);
      const tierPulse = TOKENOMICS_DECAY_TIERS[activeTierPeriod] ?? TOKENOMICS_DECAY_TIERS[0];
      emitterSlitMat.emissiveIntensity = THREE.MathUtils.lerp(
        emitterSlitMat.emissiveIntensity,
        1.0 + (tierPulse.retentionPct / 100) * 0.55,
        0.14
      );

      // 6. Energy Conduits, Active Halo Emphasis, Traveling Minted HBZ Coins & Cyan-Magenta Photon Trails
      routeMaterials.forEach(({ nodeId, mat }) => {
        mat.uniforms.uTime.value = elapsedSim;
        const targetHi = activeNode === 'core' || activeNode === nodeId ? 1.18 : 0.58;
        mat.uniforms.uHighlight.value = THREE.MathUtils.lerp(mat.uniforms.uHighlight.value, targetHi, 0.12);
      });

      (Object.keys(nodeHalos) as TokenomicsNodeId[]).forEach((id) => {
        const sprite = nodeHalos[id];
        if (!sprite) return;
        const baseOp = id === 'oracle' ? 0.28 : id === 'reserve' ? 0.24 : 0.2;
        const targetOp = activeNode === id ? Math.min(0.45, baseOp + 0.16) : baseOp;
        const mat = sprite.material as THREE.SpriteMaterial;
        mat.opacity = THREE.MathUtils.damp(mat.opacity, targetOp, 6, delta);
      });

      if (isResettingCamera && !rm) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, defaultCamPos.x, 7, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, defaultCamPos.y, 7, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, defaultCamPos.z, 7, delta);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, defaultTarget.x, 7, delta);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, defaultTarget.y, 7, delta);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, defaultTarget.z, 7, delta);
        if (
          camera.position.distanceToSquared(defaultCamPos) < 0.0004 &&
          controls.target.distanceToSquared(defaultTarget) < 0.0004
        ) {
          camera.position.copy(defaultCamPos);
          controls.target.copy(defaultTarget);
          isResettingCamera = false;
        }
      }

      travelingCoins.forEach((item) => {
        const t = rm ? 0.48 + item.phase * 0.18 : (elapsedSim * item.speed + item.phase) % 1;
        item.curve.getPointAt(t, _curveVec);
        item.curve.getTangentAt(t, _tangentVec);
        item.mesh.position.copy(_curveVec);
        _lookTarget.copy(_curveVec).add(_tangentVec);
        item.mesh.lookAt(_lookTarget);
        item.mesh.rotateY(Math.PI / 2);
      });

      const posAttr = particleGeo.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = particleGeo.getAttribute('color') as THREE.BufferAttribute;
      particleSeeds.forEach((seed, idx) => {
        const route = routeSpecs[seed.curveIdx];
        if (!route) return;
        const t = rm ? seed.phase : (elapsedSim * seed.speed + seed.phase) % 1;
        route.curve.getPointAt(t, _curveVec);
        posAttr.setXYZ(idx, _curveVec.x, _curveVec.y, _curveVec.z);

        // Smooth cyan (#35D6E8) to magenta (#E81CFF) photon shimmer along path
        const blend = t * 0.7 + 0.15;
        colAttr.setXYZ(
          idx,
          THREE.MathUtils.lerp(0.21, 0.91, blend),
          THREE.MathUtils.lerp(0.84, 0.11, blend),
          THREE.MathUtils.lerp(0.91, 1.0, blend)
        );
      });
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;

      controls.update();
      if (!rm || needRedraw) {
        renderer.render(scene, camera);
        updateProjectedLabels(elapsedSim);
        needRedraw = false;
      }

      if (rm) {
        return;
      }
      if (isSoftwareGl) {
        afterDraw(renderFrame);
      } else {
        frameId = requestAnimationFrame(renderFrame);
      }
    };

    const handleVisibility = () => {
      clock.getDelta();
      needRedraw = true;
      if (!document.hidden && stateRef.current.reducedMotion) {
        renderFrame();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const onDemandTick = () => {
      if (stateRef.current.reducedMotion) {
        renderFrame();
      }
    };
    controls.addEventListener('change', onDemandTick);

    renderFrame();

    return () => {
      disposed = true;
      resetViewRef.current = null;
      triggerRedrawRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibility);
      controls.removeEventListener('start', handleControlsStart);
      controls.removeEventListener('change', handleControlsChange);
      controls.removeEventListener('change', onDemandTick);
      canvasEl.removeEventListener('pointerdown', handlePointerDown);
      canvasEl.removeEventListener('pointerup', handlePointerUp);
      canvasEl.removeEventListener('pointermove', handlePointerMove);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (mount) {
        mount.innerHTML = '';
      }
    };
  }, [reducedMotion]);

  useEffect(() => {
    if (reducedMotion) {
      triggerRedrawRef.current?.();
    }
  }, [isDark, reducedMotion, selectedPeriod, focusedNode]);

  // Graceful fallback when WebGL is unavailable or lost
  if (!webglReady || contextLost) {
    return (
      <div className="relative w-full py-6 space-y-8" aria-label="HBZ Tokenomics Ecosystem Interactive Fallback">
        <div className="flex flex-col items-center text-center gap-3">
          <HBZCorePedestal reducedMotion={reducedMotion} />
          <div className="space-y-0.5">
            <div className="font-heading font-bold text-base text-[#0B1324] dark:text-[#F1F5FF]">
              HBZ Core Contract
            </div>
            <div className="text-xs font-mono-num text-[#0369A1] dark:text-[#35D6E8]">
              settleQuantumEpoch() · 100,000,000 HBZ Hard Cap
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 items-center">
          <div className="flex items-center gap-3.5">
            <HBZTokenCoinStack count={4} accent="magenta" />
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono-num font-bold text-[#A21CAF] dark:text-[#E81CFF]">INITIAL_RELEASE · 4.0%</div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">4,000,000 HBZ</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <MiningReserveVault3D fillRatio={reserveFillRatio} />
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono-num font-bold text-[#0369A1] dark:text-[#35D6E8]">MINING_RESERVE · 96.0%</div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                {protocolSource === 'UNAVAILABLE' ? '96,000,000 HBZ' : `${formattedReserveRemaining} HBZ`}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <MinerAgentNodeHardware accent="cyan" />
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono-num font-bold text-[#0369A1] dark:text-[#35D6E8]">97% MAIN POOL</div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">Precision Miners</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <MinerAgentNodeHardware accent="magenta" />
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono-num font-bold text-[#A21CAF] dark:text-[#E81CFF]">1% FAIRNESS POOL</div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">Revealed Miners</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <MinerAgentNodeHardware accent="emerald" />
            <div className="space-y-0.5">
              <div className="text-[11px] font-mono-num font-bold text-[#047857] dark:text-[#34D399]">2% KEEPER BOUNTY</div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">Keeper Node</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <EmissionDecayHologram
            tiers={TOKENOMICS_DECAY_TIERS}
            selectedTier={selectedPeriod}
            livePeriod={clampedLivePeriod}
            isLiveActive={protocolSource !== 'UNAVAILABLE'}
            onSelectTier={onSelectPeriod}
          />
          <div className="text-xs font-mono-num text-[#0B1324] dark:text-[#F1F5FF]">
            Period #{activeTier.period} · {activeTier.budget} HBZ ({activeTier.retentionPct.toFixed(1)}%)
          </div>
        </div>
      </div>
    );
  }

  return (
    <section
      className="relative w-full select-none"
      aria-label="Interactive 3D HBZ Tokenomics Ecosystem"
    >
      {/* Seamless Atmospheric Volumetric Depth Field (Zero Rectangular Border) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isDark
            ? 'radial-gradient(ellipse 72% 66% at 50% 45%, rgba(53, 214, 232, 0.14) 0%, rgba(232, 28, 255, 0.08) 42%, transparent 76%)'
            : 'radial-gradient(ellipse 70% 64% at 50% 45%, rgba(2, 132, 199, 0.10) 0%, rgba(192, 38, 211, 0.06) 44%, transparent 76%)',
        }}
      />

      {/* Full-Width Cinematic Deep Navy (#050B18) 3D Viewport Card + Projected Floating Labels */}
      <div className="relative w-full h-[360px] sm:h-[440px] lg:h-[640px] rounded-2xl border border-slate-300/40 dark:border-white/10 bg-[#050B18] shadow-2xl overflow-hidden">
        {/* Isolated Three.js Mount Target */}
        <div
          ref={canvasMountRef}
          className="absolute inset-0 w-full h-full"
        />

        {/* DESKTOP: Unboxed Minimalist Typography with Spider-Leg Pointer Lines */}
        <div className="hidden lg:block pointer-events-none absolute inset-0 overflow-hidden z-10">
          <svg className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
            <defs>
              <linearGradient id="spider-leg-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#35D6E8" stopOpacity="0.75" />
                <stop offset="100%" stopColor="#E81CFF" stopOpacity="0.75" />
              </linearGradient>
            </defs>
            {nodes.map((node) => (
              <line
                key={`line-${node.id}`}
                ref={(el) => {
                  svgLineRefs.current[node.id] = el;
                }}
                x1="0"
                y1="0"
                x2="0"
                y2="0"
                stroke="url(#spider-leg-grad)"
                strokeWidth="1.2"
                strokeDasharray="2 2"
              />
            ))}
          </svg>

          {nodes.map((node) => {
            const isActive = focusedNode === node.id;
            return (
              <button
                key={node.id}
                ref={(el) => {
                  labelRefs.current[node.id] = el;
                }}
                type="button"
                onClick={() => setFocusedNode(node.id)}
                onMouseEnter={() => setFocusedNode(node.id)}
                className={`pointer-events-auto absolute top-0 left-0 max-w-[220px] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] px-1 py-0.5 bg-transparent ${
                  node.align === 'left'
                    ? 'text-right'
                    : node.align === 'right'
                    ? 'text-left'
                    : 'text-center'
                } ${isActive ? 'opacity-100 scale-105' : 'opacity-82 hover:opacity-100'}`}
                style={{ willChange: 'transform' }}
              >
                <div
                  className={`font-mono-num text-[10px] font-bold tracking-wide ${node.accentDark || node.accentLight}`}
                >
                  {node.kicker}
                </div>
                <div className="font-heading font-bold text-xs sm:text-sm text-white leading-tight mt-0.5 drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                  {node.title}
                </div>
                <div className="font-mono-num text-[11px] font-semibold text-slate-300 mt-0.5 inline-flex items-center gap-1">
                  {node.id !== 'core' && (
                    <HBZTokenCoin
                      size="xs"
                      accent={
                        node.id === 'genesis' || node.id === 'fairness' || node.id === 'commitVault'
                          ? 'magenta'
                          : node.id === 'keeper' || node.id === 'solvency'
                          ? 'emerald'
                          : node.id === 'burn'
                          ? 'amber'
                          : 'cyan'
                      }
                      depth={false}
                      className="w-3.5 h-3.5 shrink-0"
                    />
                  )}
                  <span>{node.metric}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* MOBILE & TABLET (<lg): Clean Unboxed Vertical Readout Directly Beneath 3D Scene (Zero Overlap) */}
      <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-subtle gap-x-6 sm:gap-y-2.5 pt-3 pb-4 px-1">
        {nodes.map((node) => {
          const isActive = focusedNode === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setFocusedNode(node.id)}
              className={`min-h-[44px] text-left py-2.5 px-2.5 rounded-lg sm:border-t sm:border-subtle transition-all duration-200 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] ${
                isActive
                  ? 'opacity-100 bg-[#35D6E8]/[0.07] dark:bg-[#35D6E8]/[0.08] border border-[#35D6E8]/40'
                  : 'opacity-85 hover:opacity-100 hover:bg-slate-100/70 dark:hover:bg-[#0B1426]/65'
              }`}
            >
              <div className={`font-mono-num text-[11px] font-bold ${node.accentLight} ${node.accentDark}`}>
                {node.kicker}
              </div>
              <div className="font-heading font-bold text-sm text-[#0B1324] dark:text-[#F1F5FF]">
                {node.title} · <span className="font-mono-num">{node.metric}</span>
              </div>
              <p className="text-xs text-[#475569] dark:text-[#8FA3C2] leading-snug mt-0.5">
                {node.detail}
              </p>
            </button>
          );
        })}
      </div>

      {/* Minimal Floating Inspection & Orbital Decay Strip (Zero Box Clutter) */}
      <div className="relative z-10 pt-3 pb-2 border-t border-subtle flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono-num">
            <span className={`font-bold ${activeDescriptor.accentLight} ${activeDescriptor.accentDark}`}>
              {activeDescriptor.title}
            </span>
            <span aria-hidden="true" className="text-slate-400 dark:text-white/25">·</span>
            <span className="text-[#0B1324] dark:text-[#F1F5FF] font-semibold">
              {activeDescriptor.metric}
            </span>
            <span aria-hidden="true" className="text-slate-400 dark:text-white/25">·</span>
            <span className="text-[#475569] dark:text-[#8FA3C2]">
              Cycle #{protocolSource === 'UNAVAILABLE' ? '0' : activeCycleIndex} · Period #{activeTier.period} ({activeTier.budget} HBZ, {activeTier.retentionPct.toFixed(1)}%)
            </span>
          </div>
          <p className="text-xs text-[#334155] dark:text-[#B8C7DE] leading-relaxed">
            {activeDescriptor.detail}{' '}
            <span className="text-[#475569] dark:text-[#8FA3C2]">
              (Drag scene to orbit · Click any 3D object or select P0–P9 below to inspect · Animated flows illustrate settlement minting inside <code className="font-mono">settleQuantumEpoch()</code>.)
            </span>
          </p>
        </div>

        <div className="flex flex-col lg:flex-row items-stretch sm:items-start lg:items-center gap-3.5 shrink-0 w-full lg:w-auto">
          <div className="flex flex-col gap-1.5 w-full lg:w-[480px]" role="group" aria-label="Quantum Decay Matrix HUD">
            <div className="flex items-center justify-between text-[10px] font-mono-num text-[#475569] dark:text-[#8FA3C2] px-0.5">
              <span>Holographic Decay Matrix (P0 – P9)</span>
              <span className="text-[#0369A1] dark:text-[#35D6E8] font-semibold">Active: P{activeTier.period} ({activeTier.days} · {activeTier.retentionPct.toFixed(1)}%)</span>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1 p-1 rounded-xl bg-[#050B18] border border-[#1B2945] shadow-inner">
              {TOKENOMICS_DECAY_TIERS.map((tier) => {
                const isSel = selectedPeriod === tier.period;
                const isLive = protocolSource !== 'UNAVAILABLE' && clampedLivePeriod === tier.period;
                return (
                  <button
                    key={tier.period}
                    type="button"
                    onClick={() => onSelectPeriod(tier.period)}
                    title={`Period #${tier.period} (${tier.days}): ${tier.budget} HBZ (${tier.retentionPct.toFixed(1)}%)`}
                    className={`relative flex flex-col items-center justify-center min-h-[42px] sm:min-h-[38px] py-1 rounded-lg text-[10px] font-mono-num transition-all duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] group ${
                      isSel
                        ? 'bg-gradient-to-b from-[#35D6E8] to-[#0369A1] text-black dark:text-[#050B18] font-bold shadow-[0_0_12px_rgba(53,214,232,0.45)] z-10'
                        : isLive
                        ? 'bg-[#34D399]/20 text-[#34D399] font-bold border border-[#34D399]/40'
                        : 'bg-white/[0.03] text-[#8FA3C2] hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="font-bold">P{tier.period}</span>
                    <span className="text-[8px] opacity-80">{tier.retentionPct.toFixed(0)}%</span>
                  </button>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            onClick={handleResetView}
            className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 rounded-xl text-[11px] font-medium text-[#334155] dark:text-[#B8C7DE] hover:text-[#0B1324] dark:hover:text-white bg-slate-100/90 dark:bg-[#0B1426]/85 hover:bg-slate-200/90 dark:hover:bg-[#101B33] border border-slate-300/80 dark:border-[#1B2945] transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#35D6E8] whitespace-nowrap shrink-0"
          >
            Reset View
          </button>
        </div>
      </div>
    </section>
  );
}
