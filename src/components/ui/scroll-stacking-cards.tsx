"use client";

/* ────────────────────────────────────────────────────────────────
   ProjectDeck — baraja de proyectos apilados con el scroll.
   Componente aportado por Charli, integrado en «Proyectos
   destacados» (site/works.tsx). Adaptaciones locales respecto
   al original:
   · las tarjetas van DIRECTAS en la pista alta (cada una
     `sticky top-0`), no dentro de un envoltorio `h-svh` con
     `overflow: hidden`: ese envoltorio crea un scrollport que
     impide a las tarjetas 2+ subir a la vista (el gotcha
     clásico de sticky + overflow) y la baraja no apila; la
     perspectiva 3D va en la pista
   · la caja de la tarjeta es `flex flex-col` para que el
     `self-end` del botón «Visitar» lo coloque abajo a la
     derecha, como en la demo
   · `visitLabel` (opcional, «Visit» por defecto) para el rótulo
     del botón en ES/EN
   · respeta prefers-reduced-motion vía MotionConfig: la baraja
     queda quieta, nítida y recta
   Convive con el Lenis global: useScroll escucha el scroll
   nativo de window, que el puente de smooth-scroll reemite.
   ──────────────────────────────────────────────────────────────── */

import { useRef, type ReactNode } from "react";
import {
  MotionConfig,
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

export type Project = {
  name: string;
  summary: string;
  url: string;
  /** Shown in the button instead of the raw URL. Defaults to the URL without its protocol. */
  display?: string;
  image: string;
  /** Accent colour for the arrow. */
  accent: string;
};

/* ------------------------------------------------------------------ */
/*  Geometry                                                           */
/* ------------------------------------------------------------------ */

/** Scroll progress at which a card counts as "entered" — flat, sharp, full size. */
const ENTER = 0.72;

/** A card's scroll window: it starts rising at `from` and has landed by `to`. */
const windowFor = (index: number, total: number) => ({
  from: (index - 1) / total,
  to: index / total,
});

/** How far a card has been covered by the ones above it, 0 (nothing over it) to 1 (fully covered).
 *  A card is covered while the NEXT one rises over it (windowFor(index + 1)), so it
 *  lands at full opacity and only dims once the following card comes over it. The
 *  last card is never covered. */
const coveredBy = (index: number, total: number, p: MotionValue<number>) =>
  useTransform(p, [windowFor(index + 1, total).from, windowFor(index + 1, total).to], [0, 1]);

/* ------------------------------------------------------------------ */
/*  Visit button                                                       */
/* ------------------------------------------------------------------ */

function Visit({
  project,
  ground,
  label,
}: {
  project: Project;
  ground: string;
  label: string;
}) {
  const display = project.display ?? project.url.replace(/^https?:\/\//, "");

  return (
    <a
      href={project.url}
      target="_blank"
      rel="noreferrer"
      className="group relative inline-flex items-stretch self-end overflow-hidden rounded-tl-[20px] bg-white text-neutral-900 shadow-[0_18px_40px_-18px_rgba(15,23,42,0.35)] transition-transform duration-300 ease-out hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-neutral-900 sm:rounded-tl-[28px]"
    >
      {/* Corner cut-outs, filled with the ground colour so the button looks cut from the card. */}
      <svg aria-hidden className="absolute -left-px top-0 h-[20px] w-[20px] -translate-x-full sm:h-[28px] sm:w-[28px]" width="28" height="28" viewBox="0 0 28 28" fill="none">
        <path d="M28 0H0C15.46 0 28 12.54 28 28V0Z" fill={ground} />
      </svg>
      <svg aria-hidden className="absolute -top-px right-0 h-[20px] w-[20px] -translate-y-full sm:h-[28px] sm:w-[28px]" width="28" height="28" viewBox="0 0 28 28" fill="none">
        <path d="M0 28V0C0 15.46 12.54 28 28 28H0Z" fill={ground} />
      </svg>

      <span className="flex min-w-0 flex-col justify-center gap-1 py-3 pl-5 pr-4 text-left sm:py-4 sm:pl-7 sm:pr-5">
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-neutral-400">{label}</span>
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="shrink-0 text-sm font-semibold leading-none sm:text-base">{project.name}</span>
          <span className="hidden min-w-0 max-w-[260px] truncate text-xs leading-none text-neutral-400 sm:inline-block">{display}</span>
        </span>
      </span>

      <span className="flex w-12 items-center justify-center border-l border-neutral-100 sm:w-16">
        <ArrowUpRight
          aria-hidden
          className="size-5 transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-0.5 sm:size-6"
          style={{ color: project.accent }}
        />
      </span>
    </a>
  );
}

/* ------------------------------------------------------------------ */
/*  Card                                                               */
/* ------------------------------------------------------------------ */

function Card({
  project,
  index,
  total,
  p,
  ground,
  visitLabel,
}: {
  project: Project;
  index: number;
  total: number;
  p: MotionValue<number>;
  ground: string;
  visitLabel: string;
}) {
  const { from, to } = windowFor(index, total);
  const covered = coveredBy(index, total, p);

  /* Rising in: comes up from below, still leaning back and soft, and flattens and sharpens as it lands. */
  const riseY = useTransform(p, [from, to], ["60%", "0%"]);
  const riseRotateX = useTransform(p, [from, to], [16, 0]);
  const riseBlur = useTransform(p, [from, to], [10, 0]);
  const riseFilter = useTransform(riseBlur, (v) => `blur(${v}px)`);

  /* Being covered: leans back, sinks and dims as the next card comes over it. */
  const sinkY = useTransform(covered, [0, 1], ["0%", "10%"]);
  const sinkRotateX = useTransform(covered, [0, 1], [0, -6]);
  const sinkScale = useTransform(covered, [0, 1], [1, 0.94]);
  const sinkDim = useTransform(covered, [0, 1], [1, 0.55]);

  return (
    <motion.article
      style={{ y: riseY, rotateX: riseRotateX, filter: riseFilter }}
      className="sticky top-0 flex h-svh items-center justify-center will-change-transform"
    >
      <motion.div
        style={{ y: sinkY, rotateX: sinkRotateX, scale: sinkScale, opacity: sinkDim }}
        className="relative w-[min(92vw,1200px)] will-change-transform [transform-style:preserve-3d]"
      >
        <div className="relative flex flex-col overflow-hidden rounded-[24px] bg-white shadow-[0_40px_90px_-30px_rgba(15,23,42,0.45)] sm:rounded-[36px]">
          {/* La captura se encuadra entera (object-contain) sobre un
              lienzo neutro: sin recortes ni zoom, sea cual sea su
              proporción. El max-h evita que la tarjeta (imagen +
              botón) supere el viewport en pantallas bajas. */}
          <div className="relative aspect-[4/5] max-h-[76svh] w-full overflow-hidden bg-neutral-100 sm:aspect-[16/10]">
            <img src={project.image} alt="" className="absolute inset-0 h-full w-full object-contain" />
          </div>

          <Visit project={project} ground={ground} label={visitLabel} />
        </div>
      </motion.div>
    </motion.article>
  );
}

/* ------------------------------------------------------------------ */
/*  Deck                                                               */
/* ------------------------------------------------------------------ */

export function ProjectDeck({
  projects,
  ground = "#E7E8EA",
  visitLabel = "Visit",
  className,
  children,
}: {
  projects: Project[];
  /** Colour behind the cards. The button's corner cut-outs are filled with it, so it has to match the backdrop. */
  ground?: string;
  /** Label above the project name in the button. */
  visitLabel?: string;
  className?: string;
  /** Optional extra content rendered below the last card (e.g. a closing footer). */
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  /* One smoothed value drives every card, so they stay in sync. */
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });

  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} className={cn("relative [perspective:1200px]", className)} style={{ background: ground, height: `calc(100svh + ${projects.length} * 100svh)` }}>
        {projects.map((project, i) => (
          <Card key={project.name} project={project} index={i + 1} total={projects.length} p={p} ground={ground} visitLabel={visitLabel} />
        ))}

        {children}
      </div>
    </MotionConfig>
  );
}
