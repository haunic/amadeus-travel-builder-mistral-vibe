import type { Config } from "tailwindcss";

export default {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        obsidian: "#050811",
        cyan: {
          glow: "#38BDF8",
        },
        indigo: {
          glow: "#818CF8",
        },
      },
      fontFamily: {
        sans: ["var(--font-jakarta)", "sans-serif"],
        mono: ["var(--font-jetbrains)", "monospace"],
      },
      boxShadow: {
        glass: "0 24px 80px rgba(0, 0, 0, 0.42)",
        cyan: "0 0 32px rgba(56, 189, 248, 0.22)",
      },
      animation: {
        "pulse-soft": "pulse-soft 3s ease-in-out infinite",
        scan: "scan 5s linear infinite",
      },
      keyframes: {
        "pulse-soft": {
          "0%, 100%": { opacity: "0.45" },
          "50%": { opacity: "1" },
        },
        scan: {
          "0%": { transform: "translateY(-100%)" },
          "100%": { transform: "translateY(100vh)" },
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
