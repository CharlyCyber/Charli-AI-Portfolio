"use client";

import dynamic from "next/dynamic";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Globe2, MapPin, Send } from "lucide-react";
import { FlipGroup, flipWords } from "@/components/ui/flip-links";
import { MaskLines, Reveal, EASE_OUT } from "./anim";
import { SpecialText } from "@/components/ui/special-text";
import type { FlowingMenuItem } from "@/components/ui/flowing-menu";
import GradientBlobCard from "@/components/ui/gradient-bold-card";
import { observeIntersection } from "@/lib/perf";
import { useLang, type Lang } from "@/lib/i18n";
import {
  CATEGORY_IDS,
  PRICING,
  type Category,
  type Condition,
  type ContentPlan,
  type CurrencyTab,
  type ServiceGroup,
} from "./pricing-copy";

const FlowingMenu = dynamic(() => import("@/components/ui/flowing-menu"), {
  ssr: false,
});

/* ── Condiciones comerciales (v1.44 — franjas FlowingMenu) ────
   Cada condición es una franja Obsidian: `title` es la palabra en
   reposo (label Anton vía `.cond-flow` en globals.css), `phrase`
   es el texto ÍNTEGRO que recorre la banda lima (marquee hacia la
   IZQUIERDA a 50 px/s — Recovery-6), `meta` un descriptor corto
   (solo escritorio) e `img` la foto de la franja. El clic navega a
   #proyecto-en-mente — SmoothScroll (Lenis) intercepta el ancla y
   la anima con offset -90; en táctil, el primer toque activa la
   franja (la extensión vive dentro del FlowingMenu).
   v1.51: contenido por idioma en ./pricing-copy (ES · EN). */

/* Derivado a nivel de módulo (referencia estable entre renders,
   una lista por idioma): `text` = palabra en reposo, `marquee` =
   frase que recorre la banda lima, `image` = foto de la franja,
   `link` = ancla #proyecto-en-mente. */
const COND_ITEMS: Record<Lang, FlowingMenuItem[]> = {
  es: PRICING.es.conditions.map(toFlowItem),
  en: PRICING.en.conditions.map(toFlowItem),
};

function toFlowItem(c: Condition): FlowingMenuItem {
  return {
    text: c.title,
    marquee: c.phrase,
    meta: c.meta,
    image: c.img,
    link: "#proyecto-en-mente",
  };
}

/* Marco anti-CLS: reserva la altura exacta de las 5 franjas
   (86/108/120 px por fila) y solo monta el FlowingMenu cuando el
   bloque entra en el viewport (once, 25%). */
function CondicionesFlow({ lang }: { lang: Lang }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });

  return (
    <div ref={ref} className="cond-flow h-[430px] sm:h-[540px] lg:h-[600px]">
      {inView && (
        <FlowingMenu
          items={COND_ITEMS[lang]}
          bgColor="#0f1011"
          textColor="#f3f2ed"
          marqueeBgColor="#c8f24e"
          marqueeTextColor="#0f1011"
          speed={50}
          direction="left"
          stretch={0.3}
          magnet={0.15}
          followCursor={0.4}
          dimInactive={true}
          align="left"
          showIndex={true}
          showArrow={true}
          imageShape="rounded"
          ariaLabel={PRICING[lang].ui.conditionsAria}
        />
      )}
    </div>
  );
}

/* ── v1.49 — Pestañas de categorías dentro de Tarifas ─────────
   Cuatro categorías en el mismo bloque: 01 Web & Desarrollo (las
   tarjetas con pestañas USD/CUP), 02 Contenido & Creatividad
   (planes mensuales que usan las MISMAS pestañas de moneda de la
   cabecera), 03 Automatización & Bots y 04 Sistemas & Análisis
   (sin precios fijos: «Solicitar cotización»). */
const CATEGORY_NUMS: Record<Category, string> = {
  web: "01",
  contenido: "02",
  auto: "03",
  sistemas: "04",
};

