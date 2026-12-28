export type AnimatedLogoTheme = "light" | "dark";

export type AnimatedLogoProps = Readonly<{
  collapsed: boolean;
  theme: AnimatedLogoTheme;
  width?: number;
  height?: number;
  disabled?: boolean;
}>;
