"use client";

/* ────────────────────────────────────────────────────────────────
   Works — "Proyectos destacados".
   Los 3 proyectos se presentan bajo el efecto Skiper 17
   "StickyCard_002": tarjetas apiladas y ancladas (pin) que, con el
   scroll, hacen que la tarjeta actual se encoja y rote mientras la
   siguiente sube desde abajo (GSAP ScrollTrigger + scrub).
   Adaptaciones de integración:
   · sin <ReactLenis root>: el sitio ya provee Lenis global
     (SmoothScroll); se sincroniza vía window.__lenis
   · gsap.context + cleanup (StrictMode-safe)
   · end funcional para recalcular al redimensionar
   Créditos del efecto: Skiper UI (@gurvinder-singh02) — uso libre
   con atribución.
   ──────────────────────────────────────────────────────────────── */

import { useEffect, useRef, useState } from "react";
import type gsapType from "gsap";
import type { ScrollTrigger as ScrollTriggerType } from "gsap/ScrollTrigger";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  Terminal,
} from "lucide-react";
import { Reveal } from "./anim";
import { SpecialText } from "@/components/ui/special-text";
import { LazyVideo } from "@/components/ui/lazy-video";
import HeroText from "@/components/ui/hero-shutter-text";
import { useCopy, useLang, type Lang } from "@/lib/i18n";

/* v1.53 — gsap + ScrollTrigger entran por import() DINÁMICO dentro del
   efecto: pesan ~100 KB (gzip) y sólo los usa el stack de tarjetas de
   «Proyectos». Antes viajaban en el bundle inicial y retrasaban la
   hidratación de todo el sitio (incluida la tarjeta del «Sobre mí»).
   Se cargan la primera vez que el stack se monta y quedan cacheados. */
let gsapRuntime: {
  gsap: typeof gsapType;
  ScrollTrigger: typeof ScrollTriggerType;
} | null = null;

const loadGsap = async () => {
  if (gsapRuntime) return gsapRuntime;
  const [gsapMod, stMod] = await Promise.all([
    import("gsap"),
    import("gsap/ScrollTrigger"),
  ]);
  const gsap = (gsapMod.default ?? gsapMod) as typeof gsapType;
  const ScrollTrigger = stMod.ScrollTrigger as typeof ScrollTriggerType;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  gsapRuntime = { gsap, ScrollTrigger };
  return gsapRuntime;
};

type WorkLink = {
  label: string;
  url: string;
  /** Etiqueta corta (p. ej. «Nuevo» / «Antiguo») */
  tag?: string;
};

type Work = {
  id: string;
  name: string;
  desc: string;
  /** Imagen de fondo a sangre completa */
  img?: string;
  alt?: string;
  /** Capturas reales flotando sobre fondo oscuro (demo) */
  shots?: string[];
  shotAlts?: string[];
  /** Muestra de diseño web en marco de navegador flotante */
  mockup?: { img: string; alt: string; url: string; host: string };
  /** Enlaces externos (chips bajo la descripción) */
  links?: WorkLink[];
  /** Repositorio GitHub (se muestra como `gh repo clone …`) */
  repo?: string;
  year: string;
  niche: string;
};

/* v1.51 — textos por idioma. `id` estable entre idiomas: las
   tarjetas NO deben remontarse al cambiar de idioma (la línea de
   tiempo GSAP del apilado guarda referencias a sus nodos). */
const SHOTS = ["/images/telegram-demo-1.jpg", "/images/telegram-demo-2.jpg"];

