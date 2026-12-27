import type { Config } from "tailwindcss";

// The 2mg blues on white: deep blue for headings and main buttons, pale blue for what is open, yellow only for small alerts, red only for late, delete and errors. One type family (Google Sans Flex).
const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#003783",
        navy: "#001f4d",
        paper: { DEFAULT: "#f5f8ff", 2: "#eaf1ff", 3: "#dce9ff" },
        card: "#ffffff",
        line: "#dfe7f5",
        accent: { DEFAULT: "#dce9ff", dim: "#003783", tint: "#eff5ff" },
        bright: "#1f6fe0",
        good: { DEFAULT: "#003783", bg: "#eff5ff" },
        slate: { 50: "#f8faff", 100: "#eef3fb", 200: "#dfe7f5", 300: "#c3cfe3", 400: "#93a3bf", 500: "#58677f", 600: "#435069", 700: "#2c3a54", 800: "#14264a", 900: "#001f4d" },
        rose: { 50: "#fcf0ee", 100: "#f8dfdb", 200: "#efc0b9", 300: "#dd8f85", 500: "#c23a2e", 600: "#ae2a1f", 700: "#a3251b", 800: "#7f1b13" },
        amber: { 50: "#fffbe3", 200: "#ffe862", 500: "#f2c81f", 700: "#001f4d", 800: "#001f4d", 900: "#001f4d" },
      },
      borderRadius: { lg: "11px", xl: "14px", "2xl": "22px" },
      fontFamily: {
        sans: ["var(--font-site)", "var(--font-archivo)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-site)", "var(--font-archivo)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
