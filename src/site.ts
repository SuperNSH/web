import { hmziq } from "@hmziqrs/brand-core/presets/hmziq";
import { defineSite } from "@hmziqrs/brand-core/site";
import { libraryRegistry } from "./lib/library-registry";

export default defineSite({
  preset: hmziq,
  id: "supernsh",
  url: "https://supernsh.dev",
  trailingSlash: "always",
  name: "supernsh",
  wordmark: "supernsh",
  maker: "by hmziq",
  material: "optical-field",
  description: "Dual Rust and TSX libraries for Native Shell apps.",
  sitemap: "/sitemap-index.xml",
  nav: [
    {
      label: "Libraries",
      match: ["/libraries/"],
      children: [
        ...["query", "auth", "widgets", "webgpu", "starter"].map((slug) => ({
          label: `nsh-${slug}`,
          href: `/${slug}/latest/`,
        })),
        { label: `All ${libraryRegistry.length} libraries`, href: "/libraries/" },
      ],
    },
    { label: "Blog", href: "/blog/" },
    { label: "Community", href: "/community/" },
  ],
  cta: { label: "Get started", href: "/libraries/" },
  github: "https://github.com/SuperNSH",
  footer: {
    backdrop: "contour",
    command: "nsh add github:SuperNSH/query",
    columns: [
      {
        title: "Libraries",
        links: [
          { label: "nsh-query", href: "/query/latest/" },
          { label: "nsh-widgets", href: "/widgets/latest/" },
          { label: "nsh-webgpu", href: "/webgpu/latest/" },
          { label: "nsh-auth", href: "/auth/latest/" },
        ],
      },
      {
        title: "Tools",
        links: [
          { label: "nsh-starter", href: "/starter/latest/" },
          { label: "icon-generator", href: "/icon-generator/latest/" },
          { label: "native-deps", href: "/native-deps/latest/" },
        ],
      },
      {
        title: "Resources",
        links: [
          { label: "All libraries", href: "/libraries/" },
          { label: "Blog", href: "/blog/" },
          { label: "Community", href: "/community/" },
          { label: "GitHub org", href: "https://github.com/SuperNSH" },
        ],
      },
    ],
  },
  og: {
    image: {
      src: "/og.png",
      width: 1200,
      height: 630,
      alt: "supernsh: libraries for Native Shell apps",
    },
  },
  icons: { dir: "./public" },
});
