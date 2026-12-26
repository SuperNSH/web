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
    summary: "Browse all 36+ repositories, file issues, and follow crate releases.",
    href: "https://github.com/SuperNSH",
    external: true,
    primary: true,
  },
  {
    label: "Discussions & RFCs",
    value: "supernsh Discussions",
    summary: "Propose new NSH modules, share app showcases, and ask architecture questions.",
    href: "https://github.com/orgs/SuperNSH/discussions",
    external: true,
  },
  {
    label: "Starter Template",
    value: "SuperNSH/starter",
    summary: "Clone the Rust + TSX Native Shell starter to test libraries locally.",
    href: "/starter/latest/",
  },
  {
    label: "Sponsorship & Partners",
    value: "Support open-source maintenance",
    summary: "Sponsor supernsh to appear in the docs right-rail partner slot and fund cross-platform CI.",
    href: "https://github.com/sponsors/hmziqrs",
    external: true,
  },
];
