"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { useInView } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Copy,
  Instagram,
  Mail,
  MessageCircle,
  Send,
} from "lucide-react";
import { FlipGroup, flipWords } from "@/components/ui/flip-links";
import { Magnetic, Reveal } from "./anim";
import { SpecialText } from "@/components/ui/special-text";
import { observeIntersection } from "@/lib/perf";
import { useCopy, type Lang } from "@/lib/i18n";

const Squares = dynamic(() => import("@/components/ui/squares"), {
  ssr: false,
});

/* v1.51 — textos por idioma (ES por defecto · EN). */
const COPY: Record<Lang, {
  services: string[];
  caps: string[];
  kicker: string;
  headline: string;
  pitch: string;
  sendBrief: string;
  waAria: string;
  tgAria: string;
  available: string;
  pagesLabel: string;
  pages: [string, string, string];
  servicesLabel: string;
  capsLabel: string;
  contactLabel: string;
  copyEmail: string;
  legal: [string, string, string];
  brief: string;
}> = {
  es: {
    services: [
      "AI Creative Systems",
      "AI Automation & Agents",
      "AI Web Experiences",
      "Investigación y redacción",
    ],
    caps: [
      "Generación visual",
      "Prompting avanzado",
      "Bots de Telegram",
      "Frontend & backend",
      "Workflows",
      "Entornos agénticos",
    ],
    kicker: "¿Tienes un proyecto en mente?",
    headline: "Cero reuniones innecesarias.",
    pitch:
      "Envías tu brief en 2 minutos por Telegram/WhatsApp y recibes un prototipo vivo en 48 h. Trabajo 100 % asíncrono.",
    sendBrief: "Enviar brief",
    waAria: "Enviar brief por WhatsApp",
    tgAria: "Enviar brief por Telegram",
    available: "Disponible para nuevos proyectos",
    pagesLabel: "Páginas:",
    pages: ["Inicio", "Proyectos", "Tarifas"],
    servicesLabel: "Servicios:",
    capsLabel: "Capacidades:",
    contactLabel: "Pongámonos en contacto:",
    copyEmail: "Copiar correo",
    legal: ["Política de privacidad", "Términos de uso", "Cookies"],
    /* Plantilla de brief (≈2 minutos) que se abre ya redactada en WhatsApp. */
    brief:
      "Hola Charli, este es mi brief:\n1) Negocio / marca:\n2) Qué necesito:\n3) Objetivo:\n4) Referencias (links):\n5) Presupuesto y fecha:",
  },
  en: {
    services: [
      "AI Creative Systems",
      "AI Automation & Agents",
      "AI Web Experiences",
      "Research & writing",
    ],
    caps: [
      "Visual generation",
      "Advanced prompting",
      "Telegram bots",
      "Frontend & backend",
      "Workflows",
      "Agentic environments",
    ],
    kicker: "Have a project in mind?",
    headline: "Zero unnecessary meetings.",
    pitch:
      "Send your brief in 2 minutes via Telegram/WhatsApp and get a live prototype in 48 h. 100% async work.",
    sendBrief: "Send your brief",
    waAria: "Send your brief via WhatsApp",
    tgAria: "Send your brief via Telegram",
    available: "Available for new projects",
    pagesLabel: "Pages:",
    pages: ["Home", "Projects", "Pricing"],
    servicesLabel: "Services:",
    capsLabel: "Capabilities:",
    contactLabel: "Get in touch:",
    copyEmail: "Copy email",
    legal: ["Privacy policy", "Terms of use", "Cookies"],
    brief:
      "Hi Charli, here's my brief:\n1) Business / brand:\n2) What I need:\n3) Goal:\n4) References (links):\n5) Budget and deadline:",
  },
};

/* ── Fondo 3D del bloque «¿Tienes un proyecto en mente?» ──────
   Malla de cuadrados (Squares, React Bits): las celdas se elevan
   hacia el cursor y se tiñen de verde apagado (#39451f sobre base
   #111316, depth 120 — lima desaturado para no comprometer la
   legibilidad, ajuste de Recovery-3). Montaje perezoso con
   useInView; encima, un velo oscuro translúcido deja el contenido
   respirar sobre la malla. */
