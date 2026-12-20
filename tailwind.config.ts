import type { Config } from "tailwindcss";

// Same colours as the CreateVerse website and admin panel, so this can later live inside it.
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: { DEFAULT: "#0B0F19", soft: "#111827" },
        navy: "#102A43",
        paper: { DEFAULT: "#F3F6FA", soft: "#EEF4FA" },
        accent: { DEFAULT: "#0284C7", dim: "#0369A1" },
        brand: { orange: "#EA580C", orangedark: "#C2410C", sky: "#E0F2FE", sun: "#FFEDD5" },
        good: { DEFAULT: "#3a6729", bg: "#e4f4dc", dot: "#61a644" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "sans-serif"],
        display: ["var(--font-display)", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
