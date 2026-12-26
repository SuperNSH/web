import { defineConfig } from "astro/config";
import brand from "./brand-copy.ts";

export default defineConfig({
  site: "https://supernsh.dev",
  output: "static",
  trailingSlash: "always",
  i18n: {
    defaultLocale: "en",
    locales: ["en"],
    routing: { prefixDefaultLocale: false },
  },
  integrations: [brand({ site: "./src/site.ts", css: "all", check: "error", search: false })],
});
