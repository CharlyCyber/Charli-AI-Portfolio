"use client";

/* ────────────────────────────────────────────────────────────────
   HorizontalScroll — sección anclada (sticky) que se recorre en
   horizontal con el scroll vertical.
   Adaptación del componente "Horizontal Scroll" de 21st.dev
   (inspirado en Matt Perry), con correcciones de integración:
   · selectores acotados a refs del propio componente (el original
     usaba document.querySelectorAll("li") y document.querySelector
     ("section"), que fugaban fuera del componente)
   · sin <ReactLenis root>: el sitio ya provee Lenis global
     (SmoothScroll); anidar dos instancias pelearían por el scroll
   · cleanup de las animaciones al desmontar
   · wrapper con overflow-x-clip para no provocar scroll horizontal
     en navegadores con scrollbar clásica (w-screen = 100vw)
   ── v1.44 ──
   · prop `background`: capa de fondo fija bajo el carrusel durante
     TODO el tramo, dentro de un wrapper `sticky top-0 z-0
     -mb-[100vh] h-screen overflow-hidden`: el margen negativo anula
     su huella de flujo, de modo que el carrusel conserva su posición
     y su rango sticky exactos; el <ul> sube a z-10 y viaja por
     encima. Sin `background` no se renderiza nada → comportamiento
     idéntico al original.
   · prop `wordClassName`: clases de las palabras gigantes (por
     defecto "text-ink"). Se APLICA EN LUGAR del color por defecto —
     así "text-paper" no compite con "text-ink" en la cascada (con
     dos utilidades de color simultáneas el orden del CSS generado
     decidiría de forma no determinista).
   · sweep móvil: en viewports <640px el barrido por slide baja de
     ±0.85·vw a ±0.42·vw — la palabra (≈92vw de ancho) quedaba
     completamente fuera de pantalla entre relevos (pantalla vacía);
     con ±0.42·vw sigue siempre parcialmente visible, con relevo
     parcial como en escritorio.
   · fundido por proximidad de las tarjetas `.slide-info` SOLO en
     móvil (<640px o puntero coarse): cada tarjeta interior tiene
     perfil de opacidad [0,1,0] centrado ±d alrededor del centro del
     viewport según su posición horizontal (opacidad 1 al centrarse
     su slide, 0 hacia los bordes); la PRIMERA usa [1,0] (visible al
     inicio, se apaga al avanzar) y la ÚLTIMA [0,1] (se enciende al
     final). Ligado como las palabras (scroll-linked de motion:
     escrituras directas sobre el elemento, sin setState por frame)
     y con limpieza del opacity inline al (re)calibrar, para que no
     quede residuo al pasar a escritorio.
   ── v1.56 ──
   · motor scroll-driven propio: el carrusel, las palabras gigantes y
     el fundido de tarjetas se escriben en un bucle rAF leyendo
     window.scrollY (geometría cacheada en coordenadas de documento,
     re-medida en resize/geoKey) — sin depender de Lenis ni de los
     eventos `scroll` del navegador ni de ViewTimeline. IntersectionObserver
     (rootMargin "100% 0px") enciende el rAF solo con la sección cerca;
     los transforms solo se escriben cuando cambian.
   · geoKey: clave de estado que cambia ante `resize` +
     `visualViewport.resize` (debounce 180ms) y re-liga TODAS las
     animaciones con geometría fresca (H, vh, sweep, anclas) —
     compensa la barra de URL móvil (100vh ≠ viewport real), que
     dejaba el último slide "en blanco".
   ──────────────────────────────────────────────────────────────── */

import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { FlipText } from "@/components/ui/flip-links";

export type HorizontalScrollSlide = {
  id: string;
  /** Palabra gigante que cruza el slide */
  word: string;
  /** Clases de fondo del slide (p. ej. "bg-paper-dim") */
  className?: string;
  /** Contenido informativo superpuesto (esquina superior izquierda) */
  info?: ReactNode;
  /** Imagen anclada al borde inferior (opcional) */
  image?: {
    src: string;
    alt: string;
    width: number;
    height: number;
  };
  /** Clases de tamaño/aspecto de la imagen (se ancla al borde inferior) */
  imageClassName?: string;
};

