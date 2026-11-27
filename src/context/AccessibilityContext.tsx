import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

export type AccessibilitySettings = {
  reducedMotion: boolean;
  highContrast: boolean;
  largeText: boolean;
  colorPatterns: boolean;
  disableCardPreview: boolean;
  longerCardPreview: boolean;
};

const STORAGE_KEY = "boricuir-accessibility-v1";
const defaults: AccessibilitySettings = {
  reducedMotion: false,
  highContrast: false,
  largeText: false,
  colorPatterns: false,
  disableCardPreview: false,
  longerCardPreview: false,
};

type AccessibilityContextValue = {
  settings: AccessibilitySettings;
  update: <K extends keyof AccessibilitySettings>(key: K, value: AccessibilitySettings[K]) => void;
  reset: () => void;
};

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function loadSettings() {
  try {
    return { ...defaults, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return defaults;
  }
}

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(loadSettings);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    const root = document.documentElement;
    root.classList.toggle("a11y-reduced-motion", settings.reducedMotion);
    root.classList.toggle("a11y-high-contrast", settings.highContrast);
    root.classList.toggle("a11y-large-text", settings.largeText);
    root.classList.toggle("a11y-color-patterns", settings.colorPatterns);
  }, [settings]);

  const value = useMemo<AccessibilityContextValue>(() => ({
    settings,
    update: (key, value) => setSettings((current) => ({ ...current, [key]: value })),
    reset: () => setSettings(defaults),
  }), [settings]);

  return <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>;
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) throw new Error("useAccessibility must be used inside AccessibilityProvider");
  return context;
}

