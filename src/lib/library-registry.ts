import type { CodeLanguage } from "@hmziqrs/brand-core/data";
import type { Tone } from "@hmziqrs/brand-core/tones";

export type LibraryCategoryId = "core" | "graphics" | "auth" | "platform" | "tools";

export interface LibraryCategory {
  id: LibraryCategoryId;
  label: string;
  tone: Tone;
  summary: string;
}

export interface LibraryFeature {
  title: string;
  body: string;
}

export interface LibraryCodeSample {
  label: string;
  file: string;
  lang: CodeLanguage;
  code: string;
}

export interface LibraryManifestDocItem {
  slug: string;
  file: string;
  title: string;
  badge?: string;
}

export interface LibraryManifestGroup {
  label: string;
  tab: "get-started" | "guides" | "examples" | "api";
  items: readonly LibraryManifestDocItem[];
}

export interface LibrarySiteDocsManifest {
  slug: string;
  name: string;
  shortName: string;
  version: string;
  tagline: string;
  surface: string;
  install: { rust?: string; tsx?: string };
  targets: readonly string[];
  features?: readonly LibraryFeature[];
  examples?: readonly LibraryCodeSample[];
  groups: readonly LibraryManifestGroup[];
}

export interface LibraryRegistryEntry {
  slug: string;
  name: string;
  shortName: string;
  repo: string;
  localDir: string;
  branch: string;
  version: string;
  category: LibraryCategoryId;
  tone: Tone;
  tagline: string;
  surface: string;
  install: string;
  targets: readonly string[];
  featured?: boolean;
}

export interface RightRailPartner {
  label: string;
  title: string;
  body: string;
  cta: string;
  href: string;
  external?: boolean;
}

export const libraryCategories: readonly LibraryCategory[] = [
  {
    id: "core",
    label: "Core & State",
    tone: "teal",
    summary: "Async data caching, typed forms, HTTP/SSE networking, realtime presence, and icons.",
  },
  {
    id: "graphics",
    label: "Graphics & Canvas",
    tone: "purple",
    summary: "WebGPU rendering over wgpu and hardware-accelerated 2D Skia canvas.",
  },
  {
    id: "auth",
    label: "Auth & Cloud",
    tone: "blue",
    summary: "OAuth 2.0/OIDC sign-in, biometrics, OS secret storage, Firebase, and AWS Amplify.",
  },
  {
    id: "platform",
    label: "Hardware & OS",
    tone: "green",
    summary: "Home-screen widgets, camera, BLE, OCR, permissions, billing, media, and OS hooks.",
  },
  {
    id: "tools",
    label: "Tools & Starters",
    tone: "orange",
    summary: "Project templates, icon generation, native dependency resolution, and developer tooling.",
  },
];

export const rightRailPartners: readonly RightRailPartner[] = [
  {
    label: "Sponsor",
    title: "Back SuperNSH",
    body: "Fund dual Rust and TSX libraries across 34 repositories and six native targets.",
    cta: "Become a sponsor",
    href: "/community/",
  },
  {
    label: "Starter",
    title: "nsh-starter",
    body: "Clone the Rust + TSX Native Shell boilerplate with signed remote screens.",
    cta: "Open starter docs",
    href: "/starter/latest/docs/overview/",
  },
];

const ALL_TARGETS = ["macOS", "iOS", "Android", "Windows", "Linux", "Web"] as const;
const NATIVE_TARGETS = ["macOS", "iOS", "Android", "Windows", "Linux"] as const;
const MOBILE_DESKTOP_TARGETS = ["macOS", "iOS", "Android", "Linux"] as const;

