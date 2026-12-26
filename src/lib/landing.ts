import { installCommand, libraryRegistry, libraryTargets } from "#src/lib/library-registry";

export interface StatItem {
  tone?: "oxide";
  digits: "dot";
  accent?: boolean;
  value: string;
  label: string;
  detail: string;
  rings?: string;
}

const targets = libraryTargets();

const stats: StatItem[] = [
  {
    tone: "oxide",
    digits: "dot",
    value: String(libraryRegistry.length),
    label: "Packages",
    detail: "MIT-licensed modules for state, graphics, auth, hardware, and OS services.",
    rings: "supernsh-packages",
  },
  {
    digits: "dot",
    value: String(targets.length),
    label: "Targets",
    detail: `${new Intl.ListFormat("en").format(targets.map((t) => (t === "Web" ? "web" : t)))}.`,
  },
  {
    digits: "dot",
    accent: true,
    value: "2",
    label: "Languages",
    detail: "Rust crates and TSX bindings.",
  },
];

export const landing = {
  head: {
    title: "supernsh · Libraries for Native Shell apps",
    description: `${libraryRegistry.length} MIT-licensed libraries for Native Shell apps, with docs for Rust and TSX in one place.`,
  },
  hero: {
    primary: "Explore libraries",
    github: "GitHub",
    githubHref: "https://github.com/SuperNSH",
    get command() {
      return installCommand("query");
    },
  },
  stats,
  closing: {
    title: "Start from nsh-starter and add only the modules your app uses.",
    secondary: "Open nsh-starter",
  },
};
