import type { RefObject } from "react";
import type { AnimatedLogoTheme } from "@shared/ui-animated-logo/web";
import type { SideBarActiveValue } from "./utils";

export interface SideBarViewModel {
  readonly navRef: RefObject<HTMLElement | null>;
  readonly collapsed: boolean;
  readonly theme: AnimatedLogoTheme;
  readonly isLogoAnimationDisabled: boolean;
  readonly earnLabel: string;
  readonly isCardDisabled: boolean;
  readonly isPayTabEnabled: boolean;
  readonly isAgentsEnabled: boolean;
  readonly isAccountsDisabled: boolean;
  readonly handleCollapsedChange: (collapsed: boolean) => void;
  /** Current active sidebar value. Empty string when no item matches. */
  readonly active: SideBarActiveValue;
  readonly handleActiveChange: (value: string) => void;
}
