import { defineConfig } from "@hmziqrs/brand-check";

export default defineConfig({
  theme: "src/styles/palettes.css",
  scopes: [
    {
      name: "ui",
      paths: ["src"],
      html: "dist",
      stylesheet: "src/styles/app.css",
      profile: "hmziq",
      exempt: {
        colors: ["**/landing-widget-phones.astro"],
        scale: ["**/landing-widget-phones.astro"],
      },
    },
    {
      name: "repo",
      paths: ["."],
      rules: ["suppressions"],
      enable: ["comments"],
    },
    {
      name: "i18n",
      paths: ["src"],
      rules: [],
      enable: ["messages", "locale-links", "intl", "rtl", "literal-text"],
      warn: ["rtl", "literal-text"],
      exempt: { "*": ["**/paraglide/**"] },
    },
  ],
});
