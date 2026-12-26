import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { CATALOG, DEFAULT_LOCALE, type AppearanceMode, type Locale, type Messages } from "./i18n";

interface PreferencesContextValue {
  appearance: AppearanceMode;
  resolvedTheme: "light" | "dark";
  setAppearance: (mode: AppearanceMode) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Messages;
  preferenceError: string;
  clearPreferenceError: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function readInitialAppearance(): AppearanceMode {
  const attr = document.documentElement.dataset.appearance;
  if (attr === "light" || attr === "dark" || attr === "system") return attr;
  return "system";
}

function readInitialLocale(): Locale {
  const attr = document.documentElement.dataset.locale;
  if (attr === "en" || attr === "zh-CN") return attr;
  return DEFAULT_LOCALE;
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearanceState] = useState<AppearanceMode>(readInitialAppearance);
  const [locale, setLocaleState] = useState<Locale>(readInitialLocale);
  const [resolvedTheme, setResolvedTheme] = useState<"light" | "dark">(() =>
    document.documentElement.dataset.theme === "dark" ? "dark" : "light",
  );
  const [preferenceError, setPreferenceError] = useState("");

  const t = CATALOG[locale];

  useLayoutEffect(() => {
    const root = document.documentElement;
    const media = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const next = appearance === "system" ? (media.matches ? "dark" : "light") : appearance;
      root.dataset.theme = next;
      setResolvedTheme(next);
    };
    root.dataset.appearance = appearance;
    apply();
    if (appearance === "system") {
      media.addEventListener("change", apply);
    }

    let active = true;
    if (isTauri()) {
      void getCurrentWindow()
        .setTheme(appearance === "system" ? null : appearance)
        .catch(() => {
          if (active) setPreferenceError(CATALOG[locale].themeSyncError);
        });
    }
    return () => {
      active = false;
      media.removeEventListener("change", apply);
    };
  }, [appearance, locale]);

  useLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.locale = locale;
    root.lang = locale;
    let active = true;
    if (isTauri()) {
      void invoke("set_locale", { locale }).catch(() => {
        if (active) setPreferenceError(CATALOG[locale].localeSyncError);
      });
    }
    return () => {
      active = false;
    };
  }, [locale]);

  const setAppearance = (next: AppearanceMode) => {
    setAppearanceState(next);
    setPreferenceError("");
    try {
      localStorage.setItem("applingo.appearance", next);
    } catch {
      setPreferenceError(CATALOG[locale].storageSaveError);
    }
  };

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    setPreferenceError("");
    try {
      localStorage.setItem("applingo.locale", next);
    } catch {
      setPreferenceError(CATALOG[next].storageSaveError);
    }
  };

  const value = useMemo<PreferencesContextValue>(
    () => ({
      appearance,
      resolvedTheme,
      setAppearance,
      locale,
      setLocale,
      t,
      preferenceError,
      clearPreferenceError: () => setPreferenceError(""),
    }),
    [appearance, resolvedTheme, locale, t, preferenceError],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences() {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within PreferencesProvider");
  return ctx;
}
