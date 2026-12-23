import type { Config } from "tailwindcss";

// Colours of competition weight plates on a grey gym floor. Blue is the app, yellow is the
// main thing to press or the thing picked. Statuses use green, yellow and red (see PLATE in components/art.tsx).
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#17223B",
        navy: "#17223B",
        paper: "#ECEFF3",
        line: "#D9DEE7",
        accent: { DEFAULT: "#1B3FAB", dim: "#15328A", tint: "#E8EDFA" },
        good: { DEFAULT: "#1F7040", bg: "#E2F2E8", dot: "#2A8C50" },
        plate: { yellow: "#FFC52E", red: "#D13A2C" },
      },
      borderRadius: { lg: "8px", xl: "12px", "2xl": "16px" },
      fontFamily: {
        sans: ["var(--font-figtree)", "sans-serif"],
        display: ["var(--font-figtree)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
