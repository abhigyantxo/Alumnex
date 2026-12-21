"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";

interface EnergyCoreProps {
  className?: string;
  size?: "hero" | "compact";
  interactive?: boolean;
  readiness?: number;
  label?: string;
}

const PLASMA_VERT = `
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;
  uniform float uTime;

  void main() {
    vLocalPos = position;
    float ripple = sin(position.x * 6.0 + uTime * 1.4) * cos(position.y * 6.0 - uTime * 1.1) * 0.016;
    vec3 displaced = position + normal * ripple;
    vec4 mvPos = modelViewMatrix * vec4(displaced, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewDir = normalize(-mvPos.xyz);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const PLASMA_FRAG = `
  varying vec3 vNormal;
  varying vec3 vLocalPos;
  varying vec3 vViewDir;
  uniform float uTime;

  void main() {
    float ndv = max(dot(vNormal, vViewDir), 0.0);
    float fresnel = pow(1.0 - ndv, 2.2);

    float band1 = sin(vLocalPos.y * 12.0 - uTime * 2.1 + vLocalPos.x * 4.0) * 0.5 + 0.5;
    float band2 = cos(vLocalPos.z * 10.0 + uTime * 1.6 - vLocalPos.y * 3.0) * 0.5 + 0.5;
    float filament = smoothstep(0.62, 0.96, band1 * 0.6 + band2 * 0.4);

    vec3 deepObsidianViolet = vec3(0.16, 0.09, 0.34);
    vec3 amethyst = vec3(0.475, 0.33, 0.847);
    vec3 electricViolet = vec3(0.655, 0.545, 0.98);
    vec3 warmCore = vec3(0.95, 0.91, 0.86);

    vec3 col = mix(deepObsidianViolet, amethyst, ndv * 0.75 + filament * 0.35);
    col = mix(col, electricViolet, filament * 0.55 + fresnel * 0.45);
    col = mix(col, warmCore, pow(fresnel, 3.4) * 0.45);

    // Controlled exposure so internal mechanical cage remains readable
    float alpha = 0.78 + fresnel * 0.18;
    gl_FragColor = vec4(col, alpha);
  }
`;

const CIRCUIT_VERT = `
  attribute float aProgress;
  varying float vProgress;

  void main() {
    vProgress = aProgress;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CIRCUIT_FRAG = `
  varying float vProgress;
  uniform float uTime;

  void main() {
    float pulse = fract(vProgress - uTime * 0.42);
    float beam = smoothstep(0.76, 0.98, pulse) * (1.0 - smoothstep(0.98, 1.0, pulse));
    vec3 baseCol = vec3(0.42, 0.32, 0.68);
    vec3 glowCol = vec3(0.85, 0.68, 0.38);
    vec3 col = mix(baseCol, glowCol, beam);
    float alpha = 0.24 + beam * 0.76;
    gl_FragColor = vec4(col, alpha);
  }
`;

function createArcSegmentGeometry(
  innerR: number,
  outerR: number,
  angleSpan: number,
  depth: number
) {
  const shape = new THREE.Shape();
  const half = angleSpan / 2;
  shape.absarc(0, 0, outerR, -half, half, false);
  shape.absarc(0, 0, innerR, half, -half, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 18,
  });
  geo.center();
  return geo;
}

