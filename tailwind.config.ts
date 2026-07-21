import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: {
          50: "#f7f7f8",
          100: "#ededf0",
          200: "#d9d9de",
          300: "#b8b8c1",
          400: "#8f8f9c",
          500: "#6f6f7d",
          600: "#585865",
          700: "#474752",
          800: "#3d3d46",
          900: "#26262c",
          950: "#18181c",
        },
        accent: {
          50: "#eef6ff",
          100: "#d9eaff",
          500: "#2f7de1",
          600: "#1f66c4",
          700: "#1b539e",
        },
      },
      maxWidth: {
        prose: "48rem",
      },
    },
  },
  plugins: [],
};

export default config;
