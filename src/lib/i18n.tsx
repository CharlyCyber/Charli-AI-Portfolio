"use client";

/* ────────────────────────────────────────────────────────────────
   i18n — idioma del sitio (ES por defecto · EN)
   v1.52 — cambio de idioma FLUIDO:
   · El idioma vive en un contexto React (LangProvider) y se cambia
     dentro de startTransition. Con el antiguo store
     (useSyncExternalStore) React re-renderizaba TODO el sitio de
     forma síncrona e ininterrumpible; ahora el render es
     concurrente: cede el hilo al navegador cada pocos ms y la
     página sigue respondiendo mientras prepara el otro idioma.
   · El selector resalta el idioma elegido al instante (estado
     urgente propio — ver useLangSwitch) aunque el contenido llegue
     un instante después.
   · El servidor y la hidratación siempre renderizan en español (el
     estado inicial es "es"); tras hidratar se aplica el idioma real
     del cliente, también en transición.
   · Idioma inicial en cliente: ?lang=en|es en la URL → preferencia
     guardada (localStorage) → "es".
   · setLang persiste la elección, actualiza <html lang> y el título
     de la pestaña.
   Cada componente guarda sus textos como { es, en } y elige con
   useLang() / useCopy().
   ──────────────────────────────────────────────────────────────── */

import {
  createContext,
  startTransition,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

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
  document.documentElement.lang = lang;
  document.title = TITLES[lang];
}

type LangCtx = { lang: Lang; setLang: (lang: Lang) => void };

const Ctx = createContext<LangCtx>({ lang: DEFAULT_LANG, setLang: () => {} });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(DEFAULT_LANG);

  /* Idioma real del cliente tras hidratar (no bloqueante) */
  useEffect(() => {
    const initial = readInitial();
    if (initial === DEFAULT_LANG) return;
    applyDocument(initial);
    startTransition(() => setLangState(initial));
  }, []);

  const setLang = useCallback((next: Lang) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* sin persistencia: el cambio vale para esta visita */
    }
    applyDocument(next);
    startTransition(() => setLangState(next));
  }, []);

  const value = useMemo(() => ({ lang, setLang }), [lang, setLang]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Idioma activo del sitio (re-renderiza al cambiar). */
export function useLang(): Lang {
  return useContext(Ctx).lang;
}

/** Devuelve la variante del idioma activo de un objeto { es, en }. */
export function useCopy<T>(copy: Record<Lang, T>): T {
  return copy[useContext(Ctx).lang];
}

/** Para el selector: idioma activo + elegido (al instante) + setter. */
export function useLangSwitch() {
  const { lang, setLang } = useContext(Ctx);
  /* `selected` se actualiza de forma URGENTE (resaltado inmediato del
     botón); el contenido del sitio llega por la transición. Mientras
     no hay una elección pendiente, refleja el idioma activo. */
  const [pending, setPending] = useState<Lang | null>(null);
  const selected = pending ?? lang;

  /* Tras la transición `lang` alcanza a `pending` (mismo valor), así
     que no hace falta limpiarlo. */

  const choose = useCallback(
    (next: Lang) => {
      setPending(next);
      setLang(next);
    },
    [setLang]
  );

  return { lang, selected, choose };
}
