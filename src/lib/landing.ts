import type { CodeLanguage } from "@hmziqrs/brand-core/data";
import {
  catalogCount,
  codeLibraries,
  installCommand,
  librariesByCategory,
  libraryBySlug,
  libraryCategories,
  libraryHomeHref,
  libraryTargets,
} from "#src/lib/library-registry";

export type ShowcaseId = "widgets" | "query" | "biometrics" | "skia" | "webgpu" | "text-to-speech";

export interface HeroSample {
  value: string;
  label: string;
  file: string;
  lang: CodeLanguage;
  install: string;
  code: string;
}

const targetNames = new Intl.ListFormat("en").format(
  libraryTargets().map((target) => (target === "Web" ? "web" : target)),
);

export const landing = {
  head: {
    title: "supernsh · Libraries for Native Shell apps",
    description: `${catalogCount("MIT-licensed libraries")} for Native Shell apps, with docs for Rust and TSX in one place.`,
  },
  hero: {
    title: "Native libraries for Native Shell apps",
    lede: `${catalogCount("MIT-licensed libraries")} for ${targetNames}. Write Rust, TSX or both.`,
    primary: "Explore libraries",
    github: "GitHub",
    githubHref: "https://github.com/SuperNSH",
  },
  app: {
    title: "Try an app built with them.",
    lede: "This is the web build of nsh-starter, running in your browser. Open its pages, like a post on the Data page, or type into the sign-up form on the Forms page. No account needed.",
    load: "Load the app",
    weight: "About 6 MB. Nothing downloads until you tap.",
    posterAlt: "Screenshot of the Shaders page of nsh-starter on macOS",
    frameTitle: "nsh-starter, running in your browser",
    open: "Open in a new tab",
    url: "https://supernsh.github.io/starter/",
  },
  code: {
    title: "Your first module.",
    samples: "Code samples by library",
  },
  libraries: {
    title: "Batteries included.",
  },
  hardware: {
    title: "Reach the hardware.",
  },
  accounts: {
    title: "Accounts and payments.",
  },
  essentials: {
    title: "The parts every app needs.",
  },
  explorer: {
    title: `${catalogCount()}.`,
    listLabel: "All libraries and tools",
    docs: "Read the docs",
    browse: "Browse all",
  },
  platforms: {
    title: `${libraryTargets().length} target platforms.`,
    total: codeLibraries().length,
    caption: "Point at an icon to see where that library runs.",
  },
  closing: {
    title: "Start from nsh-starter and add the libraries your app needs.",
    primary: "Browse libraries",
    secondary: "Open nsh-starter",
  },
};

const heroSampleSources: readonly (readonly [string, string, "rust" | "tsx"])[] = [
  ["query", "Query", "tsx"],
  ["auth", "Auth", "rust"],
  ["widgets", "Widgets", "rust"],
  ["biometrics", "Biometrics", "rust"],
];

export function heroSamples(): HeroSample[] {
  return heroSampleSources.flatMap(([slug, label, preferred]) => {
    const lang = preferred === "rust" ? "rust" : "typescript";
    const examples = libraryBySlug(slug)?.examples ?? [];
    const sample = examples.find((entry) => entry.lang === lang) ?? examples[0];
    if (!sample) return [];
    return [{ value: slug, label, install: installCommand(slug, preferred), ...sampleFields(sample) }];
  });
}

function sampleFields({ file, lang, code }: { file: string; lang: CodeLanguage; code: string }) {
  return { file, lang, code };
}

const sectionRoles = {
  hardware: {
    camera: "Photos, preview and recording",
    ocr: "On-device text recognition, with positions",
    bluetooth: "Bluetooth LE, central and peripheral",
    "qr-code": "Generate and decode QR codes",
    microphone: "WAV or PCM, with live levels",
    "media-viewer": "Photos, video and PDFs in the system viewer",
  },
  accounts: {
    auth: "OAuth 2.0 and OIDC, with nine providers",
    "secure-storage": "Secrets in each platform's own store",
    purchases: "StoreKit 2, Play Billing and the Microsoft Store",
    firebase: "Pure clients, plus native SDKs when needed",
    amplify: "AWS Amplify Gen 2, without the AWS SDK",
  },
  essentials: {
    permissions: "Check, ask and open settings",
    share: "The platform share sheet",
    "deep-links": "Links checked, then routed",
    connectivity: "Real reachability checks",
    logging: "Log files with redaction",
    http: "Parallel 401s, one refresh",
    form: "Typed forms, TanStack style",
    "pdf-export": "Text PDFs, saved or printed",
    background: "Tasks while the app runs",
    "device-info": "Model, OS and app version",
    "in-app-review": "The store's review prompt",
    "wake-lock": "Keep the screen awake",
  },
};

export function landingRoles<Id extends keyof typeof sectionRoles>(id: Id): (typeof sectionRoles)[Id] {
  return sectionRoles[id];
}

export function landingExplorer() {
  const groups = libraryCategories.map((category) => ({
    id: category.id,
    label: category.label,
    tone: category.tone,
    items: librariesByCategory(category.id).map((lib) => ({
      slug: lib.slug,
      name: lib.name,
      shortName: lib.shortName,
      tagline: lib.tagline,
      tone: lib.tone,
      targets: lib.targets,
      install: installCommand(lib.slug),
      href: libraryHomeHref(lib.slug),
    })),
  }));
  const columns = [
    groups.filter((group) => group.id !== "platform"),
    groups.filter((group) => group.id === "platform"),
  ];
  const libraries = columns.flat().flatMap((group) => group.items);
  return { columns, libraries };
}

const showcaseRoles: readonly (readonly [ShowcaseId, string])[] = [
  ["widgets", "Home-screen widgets, drawn natively"],
  ["query", "Screens open instantly, with no spinner every time"],
  ["biometrics", "Lock parts of your app with a fingerprint or face"],
  ["skia", "2D drawing driven by signals"],
  ["webgpu", "Shaders and 3D through the WebGPU API"],
  ["text-to-speech", "Each platform's own speech engine"],
];

const appScreens: readonly (readonly [string, string])[] = [
  ["query", "Data: nsh-query"],
  ["form", "Forms: nsh-form"],
  ["auth", "Sign in: nsh-oauth2"],
];

export function landingAppScreens() {
  return appScreens.map(([slug, label]) => ({ slug, label, href: libraryHomeHref(slug) }));
}

export function landingShowcase() {
  return showcaseRoles.map(([id, role]) => ({
    id,
    role,
    name: libraryBySlug(id)?.name ?? id,
    href: libraryHomeHref(id),
  }));
}

export function landingLibraryGroups() {
  return libraryCategories.map((category) => ({
    id: category.id,
    label: category.label,
    items: librariesByCategory(category.id).map((lib) => ({
      slug: lib.slug,
      name: lib.shortName,
      href: libraryHomeHref(lib.slug),
    })),
  }));
}

export function landingPlatforms() {
  return libraryTargets().map((target) => {
    const cells = codeLibraries().map((lib) => ({
      slug: lib.slug,
      name: lib.shortName,
      supported: lib.targets.includes(target),
    }));
    return { target, cells, count: cells.filter((cell) => cell.supported).length };
  });
}

export function landingLanguages() {
  return [
    {
      id: "rust",
      name: "Rust",
      count: codeLibraries().filter((lib) => lib.packages.crates.length > 0).length,
      command: installCommand("query", "rust"),
    },
    {
      id: "tsx",
      name: "TSX",
      count: codeLibraries().filter((lib) => lib.packages.imports.length > 0).length,
      command: installCommand("query", "tsx"),
    },
  ] as const;
}
