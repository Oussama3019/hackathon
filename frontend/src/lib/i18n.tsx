import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { FR } from "./fr";

/**
 * Two languages, one rule: every visible string goes through `t("English text")`.
 * The English text is the key; `fr.ts` holds its French translation. A missing translation falls back to
 * English, so nothing breaks while a page is being translated.
 *
 *   t("Your next step")                       → "Ta prochaine étape"
 *   t("{n} steps left", { n: 9 })             → "9 étapes restantes"
 *   plural(n, "{n} step", "{n} steps")        → handles singular / plural in both languages
 *
 * Changing the language remounts the app (see LanguageProvider), so plain `t()` calls — in components,
 * label maps or toasts — always use the current language.
 */
export type Lang = "en" | "fr";
const KEY = "gs_lang";

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "en" || saved === "fr") return saved;
  } catch {
    /* storage unavailable */
  }
  return typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("fr") ? "fr" : "en";
}

let current: Lang = initialLang();

export function getLang(): Lang {
  return current;
}

/** Development only: French keys still missing, readable as `window.__missingFr` while testing. */
const missing = new Set<string>();
if (import.meta.env.DEV && typeof window !== "undefined") (window as any).__missingFr = missing;

export function t(text: string, vars?: Record<string, string | number>): string {
  if (import.meta.env.DEV && current === "fr" && text && !(text in FR)) missing.add(text);
  let out = current === "fr" ? FR[text] ?? text : text;
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  return out;
}

export function plural(n: number, one: string, many: string, vars?: Record<string, string | number>): string {
  return t(n === 1 ? one : many, { n, ...vars });
}

/** Locale for dates: "fr-FR" or "en-GB". */
export function dateLocale(): string {
  return current === "fr" ? "fr-FR" : "en-GB";
}

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: current, setLang: () => {} });

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(current);
  current = lang;

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => {
    current = l;
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* storage unavailable */
    }
    setLangState(l);
  };

  // key={lang}: remount everything so every t() call re-runs in the new language
  return (
    <LangContext.Provider value={{ lang, setLang }}>
      <div key={lang} className="contents">{children}</div>
    </LangContext.Provider>
  );
}

export function useLang() {
  return useContext(LangContext);
}

/** FR | EN switch for the header and the landing page. */
export function LangSwitch({ className = "" }: { className?: string }) {
  const { lang, setLang } = useLang();
  return (
    <div className={`mono flex shrink-0 overflow-hidden rounded-full border-2 border-ink bg-white text-xs font-bold ${className}`} role="group" aria-label="Language / Langue">
      {(["fr", "en"] as Lang[]).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`px-2 py-1 uppercase ${lang === l ? "bg-ink text-paper" : "hover:bg-sun-soft"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
