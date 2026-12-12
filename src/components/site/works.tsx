"use client";

/* ────────────────────────────────────────────────────────────────
   Works — "Proyectos destacados".
   Los 4 proyectos se presentan con CardDeal (ui/card-deal.tsx):
   al hacer scroll, cada tarjeta sube desde su esquina inferior,
   rizada como una hoja al viento y llena de luz lima, y se
   aplana en su celda de la cuadrícula (2×2 en escritorio, pila
   en móvil). La luz tras la cuadrícula sigue al puntero.
   Adaptaciones de integración:
   · la cara de cada tarjeta es 100 % presentacional (el efecto
     la dibuja ~26 veces): imagen inset + panel sólido en
     --deal-bg para que el relleno lima se vea, texto plano
   · los enlaces reales (repo / webs) viven en el índice
     accesible bajo la cuadrícula, una sola vez en el DOM
   · sin GSAP en esta sección: CardDeal es scroll nativo y
     convive con el Lenis global sin sincronía manual
   · la banda oscura va a z-40, sobre el trazo de ScrollStroke,
     igual que la cabecera y la galería Motion
   ──────────────────────────────────────────────────────────────── */

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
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
import { CardDeal, type DealCard } from "@/components/ui/card-deal";
import { useCopy, useLang, type Lang } from "@/lib/i18n";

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

/* Imagen ligera para las tarjetas vía el optimizador de Next
   (WebP redimensionado y cacheado en CDN, q=75: la única
   calidad que Next 16 acepta en producción): ~100 KB en total
   frente a 564 KB de los originales. La cara se dibuja ~26
   veces y en móvil gama media el decode manda; no se usa
   next/image porque su envoltorio se multiplicaría por tira. */
