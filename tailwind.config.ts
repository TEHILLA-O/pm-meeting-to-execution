import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: {
          DEFAULT: "#1c1915",
          soft: "#5e584e",
          faint: "#8a8376",
        },
        paper: {
          DEFAULT: "#f4f0e8",
          raised: "#fffcf7",
          sunken: "#ebe4d6",
        },
        line: "#e3d9c8",
        indigo: {
          deep: "#2a2650",
          DEFAULT: "#3c3680",
          bright: "#5148a8",
          soft: "#eeedf7",
          mist: "#f6f5fb",
        },
        pine: {
          DEFAULT: "#1d6b62",
          soft: "#e5f3f0",
        },
        clay: {
          DEFAULT: "#8d4f12",
          soft: "#f8efe3",
        },
        rose: {
          DEFAULT: "#8d2942",
          soft: "#f8eaee",
        },
      },
      fontFamily: {
        display: ["Fraunces", "Iowan Old Style", "Palatino Linotype", "Palatino", "serif"],
        sans: ["Figtree", "Avenir Next", "Segoe UI", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 0 rgba(255,252,247,0.8) inset, 0 16px 40px rgba(48, 36, 16, 0.05)",
        pop: "0 16px 50px rgba(28, 25, 21, 0.12)",
      },
      borderRadius: {
        card: "18px",
      },
      transitionTimingFunction: {
        out: "cubic-bezier(0.23, 1, 0.32, 1)",
        drawer: "cubic-bezier(0.32, 0.72, 0, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
