import * as SecureStore from "expo-secure-store";
import * as SystemUI from "expo-system-ui";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Appearance, Platform } from "react-native";

export type AppTheme = "light" | "dark";

export interface ThemeColors {
  bg: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  borderSubtle: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  accentText: string;
  inputBg: string;
  placeholder: string;
  cardShadow: string;
}

const LIGHT_COLORS: ThemeColors = {
  bg: "#F8FAFC",
  surface: "#FFFFFF",
  surfaceMuted: "#F1F5F9",
  border: "#E2E8F0",
  borderSubtle: "#F1F5F9",
  text: "#0F172A",
  textSecondary: "#475569",
  textMuted: "#94A3B8",
  accent: "#2563EB",
  accentSoft: "#EFF6FF",
  accentBorder: "#BFDBFE",
  accentText: "#1D4ED8",
  inputBg: "#F8FAFC",
  placeholder: "#94A3B8",
  cardShadow: "#0F172A",
};

const DARK_COLORS: ThemeColors = {
  bg: "#090D16",
  surface: "#111827",
  surfaceMuted: "#1E293B",
  border: "#1F2937",
  borderSubtle: "#1E293B",
  text: "#F8FAFC",
  textSecondary: "#CBD5E1",
  textMuted: "#64748B",
  accent: "#3B82F6",
  accentSoft: "rgba(37, 99, 235, 0.16)",
  accentBorder: "rgba(59, 130, 246, 0.35)",
  accentText: "#93C5FD",
  inputBg: "#0F172A",
  placeholder: "#64748B",
  cardShadow: "#000000",
};

const THEME_STORAGE_KEY = "bit_community_theme_mode";

async function readStoredTheme(): Promise<AppTheme | null> {
  try {
    if (Platform.OS === "web") {
      const saved =
        typeof window !== "undefined"
          ? window.localStorage.getItem(THEME_STORAGE_KEY)
          : null;
      return saved === "dark" || saved === "light" ? saved : null;
    }
    const saved = await SecureStore.getItemAsync(THEME_STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

async function writeStoredTheme(value: AppTheme): Promise<void> {
  try {
    if (Platform.OS === "web") {
      if (typeof window !== "undefined") {
        window.localStorage.setItem(THEME_STORAGE_KEY, value);
      }
      return;
    }
    await SecureStore.setItemAsync(THEME_STORAGE_KEY, value);
  } catch {
    // Ignore persistence failures
  }
}

interface ThemeContextValue {
  theme: AppTheme;
  isDark: boolean;
  colors: ThemeColors;
  setTheme: (next: AppTheme) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "light",
  isDark: false,
  colors: LIGHT_COLORS,
  setTheme: () => {},
  toggleTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>("light");

  useEffect(() => {
    let mounted = true;
    void readStoredTheme().then((saved) => {
      if (!mounted) return;
      if (saved) {
        setThemeState(saved);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const nextColors = theme === "dark" ? DARK_COLORS : LIGHT_COLORS;
    if (Platform.OS !== "web") {
      if (typeof Appearance.setColorScheme === "function") {
        Appearance.setColorScheme(theme);
      }
      void SystemUI.setBackgroundColorAsync(nextColors.bg).catch(() => {});
    }
    void writeStoredTheme(theme);
  }, [theme]);

  const setTheme = useCallback((next: AppTheme) => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const isDark = theme === "dark";
  const colors = isDark ? DARK_COLORS : LIGHT_COLORS;

  const value = useMemo(
    () => ({ theme, isDark, colors, setTheme, toggleTheme }),
    [theme, isDark, colors, setTheme, toggleTheme],
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
