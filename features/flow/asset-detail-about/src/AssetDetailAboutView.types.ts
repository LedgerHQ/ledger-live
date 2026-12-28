import type { AboutLinkId } from "./logic/getAboutLinks";

export type AssetDetailAboutLink = Readonly<{
  id: AboutLinkId;
  label: string;
  url: string;
}>;

export type AssetDetailAboutViewProps = Readonly<{
  title: string;
  description?: string;
  toggleLabel?: string;
  links: readonly AssetDetailAboutLink[];
  onToggleDescription: () => void;
  onOpenLink: (id: AboutLinkId, url: string) => void;
}>;
