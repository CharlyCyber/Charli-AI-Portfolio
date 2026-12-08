"use client";

/* ────────────────────────────────────────────────────────────────
   HoverImg — puerto del bloque «hover-img» de Obsidian UI
   (https://www.obsidianui.dev/r/hover-img.json). Registro shadcn:
   npx shadcn@latest add "https://www.obsidianui.dev/r/hover-img.json"
   — recreación adaptada; créditos del patrón a Obsidian UI.
   Motor original: miniatura fija que sigue al cursor con GSAP
   quickTo; pila de imágenes conmutable por índice (yPercent
   -100·i); escala 0 al salir de la lista.
   Extensión propia («al acercarse al + la imagen desaparece»):
   cada fila puede llevar una ACCIÓN (p. ej. el «+» de detalles);
   mientras el cursor recorre la fila la miniatura se desvanece de
   forma continua en función de su distancia a la acción — invisible
   junto al botón, completa a ≥190px. Las filas abiertas (is-open)
   no muestran miniatura: se leen sus detalles.
   Optimización móvil: en viewports ≤768px o sin puntero hover, la
   pila de imágenes oculta no se monta ni descarga (ahorro de ~328 KB
   y listeners GSAP). En escritorio se cachea el rect del botón al
   entrar en la fila para evitar getBoundingClientRect() por frame.
   ──────────────────────────────────────────────────────────────── */

