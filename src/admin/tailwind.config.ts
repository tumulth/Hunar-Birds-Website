import type { Config } from "tailwindcss";

/**
 * The admin page's own styles. Kept apart from the website's tailwind.config.ts,
 * so redesigning the shop never changes how the admin looks (and the other way round).
 */
export default {
  content: ["./admin/index.html", "./src/admin/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F6F1E7",
        card: "#FFFDF8",
        ink: "#2A211B",
        soft: "#665A50",
        line: "#E2D7C5",
        accent: { DEFAULT: "#9A3A25", hover: "#83301E", soft: "#F5E4DC" },
        ok: { DEFAULT: "#2E6A3E", soft: "#E3EFE4" },
        warn: { DEFAULT: "#845500", soft: "#FBEFD3" },
        bad: { DEFAULT: "#B42318", soft: "#FCE8E5" },
      },
      fontFamily: {
        sans: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        serif: ["Iowan Old Style", "Palatino Linotype", "Georgia", "serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
} satisfies Config;
