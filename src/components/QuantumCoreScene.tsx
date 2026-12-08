import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { QuantumWaveBackground } from './QuantumWaveBackground';

export interface QuantumProtocolVisualState {
  epochPhase: string;
  minerCount: number;
  isLiveOnChain: boolean;
  oracleAvailable?: boolean;
  isDemoMode?: boolean;
}

export type QuantumInspectionFocus = 'core' | 'oracle' | 'sanctuary' | null;

interface QuantumCoreSceneProps {
  /** Normalized scroll progress [0..1] synchronized directly with page scroll */
  scrollProgressRef: React.MutableRefObject<number>;
  /** Real protocol state ref for zero-rerender reactive energy tuning */
  protocolStateRef?: React.MutableRefObject<QuantumProtocolVisualState>;
  /** Optional interactive spatial inspection target */
  inspectionFocus?: QuantumInspectionFocus;
  /** Callback when user clicks/taps an inspectable 3D structure */
  onInspectionSelect?: (focus: QuantumInspectionFocus) => void;
  className?: string;
}

function createRoundedOctagonPoints(radius: number, cornerRatio = 0.28, segmentsPerCorner = 4): THREE.Vector3[] {
  const vertices: Array<{ x: number; y: number }> = [];
  for (let k = 0; k < 8; k++) {
    const angle = (k * Math.PI) / 4 + Math.PI / 8;
    vertices.push({
      x: radius * Math.cos(angle),
      y: radius * Math.sin(angle),
    });
  }

  const lerp = (a: { x: number; y: number }, b: { x: number; y: number }, t: number) => ({
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
  });

  const pts: THREE.Vector3[] = [];
  for (let k = 0; k < 8; k++) {
    const prev = vertices[(k + 7) % 8];
    const curr = vertices[k];
    const next = vertices[(k + 1) % 8];

    const start = lerp(curr, prev, cornerRatio);
    const end = lerp(curr, next, cornerRatio);

    pts.push(new THREE.Vector3(start.x, start.y, 0));
    for (let s = 1; s < segmentsPerCorner; s++) {
      const t = s / segmentsPerCorner;
      const inv = 1 - t;
      const qx = inv * inv * start.x + 2 * inv * t * curr.x + t * t * end.x;
      const qy = inv * inv * start.y + 2 * inv * t * curr.y + t * t * end.y;
      pts.push(new THREE.Vector3(qx, qy, 0));
    }
    pts.push(new THREE.Vector3(end.x, end.y, 0));
  }
  return pts;
}

function createAtmosphericMoteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    grad.addColorStop(0.24, 'rgba(195, 232, 255, 0.65)');
    grad.addColorStop(0.58, 'rgba(100, 139, 255, 0.14)');
    grad.addColorStop(1, 'rgba(6, 10, 20, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// Pre-allocated math helpers (zero GC inside render tick)
const _camTargetPos = new THREE.Vector3();
const _lookTarget = new THREE.Vector3();
const _smoothedLookTarget = new THREE.Vector3(0, 0.1, -8.5);
const _mouseOffset = new THREE.Vector2();
const _rayMouse = new THREE.Vector2();
const _dummyObj = new THREE.Object3D();

interface MonumentSpec {
  angle: number;
  radius: number;
  z: number;
  heightScale: number;
  phaseOffset: number;
}

export function QuantumCoreScene({
  scrollProgressRef,
  protocolStateRef,
  inspectionFocus = null,
  onInspectionSelect,
  className = '',
}: QuantumCoreSceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const inspectionFocusRef = useRef<QuantumInspectionFocus>(inspectionFocus);
  const onInspectionSelectRef = useRef(onInspectionSelect);

  useEffect(() => {
    inspectionFocusRef.current = inspectionFocus;
  }, [inspectionFocus]);

  useEffect(() => {
    onInspectionSelectRef.current = onInspectionSelect;
  }, [onInspectionSelect]);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || prefersReducedMotion) return;

    // Probe WebGL availability & software renderer (SwiftShader / llvmpipe / WARP)
    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = (probe.getContext('webgl2') || probe.getContext('webgl')) as WebGL2RenderingContext | null;
      if (!gl) {
        setWebglUnavailable(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    const isMobileViewport = width < 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isMobileViewport,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    const maxDpr = isSoftwareGl ? 1 : isMobileViewport ? 1.5 : 2;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x050914, 1);

    const canvasEl = renderer.domElement;
    canvasEl.style.width = '100%';
    canvasEl.style.height = '100%';
    canvasEl.style.display = 'block';
    container.appendChild(canvasEl);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050914);
    scene.fog = new THREE.FogExp2(0x050a18, 0.036);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 140);
    camera.position.set(0, 0.14, 11.4);

    // Procedural Studio Environment Map for realistic metallic & glass reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // Natural Cosmic Atmospheric Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x74a7ff, 0x050814, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xaad9ff, 1.55);
    keyLight.position.set(7, 8, 9);
    scene.add(keyLight);

    const magentaRimLight = new THREE.PointLight(0xe6007a, 2.4, 30, 1.5);
    magentaRimLight.position.set(-5.2, 2.4, 3.2);
    scene.add(magentaRimLight);

    const blueFillLight = new THREE.PointLight(0x648bff, 2.9, 32, 1.45);
    blueFillLight.position.set(5.0, -2.2, -4.5);
    scene.add(blueFillLight);

    const sanctuaryLight = new THREE.PointLight(0x35d6e8, 2.2, 34, 1.4);
    sanctuaryLight.position.set(0, 2.6, -10.0);
    scene.add(sanctuaryLight);

    const disposables: Array<{ dispose: () => void }> = [envTex];

    // =========================================================================
    // 1. DEEP COSMIC ATMOSPHERE SKY DOME (Natural Nebula Light Field)
    // =========================================================================
    const skyGeo = new THREE.SphereGeometry(72, 36, 24);
    const skyMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uOracleHealth: { value: 1.0 },
        uSettleCalm: { value: 0.0 },
      },
      vertexShader: `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uProgress;
        uniform float uOracleHealth;
        uniform float uSettleCalm;
        varying vec3 vDir;

        void main() {
          float y = vDir.y;
          // Deep cosmic navy zenith -> serene electric blue atmospheric horizon
          vec3 zenith = vec3(0.018, 0.032, 0.075);
          vec3 horizon = vec3(0.045, 0.095, 0.21);
          vec3 nadir = vec3(0.014, 0.022, 0.052);

          float horizonBand = exp(-abs(y) * 3.8);
          vec3 baseCol = y >= 0.0 ? mix(horizon, zenith, smoothstep(0.0, 0.68, y)) : mix(horizon, nadir, smoothstep(0.0, 0.55, -y));

          // Soft organic cosmic cloud wisps (restrained, non-noisy)
          float cloudA = sin(vDir.x * 3.2 + vDir.z * 2.1 + uTime * 0.025) * cos(vDir.y * 4.0 - uTime * 0.018);
          float cloudB = sin(vDir.z * 4.5 - vDir.x * 2.8 - uTime * 0.02);
          float nebula = clamp(0.5 + 0.5 * (cloudA * 0.65 + cloudB * 0.35), 0.0, 1.0);

          vec3 electricBlue = vec3(0.21, 0.44, 0.85);
          vec3 softCyan = vec3(0.16, 0.72, 0.84);
          vec3 restrainedMagenta = vec3(0.72, 0.08, 0.42);
          vec3 settleGold = vec3(0.46, 0.54, 0.72);

          vec3 col = baseCol;
          float healthScale = mix(0.42, 1.0, uOracleHealth);
          col += electricBlue * horizonBand * (0.22 + 0.16 * nebula) * healthScale;
          col += mix(softCyan, settleGold, uSettleCalm * 0.38) * pow(nebula, 2.2) * horizonBand * (0.14 + uProgress * 0.08) * healthScale;
          col += restrainedMagenta * pow(max(0.0, -vDir.x * 0.6 + nebula * 0.5), 3.0) * horizonBand * 0.11 * uOracleHealth;

          gl_FragColor = vec4(col, 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
    });
    disposables.push(skyGeo, skyMat);
    const skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // =========================================================================
    // 2. DISTANT PLANETARY HORIZON & RAYLEIGH ATMOSPHERIC LIMB
    // =========================================================================
    const planetGroup = new THREE.Group();
    planetGroup.position.set(11.5, -7.8, -38.0);
    scene.add(planetGroup);

    const planetGeo = new THREE.SphereGeometry(12.2, 48, 36);
    const planetMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;
        void main() {
          vLocalPos = position;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mv.xyz);
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vNormal;
        varying vec3 vViewDir;
        varying vec3 vLocalPos;

        void main() {
          vec3 n = normalize(vNormal);
          vec3 lightDir = normalize(vec3(-0.65, 0.52, 0.55));
          float diff = smoothstep(-0.15, 0.85, dot(n, lightDir));
          float fresnel = pow(1.0 - max(0.0, dot(n, vViewDir)), 3.2);

          // Subtle planetary strata & ocean-basalt contours
          float band = 0.5 + 0.5 * sin(vLocalPos.y * 0.55 + sin(vLocalPos.x * 0.25 + uTime * 0.015) * 1.8);
          vec3 darkSurface = vec3(0.02, 0.035, 0.075);
          vec3 litSurface = vec3(0.06, 0.13, 0.28);
          vec3 limbGlow = vec3(0.24, 0.72, 0.92);

          vec3 col = mix(darkSurface, litSurface, diff * (0.65 + 0.35 * band));
          col += limbGlow * fresnel * (0.35 + diff * 0.65);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    disposables.push(planetGeo, planetMat);
    const planetMesh = new THREE.Mesh(planetGeo, planetMat);
    planetGroup.add(planetMesh);

    // Subtle Atmospheric Corona around Planet Limb
    const planetHaloGeo = new THREE.SphereGeometry(12.85, 40, 28);
    const planetHaloMat = new THREE.ShaderMaterial({
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewDir = normalize(-mv.xyz);
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vViewDir;
        void main() {
          float rim = pow(clamp(dot(normalize(vNormal), vViewDir) * -1.0, 0.0, 1.0), 2.4);
          float edge = pow(1.0 - abs(dot(normalize(vNormal), vViewDir)), 3.0);
          vec3 col = mix(vec3(0.39, 0.55, 1.0), vec3(0.21, 0.84, 0.91), edge);
          gl_FragColor = vec4(col, edge * 0.32 * (0.4 + rim));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.BackSide,
    });
    disposables.push(planetHaloGeo, planetHaloMat);
    const planetHalo = new THREE.Mesh(planetHaloGeo, planetHaloMat);
    planetGroup.add(planetHalo);

    // Distant Planet Multi-Band Saturnian Ring System
    const planetRingGeo = new THREE.RingGeometry(14.4, 22.4, 96, 2);
    const planetRingMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vLocalXY;
        void main() {
          vLocalXY = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vLocalXY;

        void main() {
          float r = length(vLocalXY);
          float angle = atan(vLocalXY.y, vLocalXY.x);
          float normR = clamp((r - 14.4) / 8.0, 0.0, 1.0);

          // Concentric planetary ring strata + Cassini division gap
          float strata = 0.5 + 0.5 * sin(normR * 38.0);
          float fineBands = 0.5 + 0.5 * cos(normR * 86.0 + 0.8);
          float cassiniGap = 1.0 - exp(-pow((normR - 0.58) / 0.045, 2.0)) * 0.9;
          float outerMask = smoothstep(0.0, 0.08, normR) * (1.0 - smoothstep(0.84, 1.0, normR));
          float shimmer = 0.86 + 0.14 * sin(angle * 2.0 - uTime * 0.18 + normR * 4.0);

          vec3 colA = vec3(0.22, 0.54, 0.92);
          vec3 colB = vec3(0.21, 0.86, 0.93);
          vec3 colC = vec3(0.68, 0.18, 0.56);
          vec3 col = mix(colA, colB, strata * 0.72 + fineBands * 0.28);
          col = mix(col, colC, smoothstep(0.62, 0.95, normR) * 0.28);

          float alpha = outerMask * cassiniGap * (0.14 + strata * 0.16 + fineBands * 0.08) * shimmer;
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    disposables.push(planetRingGeo, planetRingMat);
    const planetRingMesh = new THREE.Mesh(planetRingGeo, planetRingMat);
    planetRingMesh.rotation.set(Math.PI * 0.42, -0.32, 0.22);
    planetGroup.add(planetRingMesh);

    // Master Quantum Core Group
    const coreGroup = new THREE.Group();
    scene.add(coreGroup);

    // =========================================================================
    // 3. HBZ TWISTED OCTAGONAL APERTURE BLADES (14 Precision Chamfered Rings)
    // =========================================================================
    const apertureGroup = new THREE.Group();
    apertureGroup.position.set(0, 0, -0.35);
    coreGroup.add(apertureGroup);

    const apertureRings: Array<{ mesh: THREE.Mesh; baseRotZ: number; baseZ: number }> = [];
    const ringCount = 14;
    for (let i = 0; i < ringCount; i++) {
      const t = i / (ringCount - 1);
      const radius = 3.38 * Math.pow(0.922, i);
      const pts = createRoundedOctagonPoints(radius, 0.3, 4);
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const tubeRadius = 0.022 - t * 0.011;
      const tubeGeo = new THREE.TubeGeometry(curve, 96, tubeRadius, 10, true);
      disposables.push(tubeGeo);

      const paletteMod = i % 3;
      const emissiveHex = paletteMod === 0 ? 0x32dded : paletteMod === 1 ? 0x5c84f5 : 0xd61982;
      const baseColor = paletteMod === 0 ? 0x0b2234 : paletteMod === 1 ? 0x111c3a : 0x22102a;

      const mat = new THREE.MeshStandardMaterial({
        color: baseColor,
        emissive: emissiveHex,
        emissiveIntensity: 0.34 + t * 0.42,
        metalness: 0.94,
        roughness: 0.16,
      });
      disposables.push(mat);

      const mesh = new THREE.Mesh(tubeGeo, mat);
      const zPos = 0.85 - t * 5.25;
      const rotZ = i * (Math.PI / 22);
      mesh.position.z = zPos;
      mesh.rotation.z = rotZ;
      apertureGroup.add(mesh);
      apertureRings.push({ mesh, baseRotZ: rotZ, baseZ: zPos });
    }

    // =========================================================================
    // 4. ORGANIC VOLUMETRIC ENERGY & GRAVITATIONAL LIGHT DISTORTION
    // =========================================================================
    const singularityGroup = new THREE.Group();
    singularityGroup.position.set(0, 0, -0.35);
    coreGroup.add(singularityGroup);

    const singularityShellGeo = new THREE.SphereGeometry(1.52, 36, 36);
    const singularityShellMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPassage: { value: 0 },
        uPhaseShift: { value: 0 },
        uOracleHealth: { value: 1.0 },
        uSettleCalm: { value: 0.0 },
        uColorCyan: { value: new THREE.Color(0x35d6e8) },
        uColorMagenta: { value: new THREE.Color(0xe6007a) },
        uColorBlue: { value: new THREE.Color(0x648bff) },
        uColorStable: { value: new THREE.Color(0x28c997) },
      },
      vertexShader: `
        uniform float uTime;
        uniform float uPassage;
        uniform float uOracleHealth;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;

        void main() {
          vLocalPos = position;
          float amp = (0.015 + uPassage * 0.042) * mix(0.35, 1.0, uOracleHealth);
          float harmonic = sin(position.x * 3.2 + uTime * 1.05) * cos(position.y * 3.2 - uTime * 0.85) * amp;
          vec3 displaced = position + normal * harmonic;
          vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
          vViewPos = -mvPos.xyz;
          vNormal = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uPassage;
        uniform float uPhaseShift;
        uniform float uOracleHealth;
        uniform float uSettleCalm;
        uniform vec3 uColorCyan;
        uniform vec3 uColorMagenta;
        uniform vec3 uColorBlue;
        uniform vec3 uColorStable;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        varying vec3 vLocalPos;

        void main() {
          vec3 viewDir = normalize(vViewPos);
          float ndotv = clamp(abs(dot(viewDir, normalize(vNormal))), 0.0, 1.0);
          float fresnel = pow(1.0 - ndotv, 2.6);

          float flow = 0.5 + 0.5 * sin(vLocalPos.y * 5.0 - uTime * 1.35 + vLocalPos.x * 2.8);
          float revealWave = 0.5 + 0.5 * cos(vLocalPos.x * 4.5 + vLocalPos.z * 4.5 + uTime * 1.6);
          vec3 col = mix(uColorBlue, uColorCyan, flow);
          col = mix(col, uColorMagenta, clamp(0.14 + uPhaseShift * 0.34 * revealWave + (1.0 - flow) * 0.14, 0.0, 0.62));
          col = mix(col, uColorStable, uSettleCalm * 0.35);
          col = mix(vec3(0.35, 0.44, 0.62), col, uOracleHealth);

          // Controlled translucent aura keeping the center HBZ emblem crystal clear
          float alpha = fresnel * (0.24 + uPassage * 0.36) * mix(0.45, 1.0, uOracleHealth);
          gl_FragColor = vec4(col * (1.0 + uPassage * 0.42), alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
    });
    disposables.push(singularityShellGeo, singularityShellMat);

    const singularityShell = new THREE.Mesh(singularityShellGeo, singularityShellMat);
    singularityGroup.add(singularityShell);

    // Gravitational Light Refraction Halo
    const accretionGeo = new THREE.RingGeometry(1.58, 3.45, 84, 2);
    const accretionMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPassage: { value: 0 },
        uOracleHealth: { value: 1.0 },
        uPhaseShift: { value: 0.0 },
        uSettleCalm: { value: 0.0 },
        uColorCyan: { value: new THREE.Color(0x35d6e8) },
        uColorBlue: { value: new THREE.Color(0x648bff) },
        uColorMagenta: { value: new THREE.Color(0xe6007a) },
      },
      vertexShader: `
        varying vec2 vPos;
        void main() {
          vPos = position.xy;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uPassage;
        uniform float uOracleHealth;
        uniform float uPhaseShift;
        uniform float uSettleCalm;
        uniform vec3 uColorCyan;
        uniform vec3 uColorBlue;
        uniform vec3 uColorMagenta;
        varying vec2 vPos;

        void main() {
          float r = length(vPos);
          float angle = atan(vPos.y, vPos.x);
          float ripple = 0.5 + 0.5 * sin(r * 8.5 - uTime * (1.55 - uSettleCalm * 0.45) + angle * (2.0 + uPhaseShift));
          float caustic = 0.5 + 0.5 * cos(angle * 3.0 + r * 3.8 - uTime * 1.05);

          float radialMask = smoothstep(1.58, 1.95, r) * (1.0 - smoothstep(2.55, 3.45, r));
          vec3 col = mix(uColorBlue, uColorCyan, ripple * 0.7 + caustic * 0.3);
          col = mix(col, uColorMagenta, (0.14 + uPhaseShift * 0.24) * (1.0 - ripple));
          col = mix(vec3(0.32, 0.4, 0.58), col, uOracleHealth);

          float alpha = radialMask * (0.09 + ripple * 0.13 + uPassage * 0.18) * mix(0.32, 1.0, uOracleHealth);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    disposables.push(accretionGeo, accretionMat);

    const accretionMesh = new THREE.Mesh(accretionGeo, accretionMat);
    accretionMesh.rotation.set(Math.PI * 0.37, -0.2, 0);
    singularityGroup.add(accretionMesh);

    // Layered Saturnian Planetary Ring Discs around the Reactor Core
    const createPlanetaryRingShader = (
      innerR: number,
      outerR: number,
      tintShift: number,
      baseAlpha: number
    ) =>
      new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uPassage: { value: 0 },
          uOracleHealth: { value: 1.0 },
          uInnerR: { value: innerR },
          uSpanR: { value: outerR - innerR },
          uTintShift: { value: tintShift },
          uBaseAlpha: { value: baseAlpha },
          uColorCyan: { value: new THREE.Color(0x32dded) },
          uColorBlue: { value: new THREE.Color(0x648bff) },
          uColorMagenta: { value: new THREE.Color(0xec00ff) },
        },
        vertexShader: `
          varying vec2 vPos;
          void main() {
            vPos = position.xy;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform float uTime;
          uniform float uPassage;
          uniform float uOracleHealth;
          uniform float uInnerR;
          uniform float uSpanR;
          uniform float uTintShift;
          uniform float uBaseAlpha;
          uniform vec3 uColorCyan;
          uniform vec3 uColorBlue;
          uniform vec3 uColorMagenta;
          varying vec2 vPos;

          void main() {
            float r = length(vPos);
            float angle = atan(vPos.y, vPos.x);
            float normR = clamp((r - uInnerR) / uSpanR, 0.0, 1.0);

            float bands = 0.5 + 0.5 * sin(normR * 42.0 - uTime * 0.35);
            float micro = 0.5 + 0.5 * cos(normR * 96.0);
            float gapA = 1.0 - exp(-pow((normR - 0.42) / 0.036, 2.0)) * 0.88;
            float gapB = 1.0 - exp(-pow((normR - 0.74) / 0.028, 2.0)) * 0.82;
            float radialFade = smoothstep(0.0, 0.09, normR) * (1.0 - smoothstep(0.86, 1.0, normR));
            float sweep = 0.82 + 0.18 * sin(angle * 2.0 - uTime * 0.55 + normR * 3.0);

            vec3 col = mix(uColorBlue, uColorCyan, bands * 0.68 + micro * 0.32);
            col = mix(col, uColorMagenta, clamp(uTintShift + (1.0 - bands) * 0.22, 0.0, 0.65));
            col = mix(vec3(0.32, 0.4, 0.58), col, uOracleHealth);

            float alpha = radialFade * gapA * gapB * (uBaseAlpha + bands * 0.11 + uPassage * 0.09) * sweep * mix(0.36, 1.0, uOracleHealth);
            gl_FragColor = vec4(col, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      });

    const planetaryBandGeo1 = new THREE.RingGeometry(2.16, 3.52, 112, 2);
    const planetaryBandMat1 = createPlanetaryRingShader(2.16, 3.52, 0.12, 0.11);
    disposables.push(planetaryBandGeo1, planetaryBandMat1);
    const planetaryBand1 = new THREE.Mesh(planetaryBandGeo1, planetaryBandMat1);
    planetaryBand1.rotation.set(Math.PI * 0.4, -0.26, 0.14);
    singularityGroup.add(planetaryBand1);

    const planetaryBandGeo2 = new THREE.RingGeometry(2.74, 3.92, 112, 2);
    const planetaryBandMat2 = createPlanetaryRingShader(2.74, 3.92, 0.28, 0.085);
    disposables.push(planetaryBandGeo2, planetaryBandMat2);
    const planetaryBand2 = new THREE.Mesh(planetaryBandGeo2, planetaryBandMat2);
    planetaryBand2.rotation.set(-Math.PI * 0.36, 0.34, -0.22);
    singularityGroup.add(planetaryBand2);

    // =========================================================================
    // 5. PLANETARY ORBIT TRACKS, 4 ORBITING MOONS & LOGARITHMIC SPIRAL STREAMS
    // =========================================================================
    const orbitalGroup = new THREE.Group();
    orbitalGroup.position.set(0, 0, -0.35);
    coreGroup.add(orbitalGroup);

    const orbitSpecs = [
      // 4 dedicated planetary orbital tracks carrying 4 orbiting quantum moons
      { radius: 2.72, tube: 0.012, color: 0x32dded, tiltX: 1.06, tiltY: 0.32, speed: 0.34, arc: Math.PI * 2, moonScale: 0.92 },
      { radius: 3.18, tube: 0.011, color: 0xec00ff, tiltX: -0.82, tiltY: 0.78, speed: -0.26, arc: Math.PI * 2, moonScale: 1.02 },
      { radius: 3.64, tube: 0.011, color: 0x648bff, tiltX: 0.56, tiltY: -0.74, speed: 0.21, arc: Math.PI * 2, moonScale: 1.1 },
      { radius: 4.08, tube: 0.01, color: 0x34d399, tiltX: -0.44, tiltY: -0.48, speed: -0.17, arc: Math.PI * 2, moonScale: 1.0 },
      // 2 balanced inner calibration arcs
      { radius: 2.34, tube: 0.014, color: 0x32dded, tiltX: 0.24, tiltY: 0.62, speed: 0.36, arc: Math.PI * 0.56, moonScale: 0 },
      { radius: 2.34, tube: 0.014, color: 0x648bff, tiltX: -0.24, tiltY: -0.62, speed: -0.36, arc: Math.PI * 0.56, moonScale: 0 },
    ];

    const moonCoreGeo = new THREE.SphereGeometry(0.072, 16, 16);
    const moonCollarGeo = new THREE.TorusGeometry(0.118, 0.011, 8, 28);
    const moonHaloGeo = new THREE.SphereGeometry(0.135, 14, 14);
    disposables.push(moonCoreGeo, moonCollarGeo, moonHaloGeo);

    const orbitMeshes: Array<{
      mesh: THREE.Mesh;
      speed: number;
      baseTiltX: number;
      baseTiltY: number;
      phaseOffset: number;
      moonGroup?: THREE.Group;
    }> = [];
    orbitSpecs.forEach((spec, idx) => {
      const geo = new THREE.TorusGeometry(spec.radius, spec.tube, 10, spec.arc < Math.PI * 2 ? 56 : 124, spec.arc);
      const mat = new THREE.MeshStandardMaterial({
        color: 0x0e182e,
        emissive: spec.color,
        emissiveIntensity: 0.58,
        metalness: 0.92,
        roughness: 0.18,
      });
      disposables.push(geo, mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.set(spec.tiltX, spec.tiltY, idx * (Math.PI / 2));

      let moonGroup: THREE.Group | undefined;
      if (spec.moonScale > 0) {
        moonGroup = new THREE.Group();
        moonGroup.position.set(spec.radius, 0, 0);
        moonGroup.scale.setScalar(spec.moonScale);

        const coreMat = new THREE.MeshStandardMaterial({
          color: 0xeaf4ff,
          emissive: spec.color,
          emissiveIntensity: 1.35,
          metalness: 0.35,
          roughness: 0.2,
        });
        const collarMat = new THREE.MeshStandardMaterial({
          color: 0x182542,
          emissive: spec.color,
          emissiveIntensity: 0.72,
          metalness: 0.92,
          roughness: 0.16,
        });
        const haloMat = new THREE.MeshBasicMaterial({
          color: spec.color,
          transparent: true,
          opacity: 0.28,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        disposables.push(coreMat, collarMat, haloMat);

        const coreMesh = new THREE.Mesh(moonCoreGeo, coreMat);
        const collarMesh = new THREE.Mesh(moonCollarGeo, collarMat);
        collarMesh.rotation.set(Math.PI * 0.38, 0.35, 0);
        const haloMesh = new THREE.Mesh(moonHaloGeo, haloMat);

        moonGroup.add(coreMesh, collarMesh, haloMesh);
        mesh.add(moonGroup);
      }

      orbitalGroup.add(mesh);
      orbitMeshes.push({
        mesh,
        speed: spec.speed,
        baseTiltX: spec.tiltX,
        baseTiltY: spec.tiltY,
        phaseOffset: idx * 1.25,
        moonGroup,
      });
    });

    // Seamless 6-Arm Helical Spiral Energy Streams threading Core -> Quantum Sanctuary
    const streamMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uSpeed: { value: 1.0 },
        uColorA: { value: new THREE.Color(0x32dded) },
        uColorB: { value: new THREE.Color(0x648bff) },
        uColorC: { value: new THREE.Color(0xec00ff) },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uSpeed;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform vec3 uColorC;
        varying vec2 vUv;

        void main() {
          float pulse = pow(0.5 + 0.5 * sin(vUv.x * 18.84955 - uTime * 2.15 * uSpeed), 3.0);
          float harmonic = 0.5 + 0.5 * sin(vUv.x * 6.28318 + uTime * 0.65);
          float edgeFade = smoothstep(0.0, 0.16, vUv.x) * (1.0 - smoothstep(0.84, 1.0, vUv.x));
          vec3 col = mix(uColorB, uColorA, harmonic);
          col = mix(col, uColorC, (1.0 - harmonic) * 0.24);
          gl_FragColor = vec4(col, edgeFade * (0.055 + pulse * 0.34));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(streamMat);

    const streamCount = 6;
    for (let s = 0; s < streamCount; s++) {
      const baseAngle = (s / streamCount) * Math.PI * 2;
      const curvePts: THREE.Vector3[] = [];
      const steps = 36;
      for (let k = 0; k <= steps; k++) {
        const u = k / steps;
        const z = THREE.MathUtils.lerp(0.45, -13.2, u);
        const pinch = 1.0 - 0.34 * Math.exp(-Math.pow((z + 0.35) / 2.2, 2));
        const r = (2.05 + u * 1.95) * pinch;
        const theta = baseAngle + u * Math.PI * 2.55;
        curvePts.push(new THREE.Vector3(Math.cos(theta) * r, Math.sin(theta) * r, z));
      }
      const streamCurve = new THREE.CatmullRomCurve3(curvePts);
      const streamGeo = new THREE.TubeGeometry(streamCurve, 88, 0.011, 8, false);
      disposables.push(streamGeo);
      const streamMesh = new THREE.Mesh(streamGeo, streamMat);
      coreGroup.add(streamMesh);
    }

    // =========================================================================
    // 6. MONUMENTAL FLOATING QUANTUM ARCHITECTURE (Stage C: Quantum Civilization)
    // =========================================================================
    const monumentCount = isSoftwareGl || isMobileViewport ? 22 : 38;
    const monumentGeo = new THREE.CylinderGeometry(0.14, 0.22, 3.6, 8);
    const monumentMat = new THREE.MeshStandardMaterial({
      color: 0x0b1428,
      emissive: 0x1d4e89,
      emissiveIntensity: 0.35,
      metalness: 0.88,
      roughness: 0.28,
      transparent: true,
      opacity: 0.15,
    });
    disposables.push(monumentGeo, monumentMat);

    const monumentInstanced = new THREE.InstancedMesh(monumentGeo, monumentMat, monumentCount);
    monumentInstanced.frustumCulled = false;

    const monumentSpecs: MonumentSpec[] = [];
    const cArchCyan = new THREE.Color(0x35d6e8);
    const cArchBlue = new THREE.Color(0x648bff);
    const cArchSlate = new THREE.Color(0x1f3a6d);

    for (let i = 0; i < monumentCount; i++) {
      const ringLayer = i % 2;
      const angle = (i / monumentCount) * Math.PI * 2 + ringLayer * 0.22;
      const radius = ringLayer === 0 ? 5.6 + (i % 3) * 0.45 : 8.2 + (i % 4) * 0.65;
      const z = -6.2 - (i / monumentCount) * 14.5;
      monumentSpecs.push({
        angle,
        radius,
        z,
        heightScale: 0.8 + (i % 5) * 0.28,
        phaseOffset: i * 0.4,
      });

      _dummyObj.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius * 0.55 - 1.8, z);
      _dummyObj.rotation.set(0, 0, Math.cos(angle) * 0.08);
      _dummyObj.scale.set(1, monumentSpecs[i].heightScale, 1);
      _dummyObj.updateMatrix();
      monumentInstanced.setMatrixAt(i, _dummyObj.matrix);
      monumentInstanced.setColorAt(i, i % 4 === 0 ? cArchCyan : i % 2 === 0 ? cArchBlue : cArchSlate);
    }
    monumentInstanced.instanceMatrix.needsUpdate = true;
    if (monumentInstanced.instanceColor) monumentInstanced.instanceColor.needsUpdate = true;
    monumentInstanced.computeBoundingSphere();
    scene.add(monumentInstanced);
    disposables.push(monumentInstanced);

    // Subtle Reflective Sanctuary Horizon Floor (Replaces loud grid cages)
    const mirrorFloorGeo = new THREE.PlaneGeometry(76, 76);
    const mirrorFloorMat = new THREE.ShaderMaterial({
      uniforms: {
        uCivVisibility: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vWorldXZ;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorldXZ = world.xz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,
      fragmentShader: `
        uniform float uCivVisibility;
        uniform float uTime;
        varying vec2 vWorldXZ;

        void main() {
          vec2 p = vWorldXZ - vec2(0.0, -7.5);
          float dist = length(p);
          float radialFade = 1.0 - smoothstep(4.0, 32.0, dist);

          // Delicate astronomical concentric rings on dark obsidian mirror plane
          float rings = smoothstep(0.965, 0.995, cos(dist * 1.4 - uTime * 0.08));
          vec3 obsidian = vec3(0.02, 0.038, 0.082);
          vec3 blueSheen = vec3(0.18, 0.42, 0.78);
          vec3 cyanRing = vec3(0.21, 0.84, 0.91);

          vec3 col = obsidian + blueSheen * radialFade * 0.18 + cyanRing * rings * radialFade * 0.22;
          float alpha = radialFade * (0.12 + uCivVisibility * 0.55);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    disposables.push(mirrorFloorGeo, mirrorFloorMat);

    const mirrorFloor = new THREE.Mesh(mirrorFloorGeo, mirrorFloorMat);
    mirrorFloor.rotation.x = -Math.PI / 2;
    mirrorFloor.position.set(0, -3.75, -6.5);
    scene.add(mirrorFloor);

    // Subtle Atmospheric Quantum Aurora Horizon Veil (Dimensional Sanctuary Depth)
    const auroraGeo = new THREE.CylinderGeometry(18.5, 22.0, 6.2, 48, 1, true, Math.PI * 0.65, Math.PI * 0.7);
    const auroraMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uCivVisibility: { value: 0 },
        uOracleHealth: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uCivVisibility;
        uniform float uOracleHealth;
        varying vec2 vUv;

        void main() {
          float vertFade = sin(vUv.y * 3.14159);
          float horizFade = sin(vUv.x * 3.14159);
          float wave = 0.5 + 0.5 * sin(vUv.x * 11.0 - uTime * 0.28 + sin(vUv.y * 4.0) * 1.4);
          vec3 colA = vec3(0.24, 0.48, 0.92);
          vec3 colB = vec3(0.21, 0.84, 0.91);
          vec3 col = mix(colA, colB, wave);
          float alpha = vertFade * horizFade * (0.045 + wave * 0.055) * (0.35 + uCivVisibility * 0.65) * mix(0.35, 1.0, uOracleHealth);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    disposables.push(auroraGeo, auroraMat);
    const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    auroraMesh.position.set(0, 1.8, -8.5);
    scene.add(auroraMesh);

    // =========================================================================
    // 6B. DEDICATED LAYER-1 RAYCAST PROXIES FOR SPATIAL INSPECTION
    // =========================================================================
    const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
    const coreProxyGeo = new THREE.SphereGeometry(2.15, 12, 12);
    const coreProxy = new THREE.Mesh(coreProxyGeo, proxyMat);
    coreProxy.position.set(0, 0, -0.35);
    coreProxy.userData.inspectFocus = 'core' as QuantumInspectionFocus;
    coreProxy.layers.set(1);
    scene.add(coreProxy);

    const oracleProxyGeo = new THREE.TorusGeometry(3.85, 0.52, 8, 24);
    const oracleProxy = new THREE.Mesh(oracleProxyGeo, proxyMat);
    oracleProxy.position.set(0, 0, -0.35);
    oracleProxy.rotation.set(Math.PI * 0.37, -0.2, 0);
    oracleProxy.userData.inspectFocus = 'oracle' as QuantumInspectionFocus;
    oracleProxy.layers.set(1);
    scene.add(oracleProxy);

    const sanctuaryProxyGeo = new THREE.CylinderGeometry(7.2, 7.2, 2.5, 16, 1, true);
    const sanctuaryProxy = new THREE.Mesh(sanctuaryProxyGeo, proxyMat);
    sanctuaryProxy.position.set(0, -1.6, -10.2);
    sanctuaryProxy.userData.inspectFocus = 'sanctuary' as QuantumInspectionFocus;
    sanctuaryProxy.layers.set(1);
    scene.add(sanctuaryProxy);

    disposables.push(proxyMat, coreProxyGeo, oracleProxyGeo, sanctuaryProxyGeo);
    const inspectableProxies: THREE.Object3D[] = [coreProxy, oracleProxy, sanctuaryProxy];

    // =========================================================================
    // 7. GOLDEN-ANGLE FIBONACCI SPIRAL MOTES (Clean Depth-Coherent Flow)
    // =========================================================================
    const particleCount = isSoftwareGl ? 150 : isMobileViewport ? 220 : 400;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const pParams = new Float32Array(particleCount * 4); // [angle, radial, baseZ, speed]

    const cMoteCyan = new THREE.Color(0x32dded);
    const cMoteBlue = new THREE.Color(0x648bff);
    const cMoteMagenta = new THREE.Color(0xc80a6c);
    const GOLDEN_ANGLE = 2.399963229728653;

    for (let i = 0; i < particleCount; i++) {
      const norm = (i + 0.5) / particleCount;
      const angle = i * GOLDEN_ANGLE;
      const radial = 1.58 + Math.sqrt(norm) * 5.85;
      const zSpread = -13.8 + ((i * 0.6180339887) % 1) * 16.0;
      const speed = 0.2 + ((i * 0.381966) % 1) * 0.42;

      pPositions[i * 3] = Math.cos(angle) * radial;
      pPositions[i * 3 + 1] = Math.sin(angle) * radial;
      pPositions[i * 3 + 2] = zSpread;

      pParams[i * 4] = angle;
      pParams[i * 4 + 1] = radial;
      pParams[i * 4 + 2] = zSpread;
      pParams[i * 4 + 3] = speed;

      const pick = i % 6 === 0 ? cMoteMagenta : i % 2 === 0 ? cMoteCyan : cMoteBlue;
      pColors[i * 3] = pick.r;
      pColors[i * 3 + 1] = pick.g;
      pColors[i * 3 + 2] = pick.b;
    }

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    pGeo.setAttribute('aParams', new THREE.BufferAttribute(pParams, 4));

    const moteTex = createAtmosphericMoteTexture();
    const pMat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: moteTex },
        uAngleOffset: { value: 0 },
        uZTravel: { value: 0 },
        uPointSize: { value: isMobileViewport ? 0.16 : 0.135 },
        uScale: { value: height * renderer.getPixelRatio() * 0.5 },
      },
      vertexShader: `
        attribute vec3 color;
        attribute vec4 aParams;
        uniform float uAngleOffset;
        uniform float uZTravel;
        uniform float uPointSize;
        uniform float uScale;
        varying vec3 vColor;
        varying float vFogDepth;

        void main() {
          float ang = aParams.x + uAngleOffset;
          float rad = aParams.y;
          float z = mod(aParams.z + 13.8 + uZTravel * aParams.w, 16.0) - 13.8;
          vec3 displaced = vec3(cos(ang) * rad, sin(ang) * rad, z);
          vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
          vColor = color;
          vFogDepth = -mvPos.z;
          gl_PointSize = uPointSize * (uScale / max(0.5, -mvPos.z));
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        varying vec3 vColor;
        varying float vFogDepth;

        void main() {
          vec4 tex = texture2D(uMap, gl_PointCoord);
          if (tex.a < 0.005) discard;
          float fogFactor = 1.0 - exp(-0.001296 * vFogDepth * vFogDepth);
          vec3 col = vColor * tex.rgb * (1.0 - fogFactor);
          gl_FragColor = vec4(col, tex.a * 0.68);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    disposables.push(pGeo, pMat, moteTex);

    const particles = new THREE.Points(pGeo, pMat);
    particles.frustumCulled = false;
    scene.add(particles);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Spatial Raycaster (Layer 1 simplified proxies only, throttled on hover)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    let lastRaycastMs = 0;
    let pointerDownX = 0;
    let pointerDownY = 0;

    // Gentle Pointer Depth Parallax + Throttled Spatial Hover Feedback
    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      _mouseOffset.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      _mouseOffset.y = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

      if (e.target === canvasEl && onInspectionSelectRef.current) {
        const now = performance.now();
        if (now - lastRaycastMs >= 65) {
          lastRaycastMs = now;
          _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
          _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
          raycaster.setFromCamera(_rayMouse, camera);
          const hits = raycaster.intersectObjects(inspectableProxies, false);
          canvasEl.style.cursor = hits.length > 0 ? 'pointer' : 'default';
        }
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!onInspectionSelectRef.current) return;
      const dx = e.clientX - pointerDownX;
      const dy = e.clientY - pointerDownY;
      // Only trigger spatial inspection on intentional click/tap (< 8px movement)
      if (dx * dx + dy * dy > 64) return;

      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      _rayMouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayMouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(_rayMouse, camera);
      const hits = raycaster.intersectObjects(inspectableProxies, false);
      if (hits.length > 0) {
        const hitFocus = (hits[0].object.userData.inspectFocus as QuantumInspectionFocus) ?? null;
        if (hitFocus) {
          onInspectionSelectRef.current(
            inspectionFocusRef.current === hitFocus ? null : hitFocus
          );
        }
      }
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    canvasEl.addEventListener('pointerdown', handlePointerDown, { passive: true });
    canvasEl.addEventListener('pointerup', handlePointerUp, { passive: true });

    let lastWidth = width;
    let lastHeight = height;
    let resizeRafId = 0;

    const handleResize = () => {
      if (resizeRafId) {
        cancelAnimationFrame(resizeRafId);
      }
      resizeRafId = requestAnimationFrame(() => {
        resizeRafId = 0;
        if (disposed || !container) return;
        const w = Math.max(1, container.clientWidth);
        const h = Math.max(1, container.clientHeight);
        if (w === lastWidth && h === lastHeight) return;
        lastWidth = w;
        lastHeight = h;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        pMat.uniforms.uScale.value = h * renderer.getPixelRatio() * 0.5;
      });
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Off-screen & background tab pause optimization
    let isViewportVisible = true;
    let isTabVisible = typeof document !== 'undefined' ? !document.hidden : true;
    const visibilityObs = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const nowVisible = entry.isIntersecting;
        if (nowVisible && !isViewportVisible) {
          isViewportVisible = true;
          clock.getDelta();
          scheduleNext();
        } else {
          isViewportVisible = nowVisible;
        }
      },
      { threshold: 0.01 }
    );
    visibilityObs.observe(container);

    const onVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isViewportVisible) {
        clock.getDelta();
        scheduleNext();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    let contextLost = false;
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
    };
    const onContextRestored = () => {
      contextLost = false;
      scheduleNext();
    };
    canvasEl.addEventListener('webglcontextlost', onContextLost);
    canvasEl.addEventListener('webglcontextrestored', onContextRestored);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let loopActive = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) return;
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    function scheduleNext() {
      if (disposed || loopActive || !isViewportVisible || !isTabVisible) return;
      loopActive = true;
      if (isSoftwareGl) {
        afterDraw(() => {
          loopActive = false;
          tick();
        });
      } else {
        frameId = requestAnimationFrame(() => {
          loopActive = false;
          tick();
        });
      }
    }

    let smoothedProgress = 0;
    let dampedPhaseShift = 0;
    let dampedSettleCalm = 0;
    let dampedOracleHealth = 1;
    let dampedMinerActivity = 0.2;
    let accumParticleAngle = 0;
    let accumParticleZ = 0;

    const tick = () => {
      if (disposed || !isViewportVisible || !isTabVisible) return;
      const delta = Math.min(0.05, clock.getDelta());
      const elapsed = clock.getElapsedTime();

      if (!contextLost) {
        const targetProgress = THREE.MathUtils.clamp(scrollProgressRef.current, 0, 1);
        smoothedProgress = THREE.MathUtils.damp(smoothedProgress, targetProgress, 4.6, delta);

        // =====================================================================
        // PHASE 4: LIVING PROTOCOL STATE DAMPING (Real App State Only)
        // =====================================================================
        const pState = protocolStateRef?.current;
        const targetOracleHealth = pState?.oracleAvailable === false ? 0.0 : 1.0;
        const targetPhaseShift = pState?.epochPhase === 'REVEAL_PHASE' ? 0.72 : 0.0;
        const targetSettleCalm =
          pState?.epochPhase === 'READY_FOR_SETTLEMENT' || pState?.epochPhase === 'SETTLED'
            ? 1.0
            : 0.0;
        const targetMinerActivity = pState ? Math.min(1, pState.minerCount / 40) : 0.18;

        dampedOracleHealth = THREE.MathUtils.damp(dampedOracleHealth, targetOracleHealth, 2.8, delta);
        dampedPhaseShift = THREE.MathUtils.damp(dampedPhaseShift, targetPhaseShift, 2.8, delta);
        dampedSettleCalm = THREE.MathUtils.damp(dampedSettleCalm, targetSettleCalm, 2.6, delta);
        dampedMinerActivity = THREE.MathUtils.damp(dampedMinerActivity, targetMinerActivity, 2.4, delta);

        // =====================================================================
        // PHASE 4: ADAPTIVE 5-STAGE JOURNEY + SPATIAL INSPECTION FOCUS
        // A (0.00..0.22): Quantum Genesis (cosmic vista & planet horizon)
        // B (0.22..0.48): Gravitational Passage (fluid core penetration)
        // C (0.48..0.74): Quantum Civilization (monumental architecture)
        // D (0.74..0.90): Protocol Awakening (horizon alignment)
        // E (0.90..1.00): Quantum Control Center (calm overlook settle)
        // =====================================================================
        let targetX = 0;
        let targetZ = 11.4;
        let targetY = 0.14;
        let targetFov = 40;
        let lookX = 0;
        let lookY = 0.0;
        let lookZ = -8.5;

        const focus = inspectionFocusRef.current;
        if (focus === 'core') {
          targetX = _mouseOffset.x * 0.55;
          targetY = 0.08 - _mouseOffset.y * 0.3;
          targetZ = 5.4;
          targetFov = 42;
          lookX = 0;
          lookY = 0;
          lookZ = -0.35;
        } else if (focus === 'oracle') {
          targetX = 1.65 + _mouseOffset.x * 0.5;
          targetY = 1.1 - _mouseOffset.y * 0.25;
          targetZ = 6.5;
          targetFov = 45;
          lookX = 0;
          lookY = 0;
          lookZ = -0.35;
        } else if (focus === 'sanctuary') {
          targetX = -1.35 + _mouseOffset.x * 0.45;
          targetY = 0.9 - _mouseOffset.y * 0.22;
          targetZ = -3.8;
          targetFov = 48;
          lookX = 0;
          lookY = -0.45;
          lookZ = -10.8;
        } else {
          if (smoothedProgress < 0.22) {
            const p = smoothedProgress / 0.22;
            targetZ = THREE.MathUtils.lerp(11.4, 7.0, p);
            targetY = THREE.MathUtils.lerp(0.14, 0.08, p);
            targetFov = THREE.MathUtils.lerp(40, 44, p);
          } else if (smoothedProgress < 0.48) {
            const p = (smoothedProgress - 0.22) / 0.26;
            targetZ = THREE.MathUtils.lerp(7.0, -0.5, p);
            targetY = THREE.MathUtils.lerp(0.08, 0.04, p);
            targetFov = THREE.MathUtils.lerp(44, 55, p);
          } else if (smoothedProgress < 0.74) {
            const p = (smoothedProgress - 0.48) / 0.26;
            targetZ = THREE.MathUtils.lerp(-0.5, -5.2, p);
            targetY = THREE.MathUtils.lerp(0.04, 0.45, p);
            targetFov = THREE.MathUtils.lerp(55, 49, p);
          } else if (smoothedProgress < 0.9) {
            const p = (smoothedProgress - 0.74) / 0.16;
            targetZ = THREE.MathUtils.lerp(-5.2, -7.0, p);
            targetY = THREE.MathUtils.lerp(0.45, 0.65, p);
            targetFov = THREE.MathUtils.lerp(49, 46, p);
          } else {
            const p = (smoothedProgress - 0.9) / 0.1;
            targetZ = THREE.MathUtils.lerp(-7.0, -7.8, p);
            targetY = THREE.MathUtils.lerp(0.65, 0.75, p);
            targetFov = THREE.MathUtils.lerp(46, 44, p);
          }
          targetX = _mouseOffset.x * 0.38 * (1 - smoothedProgress * 0.55);
          targetY = targetY - _mouseOffset.y * 0.2 * (1 - smoothedProgress * 0.55);
          lookY = targetY * 0.15;
          lookZ = targetZ - 8.5;
        }

        // Smooth gravitational passage bell curve centered at Stage B (0.36)
        const passageIntensity =
          focus === 'oracle'
            ? 0.55
            : focus === 'core'
            ? 0.35
            : Math.exp(-Math.pow((smoothedProgress - 0.36) / 0.16, 2));
        const civVisibility =
          focus === 'sanctuary'
            ? 1.0
            : THREE.MathUtils.smoothstep(smoothedProgress, 0.34, 0.72);

        _camTargetPos.set(targetX, targetY, targetZ);
        _lookTarget.set(lookX, lookY, lookZ);

        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 4.2, delta);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 4.2, delta);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 4.5, delta);
        _smoothedLookTarget.x = THREE.MathUtils.damp(_smoothedLookTarget.x, _lookTarget.x, 4.4, delta);
        _smoothedLookTarget.y = THREE.MathUtils.damp(_smoothedLookTarget.y, _lookTarget.y, 4.4, delta);
        _smoothedLookTarget.z = THREE.MathUtils.damp(_smoothedLookTarget.z, _lookTarget.z, 4.4, delta);

        if (Math.abs(camera.fov - targetFov) > 0.04) {
          camera.fov = THREE.MathUtils.damp(camera.fov, targetFov, 4.4, delta);
          camera.updateProjectionMatrix();
        }
        camera.lookAt(_smoothedLookTarget);

        // Cosmic sky & distant planet subtle drift
        skyMat.uniforms.uTime.value = elapsed;
        skyMat.uniforms.uProgress.value = smoothedProgress;
        skyMat.uniforms.uOracleHealth.value = dampedOracleHealth;
        skyMat.uniforms.uSettleCalm.value = dampedSettleCalm;
        planetMat.uniforms.uTime.value = elapsed;
        planetRingMat.uniforms.uTime.value = elapsed;
        planetGroup.rotation.y = elapsed * 0.012;

        // Core volumetric & gravitational light shaders synchronized to real protocol phase
        singularityShellMat.uniforms.uTime.value = elapsed;
        singularityShellMat.uniforms.uPassage.value = passageIntensity;
        singularityShellMat.uniforms.uPhaseShift.value = dampedPhaseShift;
        singularityShellMat.uniforms.uOracleHealth.value = dampedOracleHealth;
        singularityShellMat.uniforms.uSettleCalm.value = dampedSettleCalm;

        accretionMat.uniforms.uTime.value = elapsed;
        accretionMat.uniforms.uPassage.value = passageIntensity;
        accretionMat.uniforms.uOracleHealth.value = dampedOracleHealth;
        accretionMat.uniforms.uPhaseShift.value = dampedPhaseShift;
        accretionMat.uniforms.uSettleCalm.value = dampedSettleCalm;
        const steadyRate = (0.16 + passageIntensity * 0.34) * (1 - dampedSettleCalm * 0.45);
        accretionMesh.rotation.z = elapsed * steadyRate;

        planetaryBandMat1.uniforms.uTime.value = elapsed;
        planetaryBandMat1.uniforms.uPassage.value = passageIntensity;
        planetaryBandMat1.uniforms.uOracleHealth.value = dampedOracleHealth;
        planetaryBand1.rotation.z = 0.14 + elapsed * (0.09 - dampedSettleCalm * 0.035);

        planetaryBandMat2.uniforms.uTime.value = elapsed;
        planetaryBandMat2.uniforms.uPassage.value = passageIntensity;
        planetaryBandMat2.uniforms.uOracleHealth.value = dampedOracleHealth;
        planetaryBand2.rotation.z = -0.22 - elapsed * (0.075 - dampedSettleCalm * 0.03);

        streamMat.uniforms.uTime.value = elapsed;
        streamMat.uniforms.uSpeed.value =
          (0.85 + passageIntensity * 1.35 + dampedMinerActivity * 0.35) *
          (1 - dampedSettleCalm * 0.35) *
          (0.55 + 0.45 * dampedOracleHealth);

        // Smooth aperture helical breathing & wave propagation
        const apertureExpansion = 1 + passageIntensity * 0.24 + (focus === 'core' ? 0.06 : 0);
        apertureGroup.scale.setScalar(apertureExpansion);
        apertureGroup.rotation.z = elapsed * (0.048 - dampedSettleCalm * 0.022) + smoothedProgress * 1.05;

        apertureRings.forEach((ring, idx) => {
          const revealOffset = dampedPhaseShift * (idx % 2 === 0 ? 0.07 : -0.07);
          const wave = Math.sin(elapsed * 0.58 - idx * 0.42) * (0.042 - dampedSettleCalm * 0.018);
          ring.mesh.rotation.z = ring.baseRotZ + revealOffset + wave;
          ring.mesh.position.z = ring.baseZ - smoothedProgress * 0.26 * idx;
        });

        orbitMeshes.forEach((o, idx) => {
          const phaseFactor = 1 + passageIntensity * 1.05 - dampedSettleCalm * 0.42;
          const revealDirection = dampedPhaseShift > 0.3 && idx % 2 === 1 ? -1 : 1;
          o.mesh.rotation.z += delta * o.speed * phaseFactor * revealDirection;
          o.mesh.rotation.x = o.baseTiltX + Math.sin(elapsed * 0.28 + o.phaseOffset) * 0.055 + smoothedProgress * 0.24;
          if (o.moonGroup) {
            o.moonGroup.rotation.y += delta * 0.9;
          }
        });

        // Monumental Quantum Architecture emergence in Stage C -> E
        monumentMat.opacity = (0.08 + civVisibility * 0.84) * (0.55 + 0.45 * dampedOracleHealth);
        monumentMat.emissiveIntensity = (0.24 + civVisibility * 0.42) * (0.5 + 0.5 * dampedOracleHealth);

        for (let i = 0; i < monumentCount; i++) {
          const spec = monumentSpecs[i];
          const drift = Math.sin(elapsed * 0.35 + spec.phaseOffset) * 0.11;
          const riseY = THREE.MathUtils.lerp(-3.4, -1.35, civVisibility) + drift;
          _dummyObj.position.set(
            Math.cos(spec.angle) * spec.radius,
            riseY + Math.sin(spec.angle) * 0.4,
            spec.z
          );
          _dummyObj.rotation.set(0, elapsed * 0.05 + spec.angle, Math.cos(spec.angle) * 0.06);
          _dummyObj.scale.set(1, spec.heightScale * (0.75 + civVisibility * 0.45), 1);
          _dummyObj.updateMatrix();
          monumentInstanced.setMatrixAt(i, _dummyObj.matrix);
        }
        monumentInstanced.instanceMatrix.needsUpdate = true;

        mirrorFloorMat.uniforms.uCivVisibility.value = civVisibility;
        mirrorFloorMat.uniforms.uTime.value = elapsed;
        auroraMat.uniforms.uTime.value = elapsed;
        auroraMat.uniforms.uCivVisibility.value = civVisibility;
        auroraMat.uniforms.uOracleHealth.value = dampedOracleHealth;

        // Natural atmospheric lighting balance responsive to real protocol state
        magentaRimLight.intensity =
          (2.0 + passageIntensity * 2.5 + dampedPhaseShift * 1.4 + Math.sin(elapsed * 1.0) * 0.18) *
          (0.45 + 0.55 * dampedOracleHealth);
        blueFillLight.intensity = (2.5 + smoothedProgress * 1.8) * (0.65 + 0.35 * dampedOracleHealth);
        sanctuaryLight.intensity =
          (1.2 + civVisibility * 2.5 + dampedSettleCalm * 0.7) * (0.55 + 0.45 * dampedOracleHealth);

        // GPU-accelerated Fibonacci spiral mote flow (zero per-frame CPU loop/buffer upload)
        const moteSpeed =
          (0.85 + passageIntensity * 1.65 + smoothedProgress * 0.55 + dampedMinerActivity * 0.4) *
          (1 - dampedSettleCalm * 0.35);
        accumParticleAngle =
          (accumParticleAngle + delta * (0.042 + passageIntensity * 0.085)) % (Math.PI * 2);
        accumParticleZ += delta * moteSpeed;
        pMat.uniforms.uAngleOffset.value = accumParticleAngle;
        pMat.uniforms.uZTravel.value = accumParticleZ;

        renderer.render(scene, camera);
      }

      scheduleNext();
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      cancelAnimationFrame(resizeRafId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      visibilityObs.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pointermove', handlePointerMove);
      canvasEl.removeEventListener('pointerdown', handlePointerDown);
      canvasEl.removeEventListener('pointerup', handlePointerUp);
      canvasEl.removeEventListener('webglcontextlost', onContextLost);
      canvasEl.removeEventListener('webglcontextrestored', onContextRestored);

      disposables.forEach((d) => {
        try {
          d.dispose();
        } catch {
          // ignore disposal errors
        }
      });
      renderer.dispose();
      if (canvasEl.parentNode === container) {
        container.removeChild(canvasEl);
      }
    };
  }, [scrollProgressRef, protocolStateRef, prefersReducedMotion]);

  return (
    <div className={`relative w-full h-full overflow-hidden bg-[#050914] ${className}`}>
      {webglUnavailable || prefersReducedMotion ? (
        <QuantumWaveBackground variant="hero" />
      ) : (
        <div ref={mountRef} className="w-full h-full touch-pan-y" />
      )}
      {/* Measured Radial Atmospheric Scrim keeping center crisp and HUD legible */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, transparent 24%, rgba(5, 9, 20, 0.36) 72%, rgba(5, 9, 20, 0.88) 100%)',
        }}
      />
    </div>
  );
}
