"use client";

import { Globe } from "lucide-react";
import { LANGS, useLangSwitch, type Lang } from "@/lib/i18n";

/* Selector de idioma del hero (ES por defecto · EN). Píldora
   segmentada que hereda los colores del hero (--sh-fg / --sh-bg);
   los estilos viven en globals.css (.sh-lang). */
const LABELS: Record<Lang, { short: string; full: string }> = {
  es: { short: "ES", full: "Español" },
  en: { short: "EN", full: "English" },
};

export function LangSwitch({ className = "" }: { className?: string }) {
  const { selected: lang, choose } = useLangSwitch();
  return (
    <div
      role="group"
      aria-label={lang === "es" ? "Idioma del sitio" : "Site language"}
      className={`sh-lang ${className}`}
    >
      <Globe className="sh-lang-icon" aria-hidden="true" strokeWidth={1.8} />
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          aria-label={LABELS[l].full}
          title={LABELS[l].full}
          data-active={lang === l ? "1" : undefined}
          onClick={() => choose(l)}
          className="sh-lang-btn"
        >
          {LABELS[l].short}
        </button>
      ))}
    </div>
  );
}
