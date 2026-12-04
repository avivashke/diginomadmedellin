import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sand: {
          50: "#FDFBF7",
          100: "#FAF7F2",
          200: "#F2EBE0",
          300: "#E5D8C5",
        },
        terracotta: {
          50: "#FDF3EE",
          100: "#F9E0D4",
          500: "#B04924",
          600: "#9A3D1C",
          700: "#7F3115",
        },
        emerald: {
          900: "#143326",
          800: "#1B4332",
          700: "#245741",
          100: "#E3F2EB",
          50: "#F0F8F4",
        },
        ink: {
          900: "#1C1917",
          700: "#44403C",
          500: "#57534E",
          300: "#D6D3D1",
        },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "Georgia", "serif"],
      },
      boxShadow: {
        soft: "0 2px 12px -2px rgba(28, 25, 23, 0.06), 0 1px 4px -1px rgba(28, 25, 23, 0.04)",
        card: "0 8px 28px -6px rgba(28, 25, 23, 0.08), 0 2px 8px -2px rgba(28, 25, 23, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
