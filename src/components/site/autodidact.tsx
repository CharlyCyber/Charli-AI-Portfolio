"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Code2, Cpu, MessageCircle, Terminal } from "lucide-react";
import { MaskLines, Reveal } from "./anim";
import { SpecialText } from "@/components/ui/special-text";
import { CurvedLoop } from "@/components/ui/curved-text-loop";
import {
  getDeviceTier,
  isCoarsePointer,
  observeIntersection,
} from "@/lib/perf";
import { useLang, type Lang } from "@/lib/i18n";
const Lanyard = dynamic(() => import("@/components/ui/lanyard"), {
  ssr: false,
});

/* v1.51 — textos por idioma (ES por defecto · EN). */
type ChatMsg = { from: "client" | "charli"; text: string };

const COPY: Record<Lang, {
  eyebrow: string;
  title: [string, string, string, string, string];
  intro: string;
  introTools: string;
  introOutro: string;
  noLowCode: string;
  live: string;
  clientMeta: string;
  charliMeta: string;
  chat: ChatMsg[];
  marquee: string[];
}> = {
  es: {
    eyebrow: "Sobre mí",
    title: ["Creador tecnológico autodidacta", "en la intersección de ", "IA, diseño", " y ", "código"],
    intro:
      "Más de 2 años utilizando herramientas de IA con actualización constante sobre nuevos modelos, herramientas, técnicas y avances del sector. Experiencia práctica con IDEs y entornos de programación asistida y agéntica: ",
    introTools: "Cursor, Claude Code, Google Antigravity, OpenCode y Codex",
    introOutro:
      ". Enfoque No-Low-Code: trabajo directamente con código y construyo soluciones personalizadas — la IA acelera el flujo, pero el criterio técnico y la revisión de resultados siempre son humanos.",
    noLowCode: "Enfoque No-Low-Code",
    live: "Colaboración en tiempo real",
    clientMeta: "Cliente · ahora",
    charliMeta: "CHARLI · escribiendo…",
    chat: [
      { from: "client", text: "¡Hola! Necesito una landing para mi negocio, con animaciones y formularios." },
      { from: "charli", text: "¡Hola! Perfecto. Antes de diseñar, cuéntame tu marca, público y objetivos: la IA acelera el proceso, pero la estrategia la definimos juntos." },
      { from: "client", text: "Me encantaría algo premium, oscuro, con motion." },
      { from: "charli", text: "Vamos con eso. Te preparo concepto visual, estructura orientada a conversión y una primera versión interactiva esta semana." },
    ],
    marquee: [
      "Generación visual",
      "Prompting avanzado",
      "Agentes de IA",
      "Integraciones de APIs",
      "Bots de Telegram",
      "Workflows",
      "Frontend",
      "Backend",
      "Motion",
      "No-Low-Code",
    ],
  },
  en: {
    eyebrow: "About me",
    title: ["Self-taught creative technologist", "at the intersection of ", "AI, design", " and ", "code"],
    intro:
      "More than 2 years using AI tools, constantly keeping up with new models, tools, techniques and industry breakthroughs. Hands-on experience with IDEs and AI-assisted, agentic development environments: ",
    introTools: "Cursor, Claude Code, Google Antigravity, OpenCode and Codex",
    introOutro:
      ". No-Low-Code approach: I work directly with code and build custom solutions — AI speeds up the workflow, but technical judgment and quality review are always human.",
    noLowCode: "No-Low-Code approach",
    live: "Real-time collaboration",
    clientMeta: "Client · now",
    charliMeta: "CHARLI · typing…",
    chat: [
      { from: "client", text: "Hi! I need a landing page for my business, with animations and forms." },
      { from: "charli", text: "Hi! Perfect. Before designing, tell me about your brand, audience and goals: AI speeds up the process, but we define the strategy together." },
      { from: "client", text: "I'd love something premium, dark, with motion." },
      { from: "charli", text: "Let's do it. I'll prepare the visual concept, a conversion-focused structure and a first interactive version this week." },
    ],
    marquee: [
      "Visual generation",
      "Advanced prompting",
      "AI agents",
      "API integrations",
      "Telegram bots",
      "Workflows",
      "Frontend",
      "Backend",
      "Motion",
      "No-Low-Code",
    ],
  },
};

/* Texto de la marquesina curva (CurvedLoop): las mismas palabras
   de siempre, separadas por el punto del componente original. */
const CURVED_TEXT: Record<Lang, string> = {
  es: `${COPY.es.marquee.join(" • ")} • `,
  en: `${COPY.en.marquee.join(" • ")} • `,
};

