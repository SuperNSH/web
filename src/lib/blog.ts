import type { PostItem } from "@hmziqrs/brand-core/vocabulary";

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

export const blogPosts: readonly BlogPostEntry[] = [
  {
    slug: "one-domain-for-forty-libraries",
    title: "Why SuperNSH puts 40 libraries on one domain",
    summary:
      "Managing subdomains works for three crates. At forty repositories, a single unified docs hub keeps search, versions, and navigation sane.",
    date: "2026-12-20",
    readingTime: "4 min read",
    topic: "Architecture",
    tone: "teal",
    href: "/blog/one-domain-for-forty-libraries/",
    tags: ["docs", "ecosystem", "supernsh"],
    sections: [
      {
        id: "the-scale-problem",
        heading: "When subdomains stop scaling",
        paragraphs: [
          "When you maintain three repositories, giving each one a subdomain is effortless. Once an ecosystem grows to forty repositories covering state, graphics, auth, hardware, and OS hooks, subdomains turn into a matrix of DNS records, drifting navbars, and fragmented search.",
          "SuperNSH now lives under one roof at supernsh.dev. Every library gets its own landing page at /<lib>/latest/ and full docs at /<lib>/latest/docs/overview/, sharing one design system and one search index.",
        ],
      },
      {
        id: "one-contract",
        heading: "Shared navigation and Rust + TSX examples",
        paragraphs: [
          "Moving between nsh-query, nsh-auth, and nsh-widgets takes one click in the sidebar switcher. Every page keeps the same reading layout, version selector, and dual Rust/TSX code examples.",
        ],
      },
    ],
  },
  {
    slug: "one-contract-in-rust-and-tsx",
    title: "One contract in Rust and TSX",
    summary:
      "How SuperNSH designs dual-surface modules so business logic in Rust and remote screens in TSX share identical mental models.",
    date: "2026-12-12",
    readingTime: "5 min read",
    topic: "Engineering",
    tone: "purple",
    href: "/blog/one-contract-in-rust-and-tsx/",
    tags: ["rust", "tsx", "architecture"],
    sections: [
      {
        id: "shared-semantics",
        heading: "Designing symmetric APIs",
        paragraphs: [
          "Native Shell apps blend Rust crates with signed TSX screens. Instead of inventing separate abstractions for each language, every SuperNSH library defines one core contract first—types, error variants, and memory test doubles—and projects it cleanly into both Rust and TSX.",
        ],
        code: {
          lang: "bash",
          code: `nsh add nsh-query nsh-auth nsh-secure-storage`,
        },
      },
      {
        id: "memory-doubles",
        heading: "Testing without hardware",
        paragraphs: [
          "Every hardware and OS module exports a /memory entrypoint. Your test suite can verify biometrics, camera flows, or StoreKit purchases in milliseconds on any CI runner.",
        ],
      },
    ],
  },
  {
    slug: "widget-tree-ir-six-targets",
    title: "Compiling one Widget Tree IR to six native platforms",
    summary:
      "Inside nsh-widgets 0.6: targeting WidgetKit, Live Activities, Android RemoteViews, Plasma, GNOME, and Waybar from one schema.",
    date: "2026-12-01",
    readingTime: "6 min read",
    topic: "Releases",
    tone: "green",
    href: "/blog/widget-tree-ir-six-targets/",
    tags: ["widgets", "widgetkit", "android", "linux"],
    sections: [
      {
        id: "why-ir",
        heading: "Why a dedicated Widget Tree IR",
        paragraphs: [
          "Home-screen widgets do not run your full app runtime—each OS imposes strict memory budgets and static layout constraints. nsh-widgets compiles a compact declarative IR directly into each platform's native widget format.",
        ],
        code: {
          lang: "bash",
          code: `nsh-widgets build --all`,
        },
      },
    ],
  },
];

export function blogPostBySlug(slug: string): BlogPostEntry | undefined {
  return blogPosts.find((post) => post.slug === slug);
}
