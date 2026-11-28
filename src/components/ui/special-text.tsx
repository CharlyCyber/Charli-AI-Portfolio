"use client";

/* ────────────────────────────────────────────────────────────────
   SpecialText — efecto "scramble/decode" para letras pequeñas.
   Componente de 21st.dev (demo: "Make it beautiful") integrado en
   el design system de CHARLI AI. Secuencia visual idéntica al
   original: FASE 1 (caracteres aleatorios creciendo de 1 en 1
   hasta la longitud del texto) + FASE 2 (revelado progresivo del
   texto real con cursor "_", un carácter cada 2 pasos).

   Optimizaciones para gama baja/media (sin alterar nada visual):
   · Observador compartido (observeIntersection): 1 único
     IntersectionObserver nativo para las ~100 instancias del sitio
     (y sin importar el paquete duplicado motion/react).
   · Reloj global compartido (subscribeDecodeClock): 1 único rAF +
     respaldo compartido en vez de decenas de setInterval(16) y rAF
     simultáneos al entrar en una sección.
   · Deduplicación estricta por `step`: evita reasignar textContent
     varias veces dentro del mismo escalón temporal.
   ──────────────────────────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import { observeIntersection, subscribeDecodeClock } from "@/lib/perf";

interface SpecialTextProps {
  children: string;
  /** ms por paso (igual que el original) — la fase vive en el reloj */
  speed?: number;
  delay?: number;
  className?: string;
  inView?: boolean;
  once?: boolean;
  /** El decode solo arranca cuando `active` es true (default true) */
  active?: boolean;
}

const RANDOM_CHARS = "_!X$0-+*#";

function getRandomChar(prevChar?: string): string {
  let char: string;
  do {
    char = RANDOM_CHARS[Math.floor(Math.random() * RANDOM_CHARS.length)];
  } while (char === prevChar);
  return char;
}

/* Frame de la FASE 1 en el paso `step` (0..len*2-1):
   `step+1` caracteres aleatorios (máx. len), resto nbsp. */
function phase1String(text: string, step: number): string {
  const currentLength = Math.min(step + 1, text.length);
  const chars: string[] = [];
  for (let i = 0; i < currentLength; i++) {
    const prevChar = i > 0 ? chars[i - 1] : undefined;
    chars.push(getRandomChar(prevChar));
  }
  for (let i = currentLength; i < text.length; i++) {
    chars.push("\u00A0");
  }
  return chars.join("");
}

/* Frame de la FASE 2 en el paso `step` (0..len*2-1): floor(step/2)
   caracteres reales + cursor "_" / aleatorio + resto aleatorio. */
function phase2String(text: string, step: number): string {
  const revealedCount = Math.floor(step / 2);
  const chars: string[] = [];
  for (let i = 0; i < revealedCount && i < text.length; i++) {
    chars.push(text[i]);
  }
  if (revealedCount < text.length) {
    if (step % 2 === 0) {
      chars.push("_");
    } else {
      chars.push(getRandomChar());
    }
  }
  for (let i = chars.length; i < text.length; i++) {
    chars.push(getRandomChar());
  }
  return chars.join("");
}

export function SpecialText({
  children,
  speed = 20,
  delay = 0,
  className = "",
  inView = false,
  once = true,
  active = true,
}: SpecialTextProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const [isInView, setIsInView] = useState(!inView);
  const shouldAnimate = inView ? isInView : true;
  const text = children;
  const [hasStarted, setHasStarted] = useState(false);

  const stepMs = Math.max(1, speed);

  /* v1.52 — cambio de idioma fluido: visibilidad PERSISTENTE (pool
     compartido, 1 observador) para decidir si un cambio de texto se
     anima. Al cambiar de idioma, solo los textos que están en
     pantalla repiten el decode; los de fuera de pantalla reciben el
     texto nuevo al instante (antes ~150 instancias re-animaban a la
     vez, escribiendo textContent en cada paso y forzando layouts). */
  const visibleRef = useRef(false);
  const shownTextRef = useRef<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    return observeIntersection(el, (visible) => {
      visibleRef.current = visible;
    });
  }, []);

  useEffect(() => {
    if (!inView) return;
    const el = containerRef.current;
    if (!el) return;
    let stop: (() => void) | null = null;
    stop = observeIntersection(
      el,
      (visible) => {
        if (visible) {
          setIsInView(true);
          if (once && stop) {
            stop();
            stop = null;
          }
        } else if (!once) {
          setIsInView(false);
        }
      },
      "-100px 0px 0px 0px",
    );
    return () => {
      stop?.();
    };
  }, [inView, once]);

  /* Arranque: active × visibilidad × delay → arranca el reloj. */
  useEffect(() => {
    if (!active || !shouldAnimate || hasStarted) return;
    const timeoutId = window.setTimeout(
      () => setHasStarted(true),
      Math.max(0, delay) * 1000,
    );
    return () => window.clearTimeout(timeoutId);
  }, [active, shouldAnimate, hasStarted, delay]);

  /* Ticker compartido: la FASE se calcula del reloj de pared
     (performance.now) y solo escribe cuando avanza `step`. */
  useEffect(() => {
    if (!hasStarted || text.length === 0) return;

    /* Cambio de texto (idioma) fuera de pantalla: sin animación */
    if (
      shownTextRef.current !== null &&
      shownTextRef.current !== text &&
      !visibleRef.current
    ) {
      const el = containerRef.current;
      if (el) el.textContent = text;
      shownTextRef.current = text;
      return;
    }
    shownTextRef.current = text;

    const t0 = performance.now();
    const totalSteps = text.length * 4; // fase1 (len*2) + fase2 (len*2)
    let lastStep = -1;
    let unsubscribe: (() => void) | null = null;

    const paint = (now: number) => {
      const el = containerRef.current;
      if (!el) return;
      const step = Math.floor((now - t0) / stepMs);
      if (step < 0 || step === lastStep) return;
      lastStep = step;
      if (step >= totalSteps - 1) {
        el.textContent = text;
        if (unsubscribe) {
          const fn = unsubscribe;
          unsubscribe = null;
          fn();
        }
        return;
      }
      el.textContent =
        step < text.length * 2
          ? phase1String(text, step)
          : phase2String(text, step - text.length * 2);
    };

    unsubscribe = subscribeDecodeClock(paint);
    paint(performance.now());

    return () => {
      if (unsubscribe) {
        const fn = unsubscribe;
        unsubscribe = null;
        fn();
      }
    };
  }, [hasStarted, text, stepMs]);

  return (
    <span
      ref={containerRef}
      aria-label={text}
      className={`inline-block whitespace-pre ${className}`}
    >
      {" ".repeat(text.length)}
    </span>
  );
}
