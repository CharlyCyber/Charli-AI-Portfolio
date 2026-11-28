"use client";

/* ────────────────────────────────────────────────────────────────
   i18n — idioma del sitio (ES por defecto · EN)
   Mini store sin dependencias (mismo patrón que loader-store):
   · El servidor y la hidratación siempre renderizan en español
     (getServerSnapshot → "es"), así el HTML estático no cambia y no
     hay desajustes de hidratación. Tras hidratar, React vuelve a
     renderizar con el idioma real del cliente.
   · Prioridad del idioma inicial en cliente: ?lang=en|es en la URL
     → preferencia guardada (localStorage) → "es".
   · setLang() persiste la elección, actualiza <html lang> y el
     título de la pestaña, y notifica a todos los componentes.
   Cada componente guarda sus textos como { es, en } y elige con
   useLang() — sin claves sueltas ni ficheros JSON aparte.
   ──────────────────────────────────────────────────────────────── */

import { useSyncExternalStore } from "react";

export type Lang = "es" | "en";
export const LANGS: readonly Lang[] = ["es", "en"] as const;
export const DEFAULT_LANG: Lang = "es";

const STORAGE_KEY = "charli-lang";

const TITLES: Record<Lang, string> = {
  es: "CHARLI AI — Tecnólogo Creativo en IA | Portafolio y Brief Comercial",
  en: "CHARLI AI — AI Creative Technologist | Portfolio & Commercial Brief",
};

const isLang = (v: unknown): v is Lang => v === "es" || v === "en";

function readInitial(): Lang {
  if (typeof window === "undefined") return DEFAULT_LANG;
  try {
    const fromUrl = new URLSearchParams(window.location.search).get("lang");
    if (isLang(fromUrl)) return fromUrl;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(stored)) return stored;
  } catch {
    /* storage/URL inaccesibles: idioma por defecto */
  }
  return DEFAULT_LANG;
}

function applyDocument(lang: Lang) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.title = TITLES[lang];
}

let current: Lang | null = null;
let listeners: (() => void)[] = [];

function get(): Lang {
  if (current === null) {
    current = readInitial();
    if (current !== DEFAULT_LANG) applyDocument(current);
  }
  return current;
}

export function setLang(lang: Lang) {
  if (get() === lang) return;
  current = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    /* sin persistencia: el cambio vale para esta visita */
  }
  applyDocument(lang);
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.push(l);
  return () => {
    listeners = listeners.filter((x) => x !== l);
  };
}

const serverSnapshot = (): Lang => DEFAULT_LANG;

/** Idioma activo del sitio (re-renderiza al cambiar). */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, get, serverSnapshot);
}

/** Devuelve la variante del idioma activo de un objeto { es, en }. */
export function useCopy<T>(copy: Record<Lang, T>): T {
  return copy[useLang()];
}
