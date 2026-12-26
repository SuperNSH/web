import type { TerminalLineProps } from "@hmziqrs/brand-core/props";
import type { Tone } from "@hmziqrs/brand-core/tones";
import type { CatalogItem } from "#brand/components/catalog-card.astro";
import type { StepCard } from "#brand/components/step-cards.astro";

export type MaterialVariantId = "caustic-glass" | "frosted-glass" | "optical-field";

export interface MaterialVariant {
  value: MaterialVariantId;
  label: string;
  href: string;
}

export interface SurfaceShowcase {
  title: string;
  body: string;
  tag: string;
  href: string;
  windowTitle: string;
  lines: TerminalLineProps["line"][];
}

export const materialVariants: readonly MaterialVariant[] = [
  { value: "caustic-glass", label: "Caustic glass", href: "/" },
  { value: "frosted-glass", label: "Frosted glass", href: "/frosted-glass/" },
  { value: "optical-field", label: "Optical field", href: "/optical-field/" },
];

export const surfaceShowcases: readonly SurfaceShowcase[] = [
  {
    title: "nsh-starter",
    body: "Rust-first app boilerplate targeting macOS, iOS, Android, and web with signed TSX remote screens.",
    tag: "Boilerplate",
    href: "https://github.com/SuperNSH/starter",
    windowTitle: "nsh-starter",
    lines: [
      ["cmd", "nsh run --target macos"],
      ["step", "Crates", "nsh-query 0.3.0, nsh-form 0.3.1"],
      ["ok", "Signed remote-screen ready"],
    ],
  },
  {
    title: "nsh-widgets",
    body: "Compile one Widget Tree IR to WidgetKit, Live Activities, Android RemoteViews, Plasma, and GNOME.",
    tag: "Widgets",
    href: "https://github.com/SuperNSH/widgets",
    windowTitle: "nsh-widgets-cli",
    lines: [
      ["cmd", "nsh-widgets build --all"],
      ["step", "Targets", "WidgetKit, RemoteViews, Waybar"],
      ["ok", "Generated 6 native targets"],
    ],
  },
];

export interface EcosystemPackage {
  name: string;
  href: string;
}

export interface EcosystemGroup {
  title: string;
  tone: Tone;
  summary: string;
  packages: EcosystemPackage[];
}

export interface StatItem {
  tone?: "oxide";
  digits: "dot";
  accent?: boolean;
  value: string;
  label: string;
  detail: string;
  rings?: string;
}

const catalogItems: CatalogItem[] = [
  {
    id: "query",
    letter: "Q",
    title: "nsh-query",
    line: "Async caching, retries, mutations, and infinite lists with no node_modules.",
    tag: "0.3.0",
    rows: [
      { label: "Surface", value: "Rust + TSX" },
      { label: "Target", value: "NSH >= 0.10.1" },
    ],
  },
  {
    id: "widgets",
    letter: "W",
    title: "nsh-widgets",
    line: "Home-screen widgets and Live Activities from one Widget Tree IR.",
    tag: "0.6.0",
    rows: [
      { label: "Targets", value: "WidgetKit, RemoteViews, Linux" },
      { label: "CLI", value: "nsh-widgets-cli" },
    ],
  },
  {
    id: "webgpu",
    letter: "G",
    title: "nsh-webgpu",
    line: "WebGPU rendering over wgpu 29 on Metal, DX12, Vulkan, GLES, and web.",
    tag: "0.3.0",
    rows: [
      { label: "Backend", value: "wgpu 29" },
      { label: "Surface", value: "Rust + TSX" },
    ],
  },
  {
    id: "auth",
    letter: "A",
    title: "nsh-auth",
    line: "OAuth 2.0 and OIDC sign-in with PKCE S256 across seven providers.",
    tag: "0.3.0",
    rows: [
      { label: "Standard", value: "RFC 8252" },
      { label: "Keyring", value: "nsh-auth-keyring" },
    ],
  },
];

const stats: StatItem[] = [
  {
    tone: "oxide",
    digits: "dot",
    value: "32",
    label: "Packages",
    detail: "MIT-licensed modules for state, graphics, auth, hardware, and OS services.",
    rings: "supernsh-packages",
  },
  {
    digits: "dot",
    value: "6",
    label: "Targets",
    detail: "macOS, iOS, Android, Windows, Linux, and web.",
  },
  {
    digits: "dot",
    accent: true,
    value: "2",
    label: "Languages",
    detail: "Rust crates and TSX bindings sharing one contract.",
  },
];

