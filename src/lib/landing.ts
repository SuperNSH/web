import { catalogCount, installCommand } from "#src/lib/library-registry";

export const landing = {
  head: {
    title: "supernsh · Libraries for Native Shell apps",
    description: `${catalogCount("MIT-licensed libraries")} for Native Shell apps, with docs for Rust and TSX in one place.`,
  },
  hero: {
    primary: "Explore libraries",
    github: "GitHub",
    githubHref: "https://github.com/SuperNSH",
    get command() {
      return installCommand("query");
    },
  },
  closing: {
    title: "Start from nsh-starter and add the libraries your app needs.",
    secondary: "Open nsh-starter",
  },
};