function StaticReactorFallback({ readiness }: { readiness?: number }) {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="absolute h-60 w-60 rounded-full bg-core-radial blur-2xl" />
      <svg viewBox="0 0 280 280" className="relative h-full w-full max-w-[320px]" fill="none">
        <circle cx="140" cy="140" r="118" stroke="#292B32" strokeWidth="14" strokeDasharray="48 14" />
        <circle cx="140" cy="140" r="94" stroke="#D9AD62" strokeWidth="1.4" strokeDasharray="16 10" />
        <circle cx="140" cy="140" r="68" stroke="#7954D8" strokeWidth="2.2" />
        <circle cx="140" cy="140" r="44" fill="url(#violetChamber)" stroke="#A78BFA" strokeWidth="1.2" />
        {readiness !== undefined && (
          <text
            x="140"
            y="145"
            textAnchor="middle"
            fill="#F1EEE6"
            fontSize="16"
            fontFamily="ui-monospace, monospace"
          >
            {readiness}%
          </text>
        )}
        <defs>
          <radialGradient id="violetChamber" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#C4B5FD" stopOpacity="0.85" />
            <stop offset="55%" stopColor="#7954D8" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#1B1333" stopOpacity="0.95" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}

/**
 * Original ALUMNEX Mechanical Intelligence Reactor.
 * Deeply layered dark-titanium chassis, champagne-gold machined stator fins,
 * counter-rotating segmented orbital assemblies, radial clamp brackets,
 * animated circuit pathways, and a controlled amethyst-violet plasma chamber.
 */
export function EnergyCore({
  className,
  size = "hero",
  interactive = true,
  readiness,
  label,
}: EnergyCoreProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [hovered, setHovered] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setFallback(true);
      return;
    }

    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isCompact = size === "compact";

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(0, 0.35, isCompact ? 6.9 : 6.4);

    // Physical studio lighting for dark titanium & champagne metal reflections
    const ambient = new THREE.AmbientLight(0x8c87a8, 0.8);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.2);
    keyLight.position.set(5, 6, 7);
    scene.add(keyLight);

    const violetRim = new THREE.PointLight(0x7954d8, 4.5, 14);
    violetRim.position.set(-4, -2.5, 3.5);
    scene.add(violetRim);

    const topRim = new THREE.PointLight(0xa78bfa, 2.4, 12);
    topRim.position.set(0, 4.5, -2);
    scene.add(topRim);

    const coreLight = new THREE.PointLight(0x9879e8, 3.2, 7);
    coreLight.position.set(0, 0, 0);
    scene.add(coreLight);

    // Materials
    const titaniumMat = new THREE.MeshStandardMaterial({
      color: 0x2a2d36,
      metalness: 0.86,
      roughness: 0.32,
    });
    const darkTitaniumMat = new THREE.MeshStandardMaterial({
      color: 0x181a20,
      metalness: 0.9,
      roughness: 0.28,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xd9ad62,
      metalness: 0.92,
      roughness: 0.22,
    });
    const emitterVioletMat = new THREE.MeshBasicMaterial({
      color: 0xa78bfa,
    });
    const emitterGoldMat = new THREE.MeshBasicMaterial({
      color: 0xe8c98e,
    });

    const master = new THREE.Group();
    master.rotation.x = 0.22;
    scene.add(master);

    // Track geometries/materials for clean disposal
    const disposables: { dispose: () => void }[] = [
      titaniumMat,
      darkTitaniumMat,
      goldMat,
      emitterVioletMat,
      emitterGoldMat,
    ];

    // 1. CENTRAL AMETHYST PLASMA CHAMBER
    const uTime = { value: 0 };
    const chamberGeo = new THREE.SphereGeometry(0.76, 48, 48);
    const chamberMat = new THREE.ShaderMaterial({
      uniforms: { uTime },
      vertexShader: PLASMA_VERT,
      fragmentShader: PLASMA_FRAG,
      transparent: true,
      depthWrite: true,
    });
    const chamber = new THREE.Mesh(chamberGeo, chamberMat);
    master.add(chamber);
    disposables.push(chamberGeo, chamberMat);

    // Containment geodesic cage around plasma chamber (stays crisp & visible)
    const cageGeo = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.92, 1));
    const cageMat = new THREE.LineBasicMaterial({
      color: 0xd9ad62,
      transparent: true,
      opacity: 0.55,
    });
    const cage = new THREE.LineSegments(cageGeo, cageMat);
    master.add(cage);
    disposables.push(cageGeo, cageMat);

    // 2. INNER MACHINED COLLAR + 24 STATOR FINS (Counter-rotating via InstancedMesh)
    const innerAssembly = new THREE.Group();
    const innerCollarGeo = new THREE.TorusGeometry(1.18, 0.065, 16, 72);
    const innerCollar = new THREE.Mesh(innerCollarGeo, darkTitaniumMat);
    innerAssembly.add(innerCollar);
    disposables.push(innerCollarGeo);

    const goldAccentRingGeo = new THREE.TorusGeometry(1.12, 0.018, 12, 72);
    const goldAccentRing = new THREE.Mesh(goldAccentRingGeo, goldMat);
    goldAccentRing.position.z = 0.055;
    innerAssembly.add(goldAccentRing);
    const goldAccentRingBack = new THREE.Mesh(goldAccentRingGeo, goldMat);
    goldAccentRingBack.position.z = -0.055;
    innerAssembly.add(goldAccentRingBack);
    disposables.push(goldAccentRingGeo);

    const finCount = 24;
    const finGeo = new THREE.BoxGeometry(0.24, 0.055, 0.14);
    const fins = new THREE.InstancedMesh(finGeo, titaniumMat, finCount);
    const tipGeo = new THREE.BoxGeometry(0.05, 0.036, 0.15);
    const finTips = new THREE.InstancedMesh(tipGeo, goldMat, finCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < finCount; i++) {
      const a = (i / finCount) * Math.PI * 2;
      dummy.position.set(Math.cos(a) * 1.33, Math.sin(a) * 1.33, 0);
      dummy.rotation.set(0, 0, a);
      dummy.updateMatrix();
      fins.setMatrixAt(i, dummy.matrix);

      dummy.position.set(Math.cos(a) * 1.44, Math.sin(a) * 1.44, 0);
      dummy.updateMatrix();
      finTips.setMatrixAt(i, dummy.matrix);
    }
    fins.instanceMatrix.needsUpdate = true;
    finTips.instanceMatrix.needsUpdate = true;
    innerAssembly.add(fins, finTips);
    disposables.push(finGeo, tipGeo);
    master.add(innerAssembly);

    // 3. SIX RADIAL CLAMP BRACKETS & PRECISION ENERGY NODES
    const chassis = new THREE.Group();
    const bracketGeo = new THREE.BoxGeometry(0.68, 0.12, 0.22);
    const fastenerGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.26, 8);
    fastenerGeo.rotateX(Math.PI / 2);
    const emitterGeo = new THREE.SphereGeometry(0.048, 12, 12);
    disposables.push(bracketGeo, fastenerGeo, emitterGeo);

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const g = new THREE.Group();
      g.rotation.z = angle;

      const bracket = new THREE.Mesh(bracketGeo, darkTitaniumMat);
      bracket.position.set(1.66, 0, 0);
      g.add(bracket);

      const bolt = new THREE.Mesh(fastenerGeo, goldMat);
      bolt.position.set(1.72, 0, 0);
      g.add(bolt);

      const emitter = new THREE.Mesh(
        emitterGeo,
        i % 2 === 0 ? emitterVioletMat : emitterGoldMat
      );
      emitter.position.set(1.94, 0, 0.09);
      g.add(emitter);

      chassis.add(g);
    }
    master.add(chassis);

    // 4. OUTER SEGMENTED MECHANICAL ORBITAL RING (12 machined arc plates, clockwise)
    const outerAssembly = new THREE.Group();
    const segCount = 12;
    const segGeo = createArcSegmentGeometry(1.78, 2.08, (Math.PI * 2) / segCount - 0.14, 0.14);
    const outerTrimGeo = new THREE.TorusGeometry(2.12, 0.016, 10, 96);
    disposables.push(segGeo, outerTrimGeo);

    for (let i = 0; i < segCount; i++) {
      const a = (i / segCount) * Math.PI * 2;
      const seg = new THREE.Mesh(segGeo, i % 3 === 0 ? darkTitaniumMat : titaniumMat);
      seg.position.set(Math.cos(a) * 1.93, Math.sin(a) * 1.93, 0);
      seg.rotation.z = a;
      outerAssembly.add(seg);
    }
    const outerTrim = new THREE.Mesh(outerTrimGeo, goldMat);
    outerTrim.position.z = 0.07;
    outerAssembly.add(outerTrim);
    master.add(outerAssembly);

    // 5. GIMBALLED ORBITAL STABILIZER RING (Angled depth layer)
    const gimbal = new THREE.Group();
    gimbal.rotation.set(1.12, 0.36, 0);
    const gimbalRingGeo = new THREE.TorusGeometry(2.38, 0.032, 12, 96);
    const gimbalRing = new THREE.Mesh(gimbalRingGeo, titaniumMat);
    gimbal.add(gimbalRing);
    disposables.push(gimbalRingGeo);

    const orbNodeGeo = new THREE.BoxGeometry(0.16, 0.09, 0.09);
    const orbCoreGeo = new THREE.SphereGeometry(0.042, 10, 10);
    disposables.push(orbNodeGeo, orbCoreGeo);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const housing = new THREE.Mesh(orbNodeGeo, goldMat);
      housing.position.set(Math.cos(a) * 2.38, Math.sin(a) * 2.38, 0);
      housing.rotation.z = a;
      gimbal.add(housing);

      const coreDot = new THREE.Mesh(orbCoreGeo, emitterVioletMat);
      coreDot.position.set(Math.cos(a) * 2.38, Math.sin(a) * 2.38, 0.07);
      gimbal.add(coreDot);
    }
    master.add(gimbal);

    // 6. ANIMATED CIRCUIT PATHWAYS (Traveling GLSL pulses along radial traces)
    const circuitPositions: number[] = [];
    const circuitProgress: number[] = [];
    const traceCount = 12;
    const stepsPerTrace = 14;
    for (let i = 0; i < traceCount; i++) {
      const a = (i / traceCount) * Math.PI * 2;
      for (let s = 0; s < stepsPerTrace - 1; s++) {
        const t0 = s / (stepsPerTrace - 1);
        const t1 = (s + 1) / (stepsPerTrace - 1);
        const r0 = 0.94 + t0 * 1.12;
        const r1 = 0.94 + t1 * 1.12;
        circuitPositions.push(
          Math.cos(a) * r0, Math.sin(a) * r0, 0.14,
          Math.cos(a) * r1, Math.sin(a) * r1, 0.14
        );
        circuitProgress.push(t0, t1);
      }
    }
    const circuitGeo = new THREE.BufferGeometry();
    circuitGeo.setAttribute("position", new THREE.Float32BufferAttribute(circuitPositions, 3));
    circuitGeo.setAttribute("aProgress", new THREE.Float32BufferAttribute(circuitProgress, 1));
    const circuitMat = new THREE.ShaderMaterial({
      uniforms: { uTime },
      vertexShader: CIRCUIT_VERT,
      fragmentShader: CIRCUIT_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const circuits = new THREE.LineSegments(circuitGeo, circuitMat);
    master.add(circuits);
    disposables.push(circuitGeo, circuitMat);

    // 7. HOLOGRAPHIC FOREGROUND CALIBRATION RING
    const holoPositions: number[] = [];
    const holoTicks = 72;
    for (let i = 0; i < holoTicks; i++) {
      const a = (i / holoTicks) * Math.PI * 2;
      const rIn = 2.48;
      const rOut = i % 6 === 0 ? 2.66 : 2.55;
      holoPositions.push(
        Math.cos(a) * rIn, Math.sin(a) * rIn, 0.28,
        Math.cos(a) * rOut, Math.sin(a) * rOut, 0.28
      );
    }
    const holoGeo = new THREE.BufferGeometry();
    holoGeo.setAttribute("position", new THREE.Float32BufferAttribute(holoPositions, 3));
    const holoMat = new THREE.LineBasicMaterial({
      color: 0xa78bfa,
      transparent: true,
      opacity: 0.35,
    });
    const holoRing = new THREE.LineSegments(holoGeo, holoMat);
    master.add(holoRing);
    disposables.push(holoGeo, holoMat);

    // 8. CONTROLLED ORBITING DUST PARTICLES (Low density, deliberate feel)
    const pCount = isCompact ? 70 : 140;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const r = 1.6 + Math.random() * 1.45;
      const theta = Math.random() * Math.PI * 2;
      const z = (Math.random() - 0.5) * 1.6;
      pPos[i * 3] = Math.cos(theta) * r;
      pPos[i * 3 + 1] = Math.sin(theta) * r;
      pPos[i * 3 + 2] = z;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xc4b5fd,
      size: isCompact ? 0.035 : 0.032,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(pGeo, pMat);
    master.add(particles);
    disposables.push(pGeo, pMat);

    // ResizeObserver
    const handleResize = () => {
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 320;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
    };
    handleResize();
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Pointer parallax
    const targetRot = { x: 0.22, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5;
      const ny = (e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5;
      targetRot.y = nx * 0.45;
      targetRot.x = 0.22 + ny * 0.28;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    let rafId = 0;
    const clock = new THREE.Clock();

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();
      uTime.value = elapsed;

      if (!prefersReduced) {
        // Engineered, deliberate counter-rotation
        outerAssembly.rotation.z = -elapsed * 0.12; // clockwise
        innerAssembly.rotation.z = elapsed * 0.26; // counterclockwise
        cage.rotation.y = elapsed * 0.3;
        cage.rotation.x = -elapsed * 0.16;
        gimbal.rotation.y = 0.36 + elapsed * 0.14;
        gimbal.rotation.z = elapsed * 0.08;
        holoRing.rotation.z = -elapsed * 0.06;
        particles.rotation.z = elapsed * 0.035;
        coreLight.intensity = 2.8 + Math.sin(elapsed * 2.2) * 0.65;
      }

      master.rotation.y += (targetRot.y - master.rotation.y) * 0.05;
      master.rotation.x += (targetRot.x - master.rotation.x) * 0.05;

      renderer.render(scene, camera);
      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      for (const d of disposables) d.dispose();
      renderer.dispose();
    };
  }, [size, interactive]);

  return (
    <div
      className={cn("group relative h-full w-full select-none", className)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {fallback ? (
        <StaticReactorFallback readiness={readiness} />
      ) : (
        <div
          ref={containerRef}
          onClick={() => interactive && setExpanded((v) => !v)}
          role={interactive ? "button" : undefined}
          tabIndex={interactive ? 0 : undefined}
          onKeyDown={(e) => {
            if (interactive && (e.key === "Enter" || e.key === " ")) {
              e.preventDefault();
              setExpanded((v) => !v);
            }
          }}
          aria-label="ALUMNEX mechanical intelligence reactor — click for telemetry"
          className={cn(
            "relative h-full w-full",
            interactive && "cursor-pointer focus:outline-none"
          )}
        />
      )}

      {/* Subtle hover caption */}
      {label && !expanded && (
        <div
          className={cn(
            "pointer-events-none absolute bottom-2 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-sm border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] backdrop-blur-md transition-colors",
            hovered
              ? "border-violet-electric/50 bg-obsidian/90 text-violet-electric"
              : "border-white/10 bg-obsidian/80 text-silver"
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-violet-electric shadow-violet-sm" />
          <span>{label}</span>
        </div>
      )}

      {/* Click-to-expand reactor telemetry panel */}
      {expanded && (
        <div className="absolute inset-x-4 bottom-4 z-20 rounded-lg border border-amethyst/40 bg-obsidian/95 p-4 text-left shadow-elevated backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-violet-electric">
              Reactor Telemetry
            </span>
            <button
              onClick={() => setExpanded(false)}
              className="text-silver hover:text-ivory"
              aria-label="Close telemetry"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3 font-mono text-[11px]">
            <div>
              <span className="text-silver">Plasma Chamber</span>
              <p className="text-ivory">NOMINAL · AMETHYST</p>
            </div>
            <div>
              <span className="text-silver">Stator Assembly</span>
              <p className="text-champagne">24-FIN COUNTER-ROT</p>
            </div>
            <div>
              <span className="text-silver">Circuit Sync</span>
              <p className="text-violet-electric">12 RADIAL TRACES</p>
            </div>
            <div>
              <span className="text-silver">
                {readiness !== undefined ? "Career Readiness" : "Eligibility Engine"}
              </span>
              <p className="text-ivory">
                {readiness !== undefined ? `${readiness}% INDEXED` : "DETERMINISTIC"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