const ecosystemGroups: EcosystemGroup[] = [
  {
    title: "State, forms, and UI",
    tone: "teal",
    summary: "Async data fetching, form validation, HTTP requests, realtime presence, and icons.",
    packages: [
      { name: "nsh-query", href: "https://github.com/SuperNSH/query" },
      { name: "nsh-form", href: "https://github.com/SuperNSH/form" },
      { name: "nsh-http", href: "https://github.com/SuperNSH/http" },
      { name: "nsh-presence", href: "https://github.com/SuperNSH/presence" },
      { name: "supernsh-icons", href: "https://github.com/SuperNSH/icons" },
    ],
  },
  {
    title: "Graphics and video",
    tone: "purple",
    summary: "2D canvas drawing, WebGPU rendering over wgpu 29, and programmatic video.",
    packages: [
      { name: "nsh-skia", href: "https://github.com/SuperNSH/skia" },
      { name: "nsh-webgpu", href: "https://github.com/SuperNSH/webgpu" },
      { name: "supermotion", href: "https://github.com/SuperNSH/supermotion" },
    ],
  },
  {
    title: "Auth and cloud",
    tone: "blue",
    summary: "OAuth 2.0 and OIDC sign-in, biometric gates, keychain storage, and cloud SDKs.",
    packages: [
      { name: "nsh-auth", href: "https://github.com/SuperNSH/auth" },
      { name: "nsh-biometrics", href: "https://github.com/SuperNSH/biometrics" },
      { name: "nsh-secure-storage", href: "https://github.com/SuperNSH/secure-storage" },
      { name: "nsh-amplify", href: "https://github.com/SuperNSH/amplify" },
      { name: "nsh-firebase", href: "https://github.com/SuperNSH/firebase" },
    ],
  },
  {
    title: "Hardware and platform",
    tone: "green",
    summary: "Device sensors, widgets, media, PDF export, permissions, billing, and OS integration.",
    packages: [
      { name: "nsh-widgets", href: "https://github.com/SuperNSH/widgets" },
      { name: "nsh-camera", href: "https://github.com/SuperNSH/camera" },
      { name: "nsh-microphone", href: "https://github.com/SuperNSH/microphone" },
      { name: "nsh-bluetooth", href: "https://github.com/SuperNSH/bluetooth" },
      { name: "nsh-ocr", href: "https://github.com/SuperNSH/ocr" },
      { name: "nsh-qr-code", href: "https://github.com/SuperNSH/qr-code" },
      { name: "nsh-text-to-speech", href: "https://github.com/SuperNSH/text-to-speech" },
      { name: "nsh-media-viewer", href: "https://github.com/SuperNSH/media-viewer" },
      { name: "nsh-pdf-export", href: "https://github.com/SuperNSH/pdf-export" },
      { name: "nsh-permissions", href: "https://github.com/SuperNSH/permissions" },
      { name: "nsh-background", href: "https://github.com/SuperNSH/background" },
      { name: "nsh-connectivity", href: "https://github.com/SuperNSH/connectivity" },
      { name: "nsh-deep-links", href: "https://github.com/SuperNSH/deep-links" },
      { name: "nsh-device-info", href: "https://github.com/SuperNSH/device-info" },
      { name: "nsh-in-app-review", href: "https://github.com/SuperNSH/in-app-review" },
      { name: "nsh-logging", href: "https://github.com/SuperNSH/logging" },
      { name: "nsh-purchases", href: "https://github.com/SuperNSH/purchases" },
      { name: "nsh-share", href: "https://github.com/SuperNSH/share" },
      { name: "nsh-wake-lock", href: "https://github.com/SuperNSH/wake-lock" },
    ],
  },
];

const stepItems: StepCard[] = [
  {
    word: "Add",
    title: "Install from the CLI",
    body: "Pull the Rust crate and TSX binding into your Native Shell app with one command.",
  },
  {
    word: "Test",
    title: "Swap in memory doubles",
    body: "Device modules export a /memory entrypoint so unit tests run without hardware.",
  },
  {
    word: "Ship",
    title: "Build for every OS",
    body: "Compile once against each platform API, from StoreKit 2 and WidgetKit to BlueZ.",
  },
];

const heroCode = `import { Text, View } from "nsh";
import { createQuery } from "nsh-query";

export function Todos() {
  const todos = createQuery<string[]>(() => ({
    queryKey: ["todos"],
    queryFn: ({ signal }) =>
      fetch("https://api.example.com/todos", { signal }).then((r) => r.json()),
    staleTime: 30_000,
  }));
  return (
    <View>
      <Text>{\`\${todos.data?.length ?? 0} todos\`}</Text>
    </View>
  );
}`;

export const landing = {
  head: {
    title: "supernsh · Libraries for Native Shell apps",
    description:
      "32 MIT-licensed dual Rust and TSX packages for Native Shell apps across macOS, iOS, Android, Windows, Linux, and web.",
  },
  hero: {
    title: "Libraries for Native Shell apps.",
    accent: "Native Shell",
    primary: "Explore libraries",
    primaryHref: "#libraries",
    github: "GitHub",
    githubHref: "https://github.com/SuperNSH",
    command: "nsh add nsh-query",
    windowTitle: "src/screens/todos.tsx",
    code: heroCode,
  },
  catalog: {
    title: "One contract in Rust and TSX",
    accent: "Rust and TSX",
    tags: [{ label: "MIT", tone: "brand" as Tone }, { label: "32 packages" }, { label: "NSH 0.10.1" }],
    items: catalogItems,
    picked: "query",
  },
  stats,
  materials: {
    label: "Material variant",
  },
  surfaces: {
    title: "Built for native shells",
    accent: "native shells",
    items: surfaceShowcases,
  },
  ecosystem: {
    title: "Thirty-two modules across four layers",
    accent: "four layers",
    groups: ecosystemGroups,
  },
  steps: {
    title: "Add a module in three steps.",
    cta: "Open nsh-starter",
    ctaHref: "https://github.com/SuperNSH/starter",
    items: stepItems,
  },
  closing: {
    title: "Start from nsh-starter and add only the modules your app uses.",
    primary: "Browse on GitHub",
    primaryHref: "https://github.com/SuperNSH",
    secondary: "Open nsh-starter",
    secondaryHref: "https://github.com/SuperNSH/starter",
  },
};
