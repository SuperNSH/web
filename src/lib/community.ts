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
    summary: `Source and issues for all ${libraryRegistry.length} libraries.`,
    href: "https://github.com/SuperNSH",
    external: true,
    primary: true,
  },
  {
    label: "Starter Template",
    value: "nsh-starter",
    summary: "A starter app to clone and rename.",
    href: "/starter/latest/",
  },
];
