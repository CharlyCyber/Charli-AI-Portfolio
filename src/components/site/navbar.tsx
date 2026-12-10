"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Layers, Mail, Menu, Sparkles, Tag, X } from "lucide-react";
import { FlipGroup, flipWords } from "@/components/ui/flip-links";
import { LiquidNavbar } from "@/components/ui/liquid-glass-navbar";
import { SpecialText } from "@/components/ui/special-text";
import { EASE_OUT } from "./anim";
import { useLoaderState } from "./loader-store";
import { useCopy, type Lang } from "@/lib/i18n";

/* ── Botones de la barra superior ──────────────────────────────
   Exactamente los cuatro pedidos, en orden de izquierda a
   derecha, dentro de la píldora líquida (LiquidNavbar):
   1. Servicios → #servicios («Servicios & Capacidades»), enlace
      directo — sin desplegable.
   2. Proyectos → #proyectos («Proyectos destacados»).
   3. Precios   → #tarifas (la sección «Tarifas»).
   4. Contacto  → #proyecto-en-mente (el bloque «¿Tienes un
      proyecto en mente?» del footer).
   Cada enlace lleva su icono con la mini-animación del
   componente (glow / spin / drop / wave). El logo va fuera de
   la píldora, a la izquierda; en móvil se mantiene la
   hamburguesa con su menú desplegable. */
const NAV_HREFS = ["#servicios", "#proyectos", "#tarifas"] as const;

const COPY: Record<Lang, {
  links: [string, string, string];
  contact: string;
  nav: string;
  home: string;
  logoAlt: string;
  open: string;
  close: string;
}> = {
  es: {
    links: ["Servicios", "Proyectos", "Precios"],
    contact: "Contacto",
    nav: "Navegación principal",
    home: "CHARLI AI — inicio",
    logoAlt: "Logotipo de CHARLI AI",
    open: "Abrir menú",
    close: "Cerrar menú",
  },
  en: {
    links: ["Services", "Projects", "Pricing"],
    contact: "Contact",
    nav: "Main navigation",
    home: "CHARLI AI — home",
    logoAlt: "CHARLI AI logo",
    open: "Open menu",
    close: "Close menu",
  },
};

export function Navbar() {
  const { done } = useLoaderState();
  const t = useCopy(COPY);
  const NAV_LINKS = NAV_HREFS.map((href, i) => ({ href, label: t.links[i] }));
  /* Píldora líquida (escritorio): los cuatro enlaces con su
     icono y la escena que juega cada uno al pulsarlo. */
  const navItems = [
    { label: t.links[0], href: "#servicios", icon: <Sparkles size={18} strokeWidth={1.8} />, fx: "glow" as const },
    { label: t.links[1], href: "#proyectos", icon: <Layers size={18} strokeWidth={1.8} />, fx: "spin" as const },
    { label: t.links[2], href: "#tarifas", icon: <Tag size={18} strokeWidth={1.8} />, fx: "drop" as const },
    { label: t.contact, href: "#proyecto-en-mente", icon: <Mail size={18} strokeWidth={1.8} />, fx: "wave" as const },
  ];
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const mobileOpenRef = useRef(mobileOpen);
  useEffect(() => {
    mobileOpenRef.current = mobileOpen;
  }, [mobileOpen]);

  useEffect(() => {
    let prevY = window.scrollY;
    let prevScrolled = prevY > 40;
    let prevHidden = false;
    let ticking = false;

    const update = () => {
      ticking = false;
      const y = Math.max(0, window.scrollY);
      const nextScrolled = y > 40;
      if (nextScrolled !== prevScrolled) {
        prevScrolled = nextScrolled;
        setScrolled(nextScrolled);
      }
      if (!mobileOpenRef.current) {
        const dy = y - prevY;
        if (Math.abs(dy) >= 2) {
          const nextHidden = dy > 0 && y > 220;
          if (nextHidden !== prevHidden) {
            prevHidden = nextHidden;
            setHidden(nextHidden);
          }
        }
      }
      prevY = y;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <motion.header
      className="fixed top-0 inset-x-0 z-[120] px-3 sm:px-5 pt-3 sm:pt-4 will-change-transform"
      initial={{ y: -90, opacity: 0 }}
      animate={
        done
          ? { y: hidden ? -110 : 0, opacity: 1 }
          : { y: -90, opacity: 0 }
      }
      transition={{ duration: 0.65, ease: EASE_OUT }}
    >
      <nav
        aria-label={t.nav}
        className="mx-auto flex max-w-[1320px] items-center justify-between gap-2"
      >
        {/* Logo — fuera de la píldora líquida, en su propia
            píldora de cristal a la izquierda */}
        <a
          href="#inicio"
          className={`flex items-center gap-2.5 rounded-full border px-4 py-2 transition-all duration-500 ${
            scrolled
              ? "border-black/[0.08] bg-white/80 shadow-[0_8px_40px_-12px_rgba(15,16,17,0.18)] backdrop-blur-xl"
              : "border-transparent bg-white/40 backdrop-blur-md"
          }`}
          aria-label={t.home}
        >
          <img
            src="/images/logo.jpeg"
            alt={t.logoAlt}
            decoding="async"
            className="size-8 rounded-full object-cover ring-1 ring-black/10"
          />
          <span className="text-[15px] font-semibold tracking-tight">
            <SpecialText active={done} delay={0.05}>
              CHARLI&nbsp;AI
            </SpecialText>
            <span className="text-lime-deep">.</span>
          </span>
        </a>

        {/* Píldora líquida (escritorio) — Servicios, Proyectos,
            Precios y Contacto con su icono y su animación */}
        <div className="hidden lg:block">
          <LiquidNavbar
            tone="light"
            items={navItems}
            style={{ fontFamily: "var(--font-switzer)" }}
          />
        </div>

        {/* Hamburguesa (móvil) — el menú desplegable de siempre */}
        <button
          className="lg:hidden grid size-10 place-items-center rounded-full border border-black/[0.08] bg-white/70"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? t.close : t.open}
        >
          {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      {/* Mobile sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: EASE_OUT }}
            className="lg:hidden mx-auto mt-2 max-w-[1320px] rounded-3xl border border-black/[0.06] bg-white/95 p-5 shadow-xl backdrop-blur-xl"
          >
            <div className="grid gap-1 text-[16px]">
              {NAV_LINKS.map((l, i) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="mobile-link"
                  onClick={() => setMobileOpen(false)}
                >
                  <SpecialText inView delay={i * 0.06}>
                    {l.label}
                  </SpecialText>
                </a>
              ))}
              <FlipGroup className="block">
                <a
                  href="#proyecto-en-mente"
                  className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-ink px-5 py-3 text-white"
                  onClick={() => setMobileOpen(false)}
                >
                  <span>{flipWords(t.contact)}</span>{" "}
                  <ArrowUpRight className="size-4" />
                </a>
              </FlipGroup>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