const WORKS: Record<Lang, Work[]> = {
  es: [
    {
      id: "telegram",
      name: "Telegram Intelligence Bot",
      desc: "Sistema que integra tres APIs para recuperar, organizar y presentar información audiovisual con imágenes a partir de una sola llamada.",
      shots: SHOTS,
      shotAlts: [
        "Bot Audiovisual en Telegram: búsqueda de Matrix con la lista numerada de coincidencias",
        "Bot Audiovisual en Telegram: ficha de Matrix (1999) con póster, tipo y sinopsis",
      ],
      repo: "CharlyCyber/Telegram-Visual-Bot",
      year: "2025",
      niche: "Bots & APIs",
    },
    {
      id: "ranking",
      name: "AI Intelligence Agent",
      desc: "Agente orientado al seguimiento de novedades de IA y rankings de benchmarks, para facilitar la investigación y mantenerse actualizado.",
      img: "/images/work-ranking.jpg",
      alt: "Leaderboard del Ranking-IA: puntuaciones ELO de GPT-5.2, Claude Opus 4.5, Gemini 3 Pro, Grok 4.1 y DeepSeek V4, difuminado hacia abajo",
      repo: "CharlyCyber/Ranking-IA",
      year: "2026",
      niche: "AI Agents",
    },
    {
      id: "web",
      name: "Diseños Webs",
      desc: "Diseño web a medida: identidades visuales, landings y portafolios reales desplegados en línea — del concepto al código.",
      mockup: {
        img: "/images/work-disenos-web.jpg",
        alt:
          "Muestra de diseño web: página de inicio de pupita's, gestora de redes sociales, con titular grande y elementos flotantes",
        url: "https://pupitas-manager.vercel.app",
        host: "pupitas-manager.vercel.app",
      },
      links: [
        {
          label: "pupitas-manager.vercel.app",
          url: "https://pupitas-manager.vercel.app",
          tag: "Nuevo",
        },
        {
          label: "portafolio-charli.vercel.app",
          url: "https://portafolio-charli.vercel.app",
          tag: "Antiguo",
        },
      ],
      year: "2026",
      niche: "Diseño Web",
    },
    {
      id: "webadn",
      name: "WebADN",
      desc: "Compilador de contexto e ingeniería inversa para agentes de IA: extrae el ADN visual y de movimiento de cualquier web y genera un kit listo para construir y medir.",
      img: "/images/work-webadn.jpg",
      alt: "Dashboard de WebADN: vista Extraer con formulario de web de referencia, nicho y botón de acción en acento lima",
      repo: "CharlyCyber/WebADN",
      year: "2026",
      niche: "AI DevTools",
    },
  ],
  en: [
    {
      id: "telegram",
      name: "Telegram Intelligence Bot",
      desc: "A system that combines three APIs to retrieve, organize and present audiovisual information with images from a single request.",
      shots: SHOTS,
      shotAlts: [
        "Audiovisual bot on Telegram: a search for Matrix with the numbered list of matches",
        "Audiovisual bot on Telegram: Matrix (1999) card with poster, type and synopsis",
      ],
      repo: "CharlyCyber/Telegram-Visual-Bot",
      year: "2025",
      niche: "Bots & APIs",
    },
    {
      id: "ranking",
      name: "AI Intelligence Agent",
      desc: "An agent that tracks AI news and benchmark rankings, making research easier and keeping you up to date.",
      img: "/images/work-ranking.jpg",
      alt: "Ranking-IA leaderboard: ELO scores for GPT-5.2, Claude Opus 4.5, Gemini 3 Pro, Grok 4.1 and DeepSeek V4, fading out at the bottom",
      repo: "CharlyCyber/Ranking-IA",
      year: "2026",
      niche: "AI Agents",
    },
    {
      id: "web",
      name: "Web Designs",
      desc: "Custom web design: visual identities, landing pages and real portfolios deployed online — from concept to code.",
      mockup: {
        img: "/images/work-disenos-web.jpg",
        alt:
          "Web design sample: homepage for pupita's, a social media manager, with a large headline and floating elements",
        url: "https://pupitas-manager.vercel.app",
        host: "pupitas-manager.vercel.app",
      },
      links: [
        {
          label: "pupitas-manager.vercel.app",
          url: "https://pupitas-manager.vercel.app",
          tag: "New",
        },
        {
          label: "portafolio-charli.vercel.app",
          url: "https://portafolio-charli.vercel.app",
          tag: "Old",
        },
      ],
      year: "2026",
      niche: "Web Design",
    },
    {
      id: "webadn",
      name: "WebADN",
      desc: "A context compiler and reverse-engineering tool for AI agents: it extracts the visual and motion DNA of any website and generates a kit ready to build and measure.",
      img: "/images/work-webadn.jpg",
      alt: "WebADN dashboard: Extract view with a reference-site form, niche field and a lime action button",
      repo: "CharlyCyber/WebADN",
      year: "2026",
      niche: "AI DevTools",
    },
  ],
};

