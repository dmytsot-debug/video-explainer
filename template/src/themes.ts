import type { ThemeName } from "./types";

export interface ThemeTokens {
  name: ThemeName;
  bg: string;
  bgGradient: string;
  surface: string;
  surfaceBorder: string;
  text: string;
  textMuted: string;
  accent: string;
  accentSecondary: string;
  accentSoft: string;
  captionBg: string;
  captionText: string;
  captionActive: string;
  captionActiveText: string;
  gridColor: string;
  fontDisplay: string;
  fontBody: string;
  fontMono: string;
}

const FONT_SANS =
  '"Inter", "Segoe UI", -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
const FONT_SERIF =
  '"Georgia", "Iowan Old Style", "Palatino Linotype", "Times New Roman", serif';
const FONT_MONO =
  '"JetBrains Mono", "Cascadia Code", "Fira Code", Consolas, monospace';

export const THEMES: Record<ThemeName, ThemeTokens> = {
  "editorial-dark": {
    name: "editorial-dark",
    bg: "#0B0F19",
    bgGradient:
      "radial-gradient(1200px 700px at 20% 15%, rgba(56, 189, 248, 0.14), transparent 60%), radial-gradient(1000px 600px at 85% 80%, rgba(245, 158, 11, 0.11), transparent 60%), #0B0F19",
    surface: "rgba(19, 26, 43, 0.86)",
    surfaceBorder: "rgba(148, 163, 184, 0.22)",
    text: "#F4F6FB",
    textMuted: "#94A3B8",
    accent: "#38BDF8",
    accentSecondary: "#F59E0B",
    accentSoft: "rgba(56, 189, 248, 0.16)",
    captionBg: "rgba(11, 15, 25, 0.84)",
    captionText: "#E2E8F0",
    captionActive: "#38BDF8",
    captionActiveText: "#0B0F19",
    gridColor: "rgba(148, 163, 184, 0.06)",
    fontDisplay: FONT_SANS,
    fontBody: FONT_SANS,
    fontMono: FONT_MONO,
  },
  "linear-dark": {
    name: "linear-dark",
    bg: "#05070D",
    bgGradient:
      "radial-gradient(1200px 700px at 18% 12%, rgba(99, 102, 241, 0.16), transparent 60%), radial-gradient(1000px 640px at 84% 82%, rgba(34, 211, 238, 0.12), transparent 60%), #05070D",
    surface: "rgba(15, 20, 34, 0.80)",
    surfaceBorder: "rgba(255, 255, 255, 0.12)",
    text: "#F8FAFC",
    textMuted: "#94A3B8",
    accent: "#6366F1",
    accentSecondary: "#22D3EE",
    accentSoft: "rgba(99, 102, 241, 0.18)",
    captionBg: "rgba(7, 10, 18, 0.90)",
    captionText: "#E2E8F0",
    captionActive: "#6366F1",
    captionActiveText: "#FFFFFF",
    gridColor: "rgba(255, 255, 255, 0.045)",
    fontDisplay: FONT_SANS,
    fontBody: FONT_SANS,
    fontMono: FONT_MONO,
  },
  "clean-technical": {
    name: "clean-technical",
    bg: "#F8FAFC",
    bgGradient:
      "radial-gradient(1200px 700px at 15% 15%, rgba(37, 99, 235, 0.08), transparent 58%), radial-gradient(900px 600px at 85% 85%, rgba(16, 185, 129, 0.08), transparent 58%), #F8FAFC",
    surface: "rgba(255, 255, 255, 0.94)",
    surfaceBorder: "rgba(15, 23, 42, 0.12)",
    text: "#0F172A",
    textMuted: "#475569",
    accent: "#2563EB",
    accentSecondary: "#10B981",
    accentSoft: "rgba(37, 99, 235, 0.12)",
    captionBg: "rgba(15, 23, 42, 0.9)",
    captionText: "#F8FAFC",
    captionActive: "#60A5FA",
    captionActiveText: "#0F172A",
    gridColor: "rgba(15, 23, 42, 0.055)",
    fontDisplay: FONT_SANS,
    fontBody: FONT_SANS,
    fontMono: FONT_MONO,
  },
  "warm-paper": {
    name: "warm-paper",
    bg: "#FAF5E8",
    bgGradient:
      "radial-gradient(1200px 720px at 22% 18%, rgba(217, 85, 48, 0.08), transparent 60%), radial-gradient(960px 660px at 82% 82%, rgba(42, 111, 91, 0.08), transparent 60%), #FAF5E8",
    surface: "rgba(255, 252, 244, 0.94)",
    surfaceBorder: "rgba(30, 27, 24, 0.18)",
    text: "#1E1B18",
    textMuted: "#57534E",
    accent: "#D95530",
    accentSecondary: "#2A6F5B",
    accentSoft: "rgba(217, 85, 48, 0.13)",
    captionBg: "rgba(30, 27, 24, 0.92)",
    captionText: "#FAF5E8",
    captionActive: "#F4B840",
    captionActiveText: "#1E1B18",
    gridColor: "rgba(30, 27, 24, 0.05)",
    fontDisplay: FONT_SERIF,
    fontBody: FONT_SANS,
    fontMono: FONT_MONO,
  },
};
