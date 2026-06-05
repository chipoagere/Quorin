import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Purple/violet brand (Stitch-inspired), works in light and dark.
        brand: {
          DEFAULT: "#7c3aed", // violet-600
          dark: "#6d28d9", // violet-700
          light: "#a78bfa", // violet-400
        },
        // Dark surface tokens with a subtle purple tint.
        ink: {
          950: "#0d0b16",
          900: "#15121f",
          800: "#1e1a2e",
          700: "#2a2440",
        },
      },
    },
  },
  plugins: [],
};

export default config;
