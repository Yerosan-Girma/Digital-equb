import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { en } from "../i18n/en";

export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", shortLabel: "EN", nativeLabel: "English" },
  { code: "om", label: "Afan Oromo", shortLabel: "OM", nativeLabel: "Afaan Oromoo" },
  { code: "am", label: "Amharic", shortLabel: "AM", nativeLabel: "አማርኛ" },
];

const STORAGE_KEY = "equb_language";
const DICTIONARY_LOADERS = {
  om: () => import("../i18n/om").then((m) => m.om),
  am: () => import("../i18n/am").then((m) => m.am),
};

const dictionaryCache = { en };
const I18nContext = createContext(null);

function resolvePath(obj, path) {
  if (!obj || !path) return undefined;
  return String(path)
    .split(".")
    .reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

function interpolate(text, vars) {
  if (typeof text !== "string" || !vars) return text;
  return text.replace(/\{(\w+)\}/g, (_, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : `{${key}}`
  );
}

function getInitialLanguage() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved && (saved === "en" || saved === "om" || saved === "am")) {
      return saved;
    }
  } catch {
    // ignore storage restriction
  }
  return "en";
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(getInitialLanguage);
  const [activeDict, setActiveDict] = useState(() => dictionaryCache[getInitialLanguage()] || en);
  const [loadingLanguage, setLoadingLanguage] = useState(false);

  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(STORAGE_KEY, language);
    } catch {
      // ignore storage restriction
    }

    if (dictionaryCache[language]) {
      setActiveDict(dictionaryCache[language]);
      return;
    }

    const loader = DICTIONARY_LOADERS[language];
    if (!loader) {
      setActiveDict(en);
      return;
    }

    let cancelled = false;
    setLoadingLanguage(true);
    loader()
      .then((dict) => {
        dictionaryCache[language] = dict;
        if (!cancelled) {
          setActiveDict(dict);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setActiveDict(en);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingLanguage(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [language]);

  const setLanguage = useCallback((nextCode) => {
    if (nextCode === "en" || nextCode === "om" || nextCode === "am") {
      setLanguageState(nextCode);
    }
  }, []);

  const t = useCallback(
    (key, vars) => {
      const value = resolvePath(activeDict, key);
      if (value !== undefined) {
        return typeof value === "string" ? interpolate(value, vars) : value;
      }
      const fallback = resolvePath(en, key);
      if (fallback !== undefined) {
        return typeof fallback === "string" ? interpolate(fallback, vars) : fallback;
      }
      return key;
    },
    [activeDict]
  );

  const translateStatus = useCallback(
    (rawStatus) => {
      const key = String(rawStatus || "").toLowerCase();
      return t(`status.${key}`) !== `status.${key}` ? t(`status.${key}`) : rawStatus;
    },
    [t]
  );

  const translateFrequency = useCallback(
    (rawFreq) => {
      const key = String(rawFreq || "").toLowerCase();
      return t(`frequency.${key}`) !== `frequency.${key}` ? t(`frequency.${key}`) : rawFreq;
    },
    [t]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      languages: SUPPORTED_LANGUAGES,
      t,
      translateStatus,
      translateFrequency,
      loadingLanguage,
    }),
    [language, setLanguage, t, translateStatus, translateFrequency, loadingLanguage]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
