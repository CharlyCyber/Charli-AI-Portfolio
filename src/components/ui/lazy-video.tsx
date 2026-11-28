"use client";

import {
  useEffect,
  useRef,
  useState,
  type VideoHTMLAttributes,
} from "react";
import {
  getDeviceTier,
  isCoarsePointer,
  observeIntersection,
} from "@/lib/perf";

type LazyVideoProps = Omit<VideoHTMLAttributes<HTMLVideoElement>, "src"> & {
  src: string;
  /** Imagen visible mientras el navegador prepara el primer fotograma. */
  poster?: string;
  /** Anticipación de carga antes de que el vídeo entre en pantalla. */
  rootMargin?: string;
};

type NetworkInformationLike = {
  saveData?: boolean;
  effectiveType?: string;
};

/**
 * Vídeo decorativo con carga adaptativa por proximidad / reposo:
 * · Los MP4 están codificados con `+faststart` y acompañados de un
 *   `poster` extraído del propio vídeo para reproducción progresiva.
 * · En escritorio de gama alta se permite precarga en reposo
 *   (`requestIdleCallback`), mientras que en móviles / gama baja-media
 *   evitamos descargar y decodificar los 3 vídeos a la vez sobre el
 *   Hero WebGL: cada vídeo inicia su streaming al acercarse (~900–1300 px
 *   antes de entrar en pantalla) y se pausa de inmediato al salir o
 *   al ocultar la pestaña.
 */
export function LazyVideo({
  src,
  poster,
  rootMargin,
  autoPlay,
  muted,
  preload,
  ...props
}: LazyVideoProps) {
  const ref = useRef<HTMLVideoElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  /* Disparo de carga por proximidad adaptada a la gama del dispositivo */
  useEffect(() => {
    const element = ref.current;
    if (!element || shouldLoad) return;

    const tier = getDeviceTier();
    const coarse = isCoarsePointer();
    const effectiveMargin =
      rootMargin ??
      (tier === "low"
        ? "850px 0px"
        : tier === "mid" || coarse
          ? "1250px 0px"
          : "2000px 0px");

    return observeIntersection(
      element,
      (isIntersecting) => {
        if (isIntersecting) setShouldLoad(true);
      },
      { rootMargin: effectiveMargin, threshold: 0 }
    );
  }, [rootMargin, shouldLoad]);

  /* Precarga en reposo SOLO en escritorio de gama alta sin ahorro de datos */
  useEffect(() => {
    if (shouldLoad) return;
    if (isCoarsePointer() || getDeviceTier() !== "high") return;

    const connection = (
      navigator as Navigator & { connection?: NetworkInformationLike }
    ).connection;
    if (
      connection?.saveData ||
      connection?.effectiveType === "slow-2g" ||
      connection?.effectiveType === "2g" ||
      connection?.effectiveType === "3g"
    ) {
      return;
    }

    const idleWindow = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        options?: { timeout: number }
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof idleWindow.requestIdleCallback === "function") {
      const id = idleWindow.requestIdleCallback(() => setShouldLoad(true), {
        timeout: 6000,
      });
      return () => idleWindow.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(() => setShouldLoad(true), 5000);
    return () => clearTimeout(timer);
  }, [shouldLoad]);

  /* Visibilidad real en pantalla: reproducir / pausar */
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    return observeIntersection(
      element,
      (isIntersecting) => setOnScreen(isIntersecting),
      { rootMargin: "80px 0px", threshold: 0 }
    );
  }, []);

  useEffect(() => {
    if (!shouldLoad) return;
    const video = ref.current;
    if (!video) return;

    video.muted = muted ?? false;
    video.playsInline = true;
    video.load();
  }, [shouldLoad, muted]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !shouldLoad || !autoPlay) return;

    if (!onScreen || document.hidden) {
      video.pause();
      return;
    }

    let cancelled = false;
    const tryPlay = () => {
      if (cancelled || document.hidden || !video.paused) return;
      video.play().catch(() => {
        /* El poster permanece como fallback si el sistema ahorra energía */
      });
    };
    const onVisibility = () => {
      if (document.hidden) video.pause();
      else if (onScreen) tryPlay();
    };
    video.addEventListener("canplay", tryPlay);
    document.addEventListener("visibilitychange", onVisibility);
    tryPlay();

    return () => {
      cancelled = true;
      video.removeEventListener("canplay", tryPlay);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [shouldLoad, autoPlay, onScreen]);

  return (
    <video
      ref={ref}
      {...props}
      src={shouldLoad ? src : undefined}
      poster={poster}
      muted={muted}
      preload={shouldLoad ? preload ?? "auto" : "none"}
    />
  );
}
