"use client";

/* ────────────────────────────────────────────────────────────────
   Works — "Proyectos destacados".
   Los 4 proyectos se presentan bajo el efecto CardDeal: las
   tarjetas entran en una grilla con el scroll, una tras otra,
   como cartas que se reparten (se levantan desde una esquina,
   se curvan con el aire, se llenan con el color lima y se posan
   planas en su lugar). Al aterrizar, el resplandor lima queda
   atrás y sigue el puntero entre los huecos.
   Las tarjetas conservan la estética original (imagen de vista
   previa, datos y enlace). Integrado al lenguaje visual de
   CHARLI AI (ink/lima/papel, bilingüe ES/EN).
   ──────────────────────────────────────────────────────────────── */

import { useState, type ReactNode } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, Copy, Terminal } from "lucide-react";
import { Reveal } from "./anim";
import { SpecialText } from "@/components/ui/special-text";
import { LazyVideo } from "@/components/ui/lazy-video";
import { CardDeal, type DealCard } from "@/components/ui/card-deal";
import HeroText from "@/components/ui/hero-shutter-text";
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

/* v1.51 — textos por idioma. `id` estable entre idiomas. */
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
        alt: "Muestra de diseño web: página de inicio de pupita's, gestora de redes sociales, con titular grande y elementos flotantes",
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
        alt: "Web design sample: homepage for pupita's, a social media manager, with a large headline and floating elements",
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

const COPY: Record<
  Lang,
  {
    title: string;
    heroSub: string;
    dealt: string;
    dealtSub: string;
    motionTitle: string;
    motionDesc: string;
    motionChip: string;
    repoAria: (repo: string) => string;
    copyAria: string;
    linkAria: (label: string) => string;
  }
> = {
  es: {
    title: "Proyectos destacados",
    heroSub: "Desliza para descubrirlos.",
    dealt: "Todos sobre la mesa.",
    dealtSub: "Pasa el cursor por la grilla.",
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
    heroSub: "Scroll to reveal them.",
    dealt: "All on the table.",
    dealtSub: "Move your cursor across the grid.",
    motionTitle: "Motion & Graphic Design",
    motionDesc:
      "A moving collage of selected graphic design work: posters, flyers and visual systems for real brands.",
    motionChip: "Looping showreel",
    repoAria: (repo) => `View the ${repo} repository on GitHub`,
    copyAria: "Copy clone command",
    linkAria: (label) => `Open ${label} in a new tab`,
  },
};

