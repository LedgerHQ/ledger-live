export type MyAvatarProps = Readonly<{
  url: string;
  label: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl" | "2xl";
  appearance?: "thin" | "thick";
  onActivate?: () => void;
  /** @platform web Hides a decorative avatar from assistive technologies. */
  ariaHidden?: boolean;
  testID?: string;
}>;
