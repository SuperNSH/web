import type { PostItem } from "@hmziqrs/brand-core/vocabulary";
import { installCommand, libraryRegistry } from "#src/lib/library-registry";

export interface BlogSection {
  id: string;
  heading: string;
  paragraphs: readonly string[];
  code?: {
    lang: "bash" | "rust" | "typescript";
    code: string;
  };
}

export interface BlogPostEntry extends PostItem {
  slug: string;
  sections: readonly BlogSection[];
}

const memoryModules = libraryRegistry.filter((lib) =>
  lib.packages.imports.some((name) => name.endsWith("/memory")),
).length;

export const blogPosts: readonly BlogPostEntry[] = [
  {
    slug: "one-domain-for-every-library",
    title: "Why supernsh puts every library on one domain",
    summary:
      "A subdomain per library works for a few. With many repositories, one docs hub keeps search, versions and navigation in one place.",
    date: "2026-12-20",
    readingTime: "1 min read",
    topic: "Architecture",
    tone: "teal",
    href: "/blog/one-domain-for-every-library/",
    tags: ["docs", "ecosystem", "supernsh"],
    sections: [
      {
        id: "the-scale-problem",
        heading: "When subdomains stop scaling",
        paragraphs: [
          "A subdomain per repository is easy when there are three. With many repositories covering state, graphics, auth, hardware and OS hooks, it means a pile of DNS records, navbars that drift apart and search split across sites.",
          "supernsh keeps them all at supernsh.dev. Every library has its own home page and docs, with one design and one search box.",
        ],
      },
      {
        id: "one-contract",
        heading: "Shared navigation and code tabs",
        paragraphs: [
          "You can move between nsh-query, nsh-auth and nsh-widgets from the library switcher in the header. Where a page shows the same code in Rust and TSX, the two appear as tabs.",
        ],
      },
    ],
  },
  {
    slug: "one-contract-in-rust-and-tsx",
    title: "Rust and TSX, side by side",
    summary: "Most supernsh libraries ship a Rust crate and a TSX module. Their docs show both.",
    date: "2026-12-12",
    readingTime: "1 min read",
    topic: "Engineering",
    tone: "purple",
    href: "/blog/one-contract-in-rust-and-tsx/",
    tags: ["rust", "tsx", "architecture"],
    sections: [
      {
        id: "shared-semantics",
        heading: "Two languages, one library",
        paragraphs: [
          "Native Shell apps mix Rust code with TSX screens. Most supernsh libraries can be used from either side, and each library home page lists its crates and TSX import paths.",
        ],
        code: {
          lang: "bash",
          code: ["query", "auth", "secure-storage"].map((slug) => installCommand(slug)).join("\n"),
        },
      },
      {
        id: "memory-doubles",
        heading: "Testing without hardware",
        paragraphs: [
          `${memoryModules} libraries export a /memory entrypoint from TSX, so tests can run against an in-memory backend instead of the device.`,
        ],
      },
    ],
  },
  {
    slug: "one-widget-tree-native-renderers",
    title: "One widget tree, native renderers on Apple, Android and Linux",
    summary:
      "How nsh-widgets draws one tree with WidgetKit, Android RemoteViews, KDE Plasma, GNOME Shell and GTK.",
    date: "2026-12-01",
    readingTime: "1 min read",
    topic: "Releases",
    tone: "green",
    href: "/blog/one-widget-tree-native-renderers/",
    tags: ["widgets", "widgetkit", "android", "linux"],
    sections: [
      {
        id: "why-ir",
        heading: "Why a widget tree",
        paragraphs: [
          "Home-screen widgets do not run your full app, and each OS limits what they can draw. With nsh-widgets the app describes a widget once, as a tree of primitives, and feeds it data.",
          "SwiftUI draws it in WidgetKit on iOS and macOS, RemoteViews on Android, QML on KDE Plasma and St on GNOME Shell and Cinnamon. X11 desktops and layer-shell Wayland compositors get a GTK window. Windows and other Wayland compositors have no widget host, but nsh-widgets show prints the widget as text for terminals and Waybar.",
        ],
        code: {
          lang: "bash",
          code: "cargo install nsh-widgets-cli\nnsh-widgets build",
        },
      },
    ],
  },
];

export function blogPostBySlug(slug: string): BlogPostEntry | undefined {
  return blogPosts.find((post) => post.slug === slug);
}