/** A gentle entrance: rises and fades in, a beat after `delay` seconds. */
function Rise({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <div
      className={className}
      style={{
        animation: `rh-rise 1.1s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s both`,
      }}
    >
      <style>{`@keyframes rh-rise { from { opacity: 0; transform: translateY(28px); } } @media (prefers-reduced-motion: reduce) { @keyframes rh-rise { from { opacity: 0; } } }`}</style>
      {children}
    </div>
  );
}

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
        className="group/repo flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[var(--deal-ink,rgba(255,255,255,0.15))]/15 bg-[var(--deal-bg,rgba(0,0,0,0.45))]/45 px-3 py-2 backdrop-blur-sm transition-colors duration-300 hover:border-[var(--deal-accent,#c8f24e)]/60"
      >
        <Terminal className="size-3.5 shrink-0 text-[var(--deal-accent,#c8f24e)]" aria-hidden="true" />
        <code className="min-w-0 flex-1 truncate font-mono text-[11px] leading-none text-[var(--deal-ink,rgba(255,255,255,0.85))] sm:text-[11.5px]">
          {cmd}
        </code>
        <ArrowUpRight
          className="ml-auto hidden size-3.5 shrink-0 text-[var(--deal-mute,rgba(255,255,255,0.4))] transition-colors duration-300 group-hover/repo:text-[var(--deal-accent,#c8f24e)] sm:block"
          aria-hidden="true"
        />
      </a>
      <button
        type="button"
        onClick={copy}
        aria-label={t.copyAria}
        className="flex shrink-0 cursor-pointer items-center rounded-lg border border-[var(--deal-ink,rgba(255,255,255,0.15))]/15 bg-[var(--deal-bg,rgba(0,0,0,0.45))]/45 px-2.5 text-[var(--deal-mute,rgba(255,255,255,0.6))] backdrop-blur-sm transition-colors duration-300 hover:border-[var(--deal-accent,#c8f24e)]/60 hover:text-[var(--deal-accent,#c8f24e)]"
      >
        {copied ? (
          <Check className="size-3.5 text-[var(--deal-accent,#c8f24e)]" aria-hidden="true" />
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
          className="group/link flex items-center gap-2 rounded-lg border border-[var(--deal-ink,rgba(255,255,255,0.15))]/15 bg-[var(--deal-bg,rgba(0,0,0,0.45))]/45 px-3 py-2 backdrop-blur-sm transition-colors duration-300 hover:border-[var(--deal-accent,#c8f24e)]/60"
        >
          <ArrowUpRight
            className="size-3.5 shrink-0 text-[var(--deal-accent,#c8f24e)]"
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate font-mono text-[11px] leading-none text-[var(--deal-ink,rgba(255,255,255,0.85))] sm:text-[11.5px]">
            {l.label}
          </span>
          {l.tag ? (
            <span className="shrink-0 rounded-full bg-[var(--deal-ink,rgba(255,255,255,0.1))]/10 px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-wide text-[var(--deal-mute,rgba(255,255,255,0.55))] transition-colors duration-300 group-hover/link:bg-[var(--deal-accent,#c8f24e)]/15 group-hover/link:text-[var(--deal-accent,#c8f24e)]">
              {l.tag}
            </span>
          ) : null}
        </a>
      ))}
    </div>
  );
}
/** Contenido de una carta de proyecto. Conserva la estética original
 *  (imagen de vista previa, datos y enlace) y usa variables --deal-*
 *  para que el relleno de luz del CardDeal funcione. */
