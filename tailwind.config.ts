import type { Config } from "tailwindcss";

// The CreateVerse CRM look: near-black ink for everything you press, slate text, white tiles on a pale
// ground. Colour is only for a status (green, amber, red). See globals.css for tiles and buttons.
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0F172A",
        navy: "#0F172A",
        paper: "#F4F6F8",
        line: "#E8EDF3",
        accent: { DEFAULT: "#0F172A", dim: "#1E293B", tint: "#F1F5F9" },
        good: { DEFAULT: "#047857", bg: "#ECFDF5" },
      },
      borderRadius: { lg: "10px", xl: "12px", "2xl": "20px" },
      boxShadow: { pop: "0 8px 24px -6px rgb(15 23 42 / 0.16), 0 0 0 1px rgb(15 23 42 / 0.06)" },
      fontFamily: {
        sans: ["var(--font-poppins)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-poppins)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