/* ── 02 · Contenido & Creatividad ───────────────────────────────
   v1.50: el plan internacional es una suscripción ASÍNCRONA real
   ($150–$250 USD/mes de lanzamiento, niveles Esencial/Pro).
   La especificación de vídeos depende del plan visible. */
const videoSpec = (lang: Lang, plan: ContentPlan): [string, string][] => {
  const { videoSpecKeys: k, videoSpecValues: v } = PRICING[lang].ui;
  return [
    [k[0], plan.videos],
    [k[1], v[0]],
    [k[2], v[1]],
    [k[3], v[2]],
    [k[4], v[3]],
  ];
};

/* Tarjeta informativa pequeña (especificaciones, límites y
   condiciones de la pestaña de contenido). */
function InfoCard({
  title,
  delay = 0,
  children,
}: {
  title: string;
  delay?: number;
  children: ReactNode;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
      className="h-full rounded-[24px] border border-black/[0.08] bg-white p-6"
    >
      {/* Título en texto plano: SpecialText no envuelve líneas
          (whitespace-pre) y estos títulos son largos */}
      <h4 className="text-[12.5px] font-semibold uppercase tracking-[0.12em]">{title}</h4>
      <div className="mt-4">{children}</div>
    </motion.section>
  );
}

const bulletDot = (
  <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-ink/40" aria-hidden="true" />
);

