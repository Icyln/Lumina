import type { Config } from "tailwindcss";

export default {
  darkMode: "class",
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        parchment: "var(--background)",
        paper: "var(--reading-surface)",
        surface: "var(--surface)",
        navigation: "var(--navigation)",
        ink: "var(--text-primary)",
        muted: "var(--text-secondary)",
        subtle: "var(--text-muted)",
        brand: "var(--brand)",
        brandDark: "var(--brand-dark)",
        brandSoft: "var(--brand-soft)",
        clay: "var(--clay)",
        claySoft: "var(--clay-soft)",
        gold: "var(--gold)",
        goldSoft: "var(--gold-soft)",
        blue: "var(--deep-blue)",
        blueSoft: "var(--blue-soft)",
        purple: "var(--purple)",
        purpleSoft: "var(--purple-soft)",
        line: "var(--border)",
        lineStrong: "var(--border-strong)",
        success: "var(--success)",
        danger: "var(--danger)",
      },
      boxShadow: {
        card: "0 8px 24px rgba(23, 33, 27, 0.05)",
        lift: "0 22px 55px rgba(23, 33, 27, 0.10)",
      },
      borderRadius: {
        xl2: "1.25rem",
        xl3: "1.75rem",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Segoe UI", "Arial", "sans-serif"],
        scripture: ["var(--font-inter)", "Segoe UI", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
} satisfies Config;
