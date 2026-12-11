const RESTING_OPACITY = { light: 0.06, dark: 0.12 } as const;
const PRESSED_OPACITY = 0.2;

export function setupCardBackground(
  colorScheme: string | null | undefined,
  pressed = false,
): string {
  const isDark = colorScheme === "dark";
  const channel = isDark ? 255 : 0;
  const opacity = pressed ? PRESSED_OPACITY : RESTING_OPACITY[isDark ? "dark" : "light"];
  return `rgba(${channel}, ${channel}, ${channel}, ${opacity})`;
}
