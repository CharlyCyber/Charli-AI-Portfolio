'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { isCoarsePointer, refineTierWithGL } from '@/lib/perf';

import './squares.css';

export interface SquaresProps {
  /** Aspect ratio (width/height) of each square. */
  squareAspectRatio?: number;
  /** Gap between squares in px. */
  gridGap?: number;
  /** Fixed width — defaults to the parent size. */
  width?: number;
  /** Fixed height — defaults to the parent size. */
  height?: number;
  /** How far squares rise towards the camera (px). */
  depth?: number;
  /** Animation speed multiplier. */
  speed?: number;
  /** Camera tilt in degrees — the subtle 3D perspective. */
  angleThreshold?: number;
  /** Easing factor for the rise/fall transitions (0–1). */
  ease?: number;
  /** Row count — derived from the container when omitted. */
  rows?: number;
  /** Column count — derived from the container when omitted. */
  columns?: number;
  /** Square size in px — overrides `columns`. */
  squareSize?: number;
  /** Base color of the squares. */
  color?: string;
  /** Color the squares take near the cursor. */
  hoverColor?: string;
  /** Outline color of the squares (supports rgba). */
  outlineColor?: string;
  /** Keeps a virtual pointer moving when the visitor is idle. */
  autoAnimate?: boolean;
  /** Tints the square faces near the cursor. */
  faceHover?: boolean;
  /** Corner radius of each square in px. */
  cornerRadius?: number;
  className?: string;
}

const DEFAULTS = {
  squareAspectRatio: 1,
  gridGap: 0,
  depth: 200,
  speed: 0.5,
  angleThreshold: 12,
  ease: 0.05,
  color: '#101214',
  hoverColor: '#c8f24e',
  outlineColor: 'rgba(243,242,237,0.14)',
  autoAnimate: true,
  faceHover: true,
  cornerRadius: 4
};

/** Parse a CSS color into a THREE.Color plus its alpha channel. */
const parseOutline = (value: string): { color: THREE.Color; opacity: number } => {
  const match = value.match(/rgba?\(([^)]+)\)/i);
  if (match) {
    const parts = match[1].split(',').map(p => parseFloat(p.trim()));
    const color = new THREE.Color(parts[0] / 255, parts[1] / 255, parts[2] / 255);
    return { color, opacity: Number.isFinite(parts[3]) ? parts[3] : 1 };
  }
  return { color: new THREE.Color(value), opacity: 1 };
};

