"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Counter, MaskLines, Reveal } from "./anim";
import { SpecialText } from "@/components/ui/special-text";
import { LazyVideo } from "@/components/ui/lazy-video";
import { useCopy, type Lang } from "@/lib/i18n";

const STAT_VALUES = [
  { to: 2, suffix: "+" },
  { to: 3, suffix: "" },
  { to: 5, suffix: "" },
  { to: 100, suffix: "%" },
];

/* v1.51 — textos por idioma (ES por defecto · EN). */
const COPY: Record<Lang, {
  eyebrow: string;
  lines: [string, string, string, string];
  body: string;
  stats: [string, string, string, string];
}> = {
  es: {
    eyebrow: "Enfoque de trabajo",
    lines: [
      "La IA integrada en cada proyecto",
      "potencia",
      ", mejora y multiplica",
      "su impacto — y hoy es indispensable.",
    ],
    body: "Integrarla ya no es una ventaja: es una necesidad obligatoria. Acelera cada fase del trabajo —de la ideación a la entrega—, eleva la calidad técnica del resultado y amplifica su impacto final más allá de lo que cualquier flujo tradicional permite.",
    stats: [
      "años de experiencia con herramientas de IA",
      "APIs integradas en un solo bot de Telegram",
      "entornos agénticos de desarrollo dominados",
      "actualización constante: modelos y benchmarks",
    ],
  },
  en: {
    eyebrow: "How I work",
    lines: [
      "AI built into every project",
      "amplifies",
      ", improves and multiplies",
      "its impact — and today it's essential.",
    ],
    body: "Integrating it is no longer an advantage: it's a must. It speeds up every stage of the work — from ideation to delivery — raises the technical quality of the result and amplifies its final impact far beyond what any traditional workflow allows.",
    stats: [
      "years of experience with AI tools",
      "APIs integrated into a single Telegram bot",
      "agentic development environments mastered",
      "always up to date: models and benchmarks",
    ],
  },
};

export function DarkStatement() {
  const ref = useRef<HTMLDivElement>(null);
  const t = useCopy(COPY);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const videoY = useTransform(scrollYProgress, [0, 1], ["-12%", "12%"]);
  const textY = useTransform(scrollYProgress, [0, 1], ["6%", "-6%"]);

  return (
    <section
      ref={ref}
      className="noise relative overflow-hidden bg-[#0a0a0b] py-24 text-white sm:py-36"
    >
      {/* motion graphics bg */}
      <motion.div
        style={{ y: videoY }}
        className="absolute inset-[-14%] will-change-transform"
      >
        <LazyVideo
          src="/videos/mixkit-44818.mp4"
          poster="/images/mixkit-44818-poster.jpg"
          className="h-full w-full object-cover opacity-40"
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0b]/70 via-transparent to-[#0a0a0b]/85" />

      <div className="relative mx-auto max-w-[1320px] px-4 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr] lg:items-end">
          <motion.div style={{ y: textY }} className="will-change-transform">
            <Reveal>
              <p className="label-caps !text-white/50">
                <SpecialText inView speed={15}>
                  {t.eyebrow}
                </SpecialText>
              </p>
            </Reveal>
            <MaskLines
              as="h2"
              className="display-2 mt-5 !text-white"
              lines={[
                <>{t.lines[0]}</>,
                <>
                  <span className="italic font-normal text-lime">{t.lines[1]}</span>
                  {t.lines[2]}
                </>,
                <>{t.lines[3]}</>,
              ]}
            />
            <Reveal delay={0.2} className="mt-6 max-w-xl">
              <p className="text-[15px] leading-relaxed text-white/60 sm:text-base">
                {t.body}
              </p>
            </Reveal>
          </motion.div>
        </div>

        {/* Odometer stats */}
        <div className="mt-24 grid grid-cols-2 gap-x-6 gap-y-12 border-t border-white/10 pt-14 lg:grid-cols-4">
          {STAT_VALUES.map((s, i) => (
            <Reveal key={i} delay={i * 0.1}>
              <div className="relative">
                <span className="absolute -top-2 left-0 h-px w-8 bg-lime" />
                <p className="font-num text-[clamp(3.4rem,6vw,5.5rem)] leading-none text-lime">
                  <Counter to={s.to} suffix={s.suffix} />
                </p>
                <p className="mt-3 max-w-[220px] text-[13px] leading-snug text-white/55">
                  {t.stats[i]}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