function ProjectCardFace({
  work,
  index,
  total,
}: {
  work: Work;
  index: number;
  total: number;
}) {
  return (
    <div className="relative h-full w-full overflow-hidden bg-[var(--deal-bg,#0f1011)] text-[var(--deal-ink,#ffffff)] [container-type:size]">
      {/* visual: capturas reales flotantes (demo), muestra de diseño web en marco de navegador, o imagen de fondo */}
      {work.shots ? (
        <>
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(62% 42% at 72% 8%, color-mix(in srgb, var(--deal-accent, #c8f24e) 18%, transparent), transparent 70%), radial-gradient(52% 32% at 12% 92%, color-mix(in srgb, var(--deal-accent, #c8f24e) 8%, transparent), transparent 70%), var(--deal-bg, #0f1011)",
            }}
            aria-hidden="true"
          />
          <div className="absolute inset-0">
            {work.shots.map((shot, k) => (
              <img
                key={shot}
                src={shot}
                alt={work.shotAlts?.[k] ?? ""}
                loading="eager"
                decoding="async"
                draggable={false}
                className={`absolute w-[43%] max-w-[240px] rounded-xl border border-[var(--deal-ink,#ffffff)]/15 object-cover object-top shadow-[0_28px_56px_-18px_rgba(0,0,0,0.75)] ${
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
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(60% 42% at 50% 24%, rgba(251,146,60,0.14), transparent 70%), radial-gradient(52% 32% at 10% 94%, color-mix(in srgb, var(--deal-accent, #c8f24e) 8%, transparent), transparent 70%), var(--deal-bg, #0f1011)",
            }}
            aria-hidden="true"
          />
          <a
            href={work.mockup.url}
            target="_blank"
            rel="noreferrer"
            aria-label={work.mockup.host}
            className="group/mock absolute left-1/2 top-[7%] block w-[94%] max-w-[680px] -translate-x-1/2 -rotate-[1.6deg] overflow-hidden rounded-xl border border-[var(--deal-ink,#ffffff)]/15 bg-[#17181a] shadow-[0_36px_72px_-20px_rgba(0,0,0,0.8)] transition-all duration-500 hover:rotate-0 hover:border-[var(--deal-accent,#c8f24e)]/50 sm:top-[8%] sm:w-[90%]"
          >
            {/* barra de navegador */}
            <span className="flex items-center gap-2 border-b border-white/10 px-3 py-2">
              <span className="flex gap-1.5" aria-hidden="true">
                <span className="size-2 rounded-full bg-white/25" />
                <span className="size-2 rounded-full bg-white/25" />
                <span className="size-2 rounded-full bg-white/25" />
              </span>
              <span className="ml-1 min-w-0 flex-1 truncate rounded-md bg-black/45 px-2.5 py-1 text-center font-mono text-[9.5px] leading-none text-white/55 sm:text-[10.5px]">
                {work.mockup.host}
              </span>
              <ArrowUpRight
                className="size-3.5 shrink-0 text-white/35 transition-colors duration-300 group-hover/mock:text-[var(--deal-accent,#c8f24e)]"
                aria-hidden="true"
              />
            </span>
            <img
              src={work.mockup.img}
              alt={work.mockup.alt}
              loading="eager"
              decoding="async"
              draggable={false}
              className="block w-full select-none"
            />
          </a>
        </>
      ) : (
        <img
          src={work.img}
          alt={work.alt ?? ""}
          loading="eager"
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full select-none object-cover"
        />
      )}

      {/* scrim: se tiñe con --deal-bg para que el relleno de luz sea visible */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(to top, color-mix(in srgb, var(--deal-bg, #0f1011) 65%, transparent) 0%, color-mix(in srgb, var(--deal-bg, #0f1011) 5%, transparent) 50%, color-mix(in srgb, var(--deal-bg, #0f1011) 25%, transparent) 100%)",
        }}
      />

      {/* índice */}
      <span className="font-num absolute right-[5.5cqw] top-[5.5cqw] text-[3.2cqw] font-medium text-[var(--deal-mute,rgba(255,255,255,0.8))]">
        0{index + 1}{" "}
        <span className="opacity-50">/ 0{total}</span>
      </span>

      {/* nombre + metadatos */}
      <div className="absolute inset-x-0 bottom-0 p-[5.5cqw]">
        <div className="flex items-center gap-[2.2cqw]">
          <span className="rounded-full bg-[var(--deal-accent,#c8f24e)] px-[2.8cqw] py-[0.9cqw] text-[2.6cqw] font-semibold text-[var(--deal-accent-ink,#0f1011)]">
            {work.niche}
          </span>
          <span className="font-num text-[2.8cqw] font-medium text-[var(--deal-mute,rgba(255,255,255,0.72))]">
            {work.year}
          </span>
        </div>
        <h3 className="mt-[2.4cqw] text-[5.8cqw] font-medium leading-none tracking-tight text-[var(--deal-ink,#ffffff)]">
          {work.name}
        </h3>
        <p className="mt-[2cqw] line-clamp-3 max-w-[82%] text-[3cqw] leading-[1.45] text-[var(--deal-mute,rgba(255,255,255,0.75))]">
          {work.desc}
        </p>
        {work.repo ? <RepoChip repo={work.repo} /> : null}
        {work.links ? <LinkChips links={work.links} /> : null}
      </div>
    </div>
  );
}

function buildCards(works: Work[]): DealCard[] {
  return works.map((work, index) => ({
    label: `${work.name} — ${work.niche} (${work.year}). ${work.desc}`,
    content: <ProjectCardFace work={work} index={index} total={works.length} />,
  }));
}

export function Works() {
  const lang = useLang();
  const t = COPY[lang];
  const works = WORKS[lang];
  const cards = buildCards(works);

  return (
    <section id="proyectos" className="bg-paper">
      <div className="relative z-40 mx-auto max-w-[1320px] bg-paper px-4 pt-20 pb-10 sm:px-6 sm:pt-28 sm:pb-14">
        <h2 aria-label={t.title} className="text-center">
          <span aria-hidden="true">
            <HeroText key={lang} text={t.title} />
          </span>
        </h2>
      </div>

      {/* ── Los proyectos bajo el efecto de cartas repartidas ── */}
      <CardDeal
        cards={cards}
        tint="#c8f24e"
        tintInk="#0f1011"
        curl={100}
        columns={2}
        aspect={0.8}
        length={3.8}
        headroom={0.16}
        footroom={0.1}
        className="z-40 bg-[#0f1011]"
      >
        {/* Fondo oscuro de la escena (ink) */}
        <div className="absolute inset-0 bg-[#0f1011]" />

        {/* Resplandor lima que nace desde abajo a medida que las cartas aterrizan */}
        <div
          className="absolute inset-x-[-20%] bottom-0 h-[110svh]"
          style={{
            opacity: "calc(0.06 + var(--form) * 0.94)",
            translate: "0 calc((1 - var(--form)) * 18svh)",
          }}
          aria-hidden="true"
        >
          <div className="absolute inset-0 bg-[radial-gradient(55%_62%_at_50%_100%,#f3ffd0_0%,#dff57a_16%,#c8f24e_32%,#8fb82a_48%,#3f5a12_66%,#1a2608_84%,transparent_98%)]" />
        </div>

        {/* Fundido inferior hacia el papel para enlazar con el resto de la página */}
        <div
          className="absolute inset-x-0 bottom-0 h-[24svh] bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.06)_25%,rgba(255,255,255,0.36)_55%,rgba(255,255,255,0.84)_82%,#ffffff_100%)]"
          style={{ opacity: "clamp(0, (var(--form) - 0.6) * 2.5, 1)" }}
          aria-hidden="true"
        />

        {/* Título: entra suave y se desvanece/sube/desenfoca al empezar el scroll */}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-5 pb-[8svh] text-center">
          <Rise>
            <p className="mb-5 text-[11px] font-semibold tracking-[0.28em] uppercase text-lime/80 sm:text-[12px]">
              0{works.length} — {works.length === 1 ? "Project" : lang === "es" ? "Proyectos" : "Projects"}
            </p>
            <h2
              className="text-[clamp(2.4rem,6.8vw,5rem)] leading-[0.96] font-semibold tracking-[-0.04em] text-balance text-white"
              style={{
                opacity: "clamp(0, 1 - (var(--p) - 0.01) * 11, 1)",
                translate:
                  "0 calc(clamp(0, var(--p) - 0.01, 0.1) * -60svh)",
                filter:
                  "blur(calc(clamp(0, var(--p) - 0.01, 0.1) * 60px))",
              }}
            >
              <span className="block">{t.title}</span>
              <span className="mt-3 block text-[0.42em] leading-[1.2] font-medium tracking-[-0.01em] text-white/55 sm:mt-4">
                {t.heroSub}
              </span>
            </h2>
          </Rise>
        </div>
      </CardDeal>

      {/* Línea de cierre de la repartida */}
      <div className="relative z-40 bg-paper px-5 pb-2 pt-6 text-center text-ink sm:pt-2">
        <p className="text-[clamp(1.8rem,3.8vw,2.8rem)] leading-[1.1] font-medium tracking-[-0.03em]">
          {t.dealt}{" "}
          <span className="text-ink-soft">{t.dealtSub}</span>
        </p>
      </div>

      {/* Lista accesible (los visuales de las cartas son aria-hidden) */}
      <ul className="sr-only">
        {works.map((work) => (
          <li key={work.id}>
            <span>
              {work.name} — {work.niche} ({work.year}): {work.desc}
            </span>
            {work.repo ? (
              <a href={`https://github.com/${work.repo}`}>GitHub: {work.repo}</a>
            ) : null}
            {work.links?.map((l) => (
              <a key={l.url} href={l.url}>
                {l.label}
              </a>
            ))}
          </li>
        ))}
      </ul>

      {/* ── Motion gallery: un único vídeo grande horizontal ── */}
      <div className="relative z-40 mx-auto mt-6 max-w-[1320px] px-4 pb-20 sm:mt-8 sm:px-6 sm:pb-28">
        <MotionCard
          index={works.length}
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
