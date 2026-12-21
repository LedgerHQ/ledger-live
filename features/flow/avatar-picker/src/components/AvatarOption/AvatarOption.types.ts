export type AvatarOptionProps = Readonly<{
  url: string;
  label: string;
  isSelected: boolean;
  size: "sm" | "md";
  onSelect: () => void;
  testID: string;
}>;
