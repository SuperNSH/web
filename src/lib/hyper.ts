import type { CodeLanguage } from "@hmziqrs/brand-core/data";
import {
  catalogCount,
  installCommand,
  libraryBySlug,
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

const targetNames = new Intl.ListFormat("en").format(
  libraryTargets().map((target) => (target === "Web" ? "web" : target)),
);

export const hyperCopy = {
  headline: "Native libraries for Native Shell apps.",
  lede: `${catalogCount("MIT-licensed libraries")} for Native Shell in one docs hub, covering ${targetNames}.`,
  codeTitle: "Your first module.",
};