export type HorizontalScrollProps = {
  slides: HorizontalScrollSlide[];
  /** Bloque introductorio antes del tramo horizontal (p. ej. 80vh) */
  header?: ReactNode;
  headerClassName?: string;
  /** Bloque de cierre tras el tramo horizontal */
  footer?: ReactNode;
  footerClassName?: string;
  /** id del wrapper (para anclas de navegación) */
  id?: string;
  /** Capa de fondo fija bajo el carrusel durante todo el tramo
      (p. ej. <div className="h-full bg-[#0f1011]"><Threads/></div>) */
  background?: ReactNode;
  /** Clases de las palabras gigantes — sustituyen al "text-ink" por
      defecto (p. ej. "text-paper" sobre un fondo oscuro) */
  wordClassName?: string;
};

export default function HorizontalScroll({
  slides,
  header,
  headerClassName,
  footer,
  footerClassName,
  id,
  background,
  wordClassName,
}: HorizontalScrollProps) {
  const ulRef = useRef<HTMLUListElement>(null);
  const sectionRef = useRef<HTMLElement>(null);

  /* geoKey — invalidación de la geometría del carrusel: cualquier
     cambio de tamaño del viewport (incluida la barra de URL móvil,
     que no siempre dispara "resize" con métricas definitivas)
     re-liga las animaciones tras 180ms de calma. */
  const [geoKey, setGeoKey] = useState(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let lastW = window.innerWidth;
    let lastH = window.visualViewport?.height ?? window.innerHeight;
    const bump = () => {
      const nextW = window.innerWidth;
      const nextH = window.visualViewport?.height ?? window.innerHeight;
      if (Math.abs(nextW - lastW) < 2 && Math.abs(nextH - lastH) < 2) return;
      lastW = nextW;
      lastH = nextH;
      if (timer !== undefined) clearTimeout(timer);
      timer = setTimeout(() => setGeoKey((k) => k + 1), 180);
    };
    window.addEventListener("resize", bump, { passive: true });
    window.visualViewport?.addEventListener("resize", bump);
    return () => {
      if (timer !== undefined) clearTimeout(timer);
      window.removeEventListener("resize", bump);
      window.visualViewport?.removeEventListener("resize", bump);
    };
  }, []);

  /* ── Tamaño uniforme de las palabras gigantes ──
     TODAS las palabras usan el mismo font-size: el de la más larga,
     que es la que limita — medimos el ancho natural de cada palabra
     al tamaño base (20vw de la clase) y aplicamos a todas el mínimo
     de los tamaños que las harían ~92vw de ancho. Así comparten
     altura de letra, línea base y proporción de un slide al
     siguiente. offsetWidth es de layout: no le afecta la transform x
     del barrido. Se re-mide cuando las fuentes terminan de cargar y
     es idempotente (reset → medir → fijar).
     v1.52: efecto PROPIO (depende de las palabras): al cambiar de
     idioma solo se re-mide, sin reconstruir las animaciones de
     scroll; y en 3 fases por lotes (resetear todo → leer todo →
     escribir todo) = UN solo layout forzado en vez de uno por
     palabra. */
  useEffect(() => {
    const ul = ulRef.current;
    const section = sectionRef.current;
    if (!ul || !section) return;
    const fitWords = () => {
      if (!section.isConnected) return;
      const vw = window.innerWidth;
      const pairs: { heading: HTMLHeadingElement; span: HTMLElement }[] = [];
      for (const item of Array.from(
        ul.querySelectorAll<HTMLLIElement>(":scope > li"),
      )) {
        const heading = item.querySelector("h2");
        const span = heading?.querySelector("span");
        if (heading && span) pairs.push({ heading, span });
      }
      if (pairs.length === 0) return;
      for (const { heading } of pairs) heading.style.fontSize = ""; // 20vw de la clase
      const sizeVws = pairs.map(({ span }) => {
        const natural = span.offsetWidth; // ancho al 20vw
        return natural > 0 ? Math.min(20, (20 * 0.92 * vw) / natural) : 20;
      });
      const uniform = Math.min(...sizeVws);
      for (const { heading } of pairs)
        heading.style.fontSize = `${uniform.toFixed(2)}vw`;
    };
    fitWords();
    let alive = true;
    document.fonts.ready.then(() => {
      if (alive) fitWords();
    });
    return () => {
      alive = false;
    };
  }, [slides, geoKey]);

  const slideCount = slides.length;

  /* ── Motor scroll-driven (carga las refs del carrusel) ── */
  useEffect(() => {
    const ul = ulRef.current;
    const section = sectionRef.current;
    if (!ul || !section) return;

    const items = Array.from(
      ul.querySelectorAll<HTMLLIElement>(":scope > li"),
    );
    if (items.length === 0) return;

    /* Tarjetas .slide-info (una por slide, si el consumidor las usa).
       El opacity inline del fundido móvil se elimina SIEMPRE al
       (re)calibrar: al re-ligar por geoKey o al pasar a escritorio
       no debe quedar residuo. */
    const infoCards = items
      .map((item) => item.querySelector<HTMLElement>(".slide-info"))
      .filter((el): el is HTMLElement => el !== null);
    for (const card of infoCards) {
      card.style.removeProperty("opacity");
    }

    const n = items.length;
    const vw = window.innerWidth;
    const sweep = Math.round(vw * (vw < 640 ? 0.42 : 0.85));
    const distance = (n - 1) * vw;
    const isMobileFade =
      vw < 640 || window.matchMedia("(pointer: coarse)").matches;
    const d = n > 1 ? 0.5 / (n - 1) : 0;

    /* ── Motor propio scroll-driven (v1.56) ──────────────────────
       Todo el movimiento se escribe en CADA FRAME leyendo window.scrollY
       — sin depender de Lenis, de los eventos `scroll` del navegador,
       ni de ViewTimeline. Motivo: en algunos entornos de escritorio
       (Vivaldi/Chrome con ciertas configuraciones) el navegador no
       despacha el `scroll` nativo que framer-motion escucha, y el
       carrusel quedaba congelado aunque window.scrollY avanzara.
       Este bucle pinta siempre que la sección esté cerca del viewport
       (IntersectionObserver con rootMargin "100% 0px"): fuera de él
       no hay ningún rAF activo. La geometría se cachea en coordenadas
       de documento y solo se re-mide en resize/geoKey — cero lecturas
       de layout por frame; los transforms solo se escriben cuando el
       valor cambia. */
    let top = 0;
    let span = 1;

    const measure = () => {
      const H = section.offsetHeight;
      const vh = window.innerHeight;
      span = Math.max(1, H - vh);
      top = section.getBoundingClientRect().top + window.scrollY;
    };

    type WordJob = {
      heading: HTMLElement;
      from: number;
      to: number;
      start: number;
      end: number;
      card: HTMLElement | null;
      index: number;
    };
    let jobs: WordJob[] = [];
    let wordX: number[] = [];

    const buildJobs = () => {
      jobs = items.flatMap((item, i): WordJob[] => {
        const heading = item.querySelector<HTMLElement>("h2");
        if (!heading) return [];
        const center = n > 1 ? i / (n - 1) : 0;
        let from = sweep;
        let to = -sweep;
        let a = center - d;
        let b = center + d;
        if (i === 0) {
          from = 0;
          a = 0;
          b = d;
        } else if (i === n - 1) {
          to = 0;
          a = 1 - d;
          b = 1;
        }
        return [
          {
            heading,
            from,
            to,
            start: top + span * a,
            end: top + span * b,
            card: isMobileFade
              ? item.querySelector<HTMLElement>(".slide-info")
              : null,
            index: i,
          },
        ];
      });
      wordX = new Array<number>(jobs.length).fill(Number.NaN);
    };

    let running = false;
    let rafId = 0;
    let lastX = Number.NaN;

    const paint = () => {
      const sy = window.scrollY;

      /* carrusel: x = -p·distance, p = progreso lineal del tramo */
      const p = Math.min(1, Math.max(0, (sy - top) / span));
      const x = Math.round(-distance * p * 10) / 10;
      if (x !== lastX) {
        lastX = x;
        ul.style.transform = `translate3d(${x}px, 0, 0)`;
      }

      /* palabras + tarjetas (mismo rango de progreso que antes) */
      for (let k = 0; k < jobs.length; k++) {
        const j = jobs[k];
        const range = j.end - j.start;
        const wp =
          range <= 0
            ? sy >= j.end
              ? 1
              : 0
            : Math.min(1, Math.max(0, (sy - j.start) / range));
        const wx = Math.round((j.from + (j.to - j.from) * wp) * 10) / 10;
        if (wx !== wordX[k]) {
          wordX[k] = wx;
          j.heading.style.transform = `translate3d(${wx}px, 0, 0)`;
        }
        if (j.card) {
          let op: number;
          if (j.index === 0) op = 1 - wp;
          else if (j.index === n - 1) op = wp;
          else op = wp < 0.5 ? wp * 2 : 2 - 2 * wp;
          const o = String(Math.round(Math.min(1, Math.max(0, op)) * 1000) / 1000);
          if (j.card.style.opacity !== o) j.card.style.opacity = o;
        }
      }
    };

    const tick = () => {
      if (!running) return;
      paint();
      rafId = requestAnimationFrame(tick);
    };
    const start = () => {
      if (running) return;
      running = true;
      rafId = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const recalibrate = () => {
      measure();
      buildJobs();
      lastX = Number.NaN;
      paint();
    };

    /* IO: el rAF solo corre con la sección cerca del viewport */
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            recalibrate();
            start();
          } else {
            stop();
          }
        }
      },
      { rootMargin: "100% 0px" },
    );
    io.observe(section);

    const onViewportChange = () => recalibrate();
    window.addEventListener("resize", onViewportChange, { passive: true });
    window.addEventListener("orientationchange", onViewportChange, {
      passive: true,
    });

    recalibrate();

    return () => {
      stop();
      io.disconnect();
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("orientationchange", onViewportChange);
    };
    /* El motor depende solo del NÚMERO de slides y de la geometría:
       los <li>/<h2> son estables entre idiomas (key = slide.id), así
       que no se reconstruye al traducir. */
  }, [slideCount, geoKey]);

  return (
    <div id={id} className="relative overflow-x-clip">
      {header ? (
        <header className={headerClassName}>{header}</header>
      ) : null}

      <section
        ref={sectionRef}
        className="relative"
        style={{ height: `${slides.length * 100}vh` }}
      >
        {/* Capa de fondo fija bajo el carrusel: sticky durante TODO el
            tramo de la sección. El -mb-[100vh] anula su huella de flujo
            (h-screen − 100vh de margen = 0), así el carrusel conserva su
            posición y su rango sticky exactos; z-0 la deja por debajo del
            ul (z-10) y overflow-hidden recorta el fondo al viewport. Sin
            `background` no se renderiza nada: idéntico al original. */}
        {background ? (
          <div className="sticky top-0 z-0 -mb-[100vh] h-screen overflow-hidden">
            {background}
          </div>
        ) : null}
        <ul ref={ulRef} className="sticky top-0 z-10 flex will-change-transform">
          {slides.map((slide) => (
            <li
              key={slide.id}
              className={`relative h-screen w-screen flex-none overflow-hidden ${slide.className ?? ""}`}
            >
              {slide.info}
              {/* Palabra gigante: centrado absoluto idéntico en todos los
                  slides y sin salto de línea → misma posición y mismos
                  bordes de un scroll al siguiente. El tamaño exacto lo
                  fija fitWords() en el efecto para que la palabra quepa
                  COMPLETA en el viewport (~92vw de ancho).
                  El span real dentro del flex se centra con desbordes
                  simétricos (grid + texto anónimo lo alinearía a la
                  izquierda cuando la palabra es más ancha que el slide).
                  wordClassName (p. ej. "text-paper") SUSTITUYE al text-ink
                  por defecto — color de la palabra a elección del consumidor
                  sin colisión de utilidades en la cascada. */}
              <h2
                className={`absolute inset-0 flex items-center justify-center whitespace-nowrap text-[20vw] font-semibold leading-none tracking-tight will-change-transform ${
                  wordClassName ?? "text-ink"
                }`}
              >
                <span>
                  <FlipText text={slide.word} />
                </span>
              </h2>
              {slide.image ? (
                <Image
                  src={slide.image.src}
                  alt={slide.image.alt}
                  width={slide.image.width}
                  height={slide.image.height}
                  draggable={false}
                  className={`absolute bottom-0 ${slide.imageClassName ?? ""}`}
                />
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {footer ? (
        <footer className={footerClassName}>{footer}</footer>
      ) : null}
    </div>
  );
}