function ContenidoPanel({ currency, lang }: { currency: CurrencyTab; lang: Lang }) {
  const copy = PRICING[lang];
  const ui = copy.ui;
  const plan = copy.contentPlans[currency];
  return (
    <div className="mt-12">
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
        className="mx-auto max-w-2xl text-center text-[15px] leading-relaxed text-ink-soft"
      >
        {ui.contentIntro}
      </motion.p>

      <AnimatePresence mode="wait">
        <motion.article
          key={currency}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -18 }}
          transition={{ duration: 0.5, ease: EASE_OUT }}
          className="relative mx-auto mt-10 w-full max-w-md"
        >
          <span className="absolute -top-3 left-7 z-20 rounded-full bg-lime px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
            <SpecialText inView>{plan.badge}</SpecialText>
          </span>
          <GradientBlobCard tone="dark" blobDelay={0} className="h-full">
            {/* Misma composición en una columna que las tarjetas
                principales (encuadre probado a cualquier ancho).
                Las frases de «Incluye» van en texto PLANO, sin
                SpecialText: ese efecto es `whitespace-pre` pensado
                para etiquetas cortas y en frases largas no envuelve
                líneas — el texto se salía de la tarjeta y quedaba
                recortado por su overflow-hidden. */}
            <div className="flex h-full flex-col p-7 text-white sm:p-8">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-lime">
                <SpecialText inView speed={15}>{plan.tag}</SpecialText>
              </p>
              <h3 className="mt-2.5 text-[15px] font-semibold uppercase tracking-[0.1em] opacity-80">
                <SpecialText inView speed={17}>{plan.name}</SpecialText>
              </h3>
              <p className="mt-4 flex items-baseline gap-2">
                <span className="text-[clamp(2.4rem,4vw,3.4rem)] font-medium leading-none tracking-tight text-lime">
                  {plan.price}
                </span>
                <span className="text-[13px] font-medium text-white/60">
                  <SpecialText inView delay={0.3}>{plan.currency}</SpecialText>
                </span>
              </p>
              {plan.priceNote && (
                <p className="mt-2.5 text-[12.5px] font-medium text-white/60">
                  {plan.priceNote}
                </p>
              )}
              <p className="mt-4 text-[13.5px] leading-relaxed text-white/75">
                {plan.description}
              </p>
              <p className="mt-7 text-[12.5px] font-semibold uppercase tracking-[0.12em] text-white/85">
                <SpecialText inView>{ui.includesMonthly}</SpecialText>
              </p>
              <ul className="mt-4 space-y-3">
                {plan.features.map((f, fi) => (
                  <li key={fi} className="flex items-start gap-2.5 text-[13.5px] leading-snug">
                    <span className="mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full bg-lime/20 text-lime">
                      <Check className="size-3" strokeWidth={2.5} />
                    </span>
                    <span className="min-w-0 text-white/80">{f}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[12.5px] leading-relaxed text-white/60">
                <span className="font-semibold text-white/85">{ui.idealFor}</span>
                {plan.ideal}
              </p>
              <div className="mt-auto pt-8">
                <FlipGroup className="block">
                  <a
                    href="#proyecto-en-mente"
                    className="group inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-lime px-6 py-3.5 text-[14px] font-semibold text-ink transition-transform duration-300 hover:scale-[1.02] active:scale-95"
                  >
                    <span>{flipWords(ui.startProject)}</span>
                    <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </FlipGroup>
              </div>
            </div>
          </GradientBlobCard>
        </motion.article>
      </AnimatePresence>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <InfoCard title={ui.videoSpecTitle} delay={0.08}>
          <ul className="space-y-2.5 text-[13px] leading-relaxed text-ink-soft">
            {videoSpec(lang, plan).map(([k, v], ki) => (
              <li key={ki} className="flex gap-2.5">
                {bulletDot}
                <span>
                  <strong className="font-semibold text-ink">{k}: </strong>
                  {v}
                </span>
              </li>
            ))}
          </ul>
        </InfoCard>
        <InfoCard title={ui.limitsTitle} delay={0.16}>
          <p className="text-[13px] leading-relaxed text-ink-soft">{copy.planLimits}</p>
        </InfoCard>
        <InfoCard title={ui.monthlyTitle} delay={0.24}>
          <ul className="space-y-2.5 text-[13px] leading-relaxed text-ink-soft">
            {copy.monthlyConditions.map((c, ci) => (
              <li key={ci} className="flex gap-2.5">
                {bulletDot}
                <span>{c}</span>
              </li>
            ))}
          </ul>
        </InfoCard>
      </div>
    </div>
  );
}

/* Bloque técnico común a Automatización & Bots y Sistemas &
   Análisis: infraestructura, condiciones y nota comercial. */
function Infraestructura({ lang }: { lang: Lang }) {
  const copy = PRICING[lang];
  return (
    <motion.div
      initial={{ opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay: 0.2, ease: EASE_OUT }}
      className="mt-5 rounded-[24px] border border-black/[0.08] bg-white p-6 sm:p-7"
    >
      <h4 className="text-[12.5px] font-semibold uppercase tracking-[0.12em]">
        {copy.ui.infraTitle}
      </h4>
      <ul className="mt-4 grid gap-x-8 gap-y-2.5 text-[13px] leading-relaxed text-ink-soft md:grid-cols-2">
        {copy.infraPoints.map((t, ti) => (
          <li key={ti} className="flex gap-2.5">
            {bulletDot}
            <span>{t}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 border-l-2 border-lime pl-4 text-[13.5px] italic leading-relaxed text-ink">
        &ldquo;{copy.commercialNote}&rdquo;
      </p>
    </motion.div>
  );
}

function ServiciosPanel({ data, lang }: { data: ServiceGroup; lang: Lang }) {
  const ui = PRICING[lang].ui;
  return (
    <div className="mt-12">
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: EASE_OUT }}
        className="max-w-2xl text-[15px] leading-relaxed text-ink-soft"
      >
        {data.intro}
      </motion.p>
      {/* v1.49 (ajuste): las tarjetas de servicios visten el MISMO
          GradientBlobCard con borde animado que las principales de
          Web & Desarrollo. Como estos servicios no tienen precio
          fijo (documento del cliente), el hueco del precio muestra
          «Cotización» en grande — visible en cada tarjeta — con su
          botón «Solicitar cotización», igual que el «Empezar
          proyecto» de las principales. Títulos y textos en plano
          (SpecialText no envuelve y desbordaría). */}
      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.services.map((s, i) => (
          <motion.article
            key={i}
            initial={{ opacity: 0, y: 36 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.05 + i * 0.08, ease: EASE_OUT }}
            className="relative h-full"
          >
            <GradientBlobCard tone="light" blobDelay={-i * 1.7} className="h-full">
              <div className="flex h-full flex-col p-7">
                <span className="grid size-10 place-items-center rounded-full bg-paper-dim text-ink">
                  <s.icon className="size-[18px]" strokeWidth={2} />
                </span>
                <h4 className="mt-4 text-[15px] font-semibold uppercase tracking-[0.1em] opacity-80">
                  {s.title}
                </h4>
                <p className="mt-4 flex items-baseline gap-2">
                  <span className="text-[clamp(1.9rem,3vw,2.5rem)] font-medium leading-none tracking-tight">
                    {ui.quote}
                  </span>
                </p>
                <p className="mt-1.5 text-[12.5px] font-medium text-ink-soft">
                  {ui.quoteSub}
                </p>
                <p className="mt-4 text-[13.5px] leading-relaxed text-ink-soft">{s.text}</p>
                <div className="mt-auto pt-8">
                  <FlipGroup className="block">
                    <a
                      href="#proyecto-en-mente"
                      className="group inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ink px-6 py-3.5 text-[14px] font-semibold text-white transition-transform duration-300 hover:scale-[1.02] active:scale-95"
                    >
                      <span>{flipWords(ui.requestQuote)}</span>
                      <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  </FlipGroup>
                </div>
              </div>
            </GradientBlobCard>
          </motion.article>
        ))}
      </div>
      {/* La explicación de la tarifa queda como nota bajo la
          rejilla (el «Solicitar cotización» vive ya en cada
          tarjeta, como el CTA de las principales) */}
      <motion.p
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.15, ease: EASE_OUT }}
        className="mt-8 text-center text-[12.5px] leading-relaxed text-ink-soft"
      >
        <span className="font-semibold uppercase tracking-[0.12em] text-ink">{ui.rate}</span>
        {data.tarifa}
      </motion.p>
      <Infraestructura lang={lang} />
    </div>
  );
}

