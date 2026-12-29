import {
  codeLibraries,
  installCommand,
  libraryBySlug,
  libraryCategories,
  librariesByCategory,
  libraryHomeHref,
  libraryTargets,
} from "#src/lib/library-registry";

export type ShowcaseId = "widgets" | "query" | "biometrics" | "skia" | "webgpu" | "text-to-speech";

const showcaseRoles: readonly (readonly [ShowcaseId, string])[] = [
  ["widgets", "Home-screen widgets, drawn natively"],
  ["query", "Cached data that refetches in place"],
  ["biometrics", "Face ID, Windows Hello, polkit"],
  ["skia", "2D drawing driven by signals"],
  ["webgpu", "Shaders and 3D through the WebGPU API"],
  ["text-to-speech", "Each platform's own speech engine"],
];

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
    const support = codeLibraries().map((lib) => lib.targets.includes(target));
    return { target, support, count: support.filter(Boolean).length };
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

export const landingSections = {
  librariesTitle: "Batteries included.",
  librariesMore: "Browse all libraries",
  get platformsTitle() {
    return `${libraryTargets().length} target platforms.`;
  },
  get libraryTotal() {
    return codeLibraries().length;
  },
};
