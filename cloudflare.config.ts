import { defineConfig } from "cf/config";

export default defineConfig({
  worker: {
    name: "supernsh",
    compatibilityDate: "2026-11-01",
    domains: ["supernsh.dev"],
    workersDev: false,
    previewUrls: true,
    assets: {
      htmlHandling: "force-trailing-slash",
      notFoundHandling: "404-page",
    },
  },
});