export function Pricing() {
  const sectionRef = useRef<HTMLElement>(null);
  const [tab, setTab] = useState<CurrencyTab>("intl");
  /* v1.49: pestaña de categoría activa (01–04). La de moneda
     (Nacional/CUP · Internacional/USD) se mantiene en la
     cabecera y gobierna tanto Web & Desarrollo como los planes
     de Contenido & Creatividad. */
  const [category, setCategory] = useState<Category>("web");
  const lang = useLang();
  const copy = PRICING[lang];
  const ui = copy.ui;
  const tiers = copy.tiers[tab];

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    return observeIntersection(
      el,
      (isIntersecting) => {
        el.classList.toggle("pricing-offscreen", !isIntersecting);
      },
      { rootMargin: "200px 0px", threshold: 0 }
    );
  }, []);

  return (
    <section
      id="tarifas"
      ref={sectionRef}
      className="pricing-offscreen py-20 sm:py-28"
    >
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6">
        <Reveal>
          <p className="label-caps">
            <SpecialText inView>{ui.eyebrow}</SpecialText>
          </p>
        </Reveal>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-8">
          <MaskLines
            as="h2"
            className="display-2 max-w-xl"
            lines={[<>{ui.title[0]}</>, <>{ui.title[1]}</>]}
          />
          <Reveal delay={0.15}>
            <div
              role="tablist"
              aria-label={ui.currencyAria}
              className="inline-flex rounded-full border border-black/[0.08] bg-white p-1"
            >
              {(
                [
                  ["intl", ui.currencyTabs.intl, Globe2],
                  ["cu", ui.currencyTabs.cu, MapPin],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`relative flex items-center gap-2 rounded-full px-4 py-2.5 text-[13.5px] font-medium transition-colors duration-300 sm:px-5 ${
                    tab === id ? "text-white" : "text-ink-soft hover:text-ink"
                  }`}
                >
                  {tab === id && (
                    <motion.span
                      layoutId="price-pill"
                      className="absolute inset-0 rounded-full bg-ink"
                      transition={{ duration: 0.45, ease: EASE_OUT }}
                    />
                  )}
                  <Icon className="relative z-10 size-4" />
                  <span className="relative z-10 hidden sm:inline">
                    <SpecialText inView speed={15}>
                      {label}
                    </SpecialText>
                  </span>
                  <span className="relative z-10 sm:hidden">
                    <SpecialText inView>
                      {id === "intl" ? "USD" : "CUP"}
                    </SpecialText>
                  </span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        {/* v1.49 — pestañas de categorías (01–04): el cambio es
            interno a Tarifas, sin navegar a otra página. El
            contenido de Web & Desarrollo (debajo) queda intacto. */}
        <Reveal delay={0.2} className="mt-10">
          <div
            role="tablist"
            aria-label={ui.categoriesAria}
            className="grid grid-cols-2 gap-1 rounded-[26px] border border-black/[0.08] bg-white p-1 lg:grid-cols-4"
          >
            {CATEGORY_IDS.map((id) => ({ id, num: CATEGORY_NUMS[id], ...ui.categories[id] })).map((c) => (
              <button
                key={c.id}
                role="tab"
                aria-selected={category === c.id}
                onClick={() => setCategory(c.id)}
                className={`relative flex items-center justify-center gap-2 rounded-full px-3 py-2.5 text-[13px] font-medium transition-colors duration-300 ${
                  category === c.id ? "text-white" : "text-ink-soft hover:text-ink"
                }`}
              >
                {category === c.id && (
                  <motion.span
                    layoutId="cat-pill"
                    className="absolute inset-0 rounded-full bg-ink"
                    transition={{ duration: 0.45, ease: EASE_OUT }}
                  />
                )}
                <span
                  className={`relative z-10 text-[10.5px] font-bold tracking-[0.14em] ${
                    category === c.id ? "text-lime" : "text-ink/35"
                  }`}
                >
                  {c.num}
                </span>
                <span className="relative z-10 hidden md:inline">
                  <SpecialText inView speed={15}>{c.label}</SpecialText>
                </span>
                <span className="relative z-10 md:hidden">
                  <SpecialText inView>{c.short}</SpecialText>
                </span>
              </button>
            ))}
          </div>
        </Reveal>

        {category === "web" && (
        <>
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -18 }}
            transition={{ duration: 0.5, ease: EASE_OUT }}
            className="mt-12 grid gap-5 lg:grid-cols-3"
          >
            {/* v1.46 — las 3 tarjetas visten el GradientBlobCard
                (ui/gradient-bold-card.tsx): cristal con el blob
                rosa→rojo→amarillo recorriendo las esquinas tras
                el contenido. La destacada usa el tono oscuro del
                componente (ya era la tarjeta tinta); cada blob
                va desincronizado (−i·1,7 s) para que las tres no
                pulsen a la vez. La insignia «Más popular» vive
                FUERA de la caja con overflow-hidden (dentro, el
                −top-3 quedaría recortado por el borde). */}
            {tiers.map((t, i) => (
              <motion.article
                key={i}
                initial={{ opacity: 0, y: 36 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: i * 0.09, ease: EASE_OUT }}
                className="relative h-full"
              >
                {t.featured && (
                  <span className="absolute -top-3 left-7 z-20 rounded-full bg-lime px-3.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-ink">
                    <SpecialText inView>{ui.popular}</SpecialText>
                  </span>
                )}
                <GradientBlobCard
                  tone={t.featured ? "dark" : "light"}
                  blobDelay={-i * 1.7}
                  className="h-full"
                >
                <div
                  className={`flex h-full flex-col p-7 sm:p-8 ${
                    t.featured ? "text-white" : ""
                  }`}
                >
                <h3 className="text-[15px] font-semibold uppercase tracking-[0.1em] opacity-80">
                  <SpecialText inView delay={i * 0.08} speed={17}>
                    {t.name}
                  </SpecialText>
                </h3>
                <p className="mt-4 flex items-baseline gap-2">
                  <span
                    className={`text-[clamp(2.4rem,4vw,3.4rem)] font-medium leading-none tracking-tight ${
                      t.featured ? "text-lime" : ""
                    }`}
                  >
                    {t.price}
                  </span>
                  <span
                    className={`text-[13px] font-medium ${
                      t.featured ? "text-white/60" : "text-ink-soft"
                    }`}
                  >
                    <SpecialText inView delay={0.3}>
                      {t.currency}
                    </SpecialText>
                  </span>
                </p>
                <ul className="mt-7 space-y-3">
                  {t.features.map((f, fi) => (
                    /* .fm-wrap (globals.css): pre-wrap para las features
                       de las tarjetas — evita el overflow en ≤360px. */
                    <li
                      key={f}
                      className="fm-wrap flex items-start gap-2.5 text-[13.5px] leading-snug"
                    >
                      <span
                        className={`mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full ${
                          t.featured ? "bg-lime/20 text-lime" : "bg-paper-dim text-ink"
                        }`}
                      >
                        <Check className="size-3" strokeWidth={2.5} />
                      </span>
                      <span className={t.featured ? "text-white/80" : "text-ink-soft"}>
                        <SpecialText inView delay={0.25 + fi * 0.06} speed={11}>
                          {f}
                        </SpecialText>
                      </span>
                    </li>
                  ))}
                </ul>
                {/* mt-auto empuja el botón al fondo → los 3 quedan alineados */}
                <div className="mt-auto pt-8">
                  <FlipGroup className="block">
                    <a
                      href="#proyecto-en-mente"
                      className={`group inline-flex w-full items-center justify-center gap-1.5 rounded-full px-6 py-3.5 text-[14px] font-semibold transition-transform duration-300 hover:scale-[1.02] active:scale-95 ${
                        t.featured
                          ? "bg-lime text-ink"
                          : "bg-ink text-white"
                      }`}
                    >
                      <span>{flipWords(ui.startProject)}</span>
                      <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  </FlipGroup>
                </div>
                </div>
                </GradientBlobCard>
              </motion.article>
            ))}
          </motion.div>
        </AnimatePresence>

        {/* v1.50 — posicionamiento asíncrono: sin llamadas, el brief
            llega por mensaje y el prototipo vivo en 48 h. */}
        <Reveal delay={0.05} className="mt-10">
          <div className="mx-auto flex max-w-3xl flex-col items-center gap-3 rounded-[24px] border border-black/[0.08] bg-white px-6 py-5 text-center sm:flex-row sm:text-left">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-lime text-ink">
              <Send className="size-4" />
            </span>
            <p className="text-[14px] leading-relaxed text-ink-soft">
              <strong className="font-semibold text-ink">{ui.asyncStrong}</strong>{" "}
              {ui.asyncText}
            </p>
          </div>
        </Reveal>

        <Reveal delay={0.1} className="mt-8">
          <p className="text-center text-[12.5px] leading-relaxed text-ink-soft">
            {ui.webFootnote}
          </p>
        </Reveal>
        </>
        )}

        {category === "contenido" && <ContenidoPanel currency={tab} lang={lang} />}
        {category === "auto" && <ServiciosPanel data={copy.automation} lang={lang} />}
        {category === "sistemas" && <ServiciosPanel data={copy.systems} lang={lang} />}

        {/* Condiciones comerciales — franjas interactivas (FlowingMenu):
            cada condición es una franja; hover/toque despliega la banda
            lima con la frase completa recorriendo hacia la IZQUIERDA
            (50 px/s) y el clic navega a #proyecto-en-mente. */}
        <Reveal className="mt-16" y={44}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-xl font-semibold tracking-tight sm:text-2xl">
              {ui.conditionsTitle}
            </h3>
            <span className="label-caps">
              <SpecialText inView>{ui.conditionsBadge}</SpecialText>
            </span>
          </div>
          <CondicionesFlow lang={lang} />
          <p className="mt-4 text-center text-[12.5px] text-ink-soft">
            <SpecialText inView>{ui.conditionsHint}</SpecialText>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
