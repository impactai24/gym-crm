import type { Config } from "tailwindcss";

// The look of CreateVerse Billing and Presence Badhao: unbleached paper, warm ink, one fired-clay accent and
// ochre for attention. One type family (Anek Latin); weight and width carry the emphasis.
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#26221d",
        navy: "#26221d",
        paper: { DEFAULT: "#f4eee3", 2: "#ece4d5", 3: "#e2d7c3" },
        card: "#fbf8f1",
        line: "#d5c9b4",
        accent: { DEFAULT: "#9c5434", dim: "#7d4228", tint: "#f0e0d3" },
        ochre: "#b8924e",
        good: { DEFAULT: "#55683f", bg: "#e6e6d3" },
        // Warm greys, so every small word sits on the paper.
        slate: { 50: "#f7f2e8", 100: "#ece4d5", 200: "#e2d7c3", 300: "#d5c9b4", 400: "#a89c8a", 500: "#6e6558", 600: "#5a5247", 700: "#4b443b", 800: "#332e27", 900: "#26221d" },
        rose: { 50: "#f7e6de", 100: "#f0d6ca", 200: "#e3b9a8", 300: "#d49d88", 500: "#b84a36", 600: "#a63a2b", 700: "#a63a2b", 800: "#84291d" },
        amber: { 50: "#f6ecd6", 200: "#e0c891", 500: "#b8924e", 700: "#86671f", 800: "#6f5519", 900: "#5c4614" },
      },
      borderRadius: { lg: "10px", xl: "12px", "2xl": "18px" },
      fontFamily: {
        sans: ["var(--font-anek)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-anek)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