import React, { useRef, useEffect, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import "./hover-img.css";

export interface HoverImgItem {
  /** Título grande de la fila (h2) */
  title: string;
  /** Etiqueta muted a la derecha de la fila (p) */
  label: string;
  /** Imagen HD que sigue al cursor sobre la fila */
  imageSrc: string;
  imageAlt?: string;
  /** Acción a la derecha de la fila (p. ej. botón «+»): la miniatura
      se desvanece a medida que el cursor se le acerca */
  action?: ReactNode;
  /** Contenido extra al pie de la fila (p. ej. detalles expandibles) */
  extra?: ReactNode;
  /** Fila abierta: sin miniatura y sin atenuación de la cabeza */
  open?: boolean;
}

interface HoverImgProps {
  items: HoverImgItem[];
  className?: string;
  /** Miniatura absoluta contenida (para previews en grid) */
  isContained?: boolean;
}

/* Distancias (px) de la miniatura a la acción: por debajo de NEAR
   es invisible; a partir de FAR está completa. */
const ACTION_NEAR = 56;
const ACTION_FAR = 190;

export function HoverImg({
  items,
  className,
  isContained = false,
}: HoverImgProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const thumbnailRef = useRef<HTMLDivElement>(null);
  const [canHoverPreview, setCanHoverPreview] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 769px) and (hover: hover)");
    const sync = () => setCanHoverPreview(mq.matches);
    const raf = requestAnimationFrame(sync);
    mq.addEventListener?.("change", sync);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener?.("change", sync);
    };
  }, []);

  useEffect(() => {
    if (!canHoverPreview) return;
    const projectThumbnail = thumbnailRef.current;
    const projectsContainer = containerRef.current?.querySelector(
      ".hover-img-projects"
    ) as HTMLElement | null;
    if (!projectThumbnail || !projectsContainer) return;

    /* v1.53 — sin gsap: esta interacción es seguimiento de cursor y dos
       transiciones cortas. Se anima en un único rAF con una sola
       escritura de transform por frame (antes gsap metía la librería
       entera, ~70 KB gzip, en el bundle inicial del sitio). Mismo
       recorrido: x/y con ease-out cúbico ~0,4 s, escala por
       proximidad al «+» y pila de miniaturas al cambiar de fila. */
    const thumb = projectThumbnail;
    const projectElements = Array.from(
      projectsContainer.querySelectorAll<HTMLElement>(".hover-img-project")
    );
    const thumbnails = Array.from(
      thumb.querySelectorAll<HTMLElement>(".hover-img-thumbnail")
    );

    const easeOut = (p: number) => 1 - Math.pow(1 - p, 3);
    const follow = { x: 0, y: 0, tx: 0, ty: 0 };
    const scale = { value: 0, target: 0 };
    let stack = 0;
    let stackTarget = 0;

    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
      last = now;
      const k = easeOut(Math.min(1, dt / 0.4));
      const ks = easeOut(Math.min(1, dt / 0.35));
      follow.x += (follow.tx - follow.x) * k;
      follow.y += (follow.ty - follow.y) * k;
      scale.value += (scale.target - scale.value) * ks;
      stack += (stackTarget - stack) * ks;

      const settled =
        Math.abs(follow.tx - follow.x) < 0.2 &&
        Math.abs(follow.ty - follow.y) < 0.2 &&
        Math.abs(scale.target - scale.value) < 0.002 &&
        Math.abs(stackTarget - stack) < 0.002;

      /* mismo transform que hacía gsap: posición + centrado + escala
         (antes xPercent/yPercent -50 y scale 0→n) */
      thumb.style.transform = `translate3d(${follow.x.toFixed(1)}px, ${follow.y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${Math.max(0, Math.min(1, scale.value)).toFixed(3)})`;
      const offset = stack * thumb.offsetHeight;
      for (let i = 0; i < thumbnails.length; i++) {
        thumbnails[i].style.transform = `translateY(${-offset}px)`;
      }

      if (!settled) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    let placed = false;
    let lastX = 0;
    let lastY = 0;
    let activeRow: HTMLElement | null = null;
    let actionCenter: { x: number; y: number } | null = null;

    const refreshActionCenter = () => {
      if (!activeRow) {
        actionCenter = null;
        return;
      }
      const action = activeRow.querySelector<HTMLElement>(".hover-img-action");
      if (!action) {
        actionCenter = null;
        return;
      }
      const r = action.getBoundingClientRect();
      actionCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    };

    /* Escala objetivo (0–1) de la miniatura: 0 sin fila activa o con
       la fila abierta; según proximidad del cursor a la acción. */
    const proximityScale = (): number => {
      if (!activeRow || activeRow.classList.contains("is-open")) return 0;
      if (!actionCenter) return 1;
      const dx = lastX - actionCenter.x;
      const dy = lastY - actionCenter.y;
      const dist = Math.hypot(dx, dy);
      return Math.min(
        1,
        Math.max(0, (dist - ACTION_NEAR) / (ACTION_FAR - ACTION_NEAR))
      );
    };

    const showThumbnail = () => {
      scale.target = proximityScale();
      wake();
    };

    const handleMouseMove = (e: MouseEvent) => {
      let x = (lastX = e.clientX);
      let y = (lastY = e.clientY);

      if (isContained && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const halfWidth = thumb.offsetWidth / 2;
        const halfHeight = thumb.offsetHeight / 2;
        const inset = 16;
        x = Math.max(
          halfWidth + inset,
          Math.min(rect.width - halfWidth - inset, e.clientX - rect.left)
        );
        y = Math.max(
          halfHeight + inset,
          Math.min(rect.height - halfHeight - inset, e.clientY - rect.top)
        );
      }

      follow.tx = x;
      follow.ty = y;
      if (!placed) {
        /* primer movimiento: se coloca sin animar desde la esquina */
        follow.x = x;
        follow.y = y;
        placed = true;
      }
      /* la imagen se desvanece al acercarse el cursor al «+» */
      if (activeRow) showThumbnail();
      wake();
    };

    const handleMouseLeave = () => {
      activeRow = null;
      actionCenter = null;
      scale.target = 0;
      wake();
    };

    const onScroll = () => {
      if (activeRow) refreshActionCenter();
    };

    const cleanups: Array<() => void> = [];

    projectElements.forEach((project, index) => {
      const handleMouseEnter = (e: MouseEvent) => {
        activeRow = project;
        lastX = e.clientX;
        lastY = e.clientY;
        refreshActionCenter();
        /* pila: la imagen de esta fila pasa a primer plano */
        stackTarget = index;
        /* escala según proximidad (0 si la fila está abierta) */
        showThumbnail();
        wake();
      };
      project.addEventListener("mouseenter", handleMouseEnter);
      cleanups.push(() =>
        project.removeEventListener("mouseenter", handleMouseEnter)
      );
    });

    projectsContainer.addEventListener("mousemove", handleMouseMove);
    projectsContainer.addEventListener("mouseleave", handleMouseLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    cleanups.push(() => {
      projectsContainer.removeEventListener("mousemove", handleMouseMove);
      projectsContainer.removeEventListener("mouseleave", handleMouseLeave);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    });

    return () => cleanups.forEach((fn) => fn());
  }, [canHoverPreview, isContained]);

  return (
    <div
      className={`hover-img-container ${className || ""}`}
      ref={containerRef}
    >
      <div className="hover-img-projects">
        {items.map((item, index) => (
          <div
            key={index}
            className={`hover-img-project${item.open ? " is-open" : ""}`}
          >
            <div className="hover-img-row">
              <div className="hover-img-head">
                <h2>{item.title}</h2>
                <p>{item.label}</p>
              </div>
              {item.action ? (
                <div className="hover-img-action">{item.action}</div>
              ) : null}
            </div>
            {item.extra ? (
              <div className="hover-img-extra">{item.extra}</div>
            ) : null}
          </div>
        ))}
      </div>

      {canHoverPreview ? (
        <div
          className="hover-img-thumbnail-wrapper"
          ref={thumbnailRef}
          style={{
            /* oculta de entrada con escala 0 (antes lo fijaba gsap en el
               efecto); la animación propia la revela igual */
            transform: "translate(-50%, -50%) scale(0)",
            ...(isContained
              ? ({ position: "absolute" } as CSSProperties)
              : null),
          }}
        >
          {items.map((item, index) => (
            <div className="hover-img-thumbnail" key={index}>
              <img
                src={item.imageSrc}
                alt={item.imageAlt ?? item.title}
                loading="lazy"
                decoding="async"
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default HoverImg;
