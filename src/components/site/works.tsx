"use client";

/* ────────────────────────────────────────────────────────────────
   Works — "Proyectos destacados".
   Los 4 proyectos se presentan en baraja con ProjectDeck
   (ui/scroll-stacking-cards.tsx): al hacer scroll, cada tarjeta
   (captura real del proyecto a sangre completa) sube en 3D
   desde abajo, se aplana y enfoca al aterrizar en el centro, y
   las de debajo se inclinan, se hunden y se atenúan bajo la
   siguiente. La esquina inferior derecha se recorta para el
   botón «Visitar» (nombre + dirección + flecha en lima).
   Adaptaciones de integración:
   · la baraja es presentacional: el índice accesible bajo la
     baraja conserva los enlaces reales (clonación, segunda
     web) y las descripciones, una sola vez en el DOM
   · sin GSAP en esta sección: ProjectDeck es scroll nativo
     (useScroll de motion) y convive con el Lenis global sin
     sincronía manual
   · la galería Motion sigue bajo el índice, sobre papel
   ──────────────────────────────────────────────────────────────── */

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  Terminal,
} from "lucide-react";
import { MaskLines, Reveal } from "./anim";
import { SpecialText } from "@/components/ui/special-text";
import { LazyVideo } from "@/components/ui/lazy-video";
import { ProjectDeck, type Project } from "@/components/ui/scroll-stacking-cards";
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
  eyebrow: string;
  title1: string;
  title2: string;
  visitLabel: string;
  deckFooterLead: string;
  deckFooterLink: string;
  deckFooterAria: string;
  motionTitle: string;
  motionDesc: string;
  motionChip: string;
  repoAria: (repo: string) => string;
  copyAria: string;
  linkAria: (label: string) => string;
}> = {
  es: {
    eyebrow: "Portafolio",
    title1: "Proyectos",
    title2: "destacados",
    visitLabel: "Visitar",
    deckFooterLead: "El próximo podría ser",
    deckFooterLink: "el tuyo",
    deckFooterAria: "Empezar un proyecto por WhatsApp",
    motionTitle: "Motion & Diseño Gráfico",
    motionDesc:
      "Collage en movimiento con piezas de diseño gráfico seleccionadas: carteles, flyers y sistemas visuales para marcas reales.",
    motionChip: "Showreel en loop",
    repoAria: (repo) => `Ver el repositorio ${repo} en GitHub`,
    copyAria: "Copiar comando de clonación",
    linkAria: (label) => `Abrir ${label} en una pestaña nueva`,
  },
  en: {
    eyebrow: "Portfolio",
    title1: "Featured",
    title2: "projects",
    visitLabel: "Visit",
    deckFooterLead: "Yours could be",
    deckFooterLink: "next",
    deckFooterAria: "Start a project on WhatsApp",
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

/* ── Los proyectos en baraja con ProjectDeck ───────────────────
   Cada tarjeta es la captura real del proyecto con su botón
   «Visitar» (repo en GitHub o web desplegada). El acento es el
   lima de marca en todos: la flecha sobre blanco. El pie de
   cierre (children) sube sobre la última tarjeta con el fondo
   de la pista y enlaza a WhatsApp. */
const DECK_GROUND = "#E7E8EA";

function DeckWorks({ works }: { works: Work[] }) {
  const t = useCopy(COPY);
  const projects = useMemo<Project[]>(
    () =>
      works.map((work) => ({
        name: work.name,
        summary: work.desc,
        url: work.repo
          ? `https://github.com/${work.repo}`
          : (work.mockup?.url ?? "#"),
        display: work.repo
          ? `github.com/${work.repo}`
          : work.mockup?.host,
        /* Captura vía el optimizador de Next (WebP, q=75): la
           tarjeta se muestra grande en escritorio. */
        image: dealImg(
          work.mockup ? work.mockup.img : (work.img ?? work.shots?.[0] ?? ""),
          1200,
        ),
        accent: "#9fd600",
      })),
    [works],
  );

  return (
    <ProjectDeck
      projects={projects}
      ground={DECK_GROUND}
      visitLabel={t.visitLabel}
    >
      {/* Cierre de la baraja: sube sobre la última tarjeta con
          el fondo de la pista y enlaza a WhatsApp. */}
      <footer
        className="relative z-10 flex h-svh flex-col items-center justify-center px-6 text-center"
        style={{ background: DECK_GROUND }}
      >
        <p className="text-balance text-3xl font-medium tracking-tight text-neutral-900 sm:text-5xl">
          {t.deckFooterLead}{" "}
          <a
            href="https://wa.me/5353463755"
            target="_blank"
            rel="noreferrer"
            aria-label={t.deckFooterAria}
            className="group inline-flex items-center gap-1 underline decoration-neutral-300 decoration-2 underline-offset-8 transition-colors duration-300 hover:decoration-neutral-900"
          >
            {t.deckFooterLink}
            <ArrowUpRight
              className="size-[0.72em] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
          .
        </p>
      </footer>
    </ProjectDeck>
  );
}

/* ── Índice accesible: nombres reales + enlaces, una sola vez ── */
function WorkIndex({ works }: { works: Work[] }) {
  return (
    <div className="relative z-40 mx-auto max-w-[1320px] bg-paper px-4 pt-8 sm:px-6 sm:pt-20">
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
    <section id="proyectos" className="bg-paper pb-20 pt-20 sm:pb-28 sm:pt-28">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <Reveal>
          <p className="label-caps">
            <SpecialText inView speed={15}>
              {t.eyebrow}
            </SpecialText>
          </p>
        </Reveal>
        <MaskLines
          as="h2"
          className="display-2 mt-5 max-w-4xl"
          lines={[<>{t.title1}</>, <>{t.title2}</>]}
        />
      </div>

      {/* ── Los 4 proyectos en baraja con ProjectDeck ── */}
      <div className="relative z-40 mt-10 overflow-x-clip sm:mt-14">
        <DeckWorks works={WORKS[lang]} />
      </div>

      {/* ── Índice con los enlaces reales de cada proyecto ── */}
      <WorkIndex works={WORKS[lang]} />

      {/* ── Motion gallery: un único vídeo grande horizontal ── */}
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

