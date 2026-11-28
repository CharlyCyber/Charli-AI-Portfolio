"use client";

/* ────────────────────────────────────────────────────────────────
   ScrollStroke — «El trazo que sigue el scroll» (v3: fusionado).
   Efecto Skiper 19 (Skiper UI, @gurvinder-singh02; inspirado en
   comgio.ai). Solo la línea que se dibuja con el scroll — fusionada
   a «Quién soy» (nace en 05 · DISEÑO) y «Proyectos destacados».

   Optimizaciones de rendimiento móvil (sin alterar nada visual):
   · Geometría y coordenadas de documento cacheadas vía ResizeObserver
     (cero llamadas a getBoundingClientRect() durante el scroll → cero
     reflows síncronos en el hilo principal).
   · Activación acotada por IntersectionObserver: fuera de las
     secciones envueltas no corre ningún rAF ni temporizador.
   · En reposo (scrollY sin cambios) el coste por fotograma es cero.
   ──────────────────────────────────────────────────────────────── */

import { useEffect, useRef, type ReactNode } from "react";

const STROKE_PATH =
  "M876.605 394.131C788.982 335.917 696.198 358.139 691.836 416.303C685.453 501.424 853.722 498.43 941.95 409.714C1016.1 335.156 1008.64 186.907 906.167 142.846C807.014 100.212 712.699 198.494 789.049 245.127C889.053 306.207 986.062 116.979 840.548 43.3233C743.932 -5.58141 678.027 57.1682 672.279 112.188C666.53 167.208 712.538 172.943 736.353 163.088C760.167 153.234 764.14 120.924 746.651 93.3868C717.461 47.4252 638.894 77.8642 601.018 116.979C568.164 150.908 557 201.079 576.467 246.924C593.342 286.664 630.24 310.55 671.68 302.614C756.114 286.446 729.747 206.546 681.86 186.442C630.54 164.898 492 209.318 495.026 287.644C496.837 334.494 518.402 366.466 582.455 367.287C680.013 368.538 771.538 299.456 898.634 292.434C1007.02 286.446 1192.67 309.384 1242.36 382.258C1266.99 418.39 1273.65 443.108 1247.75 474.477C1217.32 511.33 1149.4 511.259 1096.84 466.093C1044.29 420.928 1029.14 380.576 1033.97 324.172C1038.31 273.428 1069.55 228.986 1117.2 216.384C1152.2 207.128 1188.29 213.629 1194.45 245.127C1201.49 281.062 1132.22 280.104 1100.44 272.673C1065.32 264.464 1044.22 234.837 1032.77 201.413C1019.29 162.061 1029.71 131.126 1056.44 100.965C1086.19 67.4032 1143.96 54.5526 1175.78 86.1513C1207.02 117.17 1186.81 143.379 1156.22 166.691C1112.57 199.959 1052.57 186.238 999.784 155.164C957.312 130.164 899.171 63.7054 931.284 26.3214C952.068 2.12513 996.288 3.87363 1007.22 43.58C1018.15 83.2749 1003.56 122.644 975.969 163.376C948.377 204.107 907.272 255.122 913.558 321.045C919.727 385.734 990.968 497.068 1063.84 503.35C1111.46 507.456 1166.79 511.984 1175.68 464.527C1191.52 379.956 1101.26 334.985 1030.29 377.017C971.109 412.064 956.297 483.647 953.797 561.655C947.587 755.413 1197.56 941.828 936.039 1140.66C745.771 1285.32 321.926 950.737 134.536 1202.19C-6.68295 1391.68 -53.4837 1655.38 131.935 1760.5C478.381 1956.91 1124.19 1515 1201.28 1997.83C1273.66 2451.23 100.805 1864.7 303.794 2668.89";

const VB_X = -20;
const VB_Y = -12;
const VB_W = 1298;
const VB_H = 2702;

const ARC_SAMPLES = 600;
const TIP_ANCHOR_VH = 0.3;
const STROKE_PX = 8;

function buildPixelPath(d: string, w: number, h: number): string {
  const sx = w / VB_W;
  const sy = h / VB_H;
  const commands = d.match(/[MCAZ][^MCAZ]*/g) ?? [];
  return commands
    .map((cmd) => {
      const letter = cmd[0];
      const nums =
        cmd
          .slice(1)
          .match(/-?\d*\.?\d+(?:[eE][-+]?\d+)?/g)
          ?.map(Number) ?? [];
      const out: string[] = [];
      for (let i = 0; i + 1 < nums.length; i += 2) {
        const x = (nums[i] - VB_X) * sx;
        const y = (nums[i + 1] - VB_Y) * sy;
        out.push(x.toFixed(2), y.toFixed(2));
      }
      return letter + out.join(" ");
    })
    .join("");
}

