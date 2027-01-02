import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import messages from "./messages/de.json";
import { DEFAULT_LOCALE } from "./src/i18n/config";

// Builds the calculator as one HTML file that saves in the browser (npm run calculator:build → dist/kalkulator.html).
// Independent of the Next.js app; it reuses the calculator's components from src/features/calculator.

// Language and titles of the page come from the messages like all other texts: %name% in the HTML file
function pageTexts(): Plugin {
  const texts = { locale: DEFAULT_LOCALE, title: messages.calculator.title, shortTitle: messages.modules.calculator };
  return {
    name: "page-texts",
    transformIndexHtml: (html) =>
      Object.entries(texts).reduce((page, [name, value]) => page.replaceAll(`%${name}%`, value), html),
  };
}

export default defineConfig({
  root: fileURLToPath(new URL("./src/standalone/calculator", import.meta.url)),
  plugins: [pageTexts(), react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: [
      { find: "@", replacement: fileURLToPath(new URL("./src", import.meta.url)) },
      // The components use next-intl, which only works inside Next.js. use-intl is what it is built on, same hooks.
      { find: /^next-intl$/, replacement: "use-intl" },
    ],
  },
  build: {
    outDir: fileURLToPath(new URL("./dist", import.meta.url)),
    emptyOutDir: true,
    rollupOptions: { input: fileURLToPath(new URL("./src/standalone/calculator/kalkulator.html", import.meta.url)) },
  },
});
