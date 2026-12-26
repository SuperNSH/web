import type { CodeLanguage } from "@hmziqrs/brand-core/data";
import { libraryIdentities, type LibraryIdentity } from "#src/lib/library-identity";
import { readPackageFacts } from "#src/lib/library-metadata";
import { createRepoFiles } from "#src/lib/repo-files";
import { checkManifest, parseManifest, type SiteDocsManifest } from "#src/lib/site-docs-schema";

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

export interface Library extends LibraryIdentity {
  name: string;
  shortName: string;
  version: string;
  tagline: string;
  surface?: string;
  install: { rust?: string; tsx?: string };
  targets: readonly string[];
  features: readonly LibraryFeature[];
  examples: readonly LibraryCodeSample[];
  manifest: SiteDocsManifest | null;
}

interface SharedState {
  libraries: Library[];
  readRepoFile: ReturnType<typeof createRepoFiles>;
  pending?: Promise<readonly Library[]>;
}

const shared = globalThis as typeof globalThis & { supernshLibraries?: SharedState };

function sharedState(): SharedState {
  shared.supernshLibraries ??= { libraries: [], readRepoFile: createRepoFiles() };
  return shared.supernshLibraries;
}

export function readRepoFile(lib: LibraryIdentity, file: string): Promise<string | null> {
  return sharedState().readRepoFile(lib, file);
}

async function loadExamples(
  lib: LibraryIdentity,
  manifest: SiteDocsManifest | null,
): Promise<LibraryCodeSample[]> {
  return Promise.all(
    (manifest?.examples ?? []).map(async (example) => {
      const code = await readRepoFile(lib, `site-docs/${example.file}`);
      if (code === null) throw new Error(`Missing snippet site-docs/${example.file} in ${lib.repo}`);
      return {
        label: example.label,
        file: example.displayFile,
        lang: example.lang,
        code: code.trimEnd(),
      };
    }),
  );
}

async function loadManifest(lib: LibraryIdentity): Promise<SiteDocsManifest | null> {
  const raw = await readRepoFile(lib, "site-docs/docs.json");
  if (raw === null) return null;
  const label = `${lib.repo}/site-docs/docs.json`;
  const manifest = parseManifest(raw, label);
  const errors = checkManifest(manifest, lib.slug);
  if (errors.length > 0) throw new Error(`Invalid ${label}: ${errors.join("; ")}`);
  return manifest;
}

async function loadLibrary(lib: LibraryIdentity): Promise<Library> {
  const [manifest, facts] = await Promise.all([
    loadManifest(lib),
    readPackageFacts((file) => readRepoFile(lib, file), lib.repo),
  ]);
  if (!facts.version) {
    throw new Error(`No version in Cargo.toml, nsh.json or package.json of ${lib.repo}`);
  }
  const name = manifest?.name ?? facts.name ?? lib.slug;
  return {
    ...lib,
    name,
    shortName: manifest?.shortName ?? name,
    version: facts.version,
    tagline: manifest?.tagline ?? facts.description ?? "",
    surface: manifest?.surface,
    install: manifest?.install ?? {},
    targets: manifest?.targets ?? [],
    features: manifest?.features ?? [],
    examples: await loadExamples(lib, manifest),
    manifest,
  };
}

export function loadLibraries({ fresh = false } = {}): Promise<readonly Library[]> {
  const state = sharedState();
  if (!fresh && state.pending) return state.pending;
  const previous = state.pending;
  const next = Promise.all(libraryIdentities.map(loadLibrary)).then((libraries) => {
    state.libraries.splice(0, state.libraries.length, ...libraries);
    return state.libraries;
  });
  state.pending = next;
  next.catch(() => {
    if (state.pending === next) state.pending = previous;
  });
  return next;
}
