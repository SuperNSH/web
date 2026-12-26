import type { Tone } from "@hmziqrs/brand-core/tones";

export type LibraryCategoryId = "core" | "graphics" | "auth" | "platform" | "tools";

export interface LibraryIdentity {
  slug: string;
  repo: string;
  localDir: string;
  branch: string;
  category: LibraryCategoryId;
  tone: Tone;
  featured?: boolean;
}

function identity(slug: string, category: LibraryCategoryId, tone: Tone, featured = false): LibraryIdentity {
  return { slug, repo: `SuperNSH/${slug}`, localDir: slug, branch: "master", category, tone, featured };
}

export const libraryIdentities: readonly LibraryIdentity[] = [
  identity("query", "core", "teal", true),
  identity("auth", "auth", "blue", true),
  identity("widgets", "platform", "green", true),
  identity("webgpu", "graphics", "purple", true),
  identity("form", "core", "teal", true),
  identity("http", "core", "teal", true),
  identity("presence", "core", "teal"),
  identity("icons", "core", "teal"),
  identity("skia", "graphics", "purple", true),
  identity("biometrics", "auth", "blue", true),
  identity("secure-storage", "auth", "blue", true),
  identity("firebase", "auth", "blue", true),
  identity("amplify", "auth", "blue", true),
  identity("camera", "platform", "green", true),
  identity("bluetooth", "platform", "green", true),
  identity("ocr", "platform", "green", true),
  identity("purchases", "platform", "green", true),
  identity("permissions", "platform", "green", true),
  identity("microphone", "platform", "green"),
  identity("qr-code", "platform", "green"),
  identity("text-to-speech", "platform", "green"),
  identity("media-viewer", "platform", "green"),
  identity("pdf-export", "platform", "green"),
  identity("background", "platform", "green"),
  identity("connectivity", "platform", "green"),
  identity("deep-links", "platform", "green"),
  identity("device-info", "platform", "green"),
  identity("in-app-review", "platform", "green"),
  identity("logging", "platform", "green"),
  identity("share", "platform", "green"),
  identity("wake-lock", "platform", "green"),
  identity("starter", "tools", "yellow"),
  identity("icon-generator", "tools", "yellow"),
  identity("native-deps", "tools", "yellow"),
];
