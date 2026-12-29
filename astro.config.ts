import { isUnifiedProcessor } from "@astrojs/markdown-remark";
import { codeMeta } from "@hmziqrs/brand-core/markdown/code-meta";
import { defineConfig } from "astro/config";
import type { AstroIntegration } from "astro";
import brand from "@hmziqrs/brand-astro/integration";
import { rehypeBuildCodeTabs, rehypeMarkCodeTabs } from "./src/lib/markdown/code-tabs.ts";
import { containerDirective, langProseRemarkPlugins } from "./src/lib/markdown/lang-prose.ts";
import { preferredLangHeadScript } from "./src/lib/preferred-lang-head.ts";

const languageTabs: AstroIntegration = {
  name: "supernsh:language-tabs",
  hooks: {
    "astro:config:setup": ({ config, injectScript }) => {
      const { processor } = config.markdown;
      if (!processor || !isUnifiedProcessor(processor))
        throw new Error("language tabs need the unified markdown processor");
      const plugins = processor.options.rehypePlugins;
      const at = plugins.indexOf(codeMeta);
      if (at === -1) throw new Error("language tabs need the kit code-meta plugin");
      processor.options.remarkPlugins.push(...langProseRemarkPlugins);
      processor.options.remarkRehype = {
        ...processor.options.remarkRehype,
        handlers: {
          ...processor.options.remarkRehype.handlers,
          containerDirective: containerDirective as NonNullable<typeof processor.options.remarkRehype.handlers>[string],
        },
      };
      plugins.splice(at, 1, rehypeMarkCodeTabs, codeMeta, rehypeBuildCodeTabs);
      injectScript("head-inline", preferredLangHeadScript);
      injectScript("page", 'import "/src/lib/preferred-lang.ts";');
    },
  },
};

export default defineConfig({
  site: "https://supernsh.dev",
  output: "static",
  trailingSlash: "always",
  i18n: {
    defaultLocale: "en",
    locales: ["en"],
    routing: { prefixDefaultLocale: false },
  },
  prefetch: { defaultStrategy: "hover" },
  devToolbar: { enabled: false },
  integrations: [brand({ site: "./src/site.ts", check: "error", search: true }), languageTabs],
  vite: {
    optimizeDeps: { exclude: ["simple-icons"] },
    build: {
      assetsInlineLimit: (file) => (/\.woff2?$/.test(file) ? false : undefined),
    },
  },
});