const dealImg = (src: string, width: number) =>
  `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=75`;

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
  dealLine1: string;
  dealLine2: string;
  motionTitle: string;
  motionDesc: string;
  motionChip: string;
  repoAria: (repo: string) => string;
  copyAria: string;
  linkAria: (label: string) => string;
}> = {
  es: {
    title: "Proyectos destacados",
    dealLine1: "Cuatro proyectos,",
    dealLine2: "repartidos al deslizar.",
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
    dealLine1: "Four projects,",
    dealLine2: "dealt as you scroll.",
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
        className="group/repo flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-ink/15 bg-paper-dim px-3 py-2 transition-colors duration-300 hover:border-lime-deep/70"
      >
        <Terminal className="size-3.5 shrink-0 text-lime-deep" aria-hidden="true" />
        <code className="min-w-0 flex-1 truncate font-mono text-[11px] leading-none text-ink/85 sm:text-[11.5px]">
          <SpecialText inView speed={10}>
            {cmd}
          </SpecialText>
        </code>
        <ArrowUpRight
          className="ml-auto hidden size-3.5 shrink-0 text-ink/40 transition-colors duration-300 group-hover/repo:text-lime-deep sm:block"
          aria-hidden="true"
        />
      </a>
      <button
        type="button"
        onClick={copy}
        aria-label={t.copyAria}
        className="flex shrink-0 cursor-pointer items-center rounded-lg border border-ink/15 bg-paper-dim px-2.5 text-ink/60 transition-colors duration-300 hover:border-lime-deep/70 hover:text-lime-deep"
      >
        {copied ? (
          <Check className="size-3.5 text-lime-deep" aria-hidden="true" />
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
          className="group/link flex items-center gap-2 rounded-lg border border-ink/15 bg-paper-dim px-3 py-2 transition-colors duration-300 hover:border-lime-deep/70"
        >
          <ArrowUpRight
            className="size-3.5 shrink-0 text-lime-deep"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] leading-none text-ink/85 sm:text-[11.5px]">
            <SpecialText inView speed={11}>
              {l.label}
            </SpecialText>
          </span>
          {l.tag ? (
            <span
              className="shrink-0 rounded-full bg-ink/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-ink/55 transition-colors duration-300 group-hover/link:bg-lime/40 group-hover/link:text-ink"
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

/* ── Cara de tarjeta (presentacional: se dibuja ~50 veces) ─────
   Panel sólido en --deal-bg con la imagen inset arriba: así el
   relleno de luz lima se ve al volar y se drena al aterrizar.
   Sin enlaces, botones ni hooks; alt vacío porque el texto real
   va en la lista sr-only de CardDeal y en el índice inferior. */
function WorkFace({ work, index, total }: { work: Work; index: number; total: number }) {
  return (
    <div className="h-full w-full bg-[var(--deal-bg,#17181a)] text-[var(--deal-ink,#ffffff)] [container-type:size]">
      <div className="flex h-full flex-col gap-[3.2cqw] p-[5cqw]">
        <div className="relative min-h-0 flex-1 overflow-hidden rounded-[3.5cqw]">
          {work.shots ? (
            <div className="flex h-full gap-[2cqw]">
              {work.shots.map((shot) => (
                <img
                  key={shot}
                  src={dealImg(shot, 384)}
                  alt=""
                  aria-hidden="true"
                  loading="eager"
                  decoding="async"
                  draggable={false}
                  className="h-full w-1/2 select-none rounded-[3.5cqw] object-cover object-top"
                />
              ))}
            </div>
          ) : (
            <img
              src={dealImg(work.mockup ? work.mockup.img : (work.img ?? ""), 640)}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              draggable={false}
              className="absolute inset-0 h-full w-full select-none object-cover object-top"
            />
          )}
        </div>
        <div>
          <div className="flex items-center gap-[2.4cqw]">
            <span className="rounded-full bg-[var(--deal-ink,#ffffff)] px-[2.8cqw] py-[1cqw] text-[clamp(10px,2.6cqw,12px)] font-semibold leading-none text-[var(--deal-bg,#17181a)]">
              {work.niche}
            </span>
            <span className="font-num text-[clamp(11px,2.8cqw,13px)] font-medium text-[var(--deal-mute,rgba(255,255,255,0.62))]">
              {work.year}
            </span>
            <span className="font-num ml-auto text-[clamp(11px,2.8cqw,13px)] font-medium text-[var(--deal-mute,rgba(255,255,255,0.62))]">
              0{index + 1} / 0{total}
            </span>
          </div>
          <p className="mt-[2.6cqw] text-[clamp(20px,5.4cqw,32px)] font-medium leading-none tracking-tight">
            {work.name}
          </p>
          <p className="mt-[2cqw] line-clamp-2 max-w-[92%] text-[clamp(11.5px,3.4cqw,15px)] leading-snug text-[var(--deal-mute,rgba(255,255,255,0.62))]">
            {work.desc}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ── Los proyectos repartidos con CardDeal ───────────────────── */
function DealWorks({ works }: { works: Work[] }) {
  const t = useCopy(COPY);
  /* Montaje diferido: CardDeal (200→104 caras, imágenes) no entra
     en el HTML inicial ni hidrata hasta acercarse al viewport;
     el índice inferior cubre SEO/no-JS. El placeholder reserva la
     altura de la sección para no desplazar lo que sigue. */
  const hostRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const isMobile = useSyncExternalStore(
    (onChange) => {
      const mq = matchMedia(
        "(max-width: 639px), (pointer: coarse) and (max-width: 900px)",
      );
      mq.addEventListener("change", onChange);
      return () => mq.removeEventListener("change", onChange);
    },
    () =>
      matchMedia("(max-width: 639px), (pointer: coarse) and (max-width: 900px)")
        .matches,
    () => false,
  );
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMounted(true);
          io.disconnect();
        }
      },
      { rootMargin: "200% 0px" },
    );
    io.observe(host);
    return () => io.disconnect();
  }, []);
  const cards = useMemo<DealCard[]>(
    () =>
      works.map((work, i) => ({
        label: `${work.name} (${work.niche}, ${work.year}): ${work.desc}`,
        content: <WorkFace work={work} index={i} total={works.length} />,
      })),
    [works],
  );

  if (!mounted) {
    return (
      <div
        ref={hostRef}
        aria-hidden="true"
        className="bg-ink"
        style={{ height: isMobile ? "calc(2.6 * 100svh)" : "calc(3.6 * 100svh)" }}
      />
    );
  }

  return (
    <CardDeal
      cards={cards}
      columns={2}
      aspect={0.72}
      radius={28}
      length={isMobile ? 2.6 : 3.6}
      tint="#c8f24e"
      tintInk="#0f1011"
      curl={isMobile ? 55 : 100}
      strips={isMobile ? 6 : 12}
      lite={isMobile}
      headroom={0.1}
      footroom={0.1}
    >
      {/* Banda oscura de marca: un resplandor lima sube desde
          abajo según aterrizan las tarjetas y el pie se funde
          con el papel de la galería Motion. */}
      <div className="absolute inset-0 bg-ink" />
      <div
        className="absolute inset-x-[-20%] bottom-0 hidden h-[110svh] sm:block"
        style={{
          opacity: "calc(0.08 + var(--form) * 0.92)",
          translate: "0 calc((1 - var(--form)) * 18svh)",
        }}
        aria-hidden="true"
      >
        <div className="absolute inset-0 bg-[radial-gradient(55%_62%_at_50%_100%,#f4ffd6_0%,#e2f98a_16%,#c8f24e_32%,#9fd600_46%,#5c7a12_64%,#24300a_82%,transparent_96%)]" />
      </div>
      <div
        className="absolute inset-x-0 bottom-0 hidden h-[24svh] bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.1)_25%,rgba(255,255,255,0.4)_55%,rgba(255,255,255,0.85)_82%,#fff_100%)] sm:block"
        style={{ opacity: "clamp(0, (var(--form) - 0.6) * 2.5, 1)" }}
        aria-hidden="true"
      />
      {/* Frase de entrada: llena la primera pantalla oscura y se
          levanta, difumina y desvanece cuando la primera tarjeta
          empieza a subir. */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-5 pb-[6svh] text-center motion-reduce:hidden">
        <p
          className="text-[clamp(2.4rem,6vw,4.5rem)] font-medium leading-[1.02] tracking-[-0.035em] text-white text-balance"
          style={{
            opacity: "clamp(0, 1 - (var(--p) - 0.01) * 11, 1)",
            translate: "0 calc(clamp(0, var(--p) - 0.01, 0.1) * -60svh)",
            filter: isMobile
              ? undefined
              : "blur(calc(clamp(0, var(--p) - 0.01, 0.1) * 60px))",
          }}
        >
          <span className="block">{t.dealLine1}</span>
          <span className="block text-white/55">{t.dealLine2}</span>
        </p>
      </div>
    </CardDeal>
  );
}

/* ── Índice accesible: nombres reales + enlaces, una sola vez ── */
function WorkIndex({ works }: { works: Work[] }) {
  return (
    <div className="relative z-40 mx-auto max-w-[1320px] bg-paper px-4 pt-14 sm:px-6 sm:pt-20">
      <div className="grid gap-x-10 gap-y-10 md:grid-cols-2">
        {works.map((work, i) => (
          <article key={work.id} className="border-t border-ink/15 pt-5">
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-2">
              <span className="font-num text-[13px] font-medium text-ink/60">
                0{i + 1}
              </span>
              <h3 className="text-[clamp(1.25rem,2.4vw,1.7rem)] font-medium leading-none tracking-tight text-ink">
                {work.name}
              </h3>
              <span className="ml-auto shrink-0 rounded-full bg-paper-dim px-3 py-1 text-[11px] font-medium text-ink">
                <SpecialText inView>
                  {work.niche}
                </SpecialText>
              </span>
              <span className="font-num shrink-0 text-[12px] font-medium text-ink/70">
                {work.year}
              </span>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
              {work.desc}
            </p>
            {work.alt || work.mockup || work.shotAlts ? (
              <p className="sr-only">
                {work.alt ?? work.mockup?.alt ?? work.shotAlts?.join(". ")}
              </p>
            ) : null}
            {work.repo ? <RepoChip repo={work.repo} /> : null}
            {work.links ? <LinkChips links={work.links} /> : null}
          </article>
        ))}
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

      {/* ── Los 4 proyectos repartidos con CardDeal ──
          z-40: la banda oscura pasa por encima del trazo de
          ScrollStroke, como la cabecera y la galería Motion. */}
      <div className="relative z-40 mt-10 sm:mt-14">
        <DealWorks works={WORKS[lang]} />
      </div>

      {/* ── Índice con los enlaces reales de cada proyecto ── */}
      <WorkIndex works={WORKS[lang]} />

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