const COPY: Record<Lang, {
  title: string;
  motionTitle: string;
  motionDesc: string;
  motionChip: string;
  repoAria: (repo: string) => string;
  copyAria: string;
  linkAria: (label: string) => string;
}> = {
  es: {
    title: "Proyectos destacados",
    motionTitle: "Motion & Diseño Gráfico",
    motionDesc:
      "Collage en movimiento con piezas de diseño gráfico seleccionadas: carteles, flyers y sistemas visuales para marcas reales.",
    motionChip: "Showreel en loop",
    repoAria: (repo) => `Ver el repositorio ${repo} en GitHub`,
    copyAria: "Copiar comando de clonación",
    linkAria: (label) => `Abrir ${label} en una pestaña nueva`,
  },
  en: {
    title: "Featured projects",
    motionTitle: "Motion & Graphic Design",
    motionDesc:
      "A moving collage of selected graphic design work: posters, flyers and visual systems for real brands.",
    motionChip: "Looping showreel",
    repoAria: (repo) => `View the ${repo} repository on GitHub`,
    copyAria: "Copy clone command",
    linkAria: (label) => `Open ${label} in a new tab`,
  },
};

/* ── Chip de repositorio: comando `gh repo clone` + copiar ──── */
function RepoChip({ repo }: { repo: string }) {
  const [copied, setCopied] = useState(false);
  const t = useCopy(COPY);
  const cmd = `gh repo clone ${repo}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(cmd);
    } catch {
      /* fallback para contextos sin Clipboard API */
      const ta = document.createElement("textarea");
      ta.value = cmd;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="mt-3 flex w-full max-w-lg items-stretch gap-2">
      <a
        href={`https://github.com/${repo}`}
        target="_blank"
        rel="noreferrer"
        aria-label={t.repoAria(repo)}
        className="group/repo flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-white/15 bg-black/45 px-3 py-2 backdrop-blur-sm transition-colors duration-300 hover:border-lime/60"
      >
        <Terminal className="size-3.5 shrink-0 text-lime" aria-hidden="true" />
        <code className="min-w-0 flex-1 truncate font-mono text-[11px] leading-none text-white/85 sm:text-[11.5px]">
          <SpecialText inView speed={10}>
            {cmd}
          </SpecialText>
        </code>
        <ArrowUpRight
          className="ml-auto hidden size-3.5 shrink-0 text-white/40 transition-colors duration-300 group-hover/repo:text-lime sm:block"
          aria-hidden="true"
        />
      </a>
      <button
        type="button"
        onClick={copy}
        aria-label={t.copyAria}
        className="flex shrink-0 cursor-pointer items-center rounded-lg border border-white/15 bg-black/45 px-2.5 text-white/60 backdrop-blur-sm transition-colors duration-300 hover:border-lime/60 hover:text-lime"
      >
        {copied ? (
          <Check className="size-3.5 text-lime" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

/* ── Chips de enlaces externos (muestras desplegadas en línea) ── */
function LinkChips({ links }: { links: WorkLink[] }) {
  const t = useCopy(COPY);
  return (
    <div className="mt-3 grid w-full max-w-lg gap-2">
      {links.map((l) => (
        <a
          key={l.url}
          href={l.url}
          target="_blank"
          rel="noreferrer"
          aria-label={t.linkAria(l.label)}
          className="group/link flex items-center gap-2 rounded-lg border border-white/15 bg-black/45 px-3 py-2 backdrop-blur-sm transition-colors duration-300 hover:border-lime/60"
        >
          <ArrowUpRight
            className="size-3.5 shrink-0 text-lime"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] leading-none text-white/85 sm:text-[11.5px]">
            <SpecialText inView speed={11}>
              {l.label}
            </SpecialText>
          </span>
          {l.tag ? (
            <span
              className="shrink-0 rounded-full bg-white/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-white/55 transition-colors duration-300 group-hover/link:bg-lime/15 group-hover/link:text-lime"
            >
              <SpecialText inView delay={0.3}>
                {l.tag}
              </SpecialText>
            </span>
          ) : null}
        </a>
      ))}
    </div>
  );
}

/* ── Stack anclado de tarjetas (efecto Skiper 17) ─────────────── */
function StickyWorks({ works }: { works: Work[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    const sticky = stickyRef.current;
    const cards = cardRefs.current;
    if (!container || !sticky || !cards[0]) return;

    let disposed = false;
    let release: (() => void) | null = null;
    void loadGsap().then(({ gsap, ScrollTrigger }) => {
      if (disposed) return;
      release = buildStack(gsap, ScrollTrigger);
    });
    return () => {
      disposed = true;
      release?.();
    };

    function buildStack(
      gsap: typeof gsapType,
      ScrollTrigger: typeof ScrollTriggerType,
    ): () => void {
      /* narrowing perdido al entrar en la función anidada */
      const rootEl = container;
      const stickyEl = sticky;
      const cardEls = cards;
      if (!rootEl || !stickyEl) return () => {};
      const ctx = gsap.context(() => {
      /* estado inicial: la primera tarjeta visible, las demás
         apiladas por debajo (desplazadas al 100% de su altura) */
      gsap.set(cardEls[0], { y: "0%", scale: 1, rotation: 0 });
      for (let i = 1; i < cardEls.length; i++) {
        if (cardEls[i]) {
          gsap.set(cardEls[i], { y: "100%", scale: 1, rotation: 0 });
        }
      }

      const timeline = gsap.timeline({
        scrollTrigger: {
          trigger: stickyEl,
          start: "top top",
          end: () => `+=${window.innerHeight * (cardEls.length - 1)}`,
          pin: true,
          scrub: 0.5,
          pinSpacing: true,
          anticipatePin: 1,
        },
      });

      /* en cada transición: la tarjeta actual se encoge y rota
         mientras la siguiente sube desde abajo */
      for (let i = 0; i < cardEls.length - 1; i++) {
        const current = cardEls[i];
        const next = cardEls[i + 1];
        if (!current || !next) continue;

        timeline.to(
          current,
          { scale: 0.7, rotation: 5, duration: 1, ease: "none" },
          i,
        );
        timeline.to(next, { y: "0%", duration: 1, ease: "none" }, i);
      }
    }, rootEl);

      /* sincronía con el Lenis global del sitio */
    const lenis = (
      window as unknown as {
        __lenis?: {
          on: (event: string, cb: () => void) => void;
          off: (event: string, cb: () => void) => void;
        };
      }
    ).__lenis;
    const onLenisScroll = () => ScrollTrigger.update();
    lenis?.on("scroll", onLenisScroll);

    /* recalcular al cambiar el ANCHO real (no con la barra de URL móvil) */
    let lastWidth = rootEl.clientWidth;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      const nextWidth = rootEl.clientWidth;
      if (Math.abs(nextWidth - lastWidth) < 2) return;
      lastWidth = nextWidth;
      if (resizeTimer !== undefined) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => ScrollTrigger.refresh(), 150);
    };
    const onWindowLoad = () => ScrollTrigger.refresh();
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(rootEl);
    window.addEventListener("load", onWindowLoad, { once: true });

      return () => {
        if (resizeTimer !== undefined) clearTimeout(resizeTimer);
        lenis?.off("scroll", onLenisScroll);
        window.removeEventListener("load", onWindowLoad);
        resizeObserver.disconnect();
        ctx.revert();
      };
    }
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <div
        ref={stickyRef}
        className="relative flex h-[100svh] w-full items-center justify-center overflow-hidden p-3 lg:p-8"
      >
        <div className="relative h-[90%] max-h-[900px] w-full max-w-sm overflow-hidden rounded-[24px] bg-ink shadow-[0_48px_96px_-40px_rgba(15,16,17,0.5)] sm:max-w-md sm:rounded-[28px] md:max-w-lg lg:max-w-xl xl:max-w-2xl 2xl:max-w-3xl">
          {works.map((work, i) => (
            <article
              key={work.id}
              ref={(el) => {
                cardRefs.current[i] = el;
              }}
              className="absolute inset-0 overflow-hidden rounded-[24px] will-change-transform sm:rounded-[28px]"
            >
              {/* visual: capturas reales flotantes (demo), muestra
                  de diseño web en marco de navegador, o imagen de
                  fondo a sangre completa */}
              {work.shots ? (
                <>
                  {/* fondo oscuro limpio con brillo lima — las capturas
                      de la demo destacan sobre él */}
                  <div
                    className="absolute inset-0 bg-[#0f1011]"
                    style={{
                      background:
                        "radial-gradient(62% 42% at 72% 8%, rgba(200,242,78,0.11), transparent 70%), radial-gradient(52% 32% at 12% 92%, rgba(200,242,78,0.05), transparent 70%), #0f1011",
                    }}
                    aria-hidden="true"
                  />
                  <div className="absolute inset-0">
                    {work.shots.map((shot, k) => (
                      <img
                        key={shot}
                        src={shot}
                        alt={work.shotAlts?.[k] ?? ""}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className={`absolute w-[43%] max-w-[218px] rounded-xl border border-white/15 object-cover object-top shadow-[0_28px_56px_-18px_rgba(0,0,0,0.75)] ${
                          k === 0
                            ? "left-[5%] top-[7%] -rotate-2"
                            : "right-[5%] top-[11%] rotate-2"
                        }`}
                      />
                    ))}
                  </div>
                </>
              ) : work.mockup ? (
                <>
                  {/* fondo oscuro con brillo cálido — la muestra de
                      diseño web (marco de navegador) destaca sobre él */}
                  <div
                    className="absolute inset-0 bg-[#0f1011]"
                    style={{
                      background:
                        "radial-gradient(60% 42% at 50% 24%, rgba(251,146,60,0.14), transparent 70%), radial-gradient(52% 32% at 10% 94%, rgba(200,242,78,0.05), transparent 70%), #0f1011",
                    }}
                    aria-hidden="true"
                  />
                  <a
                    href={work.mockup.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Ver el diseño ${work.mockup.host} en una pestaña nueva`}
                    className="group/mock absolute left-1/2 top-[7%] block w-[94%] max-w-[580px] -translate-x-1/2 -rotate-[1.6deg] overflow-hidden rounded-xl border border-white/15 bg-[#17181a] shadow-[0_36px_72px_-20px_rgba(0,0,0,0.8)] transition-all duration-500 hover:rotate-0 hover:border-lime/50 sm:top-[9%] sm:w-[90%]"
                  >
                    {/* barra de navegador */}
                    <span className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
                      <span className="flex gap-1.5" aria-hidden="true">
                        <span className="size-2 rounded-full bg-white/25" />
                        <span className="size-2 rounded-full bg-white/25" />
                        <span className="size-2 rounded-full bg-white/25" />
                      </span>
                      <span className="ml-1 min-w-0 flex-1 truncate rounded-md bg-black/45 px-2.5 py-1 text-center font-mono text-[9.5px] leading-none text-white/55 sm:text-[10.5px]">
                        <SpecialText inView speed={11}>
                          {work.mockup.host}
                        </SpecialText>
                      </span>
                      <ArrowUpRight
                        className="size-3.5 shrink-0 text-white/35 transition-colors duration-300 group-hover/mock:text-lime"
                        aria-hidden="true"
                      />
                    </span>
                    <img
                      src={work.mockup.img}
                      alt={work.mockup.alt}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="block w-full select-none"
                    />
                  </a>
                </>
              ) : (
                <img
                  src={work.img}
                  alt={work.alt}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="absolute inset-0 h-full w-full select-none object-cover"
                />
              )}

              {/* gradient scrim */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-black/25" />

              {/* índice */}
              <span className="font-num absolute right-6 top-6 text-[13px] font-medium text-white/80 sm:right-8 sm:top-8">
                0{i + 1} <span className="text-white/40">/ 0{works.length}</span>
              </span>

              {/* nombre + metadatos */}
              <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8">
                <div className="flex items-center gap-2.5">
                  <span className="rounded-full bg-lime px-3 py-1 text-[11px] font-semibold text-ink">
                    <SpecialText inView>
                      {work.niche}
                    </SpecialText>
                  </span>
                  <span className="font-num text-[12px] font-medium text-white/70">
                    {work.year}
                  </span>
                </div>
                <h3 className="mt-3 text-[clamp(1.45rem,3vw,2.3rem)] font-medium leading-none tracking-tight text-white">
                  {work.name}
                </h3>
                <p className="mt-2.5 line-clamp-3 max-w-md text-[13px] leading-relaxed text-white/75 sm:text-sm">
                  {work.desc}
                </p>
                {work.repo ? <RepoChip repo={work.repo} /> : null}
                {work.links ? <LinkChips links={work.links} /> : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Works() {
  const lang = useLang();
  const t = COPY[lang];
  return (
    <section id="proyectos" className="py-20 sm:py-28">
      {/* v1.45: cabecera reducida a «Proyectos destacados» a secas
          — fuera la etiqueta «Proyectos» y el botón «Ver todos los
          trabajos» — centrada y con el efecto shutter por
          rebanadas de HeroText (clic = repetir el efecto). El
          aria-label del h2 da el texto limpio a lectores de
          pantalla; las letras animadas son decorativas. */}
      <div className="relative z-40 mx-auto max-w-[1320px] bg-paper px-4 sm:px-6">
        <h2 aria-label={t.title} className="text-center">
          <span aria-hidden="true">
            {/* key por idioma: el shutter recalcula sus letras */}
            <HeroText key={lang} text={t.title} />
          </span>
        </h2>
      </div>

      {/* ── Los 3 proyectos bajo el efecto de tarjetas apiladas ── */}
      <div className="mt-10 sm:mt-14">
        <StickyWorks works={WORKS[lang]} />
      </div>

      {/* ── Motion gallery: un único vídeo grande horizontal ──
          `relative z-40` sube esta pantalla por ENCIMA del trazo que
          se dibuja con el scroll (overlay del ScrollStroke a z-30):
          la línea pasa por detrás de la pantalla de Motion & Diseño
          Gráfico. Va en el contenedor (por encima del Reveal, cuyo
          transform crearía su propio contexto de apilamiento) para
          competir directamente con el overlay en el contexto raíz. */}
      <div className="relative z-40 mx-auto mt-6 max-w-[1320px] px-4 sm:mt-8 sm:px-6">
        <MotionCard
          index={WORKS[lang].length}
          src="/videos/works-ticker.mp4"
          title={t.motionTitle}
          desc={t.motionDesc}
          tag="Motion Gallery"
          chip={t.motionChip}
        />
      </div>
    </section>
  );
}

function MotionCard({
  index,
  src,
  title,
  desc,
  tag,
  chip,
}: {
  index: number;
  src: string;
  title: string;
  desc: string;
  tag: string;
  chip: string;
}) {
  return (
    <Reveal delay={index * 0.08} y={60}>
      <motion.article
        className="group relative cursor-view"
        initial="rest"
        whileHover="hover"
        animate="rest"
      >
        {/* vídeo grande horizontal: 16/9 nativo (works-ticker
            re-codificado a 1280×720 con faststart en v1.45) → sin
            recortes, a todo el ancho del contenedor */}
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl bg-[#0a0a0b] sm:rounded-[28px]">
          <motion.div
            className="h-full w-full"
            variants={{ rest: { scale: 1 }, hover: { scale: 1.03 } }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            <LazyVideo
              src={src}
              poster="/images/works-ticker-poster.jpg"
              className="h-full w-full object-cover"
              autoPlay
              muted
              loop
              playsInline
              aria-hidden
            />
          </motion.div>

          {/* gradient scrim */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-95" />

          {/* label overlay */}
          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 sm:p-6">
            <motion.h3
              className="text-[clamp(1.2rem,2.6vw,2rem)] font-medium leading-none tracking-tight text-white"
              variants={{ rest: { y: 0 }, hover: { y: -4 } }}
              transition={{ duration: 0.4 }}
            >
              {title}
            </motion.h3>
            <motion.span
              className="flex shrink-0 items-center gap-2 rounded-full bg-lime px-4 py-2 text-[12px] font-semibold text-ink opacity-0"
              variants={{
                rest: { opacity: 0, y: 14, scale: 0.9 },
                hover: { opacity: 1, y: 0, scale: 1 },
              }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              {chip} <ArrowUpRight className="size-3.5" />
            </motion.span>
          </div>
        </div>

        {/* metadata row */}
        <div className="mt-4 grid grid-cols-[1fr_auto] items-center gap-4 px-1">
          <p className="max-w-xl text-[13.5px] leading-relaxed text-ink-soft sm:text-sm">
            {desc}
          </p>
          <span className="rounded-full bg-paper-dim px-3.5 py-1.5 text-[12px] font-medium text-ink">
            <SpecialText inView speed={16}>
              {tag}
            </SpecialText>
          </span>
        </div>
      </motion.article>
    </Reveal>
  );
}

