"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Lenis from "lenis";
import { loaderStore } from "./loader-store";

/* ── Lenis smooth-scroll provider ────────────────────────────
   En dispositivos puramente táctiles (`pointer: coarse` y `hover: none`),
   Lenis delega el scroll manual al navegador nativo (`syncTouch` es false),
   por lo que mantener un bucle `requestAnimationFrame` perpetuo a 60 Hz solo
   despierta el hilo principal en vano. En esos dispositivos activamos el
   `rAF` únicamente bajo demanda durante saltos programáticos (`scrollTo` en
   anclas) y lo detenemos al completarse. En escritorio/trackpad el bucle
   suave de rueda permanece idéntico (pausándose solo con pestaña oculta). */
export function SmoothScroll({ children }: { children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    const touchOnlyQuery = window.matchMedia(
      "(pointer: coarse) and (hover: none)"
    );

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.6,
    });
    lenisRef.current = lenis;
    (window as unknown as { __lenis?: Lenis }).__lenis = lenis;

    /* Puente Lenis → evento `scroll` nativo de window.
       Lenis emite su PROPIO evento `scroll` en cada frame animado
       (raf → onUpdate → setScroll → emit()), pero el scroll nativo lo
       aplica con `window.scrollTo({ behavior: "instant" })`: en algunos
       entornos (p. ej. escritorio con rAF/compositor particulares) el
       navegador no despacha el `scroll` nativo que las animaciones
       scroll-linked de framer-motion escuchan en window — el carrusel
       horizontal quedaba congelado en PC aunque window.scrollY avanzara.
       Reenviar cada emisión de Lenis como evento `scroll` de window
       garantiza el poke a los listeners scroll-linked siempre. Es
       idempotente (measure re-lee scrollTop) y deduplicar no es
       necesario: si el navegador también despacha el nativo, solo
       produce una medición extra por frame, sin efecto visual. */
    const forwardScroll = () => {
      window.dispatchEvent(new Event("scroll"));
    };
    lenis.on("scroll", forwardScroll);

    let rafId = 0;
    let running = false;

    const stopRaf = () => {
      if (!running) return;
      running = false;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const raf = (time: number) => {
      if (!running) return;
      lenis.raf(time);
      /* En móvil puramente táctil, si ya terminó el scrollTo programático,
         apagamos el rAF para dejar 0 % de consumo en reposo y swipe nativo. */
      if (touchOnlyQuery.matches && !lenis.isScrolling) {
        running = false;
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(raf);
    };

    const startRaf = () => {
      if (running || document.hidden) return;
      running = true;
      rafId = requestAnimationFrame(raf);
    };

    const syncMode = () => {
      if (document.hidden) {
        stopRaf();
      } else if (!touchOnlyQuery.matches || lenis.isScrolling) {
        startRaf();
      } else {
        stopRaf();
      }
    };

    syncMode();
    touchOnlyQuery.addEventListener?.("change", syncMode);
    document.addEventListener("visibilitychange", syncMode);

    // Anchor links through lenis
    const onClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest<HTMLAnchorElement>(
        'a[href^="#"]'
      );
      if (!target) return;
      const id = target.getAttribute("href");
      if (!id || id === "#") return;
      const el = document.querySelector(id);
      if (el) {
        e.preventDefault();
        lenis.scrollTo(el as HTMLElement, { offset: -90 });
        startRaf();
      }
    };
    document.addEventListener("click", onClick);

    const unsubscribe = loaderStore.subscribe(() => {
      if (!loaderStore.get().done) lenis.stop();
      else {
        lenis.start();
        syncMode();
      }
    });
    if (!loaderStore.get().done) lenis.stop();

    return () => {
      stopRaf();
      touchOnlyQuery.removeEventListener?.("change", syncMode);
      document.removeEventListener("visibilitychange", syncMode);
      document.removeEventListener("click", onClick);
      unsubscribe();
      lenis.off("scroll", forwardScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  return <>{children}</>;
}
