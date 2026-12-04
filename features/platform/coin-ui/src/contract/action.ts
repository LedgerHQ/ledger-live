import type { ComponentType } from "react";

/** A platform-neutral action; each app maps it to its own button/menu type. */
export type CoinUIAction = {
  id: string;
  label: string;
  /** Platform icon, from the family's `.web`/`.native` files (Lumen icons). */
  icon?: ComponentType<{ size?: number }>;
  placement?: "main" | "secondary";
  disabled?: boolean;
  disabledReason?: string;
  testID?: string;
  /** The analytics event the press sends, if any; the app maps it to its tracker. */
  tracking?: { event: string; properties?: Record<string, string | number | boolean> };
  onPress(): void;
};