/* ─── Calibración de la tarjeta elástica ──────────────────────────────
   El lienzo del Lanyard cubre TODA la sección (overlay full-section:
   el canvas puede sobresalir de la zona de reposo y estirarse por
   encima de letras, chips y chat). La posición de la tarjeta se define
   como fracciones de ese lienzo, así que este hook mide la sección y
   la zona de reposo con un ResizeObserver y deriva:
   · size        → fracción del alto del lienzo que ocupa la tarjeta
                   (el Lanyard dibuja cardH = size · alto del lienzo).
   · strapLength → fracción que sienta el borde superior de la tarjeta
                   en zoneTop + 24 px (el Lanyard mapea el reposo a
                   cardTop = (0.12 + 0.30·strapLength) · alto del lienzo).
   · anchor      → "photo" (0.77, centro de la columna de la foto en el
                   grid 1.5fr/1fr) en escritorio; "center" en compacto.
   La altura queda acotada (≤400 px escritorio / ≤340 px compacto y
   móvil) y limitada por la propia zona de reposo. */

type CardAnchor = "photo" | "center";

interface CardCalibration {
  size: number;
  strapLength: number;
  anchor: CardAnchor;
}

const CARD_MAX_HEIGHT_DESKTOP = 400;
const CARD_MAX_HEIGHT_COMPACT = 340;
const CARD_TOP_OFFSET = 24;
const STRAP_REST_MIN = 0.12;
const STRAP_REST_SPAN = 0.3;

function useCardCalibration() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const [calibration, setCalibration] = useState<CardCalibration | null>(null);
  const [shouldLoadLanyard, setShouldLoadLanyard] = useState(false);

  /* v1.53 — la tarjeta elástica se hacía esperar: su montaje
     (chunk de three.js + texturas) sólo arrancaba a 2.500 px o al
     quedar ocioso el navegador, y aun así compilaba shaders y subía
     texturas justo al llegar. Ahora arranca antes y, sobre todo, el
     Lanyard hace su work-up (compilar materiales + primer render) al
     montar, no en el frame de aparición; la imagen de la cara también
     se decodifica antes de pintarse. Montarlo antes no cuesta
     animación: pausa su rAF fuera de pantalla (120 px de margen). */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || shouldLoadLanyard) return;

    const tier = getDeviceTier();
    const coarse = isCoarsePointer();
    const margin =
      tier === "low" ? "1200px 0px" : tier === "mid" || coarse ? "1600px 0px" : "2000px 0px";

    return observeIntersection(
      section,
      (isIntersecting) => {
        if (isIntersecting) setShouldLoadLanyard(true);
      },
      { rootMargin: margin, threshold: 0 }
    );
  }, [shouldLoadLanyard]);

  useEffect(() => {
    if (shouldLoadLanyard) return;
    /* v1.53 — arranque escalonado:
       · escritorio: en cuanto el hilo queda ocioso tras la carga, con
         tope de 6 s (así el chunk, la textura y la compilación de
         shaders ya están hechos cuando se llega a «Sobre mí»);
       · móvil / gama baja: no se fuerza nada en segundo plano —no le
         robamos la GPU al cubo del hero— y basta el margen de 1.200 px,
         que en un teléfono son varias pantallas de antelación. */
    if (getDeviceTier() === "low" || isCoarsePointer()) return;

    const idleWindow = window as Window & {
      requestIdleCallback?: (
        cb: () => void,
        options?: { timeout: number }
      ) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof idleWindow.requestIdleCallback === "function") {
      const id = idleWindow.requestIdleCallback(
        () => setShouldLoadLanyard(true),
        { timeout: 6000 }
      );
      return () => idleWindow.cancelIdleCallback?.(id);
    }
    const timer = setTimeout(() => setShouldLoadLanyard(true), 5000);
    return () => clearTimeout(timer);
  }, [shouldLoadLanyard]);

  useEffect(() => {
    const section = sectionRef.current;
    const zone = zoneRef.current;
    if (!section || !zone) return undefined;

    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    let frame: number | null = null;

    const measure = () => {
      frame = null;
      const sectionBox = section.getBoundingClientRect();
      const zoneBox = zone.getBoundingClientRect();
      if (sectionBox.width < 1 || sectionBox.height < 1) return;

      const zoneTop = zoneBox.top - sectionBox.top;
      if (zoneBox.height < CARD_TOP_OFFSET + 40) return;

      const desktop = desktopQuery.matches;
      const cardHeight = Math.min(
        desktop ? CARD_MAX_HEIGHT_DESKTOP : CARD_MAX_HEIGHT_COMPACT,
        zoneBox.height - CARD_TOP_OFFSET
      );
      const size = Math.min(0.9, Math.max(0.15, cardHeight / sectionBox.height));
      const topRatio = (zoneTop + CARD_TOP_OFFSET) / sectionBox.height;
      const strapLength = Math.min(
        1,
        Math.max(0, (topRatio - STRAP_REST_MIN) / STRAP_REST_SPAN)
      );
      const next: CardCalibration = {
        size,
        strapLength,
        anchor: desktop ? "photo" : "center"
      };

      setCalibration((prev) =>
        prev &&
        prev.size === next.size &&
        prev.strapLength === next.strapLength &&
        prev.anchor === next.anchor
          ? prev
          : next
      );
    };

    const schedule = () => {
      if (frame === null) frame = requestAnimationFrame(measure);
    };

    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    observer.observe(zone);
    desktopQuery.addEventListener("change", schedule);
    measure();

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      desktopQuery.removeEventListener("change", schedule);
    };
  }, []);

  return { sectionRef, zoneRef, calibration, shouldLoadLanyard };
}

