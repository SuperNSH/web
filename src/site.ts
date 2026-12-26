import { hmziq } from "@hmziqrs/brand-core/presets/hmziq";
import { defineSite } from "@hmziqrs/brand-core/site";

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
        {
          label: "nsh-query",
          href: "/query/latest/",
          description: "TanStack Query-style async caching for Rust + TSX",
        },
        {
          label: "nsh-auth",
          href: "/auth/latest/",
          description: "RFC 8252 OAuth 2.0, OIDC, PKCE & OS keyring",
        },
        {
          label: "nsh-widgets",
          href: "/widgets/latest/",
          description: "One Widget Tree IR for 6 native platforms",
        },
        {
          label: "nsh-webgpu",
          href: "/webgpu/latest/",
          description: "Hardware WebGPU canvas over wgpu 29",
        },
        {
          label: "nsh-starter",
          href: "/starter/latest/",
          description: "Rust + TSX workspace template for all 6 targets",
        },
        {
          label: "All 34 libraries",
          href: "/libraries/",
          description: "Browse every module in the SuperNSH ecosystem",
        },
      ],
    },
    {
      label: "Docs",
      children: [
        {
          label: "nsh-query Docs",
          href: "/query/latest/docs/overview/",
          description: "Caching, mutations, persistence & Rust/TSX API",
        },
        {
          label: "nsh-auth Docs",
          href: "/auth/latest/docs/overview/",
          description: "9 providers, browser launchers & keyring setup",
        },
        {
          label: "nsh-widgets Docs",
          href: "/widgets/latest/docs/overview/",
          description: "WidgetKit, RemoteViews, Plasma & GNOME",
        },
        {
          label: "nsh-starter Docs",
          href: "/starter/latest/docs/overview/",
          description: "Scaffold your first Native Shell app",
        },
      ],
    },
    { label: "Blog", href: "/blog/" },
    { label: "Community", href: "/community/" },
  ],
  cta: { label: "Get started", href: "/libraries/" },
  github: "https://github.com/SuperNSH",
  footer: {
    backdrop: "contour",
    command: "nsh add nsh-query",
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
