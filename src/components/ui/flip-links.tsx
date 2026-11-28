"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { observeIntersection } from "@/lib/perf";

/* ─────────────────────────────────────────────────────────────────
   FlipLinks — efecto "flip" letra a letra (basado en el componente
   Flip Link de 21st.dev / vaib215), integrado a la escala del sitio
   con TRIPLE disparo que NO depende del cursor:

   1 · Ola al entrar en viewport
   2 · Burbuja en bucle (~4,6 s mientras permanece visible)
   3 · Hover (e incluyendo superficie completa vía <FlipGroup>)

   Optimizaciones de rendimiento móvil (sin alterar nada visual):
   · Un único IntersectionObserver compartido para todas las palabras.
   · Cero re-renders de React en olas de entrada, burbujas periódicas
     y hover: las transiciones se gobiernan escribiendo `data-flip` y
     `data-wave` directamente en el nodo DOM junto con las variables
     CSS `--d-hover` / `--d-wave`.
   ───────────────────────────────────────────────────────────────── */

const FLIP_LETTER_MS = 25; // escalonado por letra (como el original)
const WORD_GAP_MS = 45; // hueco extra entre palabras encadenadas
const AUTO_INTERVAL = 4600; // cada cuánto burbujea (ms)
const AUTO_HOLD = 1600; // cuánto se mantiene volteada (ms)
const REENTRY_COOLDOWN = 1800; // anti-rebote al re-entrar en viewport
const REENTRY_DELAY = 140; // ola casi inmediata al re-entrar

/* ── Arranque: instante de carga del bundle (solo cliente) ──── */
const BOOT_MS =
  typeof window !== "undefined" && typeof performance !== "undefined"
    ? Date.now()
    : 0;

function firstWaveDelay(): number {
  try {
    if (sessionStorage.getItem("charli-loader-done") === "1") return 500;
  } catch {
    /* sessionStorage inaccesible: valor por defecto */
  }
  return 4200;
}

/* ── Fase determinista (SSR-safe) a partir del texto ────────── */
export function textPhase(...parts: string[]): number {
  let h = 7;
  for (const ch of parts.join("|")) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h) % 3000;
}

/* ── Extrae el texto plano de un ReactNode ──────────────────── */
export function extractText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(extractText).join("");
  if (React.isValidElement(node)) {
    return extractText((node.props as { children?: ReactNode }).children);
  }
  return "";
}

/* ── Contexto de hover de grupo ─────────────────────────────── */
const FlipHoverCtx = createContext(false);

export function FlipGroup({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const [hover, setHover] = useState(false);
  return (
    <FlipHoverCtx.Provider value={hover}>
      <span
        className={className ?? "inline-block"}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
      >
        {children}
      </span>
    </FlipHoverCtx.Provider>
  );
}

/* ── FlipText — una palabra que voltea letra a letra ────────── */
export function FlipText({
  text,
  delay = 0,
  phase,
  auto = true,
  className,
}: {
  text: string;
  /** Offset (ms) para encadenar varias palabras en una sola ola */
  delay?: number;
  /** Desfase del bucle automático (ms); por defecto, hash del texto */
  phase?: number;
  /** Ola al entrar en viewport + burbuja en bucle mientras visible */
  auto?: boolean;
  className?: string;
}) {
  const groupHover = useContext(FlipHoverCtx);
  const ownPhase = phase ?? textPhase(text);

  const ref = useRef<HTMLSpanElement>(null);
  const hoverRef = useRef(false);
  const groupHoverRef = useRef(groupHover);
  const bubbleRef = useRef(false);
  const wavedRef = useRef(false);
  const lastWaveRef = useRef(0);

  const syncDom = () => {
    const el = ref.current;
    if (!el) return;
    const active =
      hoverRef.current || groupHoverRef.current || bubbleRef.current;
    el.dataset.flip = active ? "1" : "0";
    el.dataset.wave = bubbleRef.current ? "1" : "0";
  };

  useEffect(() => {
    groupHoverRef.current = groupHover;
    syncDom();
  }, [groupHover]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !auto) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let up: number | undefined;
    let down: number | undefined;
    let isVisible = false;

    const clearWaveTimers = () => {
      if (up !== undefined) {
        window.clearTimeout(up);
        up = undefined;
      }
      if (down !== undefined) {
        window.clearTimeout(down);
        down = undefined;
      }
      if (bubbleRef.current) {
        bubbleRef.current = false;
        syncDom();
      }
    };

    const scheduleWave = () => {
      clearWaveTimers();
      if (!isVisible || document.hidden) return;

      const now = Date.now();
      let firstDelay: number;
      if (!wavedRef.current) {
        const warm = Math.max(0, BOOT_MS + firstWaveDelay() - now);
        firstDelay = warm > 0 ? warm + (ownPhase % 900) : REENTRY_DELAY;
      } else {
        const since = now - lastWaveRef.current;
        firstDelay =
          since < REENTRY_COOLDOWN ? REENTRY_COOLDOWN - since : REENTRY_DELAY;
      }

      const fire = () => {
        if (!isVisible || document.hidden) return;
        wavedRef.current = true;
        lastWaveRef.current = Date.now();
        bubbleRef.current = true;
        syncDom();
        down = window.setTimeout(() => {
          bubbleRef.current = false;
          syncDom();
        }, AUTO_HOLD);
        up = window.setTimeout(fire, AUTO_INTERVAL);
      };

      up = window.setTimeout(fire, firstDelay);
    };

    const stopObserve = observeIntersection(
      el,
      (visible) => {
        if (visible === isVisible) return;
        isVisible = visible;
        if (visible) scheduleWave();
        else clearWaveTimers();
      },
      "10% 0px 10% 0px",
    );

    const onVisibility = () => {
      if (document.hidden) clearWaveTimers();
      else if (isVisible) scheduleWave();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stopObserve();
      document.removeEventListener("visibilitychange", onVisibility);
      clearWaveTimers();
    };
  }, [auto, ownPhase]);

  const letters = text.split("");

  const renderRow = (rowClass: string) => (
    <span className={rowClass} aria-hidden="true">
      {letters.map((ch, i) => (
        <span
          key={i}
          className="flip-ch"
          style={
            {
              "--d-hover": `${i * FLIP_LETTER_MS}ms`,
              "--d-wave": `${delay + i * FLIP_LETTER_MS}ms`,
            } as CSSProperties
          }
        >
          {ch === " " ? "\u00A0" : ch}
        </span>
      ))}
    </span>
  );

  return (
    <span
      ref={ref}
      data-flip={groupHover ? "1" : "0"}
      data-wave="0"
      className={`flip-word relative inline-block overflow-hidden whitespace-nowrap pl-[0.06em] -ml-[0.06em] pr-[0.1em] -mr-[0.1em] pb-[0.14em] -mb-[0.14em] ${className ?? ""}`}
      onMouseEnter={() => {
        hoverRef.current = true;
        syncDom();
      }}
      onMouseLeave={() => {
        hoverRef.current = false;
        syncDom();
      }}
    >
      <span className="sr-only">{text}</span>
      {renderRow("flip-r1")}
      {renderRow("flip-r2 absolute inset-0")}
    </span>
  );
}