export const libraryRegistry: readonly LibraryRegistryEntry[] = [
  {
    slug: "query",
    name: "nsh-query",
    shortName: "Query",
    repo: "SuperNSH/query",
    localDir: "query",
    branch: "main",
    version: "0.3.0",
    category: "core",
    tone: "teal",
    tagline: "TanStack Query-style async caching, retries, mutations, and persistence for Rust and TSX.",
    surface: "Rust + TSX",
    install: "nsh add github:SuperNSH/query",
    targets: ALL_TARGETS,
    featured: true,
  },
  {
    slug: "auth",
    name: "nsh-auth",
    shortName: "Auth",
    repo: "SuperNSH/auth",
    localDir: "auth",
    branch: "main",
    version: "0.3.0",
    category: "auth",
    tone: "blue",
    tagline: "RFC 8252 OAuth 2.0 and OIDC sign-in with PKCE S256 across 9 providers and OS keyring.",
    surface: "Rust + TSX",
    install: "nsh add nsh-auth",
    targets: ALL_TARGETS,
    featured: true,
  },
  {
    slug: "widgets",
    name: "nsh-widgets",
    shortName: "Widgets",
    repo: "SuperNSH/widgets",
    localDir: "widgets",
    branch: "main",
    version: "0.6.0",
    category: "platform",
    tone: "green",
    tagline: "Compile one Widget Tree IR to WidgetKit, Live Activities, Android RemoteViews, Plasma, and GNOME.",
    surface: "Rust + CLI",
    install: "nsh add nsh-widgets",
    targets: MOBILE_DESKTOP_TARGETS,
    featured: true,
  },
  {
    slug: "webgpu",
    name: "nsh-webgpu",
    shortName: "WebGPU",
    repo: "SuperNSH/webgpu",
    localDir: "webgpu",
    branch: "main",
    version: "0.3.0",
    category: "graphics",
    tone: "purple",
    tagline: "WebGPU rendering over wgpu 29 on Metal, DX12, Vulkan, GLES, and web.",
    surface: "Rust + TSX",
    install: "nsh add nsh-webgpu",
    targets: ALL_TARGETS,
    featured: true,
  },
  {
    slug: "form",
    name: "nsh-form",
    shortName: "Form",
    repo: "SuperNSH/form",
    localDir: "form",
    branch: "main",
    version: "0.3.1",
    category: "core",
    tone: "teal",
    tagline: "Typed form state, field arrays, and schema validation for Rust and TSX.",
    surface: "Rust + TSX",
    install: "nsh add nsh-form",
    targets: ALL_TARGETS,
    featured: true,
  },
  {
    slug: "http",
    name: "nsh-http",
    shortName: "HTTP",
    repo: "SuperNSH/http",
    localDir: "http",
    branch: "main",
    version: "0.3.0",
    category: "core",
    tone: "teal",
    tagline: "Typed HTTP client with streaming SSE, interceptors, and platform TLS.",
    surface: "Rust + TSX",
    install: "nsh add nsh-http",
    targets: ALL_TARGETS,
    featured: true,
  },
  {
    slug: "presence",
    name: "nsh-presence",
    shortName: "Presence",
    repo: "SuperNSH/presence",
    localDir: "presence",
    branch: "main",
    version: "0.2.0",
    category: "core",
    tone: "teal",
    tagline: "Realtime presence channels, cursors, and online member state.",
    surface: "Rust + TSX",
    install: "nsh add nsh-presence",
    targets: ALL_TARGETS,
  },
  {
    slug: "icons",
    name: "supernsh-icons",
    shortName: "Icons",
    repo: "SuperNSH/icons",
    localDir: "icons",
    branch: "main",
    version: "0.3.0",
    category: "core",
    tone: "teal",
    tagline: "Vector icon packs compiled into lightweight Rust and TSX glyphs.",
    surface: "Rust + TSX",
    install: "nsh add supernsh-icons",
    targets: ALL_TARGETS,
  },
  {
    slug: "skia",
    name: "nsh-skia",
    shortName: "Skia",
    repo: "SuperNSH/skia",
    localDir: "skia",
    branch: "main",
    version: "0.3.0",
    category: "graphics",
    tone: "purple",
    tagline: "Hardware-accelerated 2D canvas drawing built on skia-safe.",
    surface: "Rust + TSX",
    install: "nsh add nsh-skia",
    targets: NATIVE_TARGETS,
    featured: true,
  },
  {
    slug: "biometrics",
    name: "nsh-biometrics",
    shortName: "Biometrics",
    repo: "SuperNSH/biometrics",
    localDir: "biometrics",
    branch: "main",
    version: "0.3.0",
    category: "auth",
    tone: "blue",
    tagline: "Face ID, Touch ID, Windows Hello, Android BiometricPrompt, and Linux polkit.",
    surface: "Rust + TSX",
    install: "nsh add nsh-biometrics",
    targets: NATIVE_TARGETS,
    featured: true,
  },
  {
    slug: "secure-storage",
    name: "nsh-secure-storage",
    shortName: "Secure Storage",
    repo: "SuperNSH/secure-storage",
    localDir: "secure-storage",
    branch: "main",
    version: "0.3.0",
    category: "auth",
    tone: "blue",
    tagline: "Encrypted OS keychain, Keystore, Credential Manager, and Secret Service storage.",
    surface: "Rust + TSX",
    install: "nsh add nsh-secure-storage",
    targets: NATIVE_TARGETS,
    featured: true,
  },
  {
    slug: "firebase",
    name: "nsh-firebase",
    shortName: "Firebase",
    repo: "SuperNSH/firebase",
    localDir: "firebase",
    branch: "main",
    version: "0.3.0",
    category: "auth",
    tone: "blue",
    tagline: "20-crate modular Firebase SDK covering Auth, Firestore, Storage, and Messaging.",
    surface: "Rust + TSX",
    install: "nsh add nsh-firebase",
    targets: ALL_TARGETS,
    featured: true,
  },
  {
    slug: "amplify",
    name: "nsh-amplify",
    shortName: "Amplify",
    repo: "SuperNSH/amplify",
    localDir: "amplify",
    branch: "main",
    version: "0.2.0",
    category: "auth",
    tone: "blue",
    tagline: "AWS Amplify Gen 2 auth, storage, and GraphQL clients for Native Shell.",
    surface: "Rust + TSX",
    install: "nsh add nsh-amplify",
    targets: ALL_TARGETS,
    featured: true,
  },
  {
    slug: "camera",
    name: "nsh-camera",
    shortName: "Camera",
    repo: "SuperNSH/camera",
    localDir: "camera",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Native photo capture, video recording, and live camera preview streams.",
    surface: "Rust + TSX",
    install: "nsh add nsh-camera",
    targets: NATIVE_TARGETS,
    featured: true,
  },
  {
    slug: "bluetooth",
    name: "nsh-bluetooth",
    shortName: "Bluetooth",
    repo: "SuperNSH/bluetooth",
    localDir: "bluetooth",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "BLE central and peripheral scanning, GATT reads, and notifications.",
    surface: "Rust + TSX",
    install: "nsh add nsh-bluetooth",
    targets: NATIVE_TARGETS,
    featured: true,
  },
  {
    slug: "ocr",
    name: "nsh-ocr",
    shortName: "OCR",
    repo: "SuperNSH/ocr",
    localDir: "ocr",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "On-device text recognition via Apple Vision, ML Kit, and Windows OCR.",
    surface: "Rust + TSX",
    install: "nsh add nsh-ocr",
    targets: NATIVE_TARGETS,
    featured: true,
  },
  {
    slug: "purchases",
    name: "nsh-purchases",
    shortName: "Purchases",
    repo: "SuperNSH/purchases",
    localDir: "purchases",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "In-app subscriptions and consumables over StoreKit 2 and Google Play Billing.",
    surface: "Rust + TSX",
    install: "nsh add nsh-purchases",
    targets: ["macOS", "iOS", "Android"],
    featured: true,
  },
  {
    slug: "permissions",
    name: "nsh-permissions",
    shortName: "Permissions",
    repo: "SuperNSH/permissions",
    localDir: "permissions",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Unified OS capability status checks and native permission prompts.",
    surface: "Rust + TSX",
    install: "nsh add nsh-permissions",
    targets: NATIVE_TARGETS,
    featured: true,
  },
  {
    slug: "microphone",
    name: "nsh-microphone",
    shortName: "Microphone",
    repo: "SuperNSH/microphone",
    localDir: "microphone",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Low-latency audio capture, level metering, and PCM stream callbacks.",
    surface: "Rust + TSX",
    install: "nsh add nsh-microphone",
    targets: NATIVE_TARGETS,
  },
  {
    slug: "qr-code",
    name: "nsh-qr-code",
    shortName: "QR Code",
    repo: "SuperNSH/qr-code",
    localDir: "qr-code",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Camera barcode scanning and vector QR code generation.",
    surface: "Rust + TSX",
    install: "nsh add nsh-qr-code",
    targets: ALL_TARGETS,
  },
  {
    slug: "text-to-speech",
    name: "nsh-text-to-speech",
    shortName: "Text to Speech",
    repo: "SuperNSH/text-to-speech",
    localDir: "text-to-speech",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Native voice synthesis with rate, pitch, and voice selection.",
    surface: "Rust + TSX",
    install: "nsh add nsh-text-to-speech",
    targets: ALL_TARGETS,
  },
  {
    slug: "media-viewer",
    name: "nsh-media-viewer",
    shortName: "Media Viewer",
    repo: "SuperNSH/media-viewer",
    localDir: "media-viewer",
    branch: "main",
    version: "0.2.0",
    category: "platform",
    tone: "green",
    tagline: "Native image, video, and document preview sheets.",
    surface: "Rust + TSX",
    install: "nsh add nsh-media-viewer",
    targets: NATIVE_TARGETS,
  },
  {
    slug: "pdf-export",
    name: "nsh-pdf-export",
    shortName: "PDF Export",
    repo: "SuperNSH/pdf-export",
    localDir: "pdf-export",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Generate multi-page vector PDFs from Native Shell views and templates.",
    surface: "Rust + TSX",
    install: "nsh add nsh-pdf-export",
    targets: ALL_TARGETS,
  },
  {
    slug: "background",
    name: "nsh-background",
    shortName: "Background",
    repo: "SuperNSH/background",
    localDir: "background",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Scheduled background fetch and deferred OS work queues.",
    surface: "Rust + TSX",
    install: "nsh add nsh-background",
    targets: NATIVE_TARGETS,
  },
  {
    slug: "connectivity",
    name: "nsh-connectivity",
    shortName: "Connectivity",
    repo: "SuperNSH/connectivity",
    localDir: "connectivity",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Reactive network reachability, Wi-Fi/cellular state, and offline detection.",
    surface: "Rust + TSX",
    install: "nsh add nsh-connectivity",
    targets: ALL_TARGETS,
  },
  {
    slug: "deep-links",
    name: "nsh-deep-links",
    shortName: "Deep Links",
    repo: "SuperNSH/deep-links",
    localDir: "deep-links",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Universal links, App Links, and custom URL scheme routing.",
    surface: "Rust + TSX",
    install: "nsh add nsh-deep-links",
    targets: NATIVE_TARGETS,
  },
  {
    slug: "device-info",
    name: "nsh-device-info",
    shortName: "Device Info",
    repo: "SuperNSH/device-info",
    localDir: "device-info",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Hardware model, OS version, battery, locale, and app build metadata.",
    surface: "Rust + TSX",
    install: "nsh add nsh-device-info",
    targets: ALL_TARGETS,
  },
  {
    slug: "in-app-review",
    name: "nsh-in-app-review",
    shortName: "In-App Review",
    repo: "SuperNSH/in-app-review",
    localDir: "in-app-review",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Native App Store and Google Play in-app review prompts.",
    surface: "Rust + TSX",
    install: "nsh add nsh-in-app-review",
    targets: ["macOS", "iOS", "Android"],
  },
  {
    slug: "logging",
    name: "nsh-logging",
    shortName: "Logging",
    repo: "SuperNSH/logging",
    localDir: "logging",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Structured logging bridged to os_log, Logcat, EventLog, and journald.",
    surface: "Rust + TSX",
    install: "nsh add nsh-logging",
    targets: ALL_TARGETS,
  },
  {
    slug: "share",
    name: "nsh-share",
    shortName: "Share",
    repo: "SuperNSH/share",
    localDir: "share",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Native OS share sheets for text, URLs, images, and files.",
    surface: "Rust + TSX",
    install: "nsh add nsh-share",
    targets: ALL_TARGETS,
  },
  {
    slug: "wake-lock",
    name: "nsh-wake-lock",
    shortName: "Wake Lock",
    repo: "SuperNSH/wake-lock",
    localDir: "wake-lock",
    branch: "main",
    version: "0.3.0",
    category: "platform",
    tone: "green",
    tagline: "Keep the screen or CPU awake during playback, workouts, and uploads.",
    surface: "Rust + TSX",
    install: "nsh add nsh-wake-lock",
    targets: ALL_TARGETS,
  },
  {
    slug: "starter",
    name: "nsh-starter",
    shortName: "Starter",
    repo: "SuperNSH/starter",
    localDir: "starter",
    branch: "main",
    version: "0.4.0",
    category: "tools",
    tone: "orange",
    tagline: "Rust-first app boilerplate targeting macOS, iOS, Android, and web with signed TSX remote screens.",
    surface: "Template",
    install: "nsh create my-app --template starter",
    targets: ALL_TARGETS,
  },
  {
    slug: "icon-generator",
    name: "icon-generator",
    shortName: "Icon Generator",
    repo: "SuperNSH/icon-generator",
    localDir: "icon-generator",
    branch: "main",
    version: "0.2.0",
    category: "tools",
    tone: "orange",
    tagline: "Generate macOS, iOS, Android, Windows, and web app icon sets from one master artwork.",
    surface: "CLI",
    install: "cargo install nsh-icon-generator",
    targets: ALL_TARGETS,
  },
  {
    slug: "native-deps",
    name: "native-deps",
    shortName: "Native Deps",
    repo: "SuperNSH/native-deps",
    localDir: "native-deps",
    branch: "main",
    version: "0.2.0",
    category: "tools",
    tone: "orange",
    tagline: "Automated CocoaPods, SwiftPM, Gradle, and pkg-config wiring for NSH crates.",
    surface: "CLI",
    install: "nsh add native-deps",
    targets: NATIVE_TARGETS,
  },
];

export function libraryBySlug(slug: string): LibraryRegistryEntry | undefined {
  return libraryRegistry.find((lib) => lib.slug === slug);
}

export function librariesByCategory(category: LibraryCategoryId): readonly LibraryRegistryEntry[] {
  return libraryRegistry.filter((lib) => lib.category === category);
}

export function libraryHomeHref(slug: string): string {
  return `/${slug}/latest/`;
}

export function libraryDocHref(slug: string, docSlug = "overview"): string {
  return `/${slug}/latest/docs/${docSlug}/`;
}

export function libraryRepoUrl(lib: LibraryRegistryEntry): string {
  return `https://github.com/${lib.repo}`;
}