export function ScrollStroke({ children }: { children: ReactNode }) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pathRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const wrapper = wrapperRef.current;
    const overlay = overlayRef.current;
    const svg = svgRef.current;
    const path = pathRef.current;
    if (!wrapper || !overlay || !svg || !path) return;

    const section = wrapper.querySelector<HTMLElement>(
      "#quien-soy > section",
    );
    const lastSlide = wrapper.querySelector<HTMLElement>(
      "#quien-soy > section > ul > li:last-child",
    );
    if (!section || !lastSlide) return;

    let geoW = 0;
    let geoH = 0;
    let yStart = 0;
    const prefixMax = new Float64Array(ARC_SAMPLES + 1);

    /* Métricas cacheadas en coordenadas de documento (independientes del scroll) */
    let overlayDocTop = 0;
    let overlayH = 0;
    let dirty = true;

    const rebuild = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;
      if (Math.abs(w - geoW) < 1 && Math.abs(h - geoH) < 1) return;
      geoW = w;
      geoH = h;
      path.setAttribute("d", buildPixelPath(STROKE_PATH, w, h));
      const total = path.getTotalLength();
      let running = -Infinity;
      for (let i = 0; i <= ARC_SAMPLES; i++) {
        const y = path.getPointAtLength((total * i) / ARC_SAMPLES).y;
        if (y > running) running = y;
        prefixMax[i] = running;
      }
      yStart = path.getPointAtLength(0).y;
    };

    let disposed = false;
    let last = "";
    let lastTop = "";
    let lastSy = -1;
    let lastVh = -1;
    let rafPending = 0;
    let measureRaf = 0;
    let timerId: number | null = null;
    let nearViewport = true;

    const measureLayout = () => {
      measureRaf = 0;
      if (disposed) return;
      const sy = window.scrollY;
      const sectionRect = section.getBoundingClientRect();
      const slideH = lastSlide.getBoundingClientRect().height;
      const wrapperRect = wrapper.getBoundingClientRect();
      const topPx = Math.round(sectionRect.bottom - slideH - wrapperRect.top);
      const nextTop = `${topPx}px`;
      if (nextTop !== lastTop) {
        lastTop = nextTop;
        overlay.style.top = nextTop;
      }
      overlayDocTop = wrapperRect.top + sy + topPx;
      overlayH = Math.max(0, wrapperRect.height - topPx);
      rebuild(wrapperRect.width, overlayH);
      dirty = true;
      paint();
    };

    const scheduleMeasure = () => {
      if (disposed || measureRaf) return;
      measureRaf = requestAnimationFrame(measureLayout);
    };

    const paint = () => {
      rafPending = 0;
      if (disposed) return;
      const sy = window.scrollY;
      const vh = window.innerHeight;
      if (!dirty && sy === lastSy && vh === lastVh) return;
      dirty = false;
      lastSy = sy;
      lastVh = vh;

      const rectTop = overlayDocTop - sy;
      let p: number;
      if (overlayH > vh) {
        p = Math.min(1, Math.max(0, -rectTop / (overlayH - vh)));
      } else {
        p = rectTop < 0 ? 1 : 0;
      }

      let f = p;
      if (overlayH > 0) {
        const yThresh = vh * TIP_ANCHOR_VH - rectTop;
        if (yThresh > yStart) {
          let lo = 0;
          let hi = ARC_SAMPLES;
          while (lo < hi) {
            const mid = (lo + hi) >> 1;
            if (prefixMax[mid] >= yThresh) hi = mid;
            else lo = mid + 1;
          }
          f = lo >= ARC_SAMPLES ? 1 : Math.max(f, lo / ARC_SAMPLES);
        }
      }

      const next = (1 - f).toFixed(4);
      if (next !== last) {
        last = next;
        path.style.strokeDashoffset = next;
      }
    };

    const onScroll = () => {
      if (!nearViewport || rafPending || disposed) return;
      rafPending = requestAnimationFrame(paint);
    };

    const startFallbackTimer = () => {
      if (timerId !== null) return;
      /* Respaldo ligero solo cuando el tramo está cerca del viewport
         y únicamente si scrollY cambió sin disparar el rAF previo. */
      timerId = window.setInterval(() => {
        if (!nearViewport || document.hidden) return;
        if (window.scrollY !== lastSy || window.innerHeight !== lastVh) {
          paint();
        }
      }, 90);
    };

    const stopFallbackTimer = () => {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };

    const ro = new ResizeObserver(scheduleMeasure);
    ro.observe(wrapper);
    ro.observe(section);
    ro.observe(lastSlide);
    if (document.body) ro.observe(document.body);

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          nearViewport = entry.isIntersecting;
          if (nearViewport) {
            startFallbackTimer();
            scheduleMeasure();
          } else {
            stopFallbackTimer();
          }
        }
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(wrapper);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    window.addEventListener("load", scheduleMeasure);
    document.addEventListener("visibilitychange", scheduleMeasure);

    measureLayout();
    startFallbackTimer();

    return () => {
      disposed = true;
      if (rafPending) cancelAnimationFrame(rafPending);
      if (measureRaf) cancelAnimationFrame(measureRaf);
      stopFallbackTimer();
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scheduleMeasure);
      window.removeEventListener("load", scheduleMeasure);
      document.removeEventListener("visibilitychange", scheduleMeasure);
    };
  }, []);

  return (
    <div ref={wrapperRef} className="relative">
      {children}

      <div
        ref={overlayRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-30"
        style={{ top: "75%" }}
      >
        <svg
          ref={svgRef}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="block h-full w-full"
        >
          <path
            ref={pathRef}
            pathLength={1}
            stroke="#c8f24e"
            strokeWidth={STROKE_PX}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray="1"
            style={{ strokeDashoffset: "1" }}
          />
        </svg>
      </div>
    </div>
  );
}
