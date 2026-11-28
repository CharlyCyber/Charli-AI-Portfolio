/* ────────────────────────────────────────────────────────────────
   Utilidades de rendimiento adaptativo (móviles de gama baja/media)
   Sin alterar ningún elemento visual, texto, animación ni diseño:
   clasifica las capacidades reales del dispositivo (GPU/RAM/CPU/red)
   y agrupa observadores y relojes compartidos para no saturar el
   hilo principal ni la GPU móvil.
   ──────────────────────────────────────────────────────────────── */

export type DeviceTier = "low" | "mid" | "high";

type NavigatorPerf = Navigator & {
  deviceMemory?: number;
  connection?: {
    saveData?: boolean;
    effectiveType?: string;
  };
};

let cachedTier: DeviceTier | null = null;
let cachedRendererTier: DeviceTier | null = null;

/* GPUs móviles de entrada / gama baja o renderizadores por software */
const LOW_GPU_RE =
  /mali-g31|mali-g51|mali-g52|mali-g57|mali-t|mali-4|powervr|img\s|adreno[^0-9]*(3\d\d|4\d\d|5\d\d|61\d|620|710)\b|xclipse\s*530|swiftshader|llvmpipe|software/i;

/* GPUs móviles de gama media */
const MID_GPU_RE =
  /mali-g68|mali-g71|mali-g72|mali-g76|mali-g77|mali-g78|mali-g610|adreno[^0-9]*(630|64\d|650|660|72\d|73\d)\b|xclipse\s*920/i;

/* GPUs móviles tope de gama */
const HIGH_MOBILE_GPU_RE =
  /adreno[^0-9]*(740|750|8\d\d)\b|immortalis|mali-g715|mali-g720|mali-g925/i;

export function isCoarsePointer(): boolean {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(pointer: coarse)").matches ||
    (navigator.maxTouchPoints > 0 && window.innerWidth < 900)
  );
}

/** Detecta la gama real del dispositivo sin crear contextos WebGL extra. */
export function getDeviceTier(): DeviceTier {
  if (typeof window === "undefined") return "high";
  if (cachedRendererTier) return cachedRendererTier;
  if (cachedTier) return cachedTier;

  const nav = navigator as NavigatorPerf;
  const cores = nav.hardwareConcurrency || 8;
  const memory = nav.deviceMemory;
  const conn = nav.connection;
  const coarse = isCoarsePointer();

  if (
    conn?.saveData ||
    conn?.effectiveType === "slow-2g" ||
    conn?.effectiveType === "2g"
  ) {
    cachedTier = "low";
    return cachedTier;
  }

  if (cores <= 4 || (memory !== undefined && memory <= 3)) {
    cachedTier = "low";
    return cachedTier;
  }

  if (coarse) {
    /* La mayoría de Android de gama baja/media declaran 8 núcleos
       (2×A75 + 6×A55) y 4–6 GB de RAM; iOS oculta deviceMemory. */
    if (
      (memory !== undefined && memory <= 4) ||
      conn?.effectiveType === "3g" ||
      (cores <= 6 && !/Apple/i.test(navigator.vendor || ""))
    ) {
      cachedTier = "low";
    } else if (memory !== undefined && memory >= 12 && cores >= 8) {
      cachedTier = "high";
    } else {
      cachedTier = "mid";
    }
    return cachedTier;
  }

  if (memory !== undefined && memory <= 4) {
    cachedTier = "mid";
    return cachedTier;
  }

  cachedTier = cores >= 6 ? "high" : "mid";
  return cachedTier;
}

/** Afina la clasificación aprovechando un contexto WebGL ya creado. */
export function refineTierWithGL(
  gl: WebGLRenderingContext | WebGL2RenderingContext,
): DeviceTier {
  if (cachedRendererTier) return cachedRendererTier;
  const base = getDeviceTier();
  try {
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const raw = String(
      (dbg
        ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)
        : gl.getParameter(gl.RENDERER)) || "",
    );
    if (LOW_GPU_RE.test(raw)) {
      cachedRendererTier = "low";
      return "low";
    }
    if (MID_GPU_RE.test(raw)) {
      cachedRendererTier = base === "low" ? "low" : "mid";
      return cachedRendererTier;
    }
    if (isCoarsePointer() && HIGH_MOBILE_GPU_RE.test(raw) && base !== "low") {
      cachedRendererTier = "high";
      return "high";
    }
  } catch {
    /* Algunos navegadores restringen el parámetro de renderer */
  }
  cachedRendererTier = base;
  return base;
}