function FooterSquares() {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.15 });

  return (
    <div ref={ref} aria-hidden="true" className="absolute inset-0">
      {inView && (
        <>
          <Squares color="#111316" hoverColor="#39451f" depth={120} />
          {/* Velo oscuro translúcido — legibilidad sobre la malla */}
          <div className="absolute inset-0 bg-gradient-to-b from-[#0a0a0b]/85 via-[#0a0a0b]/55 to-[#0a0a0b]/85" />
        </>
      )}
    </div>
  );
}

export function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const [copied, setCopied] = useState(false);
  const t = useCopy(COPY);

  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    return observeIntersection(
      el,
      (isIntersecting) => {
        el.classList.toggle("footer-offscreen", !isIntersecting);
      },
      { rootMargin: "200px 0px", threshold: 0 }
    );
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText("charlicharli984@gmail.com");
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <footer
      ref={footerRef}
      className="footer-offscreen noise relative mt-auto overflow-hidden bg-[#0a0a0b] text-white"
    >
      {/* gradiente oscuro animado — le da vida al fondo negro */}
      <div className="footer-aurora" aria-hidden="true" />

      {/* Big contact statement — ancla del botón «Contacto» de la
          barra superior: el usuario aterriza justo en «¿Tienes un
          proyecto en mente?».
          v1.45: eliminada la sección «Contacto» (CTA) — este
          bloque es ahora el único cierre de conversión y su botón
          «Empezar proyecto» (Magnetic) es el de WhatsApp directo
          (wa.me con el mensaje ya redactado). Todos los enlaces
          que antes iban a `#contacto` aterrizan aquí
          (`#proyecto-en-mente`); la columna «Pongámonos en
          contacto» del pie conserva el email. */}
      <div id="proyecto-en-mente" className="relative border-b border-white/[0.08]">
        <FooterSquares />
        <div className="relative mx-auto max-w-[1320px] px-4 py-16 sm:px-6 sm:py-24">
          <div className="flex flex-wrap items-center justify-between gap-8">
            <div>
              <Reveal>
                <p className="label-caps !text-white/40">
                  <SpecialText inView speed={13}>
                    {t.kicker}
                  </SpecialText>
                </p>
              </Reveal>
              {/* v1.50 — posicionamiento 100 % asíncrono: sin llamadas;
                  el brief llega por WhatsApp/Telegram con una plantilla
                  ya redactada (2 minutos) y el prototipo vivo en 48 h. */}
              <Reveal delay={0.08} className="mt-5 max-w-xl">
                <p className="text-[clamp(1.35rem,2.4vw,1.9rem)] font-medium leading-[1.2] tracking-tight">
                  {t.headline}
                </p>
                <p className="mt-3 text-[15px] leading-relaxed text-white/65">
                  {t.pitch}
                </p>
              </Reveal>
              <Reveal delay={0.12} className="mt-7">
                <div className="flex flex-wrap items-center gap-3">
                  <Magnetic className="inline-block">
                    <FlipGroup>
                      <a
                        href={`https://wa.me/5353463755?text=${encodeURIComponent(t.brief)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={t.waAria}
                        className="group inline-flex items-center gap-2.5 rounded-full bg-lime px-8 py-4 text-[15px] font-semibold text-ink transition-transform duration-300 hover:scale-[1.04] active:scale-95"
                      >
                        <MessageCircle className="size-4" />
                        <span>{flipWords(t.sendBrief)}</span>
                        <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </a>
                    </FlipGroup>
                  </Magnetic>
                  <FlipGroup>
                    <a
                      href="https://t.me/charliAI"
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={t.tgAria}
                      className="group inline-flex items-center gap-2.5 rounded-full border border-white/20 px-7 py-4 text-[15px] font-semibold text-white transition-colors duration-300 hover:border-lime hover:text-lime"
                    >
                      <Send className="size-4" />
                      <span>{flipWords("Telegram")}</span>
                      <ArrowUpRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </a>
                  </FlipGroup>
                </div>
              </Reveal>
            </div>
            <Reveal delay={0.15}>
              <div className="flex items-center gap-2.5 rounded-full border border-lime/30 bg-lime/10 px-4 py-2.5">
                <span className="relative flex size-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime opacity-60" />
                  <span className="relative inline-flex size-2 rounded-full bg-lime" />
                </span>
                <span className="text-[13px] font-medium text-lime">
                  <SpecialText inView delay={0.25} speed={12}>
                    {t.available}
                  </SpecialText>
                </span>
              </div>
            </Reveal>
          </div>
        </div>
      </div>

      {/* Link columns */}
      <div className="relative mx-auto max-w-[1320px] px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr_1.4fr]">
          {/* pages */}
          <nav aria-label={t.pagesLabel.replace(":", "")}>
            <p className="label-caps !text-white/40">
              <SpecialText inView>{t.pagesLabel}</SpecialText>
            </p>
            <ul className="mt-5 space-y-2.5 text-[14.5px]">
              {[
                { href: "#inicio", label: t.pages[0] },
                { href: "#proyectos", label: t.pages[1] },
                { href: "#tarifas", label: t.pages[2] },
              ].map((l, i) => (
                <li key={l.href}>
                  <a href={l.href} className="footer-link">
                    <SpecialText inView delay={i * 0.07}>
                      {l.label}
                    </SpecialText>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          {/* services */}
          <div>
            <p className="label-caps !text-white/40">
              <SpecialText inView>{t.servicesLabel}</SpecialText>
            </p>
            <ul className="mt-5 space-y-2.5 text-[14.5px]">
              {t.services.map((s, i) => (
                <li key={i}>
                  <a href="#servicios" className="footer-link">
                    <SpecialText inView delay={i * 0.07} speed={13}>
                      {s}
                    </SpecialText>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* capabilities */}
          <div>
            <p className="label-caps !text-white/40">
              <SpecialText inView>{t.capsLabel}</SpecialText>
            </p>
            <ul className="mt-5 space-y-2.5 text-[14.5px]">
              {t.caps.map((c, i) => (
                <li key={i}>
                  <a href="#servicios" className="footer-link">
                    <SpecialText inView delay={i * 0.07} speed={14}>
                      {c}
                    </SpecialText>
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* contact */}
          <div>
            <p className="label-caps !text-white/40">
              <SpecialText inView speed={13}>
                {t.contactLabel}
              </SpecialText>
            </p>
            <div className="mt-5 space-y-3">
              <div className="flex items-center gap-2">
                <a
                  href="mailto:charlicharli984@gmail.com"
                  className="link-sweep text-[15px] font-medium"
                >
                  <SpecialText inView speed={12}>
                    charlicharli984@gmail.com
                  </SpecialText>
                </a>
                <button
                  onClick={copyEmail}
                  aria-label={t.copyEmail}
                  className="grid size-8 place-items-center rounded-full border border-white/15 text-white/70 transition hover:border-white/40 hover:text-white"
                >
                  {copied ? (
                    <Check className="size-3.5 text-lime" />
                  ) : (
                    <Copy className="size-3.5" />
                  )}
                </button>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                {[
                  { href: "https://instagram.com/charli___ai", icon: Instagram, label: "Instagram", ext: true },
                  { href: "https://wa.me/5353463755", icon: MessageCircle, label: "WhatsApp", ext: false },
                  { href: "https://t.me/charliAI", icon: Send, label: "Telegram", ext: false },
                  { href: "mailto:charlicharli984@gmail.com", icon: Mail, label: "Email", ext: false },
                ].map((s, i) => (
                  <a
                    key={s.label}
                    href={s.href}
                    {...(s.ext ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="social-chip"
                  >
                    <s.icon className="size-3.5" />{" "}
                    <SpecialText inView delay={i * 0.07}>
                      {s.label}
                    </SpecialText>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* bottom bar */}
      <div className="relative border-t border-white/[0.08]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-4 py-6 sm:px-6">
          <p className="text-[12.5px] text-white/40">
            <SpecialText inView speed={9}>
              © 2026 CHARLI AI™ — Portfolio &amp; Commercial Brief v4
            </SpecialText>
          </p>
          <ul className="flex items-center gap-5 text-[12.5px] text-white/40">
            {[
              { href: "#", label: t.legal[0] },
              { href: "#", label: t.legal[1] },
              { href: "#", label: t.legal[2] },
            ].map((l, i) => (
              <li key={i}>
                <a href={l.href} className="transition-colors hover:text-white">
                  <SpecialText inView delay={i * 0.1} speed={15}>
                    {l.label}
                  </SpecialText>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </footer>
  );
}
