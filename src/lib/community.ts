import { libraryRegistry } from "#src/lib/library-registry";

export interface CommunityChannel {
  label: string;
  value: string;
  summary: string;
  href: string;
  external?: boolean;
  primary?: boolean;
}

export const communityChannels: readonly CommunityChannel[] = [
  {
    label: "GitHub Organization",
    value: "github.com/SuperNSH",
    summary: `Read the source of all ${libraryRegistry.length} libraries and file issues.`,
    href: "https://github.com/SuperNSH",
    external: true,
    primary: true,
  },
  {
    label: "Starter Template",
    value: "nsh-starter",
    summary: "Clone the Native Shell starter app, rename it and build on it.",
    href: "/starter/latest/",
  },
];
