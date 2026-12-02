import { createContext, type ReactNode, useContext, useEffect, useState } from "react";
import { appText } from "../i18n/app";
import { parseRecipeOrdering, type RecipeOrdering } from "../lib/librarySort";

export type Language = keyof typeof appText;
export type Theme = "system" | "light" | "dark";

function readPreference(key: string) {
  try {
    return window.localStorage.getItem(`kitchenette.${key}`);
  } catch {
    return null;
  }
}

function storePreference(key: string, value: string) {
  try {
    window.localStorage.setItem(`kitchenette.${key}`, value);
  } catch {
    // Preferences still apply for this session when storage is unavailable.
  }
}

interface Preferences {
  lang: Language;
  setLang: (value: Language) => void;
  theme: Theme;
  setTheme: (value: Theme) => void;
  recipeOrdering: RecipeOrdering;
  setRecipeOrdering: (value: RecipeOrdering) => void;
  copy: typeof appText.en;
  libraryRevision: number;
  refreshLibrary: () => void;
}

const AppContext = createContext<Preferences | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [libraryRevision, setLibraryRevision] = useState(0);
  const [recipeOrdering, setOrdering] = useState(() =>
    parseRecipeOrdering(readPreference("recipeSort")),
  );
  const [lang, setLanguage] = useState<Language>(() => {
    const saved = readPreference("language");
    if (saved === "en" || saved === "zh-CN") return saved;
    return navigator.language.toLowerCase().startsWith("zh") ? "zh-CN" : "en";
  });
  const [theme, setAppearance] = useState<Theme>(() => {
    const saved = readPreference("theme");
    return saved === "light" || saved === "dark" ? saved : "system";
  });
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = appText[lang].brand;
  }, [lang]);
  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.dataset.theme =
        theme === "system" ? (query.matches ? "dark" : "light") : theme;
    };
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, [theme]);

  return (
    <AppContext.Provider
      value={{
        lang,
        theme,
        recipeOrdering,
        setRecipeOrdering(value) {
          if (recipeOrdering.sort === value.sort && recipeOrdering.order === value.order) return;
          storePreference("recipeSort", `${value.sort}:${value.order}`);
          setOrdering(value);
        },
        copy: appText[lang],
        libraryRevision,
        refreshLibrary: () => setLibraryRevision((value) => value + 1),
        setLang(value) {
          storePreference("language", value);
          setLanguage(value);
        },
        setTheme(value) {
          storePreference("theme", value);
          setAppearance(value);
        },
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const value = useContext(AppContext);
  if (!value) throw new Error("AppProvider is required.");
  return value;
}