export default function Squares({
  squareAspectRatio = DEFAULTS.squareAspectRatio,
  gridGap = DEFAULTS.gridGap,
  width,
  height,
  depth = DEFAULTS.depth,
  speed = DEFAULTS.speed,
  angleThreshold = DEFAULTS.angleThreshold,
  ease = DEFAULTS.ease,
  rows,
  columns,
  squareSize,
  color = DEFAULTS.color,
  hoverColor = DEFAULTS.hoverColor,
  outlineColor = DEFAULTS.outlineColor,
  autoAnimate = DEFAULTS.autoAnimate,
  faceHover = DEFAULTS.faceHover,
  cornerRadius = DEFAULTS.cornerRadius,
  className
}: SquaresProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let disposed = false;
    let renderer: THREE.WebGLRenderer | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let resizeTimer: number | undefined;
    let raf = 0;
    let visible = false;
    let cleanupScene: (() => void) | null = null;
    let wakeScene: (() => void) | null = null;
    let lastW = 0;
    let lastH = 0;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const build = () => {
      if (disposed) return;
      const w = width ?? mount.clientWidth;
      const h = height ?? mount.clientHeight;
      if (!w || !h) return;
      lastW = w;
      lastH = h;

      /* ------------------------------------------------ scene & camera */
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(50, w / h, 10, 2000);

      const fovRad = THREE.MathUtils.degToRad(25); // half of the 50° fov
      const fitDistance = h / 2 / Math.tan(fovRad);
      const tilt = THREE.MathUtils.degToRad(angleThreshold);
      const distance = fitDistance * 1.16 + depth * 0.22;
      const baseCamX = 0;
      const baseCamY = -Math.sin(tilt) * distance;
      const baseCamZ = Math.cos(tilt) * distance;
      camera.position.set(baseCamX, baseCamY, baseCamZ);
      camera.lookAt(0, 0, 0);

      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      } catch {
        return;
      }
      const tier = refineTierWithGL(renderer.getContext());
      const maxDpr = tier === 'low' ? 1 : tier === 'mid' ? 1.25 : 1.5;
      /* updateStyle=false: el tamaño visible lo dicta squares.css
         (100 % × 100 %), así un cambio mínimo de alto solo estira el
         lienzo en vez de obligar a reconstruir la escena. */
      renderer.setSize(w, h, false);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      mount.appendChild(renderer.domElement);

      /* ------------------------------------------------ batched/instanced geometry
         2 draw calls totales (1 InstancedMesh + 1 LineSegments unificado)
         en lugar de cientos de objetos Mesh + LineSegments individuales. */
      const cellWidth = squareSize ?? w / (columns ?? Math.max(4, Math.round(w / 48)));
      const cellHeight = cellWidth / squareAspectRatio;
      const gridRows = rows ?? Math.ceil(h / cellHeight) + 2;
      const gridColumns = columns ?? Math.ceil(w / cellWidth) + 2;
      const gridWidth = gridColumns * cellWidth + (gridColumns - 1) * gridGap;
      const gridHeight = gridRows * cellHeight + (gridRows - 1) * gridGap;
      const count = gridRows * gridColumns;

      const radius = Math.max(0, Math.min(cornerRadius, cellWidth / 2, cellHeight / 2));
      const shape = new THREE.Shape();
      const hw = cellWidth / 2;
      const hh = cellHeight / 2;
      shape.moveTo(-hw + radius, -hh);
      shape.lineTo(hw - radius, -hh);
      shape.quadraticCurveTo(hw, -hh, hw, -hh + radius);
      shape.lineTo(hw, hh - radius);
      shape.quadraticCurveTo(hw, hh, hw - radius, hh);
      shape.lineTo(-hw + radius, hh);
      shape.quadraticCurveTo(-hw, hh, -hw, hh - radius);
      shape.lineTo(-hw, -hh + radius);
      shape.quadraticCurveTo(-hw, -hh, -hw + radius, -hh);

      const squareGeometry = new THREE.ShapeGeometry(shape, tier === 'low' ? 4 : 6);
      const edgeTemplate = new THREE.EdgesGeometry(squareGeometry, 15);
      const templatePos = edgeTemplate.attributes.position.array as Float32Array;
      const vertsPerCell = edgeTemplate.attributes.position.count;

      const baseColor = new THREE.Color(color);
      const hotColor = new THREE.Color(hoverColor);
      const tmpColor = new THREE.Color();
      const dummyMatrix = new THREE.Matrix4();

      const faceMaterial = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        side: THREE.DoubleSide
      });
      const instancedMesh = new THREE.InstancedMesh(squareGeometry, faceMaterial, count);
      instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      instancedMesh.frustumCulled = false;

      const cellX = new Float32Array(count);
      const cellY = new Float32Array(count);
      const currentZ = new Float32Array(count);

      const batchedEdgeArray = new Float32Array(count * vertsPerCell * 3);
      let idx = 0;
      for (let row = 0; row < gridRows; row++) {
        for (let col = 0; col < gridColumns; col++) {
          const cx = -gridWidth / 2 + cellWidth / 2 + col * (cellWidth + gridGap);
          const cy = gridHeight / 2 - cellHeight / 2 - row * (cellHeight + gridGap);
          cellX[idx] = cx;
          cellY[idx] = cy;
          dummyMatrix.makeTranslation(cx, cy, 0);
          instancedMesh.setMatrixAt(idx, dummyMatrix);
          instancedMesh.setColorAt(idx, baseColor);

          const baseOut = idx * vertsPerCell * 3;
          for (let v = 0; v < vertsPerCell; v++) {
            const v3 = v * 3;
            batchedEdgeArray[baseOut + v3] = templatePos[v3] + cx;
            batchedEdgeArray[baseOut + v3 + 1] = templatePos[v3 + 1] + cy;
            batchedEdgeArray[baseOut + v3 + 2] = templatePos[v3 + 2];
          }
          idx++;
        }
      }
      instancedMesh.instanceMatrix.needsUpdate = true;
      if (instancedMesh.instanceColor) {
        instancedMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
        instancedMesh.instanceColor.needsUpdate = true;
      }
      scene.add(instancedMesh);

      const batchedEdgeGeometry = new THREE.BufferGeometry();
      const batchedEdgeAttr = new THREE.BufferAttribute(batchedEdgeArray, 3);
      batchedEdgeAttr.setUsage(THREE.DynamicDrawUsage);
      batchedEdgeGeometry.setAttribute('position', batchedEdgeAttr);

      const { color: outlineRGB, opacity: outlineOpacity } = parseOutline(outlineColor);
      const edgeMaterial = new THREE.LineBasicMaterial({
        color: outlineRGB,
        transparent: true,
        opacity: outlineOpacity,
        depthWrite: false
      });
      const batchedEdges = new THREE.LineSegments(batchedEdgeGeometry, edgeMaterial);
      batchedEdges.frustumCulled = false;
      scene.add(batchedEdges);

      edgeTemplate.dispose();

      /* ------------------------------------------------ pointer */
      const raycaster = new THREE.Raycaster();
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
      const ndc = new THREE.Vector2();
      const hit = new THREE.Vector3();
      const pointer = new THREE.Vector3(9999, 9999, 0);
      const camNdc = { x: 0, y: 0 };
      let lastMove = 0;
      let hasPointer = false;

      const onPointerMove = (event: PointerEvent) => {
        if (!visible || document.hidden) return;
        const rect = mount.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const inside =
          event.clientX >= rect.left &&
          event.clientX <= rect.right &&
          event.clientY >= rect.top &&
          event.clientY <= rect.bottom;
        if (inside) {
          ndc.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
          ndc.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
          camNdc.x = ndc.x;
          camNdc.y = ndc.y;
          raycaster.setFromCamera(ndc, camera);
          if (raycaster.ray.intersectPlane(plane, hit)) {
            pointer.copy(hit);
          } else {
            pointer.set(9999, 9999, 0);
          }
          lastMove = performance.now();
          hasPointer = true;
        } else if (hasPointer) {
          pointer.set(9999, 9999, 0);
          hasPointer = false;
        }
      };

      window.addEventListener('pointermove', onPointerMove, { passive: true });

      /* ------------------------------------------------ animation loop */
      const influence = Math.max(cellWidth, cellHeight) * 2.6;
      const influenceSq = influence * influence;
      const matrixArray = instancedMesh.instanceMatrix.array as Float32Array;
      let previous = performance.now();
      const lastPointer = new THREE.Vector3(9999, 9999, 0);
      let colorFrame = 0;
      /* Móvil / gama baja: la malla vive de fondo tras un velo oscuro;
         a 30 fps se ve igual y deja respirar a la GPU del teléfono. */
      const frameFloor = tier === 'low' || isCoarsePointer() ? 1000 / 30 : 0;

      const tick = (now: number) => {
        raf = 0;
        if (disposed || !visible || document.hidden) return;

        if (frameFloor && now - previous < frameFloor) {
          raf = requestAnimationFrame(tick);
          return;
        }
        const dt = Math.min(now - previous, 50) / (1000 / 60); // in 60fps frames
        previous = now;

        if (autoAnimate && !reducedMotion && now - lastMove > 2200) {
          // idle → a virtual pointer roams the grid so it never sleeps
          const t = now * 0.00035 * (0.6 + speed);
          pointer.set(
            Math.sin(t) * gridWidth * 0.36,
            Math.sin(t * 1.35 + 1.6) * gridHeight * 0.32,
            0
          );
          camNdc.x = pointer.x / (gridWidth / 2);
          camNdc.y = pointer.y / (gridHeight / 2);
        }

        const step = Math.min(1, ease * dt * speed * 2.4);
        let zDirty = false;
        let colorDirty = false;
        /* v1.53 — sólo recalcular el color de las celdas cuando el
           puntero virtual/real se mueve o algo se está elevando. Antes
           se hacía setColorAt(count) en TODOS los frames y se subía
           instanceColor completo a la GPU aunque nada cambiara: era el
           gasto principal de esta malla en móvil. */
        /* El puntero virtual del modo inactivo deriva ~0,2 px por
           frame: con un umbral de 1,5 px el color se recalcula unas
           10 veces menos y el resultado es indistinguible. */
        const moved =
          Math.abs(pointer.x - lastPointer.x) + Math.abs(pointer.y - lastPointer.y) > 1.5;
        if (moved) lastPointer.copy(pointer);
        const recolor = moved || colorFrame < 2;

        for (let i = 0; i < count; i++) {
          let proximity = 0;
          const dx = cellX[i] - pointer.x;
          const dy = cellY[i] - pointer.y;
          const distanceSq = dx * dx + dy * dy;
          if (distanceSq < influenceSq) {
            proximity = 1 - Math.sqrt(distanceSq) / influence;
            proximity = proximity * proximity * (3 - 2 * proximity); // smoothstep
          }
          const targetZ = reducedMotion ? 0 : depth * proximity;
          const prevZ = currentZ[i];
          const nextZ = prevZ + (targetZ - prevZ) * step;
          if (Math.abs(nextZ - prevZ) > 0.005) {
            currentZ[i] = nextZ;
            matrixArray[i * 16 + 14] = nextZ;
            const baseOut = i * vertsPerCell * 3 + 2;
            for (let v = 0; v < vertsPerCell; v++) {
              batchedEdgeArray[baseOut + v * 3] = nextZ;
            }
            zDirty = true;
          }
          if (faceHover && recolor) {
            tmpColor.copy(baseColor).lerp(hotColor, proximity * 0.9);
            instancedMesh.setColorAt(i, tmpColor);
            colorDirty = true;
          }
        }
        if (recolor) colorFrame += 1;

        if (zDirty) {
          instancedMesh.instanceMatrix.needsUpdate = true;
          batchedEdgeAttr.needsUpdate = true;
        }
        if (colorDirty && instancedMesh.instanceColor) {
          instancedMesh.instanceColor.needsUpdate = true;
        }

        // gentle parallax — the camera leans with the pointer
        const camStep = Math.min(1, 0.04 * dt);
        camera.position.x += (baseCamX + camNdc.x * 26 - camera.position.x) * camStep;
        camera.position.y += (baseCamY + camNdc.y * 18 - camera.position.y) * camStep;
        camera.lookAt(0, 0, 0);

        renderer?.render(scene, camera);
        raf = requestAnimationFrame(tick);
      };

      const startLoop = () => {
        if (disposed || reducedMotion || raf || !visible || document.hidden) return;
        previous = performance.now();
        raf = requestAnimationFrame(tick);
      };

      renderer.render(scene, camera);
      startLoop();
      wakeScene = startLoop;

      cleanupScene = () => {
        cancelAnimationFrame(raf);
        raf = 0;
        wakeScene = null;
        window.removeEventListener('pointermove', onPointerMove);
        faceMaterial.dispose();
        edgeMaterial.dispose();
        batchedEdgeGeometry.dispose();
        squareGeometry.dispose();
        instancedMesh.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === mount) {
          mount.removeChild(renderer.domElement);
        }
        renderer = null;
      };
    };

    /* ------------------------------------------------ observers */
    intersectionObserver = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !document.hidden) wakeScene?.();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    intersectionObserver.observe(mount);

    const onVisibility = () => {
      if (visible && !document.hidden) wakeScene?.();
      else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    build();

    resizeObserver = new ResizeObserver(() => {
      if (disposed) return;
      const nextW = width ?? mount.clientWidth;
      const nextH = height ?? mount.clientHeight;
      if (Math.abs(nextW - lastW) < 2 && Math.abs(nextH - lastH) < 2) return;
      /* CHARLI v1.52: los cambios mínimos de SOLO alto (< 10 %, p. ej.
         el texto del bloque al cambiar de idioma) no reconstruyen la
         escena — crear un WebGLRenderer nuevo y compilar shaders
         congelaba el sitio. El lienzo se estira por CSS y el
         raycasting sigue exacto (normaliza con el rect real). */
      if (
        Math.abs(nextW - lastW) < 2 &&
        lastH > 0 &&
        Math.abs(nextH - lastH) / lastH < 0.1
      ) {
        window.clearTimeout(resizeTimer);
        return;
      }
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (disposed || !cleanupScene) return;
        cleanupScene();
        cleanupScene = null;
        build();
      }, 220);
    });
    resizeObserver.observe(mount);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(resizeTimer);
      document.removeEventListener('visibilitychange', onVisibility);
      cleanupScene?.();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
    };
  }, [
    squareAspectRatio,
    gridGap,
    width,
    height,
    depth,
    speed,
    angleThreshold,
    ease,
    rows,
    columns,
    squareSize,
    color,
    hoverColor,
    outlineColor,
    autoAnimate,
    faceHover,
    cornerRadius
  ]);

  return <div ref={mountRef} className={`squares ${className ?? ''}`.trim()} aria-hidden="true" />;
}