/* ── Pool compartido de IntersectionObserver ───────────────────
   Agrupa decenas/cientos de elementos bajo un único observador
   nativo por combinación de rootMargin/threshold. */
type ObserverCallback = (isIntersecting: boolean) => void;

type SharedObserverBucket = {
  observer: IntersectionObserver;
  callbacks: Map<Element, Set<ObserverCallback>>;
};

const observerBuckets = new Map<string, SharedObserverBucket>();

export type ObserveOptions =
  | string
  | {
      rootMargin?: string;
      threshold?: number;
    };

export function observeIntersection(
  el: Element,
  callback: ObserverCallback,
  options: ObserveOptions = "0px",
  thresholdArg = 0,
): () => void {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") {
    callback(true);
    return () => {};
  }

  const rootMargin =
    typeof options === "string" ? options : options.rootMargin ?? "0px";
  const threshold =
    typeof options === "string" ? thresholdArg : options.threshold ?? 0;

  const key = `${rootMargin}|${threshold}`;
  let bucket = observerBuckets.get(key);
  if (!bucket) {
    const callbacks = new Map<Element, Set<ObserverCallback>>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const set = callbacks.get(entry.target);
          if (!set) continue;
          const visible = entry.isIntersecting;
          set.forEach((cb) => cb(visible));
        }
      },
      { rootMargin, threshold },
    );
    bucket = { observer, callbacks };
    observerBuckets.set(key, bucket);
  }

  let set = bucket.callbacks.get(el);
  if (!set) {
    set = new Set();
    bucket.callbacks.set(el, set);
    bucket.observer.observe(el);
  }
  set.add(callback);

  return () => {
    const currentSet = bucket?.callbacks.get(el);
    if (!currentSet) return;
    currentSet.delete(callback);
    if (currentSet.size === 0) {
      bucket!.callbacks.delete(el);
      bucket!.observer.unobserve(el);
    }
  };
}

/* ── Reloj compartido para efectos de texto (SpecialText) ───────
   Sustituye 25+ bucles rAF + setInterval simultáneos por UN solo
   latido compartido que se apaga automáticamente en reposo. */
type TickJob = (now: number) => void;

const decodeJobs = new Set<TickJob>();
let decodeRaf = 0;
let decodeInterval: number | null = null;
let lastDecodeRafAt = 0;

function stopDecodeClock() {
  if (decodeRaf) {
    cancelAnimationFrame(decodeRaf);
    decodeRaf = 0;
  }
  if (decodeInterval !== null) {
    window.clearInterval(decodeInterval);
    decodeInterval = null;
  }
}

function runDecodeJobs(now: number) {
  if (decodeJobs.size === 0) {
    stopDecodeClock();
    return;
  }
  decodeJobs.forEach((job) => job(now));
  if (decodeJobs.size === 0) stopDecodeClock();
}

function startDecodeClock() {
  if (typeof window === "undefined" || decodeInterval !== null) return;
  const rafTick = () => {
    const now = performance.now();
    lastDecodeRafAt = now;
    runDecodeJobs(now);
    if (decodeJobs.size > 0) {
      decodeRaf = requestAnimationFrame(rafTick);
    } else {
      decodeRaf = 0;
    }
  };
  decodeRaf = requestAnimationFrame(rafTick);
  /* Respaldo para entornos embebidos donde rAF esté frenado:
     no hace nada si rAF ya está corriendo con normalidad. */
  decodeInterval = window.setInterval(() => {
    const now = performance.now();
    if (now - lastDecodeRafAt < 90) return;
    runDecodeJobs(now);
  }, 40);
}

export function subscribeDecodeClock(job: TickJob): () => void {
  decodeJobs.add(job);
  startDecodeClock();
  return () => {
    decodeJobs.delete(job);
    if (decodeJobs.size === 0) stopDecodeClock();
  };
}