export function Autodidact() {
  const { sectionRef, zoneRef, calibration, shouldLoadLanyard } = useCardCalibration();
  const [lanyardReady, setLanyardReady] = useState(false);
  const lang = useLang();
  const t = COPY[lang];

  return (
    <section
      id="sobre-mi"
      ref={sectionRef}
      className="relative isolate py-20 sm:py-28"
    >
      <div className="relative z-10 mx-auto max-w-[1320px] px-4 sm:px-6">
        <Reveal>
          <p className="label-caps">
            <SpecialText inView>{t.eyebrow}</SpecialText>
          </p>
        </Reveal>

        <div className="mt-5 grid gap-10 lg:grid-cols-[1.5fr_1fr] lg:gap-14">
          <div>
            <MaskLines
              as="h2"
              className="display-2"
              lines={[
                <>{t.title[0]}</>,
                <>
                  {t.title[1]}
                  <span className="italic font-normal">{t.title[2]}</span>
                  {t.title[3]}
                  <span className="italic font-normal">{t.title[4]}</span>.
                </>,
              ]}
            />
            <Reveal delay={0.15} className="mt-6 max-w-xl">
              <p className="text-[15px] leading-relaxed text-ink-soft sm:text-base">
                {t.intro}
                <strong className="font-semibold text-ink">{t.introTools}</strong>
                {t.introOutro}
              </p>
            </Reveal>

            {/* Agent tools chips */}
            <Reveal delay={0.25} className="mt-7">
              <div className="flex flex-wrap gap-2.5">
                {[
                  { icon: Terminal, label: "Cursor" },
                  { icon: Cpu, label: "Claude Code" },
                  { icon: Code2, label: "Google Antigravity" },
                  { icon: Terminal, label: "OpenCode" },
                  { icon: Cpu, label: "Codex" },
                ].map((t, ti) => (
                  <span
                    key={t.label}
                    className="flex items-center gap-2 rounded-full border border-black/10 bg-white px-4 py-2 text-[13px] font-medium transition-all duration-300 hover:-translate-y-0.5 hover:border-ink"
                  >
                    <t.icon className="size-3.5 text-ink-soft" />
                    <SpecialText inView delay={ti * 0.07} speed={18}>
                      {t.label}
                    </SpecialText>
                  </span>
                ))}
                <span className="flex items-center rounded-full bg-ink px-4 py-2 text-[13px] font-medium text-lime">
                  <SpecialText inView delay={0.4} speed={18}>
                    {t.noLowCode}
                  </SpecialText>
                </span>
              </div>
            </Reveal>
          </div>

          {/* Zona de reposo de la tarjeta elástica: la foto estática fue
              sustituida por la propia tarjeta 3D (frontal = foto, reverso =
              logo), que cuelga del overlay full-section y reposa aquí —
              sobre esta zona, sin tapar el texto de la izquierda. */}
          <div ref={zoneRef} className="pointer-events-none relative aspect-[4/4.4]" aria-hidden="true">
            {/* Foto estática SOLO como red de seguridad mientras la
                tarjeta 3D pinta su primera textura (con la precarga
                de v1.45 casi nunca se llega a ver) y como fallback
                permanente si WebGL no está disponible. Al estar la
                tarjeta lista se funde, sin el corte brusco de antes. */}
            <div
              className={`absolute inset-0 grid place-items-center transition-opacity duration-700 ease-out ${
                lanyardReady ? "opacity-0" : "opacity-100"
              }`}
            >
              <img
                src="/images/charli-perfil-card.webp"
                alt=""
                loading="lazy"
                decoding="async"
                className="h-auto w-[min(72vw,320px)] rounded-[1.45rem] border border-black/10 object-cover shadow-[0_24px_64px_-30px_rgba(15,16,17,0.55)]"
              />
            </div>
          </div>
        </div>

        {/* Real-time chat mockup */}
        <Reveal className="mt-20" y={50}>
          <div className="overflow-hidden rounded-3xl border border-black/[0.07] bg-white shadow-[0_24px_80px_-32px_rgba(15,16,17,0.3)]">
            <div className="flex items-center justify-between border-b border-black/[0.06] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <span className="live-dot size-2 rounded-full bg-lime-deep" />
                <p className="label-caps !text-ink">
                  <SpecialText inView speed={13}>
                    {t.live}
                  </SpecialText>
                </p>
              </div>
              <MessageCircle className="size-4 text-ink-soft" />
            </div>

            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto_1fr] lg:items-center">
              {/* client side */}
              <div className="space-y-3">
                {t.chat.filter((m) => m.from === "client").map((m, i) => (
                  <motion.div
                    key={i}
                    className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-paper-dim px-4 py-3 text-[13.5px] leading-relaxed"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.2 + i * 0.35, duration: 0.5 }}
                  >
                    {m.text}
                  </motion.div>
                ))}
                <motion.span
                  className="block text-right text-[11px] text-ink-soft/60"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.4 }}
                >
                  <SpecialText inView delay={0.4}>
                    {t.clientMeta}
                  </SpecialText>
                </motion.span>
              </div>

              {/* divider */}
              <div className="hidden lg:block">
                <div className="dot-sep h-40 w-[2px]" />
              </div>

              {/* charli side */}
              <div className="space-y-3">
                {t.chat.filter((m) => m.from === "charli").map((m, i) => (
                  <motion.div
                    key={i}
                    className="mr-auto max-w-[85%] rounded-2xl rounded-bl-md bg-ink px-4 py-3 text-[13.5px] leading-relaxed text-white"
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.4 + i * 0.35, duration: 0.5 }}
                  >
                    {m.text}
                  </motion.div>
                ))}
                <motion.div
                  className="mr-auto flex items-center gap-2"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: 0.9 }}
                >
                  <img
                    src="/images/charli-avatar.jpg"
                    alt="Charli"
                    loading="lazy"
                    decoding="async"
                    className="size-6 rounded-full object-cover"
                  />
                  <span className="text-[11px] text-ink-soft/60">
                    <SpecialText inView delay={0.9} speed={16}>
                      {t.charliMeta}
                    </SpecialText>
                  </span>
                </motion.div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>

      {/* Marquesina curva — las palabras recorren un arco en
          bucle infinito LENTO (CurvedLoop de 21st.dev, ver
          ui/curved-text-loop). v1.46: movimiento CONSTANTE hacia
          la izquierda, sin depender de arrastre con cursor ni
          dedo (fuera la interacción de la demo original). La
          lista de habilidades es decorativa aquí (se repite en
          el resto de la sección), por eso va aria-hidden. */}
      <div
        className="relative z-10 mt-16 overflow-hidden border-y border-black/[0.07] bg-white py-6 sm:py-8"
        aria-hidden="true"
      >
        <div className="mx-auto w-full max-w-[1400px]">
          <CurvedLoop
            marqueeText={CURVED_TEXT[lang]}
            speed={0.55}
            curveAmount={160}
            className="fill-ink"
          />
        </div>
      </div>

      {/* Overlay full-section con la tarjeta elástica: cubre TODA la
          sección (mucho más que la zona de reposo) para que la tarjeta
          pueda estirarse por encima de letras, chips y chat. En móvil
          (hasta lg) la tarjeta viaja POR DETRÁS del contenido
          (z-0 + contenido en z-10): el texto queda siempre legible y
          la tarjeta asoma alrededor; en escritorio (lg:z-30) vuelve a
          quedar por encima como siempre. El Lanyard
          escucha en window y hace hit-testing contra la tarjeta, así que
          el overlay es transparente al puntero y el contenido de abajo
          sigue siendo interactivo. La tarjeta reposa calibrada sobre la
          zona de la derecha (ancla "photo", factor 0.77) con balanceo
          de brisa; un clic la gira (foto ↔ logo). */}
      <div
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden lg:z-30"
        aria-hidden="true"
      >
        {shouldLoadLanyard && calibration && (
          <Lanyard
            /* v1.53: versión optimizada (720×920 webp, 68 KB) en lugar
               del original de 1024×1308 (180 KB): mismo encuadre, menos
               bytes y menos decodificación al pintar la cara. */
            frontImage="/images/charli-perfil-card.webp"
            backImage="/images/logo-card.webp"
            orientation="portrait"
            finish="glossy"
            metal="silver"
            elasticity={0.55}
            breeze={0.28}
            intro
            size={calibration.size}
            strapLength={calibration.strapLength}
            anchor={calibration.anchor}
            onReady={() => setLanyardReady(true)}
          />
        )}
      </div>
    </section>
  );
}
