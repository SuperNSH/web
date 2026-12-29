import type { Tone } from "@hmziqrs/brand-core/tones";
import type { LibraryCategoryId } from "#src/lib/library-identity";
import { loadLibraries, type Library } from "#src/lib/load-libraries";

export type { LibraryCategoryId } from "#src/lib/library-identity";
export {
  loadLibraries,
  type Library,
  type LibraryCodeSample,
  type LibraryFeature,
} from "#src/lib/load-libraries";

export type LibraryRegistryEntry = Library;

export interface LibraryCategory {
  id: LibraryCategoryId;
  label: string;
  tone: Tone;
  summary: string;
}

export interface RightRailLink {
  label: string;
  title: string;
  body: string;
  cta: string;
  library: string;
}

export const libraryRegistry: readonly Library[] = await loadLibraries();

const TARGET_ORDER = ["macOS", "iOS", "Android", "Windows", "Linux", "Web"] as const;

export function libraryTargets(): string[] {
  return TARGET_ORDER.filter((target) => libraryRegistry.some((lib) => lib.targets.includes(target)));
}

export function installCommand(slug: string, preferred: "rust" | "tsx" = "tsx"): string {
  const install = libraryBySlug(slug)?.install;
  return install?.[preferred] ?? install?.tsx ?? install?.rust ?? install?.cli ?? "";
}

export const libraryCategories: readonly LibraryCategory[] = [
  {
    id: "core",
    label: "Core & State",
    tone: "teal",
    summary: "Async data caching, typed forms, HTTP and SSE, exit animations, and icons.",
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
    tone: "yellow",
    summary: "A starter app, app icon generation, and native dependency packaging.",
  },
];

export const rightRailLinks: readonly RightRailLink[] = [
  {
    label: "Starter",
    title: "nsh-starter",
    get body() {
      return libraryBySlug("starter")?.tagline ?? "";
    },
    cta: "Open starter docs",
    library: "starter",
  },
];

export function libraryBySlug(slug: string): LibraryRegistryEntry | undefined {
  return libraryRegistry.find((lib) => lib.slug === slug);
}

export function librariesByCategory(category: LibraryCategoryId): readonly LibraryRegistryEntry[] {
  return libraryRegistry.filter((lib) => lib.category === category);
}

export function codeLibraries(): readonly LibraryRegistryEntry[] {
  return libraryRegistry.filter((lib) => lib.category !== "tools");
}

export function catalogCount(noun = "libraries"): string {
  return `${codeLibraries().length} ${noun} and ${librariesByCategory("tools").length} tools`;
}

export const LATEST_VERSION = "latest";

export const publishedVersions: readonly string[] = [LATEST_VERSION];

export function libraryHomeHref(slug: string, version = LATEST_VERSION): string {
  return `/${slug}/${version}/`;
}

export function libraryDocHref(slug: string, docSlug: string | undefined, version = LATEST_VERSION): string {
  const home = libraryHomeHref(slug, version);
  return docSlug === undefined ? home : `${home}docs/${docSlug}/`;
}

export function libraryRepoUrl(lib: LibraryRegistryEntry): string {
  return `https://github.com/${lib.repo}`;
}