/* ── flipWords — envuelve cada palabra de un nodo en FlipText ── */
type WrapCtx = { delay: number; phase: number; auto: boolean };

function wrapNode(node: ReactNode, ctx: WrapCtx, key: string): ReactNode {
  if (typeof node === "string") {
    if (!node.trim()) return node;
    const parts = node.split(/(\s+)/);
    const out: ReactNode[] = [];
    parts.forEach((part, i) => {
      if (!part) return;
      if (/^\s+$/.test(part)) {
        out.push(<React.Fragment key={`${key}-s${i}`}>{part}</React.Fragment>);
        return;
      }
      const wordDelay = ctx.delay;
      ctx.delay += part.length * FLIP_LETTER_MS + WORD_GAP_MS;
      out.push(
        <FlipText
          key={`${key}-w${i}`}
          text={part}
          delay={wordDelay}
          phase={ctx.phase}
          auto={ctx.auto}
        />,
      );
    });
    return out.length === 1 ? out[0] : out;
  }
  if (Array.isArray(node)) {
    return node.map((child, i) => (
      <React.Fragment key={`${key}-${i}`}>
        {wrapNode(child, ctx, `${key}-${i}`)}
      </React.Fragment>
    ));
  }
  if (React.isValidElement(node)) {
    const children = (node.props as { children?: ReactNode }).children;
    if (children == null) return node;
    return React.cloneElement(
      node,
      { key: node.key ?? key },
      wrapNode(children, ctx, key),
    );
  }
  return node;
}

export function flipWords(
  node: ReactNode,
  opts?: { phase?: number; auto?: boolean },
): ReactNode {
  const ctx: WrapCtx = {
    delay: 0,
    phase: opts?.phase ?? textPhase(extractText(node)),
    auto: opts?.auto ?? true,
  };
  return wrapNode(node, ctx, "f");
}

export const FlipLink = ({ children, href }: { children: string; href: string }) => {
  return (
    <a
      href={href}
      className="group text-primary relative block overflow-hidden whitespace-nowrap text-4xl font-black uppercase sm:text-7xl md:text-8xl lg:text-9xl"
      style={{
        lineHeight: 0.75,
      }}
    >
      <div className="flex">
        {children.split("").map((letter, i) => (
          <span
            key={i}
            className="inline-block transition-transform duration-300 ease-in-out group-hover:-translate-y-[110%]"
            style={{
              transitionDelay: `${i * 25}ms`,
            }}
          >
            {letter}
          </span>
        ))}
      </div>
      <div className="absolute inset-0 flex">
        {children.split("").map((letter, i) => (
          <span
            key={i}
            className="inline-block translate-y-[110%] transition-transform duration-300 ease-in-out group-hover:translate-y-0"
            style={{
              transitionDelay: `${i * 25}ms`,
            }}
          >
            {letter}
          </span>
        ))}
      </div>
    </a>
  );
};

export const Component = () => {
  return (
    <section className="grid place-content-center gap-2 bg-background w-full h-screen text-black">
      <FlipLink href="https://x.com/thisis_vaib">Twitter</FlipLink>
      <FlipLink href="https://linkedin.com/in/vaib215">Linkedin</FlipLink>
      <FlipLink href="https://github.com/vaib215">Github</FlipLink>
      <FlipLink href="https://instagram.com/thisis_vaib">Instagram</FlipLink>
    </section>
  );
};
