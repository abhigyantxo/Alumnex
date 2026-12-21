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
        obsidian: {
          DEFAULT: "#101114",
          950: "#0B0C0F",
          900: "#101114",
          850: "#14161B",
          800: "#17191D",
          700: "#20232A",
          600: "#292B32",
        },
        midnight: "#101114",
        graphite: {
          DEFAULT: "#20232A",
          950: "#0C0D10",
          900: "#101114",
          850: "#14161B",
          800: "#17191D",
          700: "#20232A",
          600: "#292B32",
          500: "#353944",
        },
        titanium: {
          DEFAULT: "#292B32",
          light: "#3D404B",
          dark: "#1B1D22",
        },
        amethyst: {
          DEFAULT: "#7954D8",
          deep: "#5334A3",
          light: "#9879E8",
        },
        violet: {
          electric: "#A78BFA",
          soft: "#C4B5FD",
        },
        champagne: {
          DEFAULT: "#D9AD62",
          light: "#E8C98E",
          dark: "#B4863A",
        },
        copper: {
          DEFAULT: "#B9793C",
          light: "#D29357",
        },
        ivory: {
          DEFAULT: "#F1EEE6",
          50: "#17191D",
          100: "#F1EEE6",
          200: "#20232A",
          300: "#292B32",
        },
        silver: {
          DEFAULT: "#858B9A",
          light: "#B3B8C5",
          dark: "#5C6270",
        },
        mutedwhite: "#D9DCE2",
      },
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "-apple-system", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
        serif: ["var(--font-editorial-serif)", "Georgia", "Cambria", "serif"],
      },
      borderRadius: {
        sm: "4px",
        DEFAULT: "6px",
        md: "8px",
        lg: "12px",
        xl: "16px",
      },
      boxShadow: {
        subtle: "0 1px 2px rgba(0, 0, 0, 0.5)",
        card: "0 10px 34px rgba(0, 0, 0, 0.48)",
        elevated: "0 20px 60px rgba(0, 0, 0, 0.68)",
        violet: "0 0 28px rgba(121, 84, 216, 0.28)",
        "violet-sm": "0 0 14px rgba(167, 139, 250, 0.3)",
        gold: "0 0 24px rgba(217, 173, 98, 0.18)",
        "gold-sm": "0 0 12px rgba(217, 173, 98, 0.24)",
      },
      backgroundImage: {
        "core-radial":
          "radial-gradient(circle at 50% 50%, rgba(121,84,216,0.22) 0%, rgba(167,139,250,0.08) 38%, transparent 72%)",
      },
    },
  },
  plugins: [],
};

export default config;
