export type ThemeId = "light" | "dark" | "midnight" | "rally" | "forest" | "gravel" | "tarmac" | "snow";

export type ThemeVars = Record<string, string>;

export const THEMES: Record<ThemeId, { label: string; vars: ThemeVars }> = {
  light: {
    label: "Light",
    vars: {
      "--bg": "#f5f6f8", "--bg2": "#ffffff", "--bg3": "#f0f1f4", "--bg4": "#e8eaee", "--bg5": "#dde0e6",
      "--border": "#e2e5eb", "--border2": "#d0d4dc", "--text": "#1a1d23", "--text2": "#4a5060", "--text3": "#8a90a0",
      "--sidebar-bg": "#ffffff", "--topbar-bg": "rgba(255,255,255,0.92)",
      "--card-shadow": "0 1px 3px rgba(0,0,0,0.04)", "--modal-shadow": "0 20px 60px rgba(0,0,0,0.15)",
      "--bottom-nav-bg": "rgba(255,255,255,0.94)",
    },
  },
  dark: {
    label: "Dark",
    vars: {
      "--bg": "#0c0d12", "--bg2": "#14151c", "--bg3": "#1c1d26", "--bg4": "#242530", "--bg5": "#2e303c",
      "--border": "#282a36", "--border2": "#343644", "--text": "#eaedf3", "--text2": "#a0a8b8", "--text3": "#636b80",
      "--sidebar-bg": "#10111a", "--topbar-bg": "rgba(12,13,18,0.88)",
      "--card-shadow": "0 2px 8px rgba(0,0,0,0.35)", "--modal-shadow": "0 24px 80px rgba(0,0,0,0.6)",
      "--bottom-nav-bg": "rgba(12,13,18,0.94)",
    },
  },
  midnight: {
    label: "Midnight",
    vars: {
      "--bg": "#0a0e17", "--bg2": "#111827", "--bg3": "#1a2236", "--bg4": "#222d42", "--bg5": "#2c374f",
      "--border": "#1e293b", "--border2": "#334155", "--text": "#f1f5f9", "--text2": "#94a3b8", "--text3": "#64748b",
      "--sidebar-bg": "#111827", "--topbar-bg": "rgba(17,24,39,0.92)",
      "--card-shadow": "0 1px 3px rgba(0,0,0,0.4)", "--modal-shadow": "0 20px 60px rgba(0,0,0,0.6)",
      "--bottom-nav-bg": "rgba(17,24,39,0.94)",
    },
  },
  rally: {
    label: "Rally Red",
    vars: {
      "--bg": "#0a0a0c", "--bg2": "#141418", "--bg3": "#1e1e24", "--bg4": "#28282f", "--bg5": "#32323a",
      "--border": "#2a2a32", "--border2": "#3a3a44", "--text": "#f0f0f5", "--text2": "#b0b4c0", "--text3": "#6c7080",
      "--sidebar-bg": "#0f0f14", "--topbar-bg": "rgba(10,10,12,0.90)",
      "--card-shadow": "0 2px 8px rgba(239,68,68,0.08)", "--modal-shadow": "0 24px 80px rgba(0,0,0,0.6)",
      "--bottom-nav-bg": "rgba(10,10,12,0.94)",
    },
  },
  forest: {
    label: "Forest Stage",
    vars: {
      "--bg": "#0d1a12", "--bg2": "#142618", "--bg3": "#1c3020", "--bg4": "#243a28", "--bg5": "#2d4432",
      "--border": "#1e3524", "--border2": "#2a4a32", "--text": "#d4e8d8", "--text2": "#8db894", "--text3": "#5a8a62",
      "--sidebar-bg": "#142618", "--topbar-bg": "rgba(20,38,24,0.92)",
      "--card-shadow": "0 1px 3px rgba(0,80,30,0.2)", "--modal-shadow": "0 20px 60px rgba(0,0,0,0.5)",
      "--bottom-nav-bg": "rgba(20,38,24,0.94)",
    },
  },
  gravel: {
    label: "Gravel Dust",
    vars: {
      "--bg": "#2a2520", "--bg2": "#362f28", "--bg3": "#423a31", "--bg4": "#4e453a", "--bg5": "#5a5044",
      "--border": "#4a4035", "--border2": "#5c5246", "--text": "#e8ddd0", "--text2": "#b8a890", "--text3": "#8a7a66",
      "--sidebar-bg": "#362f28", "--topbar-bg": "rgba(54,47,40,0.92)",
      "--card-shadow": "0 1px 3px rgba(0,0,0,0.3)", "--modal-shadow": "0 20px 60px rgba(0,0,0,0.5)",
      "--bottom-nav-bg": "rgba(54,47,40,0.94)",
    },
  },
  tarmac: {
    label: "Tarmac",
    vars: {
      "--bg": "#111216", "--bg2": "#1a1b22", "--bg3": "#22232c", "--bg4": "#2c2d38", "--bg5": "#363744",
      "--border": "#2a2c36", "--border2": "#3a3c48", "--text": "#e2e6ed", "--text2": "#9aa0ad", "--text3": "#6b7280",
      "--sidebar-bg": "#161720", "--topbar-bg": "rgba(18,19,26,0.92)",
      "--card-shadow": "0 2px 8px rgba(0,0,0,0.35)", "--modal-shadow": "0 24px 80px rgba(0,0,0,0.55)",
      "--bottom-nav-bg": "rgba(18,19,26,0.94)",
    },
  },
  snow: {
    label: "Snow Rally",
    vars: {
      "--bg": "#e8edf4", "--bg2": "#f4f7fb", "--bg3": "#dde4ee", "--bg4": "#ccd6e3", "--bg5": "#bbc8d8",
      "--border": "#c5cfdb", "--border2": "#b0bcc8", "--text": "#1a2332", "--text2": "#4a5568", "--text3": "#718096",
      "--sidebar-bg": "#f4f7fb", "--topbar-bg": "rgba(244,247,251,0.92)",
      "--card-shadow": "0 1px 3px rgba(0,20,60,0.06)", "--modal-shadow": "0 20px 60px rgba(0,20,60,0.12)",
      "--bottom-nav-bg": "rgba(244,247,251,0.94)",
    },
  },
};

export const THEME_STORAGE_KEY = "stagetrack-theme";

export function getStoredTheme(): ThemeId {
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    if (stored && stored in THEMES) return stored as ThemeId;
  } catch {}
  return "rally";
}

export function setStoredTheme(id: ThemeId) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, id);
  } catch {}
}

export function applyTheme(id: ThemeId) {
  const root = document.documentElement;
  const vars = THEMES[id]?.vars ?? THEMES.light.vars;
  for (const [key, value] of Object.entries(vars)) {
    root.style.setProperty(key, value);
  }
}
