import type { CodeLanguage } from "@hmziqrs/brand-core/data";
import {
  installCommand,
  libraryBySlug,
  libraryHomeHref,
  libraryRegistry,
  libraryTargets,
} from "#src/lib/library-registry";

export interface HyperCodeTab {
  value: string;
  label: string;
  file: string;
  lang: CodeLanguage;
  install: string;
  code: string;
}

export type BatteryIconName =
  | "database"
  | "clipboard"
  | "globe"
  | "key"
  | "fingerprint"
  | "lock"
  | "grid"
  | "camera"
  | "bluetooth"
  | "scan"
  | "cpu"
  | "layers"
  | "credit-card"
  | "shield"
  | "flame"
  | "cloud";

export interface BatteryItem {
  name: string;
  role: string;
  href: string;
  icon: BatteryIconName;
}

function codeTab(slug: string, label: string, preferred: "rust" | "tsx"): HyperCodeTab[] {
  const lang = preferred === "rust" ? "rust" : "typescript";
  const examples = libraryBySlug(slug)?.examples ?? [];
  const sample = examples.find((entry) => entry.lang === lang) ?? examples[0];
  if (!sample) return [];
  return [
    {
      value: slug,
      label,
      file: sample.file,
      lang: sample.lang,
      install: installCommand(slug, preferred),
      code: sample.code,
    },
  ];
}

export function hyperCodeTabs(): readonly HyperCodeTab[] {
  return [
    ...codeTab("query", "Query", "tsx"),
    ...codeTab("widgets", "Widgets", "rust"),
    ...codeTab("auth", "Auth", "rust"),
    ...codeTab("biometrics", "Biometrics", "rust"),
    ...codeTab("webgpu", "WebGPU", "tsx"),
  ];
}

function packageName(slug: string): string {
  return libraryBySlug(slug)?.name ?? slug;
}

function battery(slug: string, role: string, icon: BatteryIconName): BatteryItem {
  return {
    get name() {
      return packageName(slug);
    },
    role,
    href: libraryHomeHref(slug),
    icon,
  };
}

export const hyperBatteries: readonly BatteryItem[] = [
  battery("query", "Async cache and retries", "database"),
  battery("form", "Typed form state", "clipboard"),
  battery("http", "HTTP client and SSE", "globe"),
  battery("auth", "OAuth 2.0 and OIDC", "key"),
  battery("biometrics", "Face ID, Hello, polkit", "fingerprint"),
  battery("secure-storage", "OS secret key-value", "lock"),
  battery("widgets", "Home-screen Widget IR", "grid"),
  battery("camera", "Camera API, test backends only", "camera"),
  battery("bluetooth", "BLE central and peripheral", "bluetooth"),
  battery("ocr", "On-device text recognition", "scan"),
  battery("webgpu", "WebGPU on wgpu", "cpu"),
  battery("skia", "2D canvas on skia-safe", "layers"),
  battery("purchases", "StoreKit 2 and Play Billing", "credit-card"),
  battery("permissions", "OS capability prompts", "shield"),
  battery("firebase", "Firebase SDK", "flame"),
  battery("amplify", "AWS Amplify Gen 2", "cloud"),
];

const featuredSlugs = new Set(hyperBatteries.map((item) => item.href));

export const hyperMorePackages: readonly { name: string; href: string }[] = libraryRegistry
  .filter((lib) => lib.category !== "tools" && !featuredSlugs.has(libraryHomeHref(lib.slug)))
  .map((lib) => ({ name: lib.name, href: libraryHomeHref(lib.slug) }));

const targetNames = new Intl.ListFormat("en").format(
  libraryTargets().map((target) => (target === "Web" ? "web" : target)),
);

export const hyperCopy = {
  headline: "Native libraries for Native Shell apps.",
  lede: `${libraryRegistry.length} MIT-licensed libraries for Native Shell in one docs hub, covering ${targetNames}.`,
  codeTitle: "Your first module.",
  batteriesTitle: "Batteries included.",
  batteriesMoreLabel: `Browse all ${libraryRegistry.length} libraries`,
  targetsTitle: `${libraryTargets().length} target platforms.`,
};
