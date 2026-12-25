# @shared/ui-animated-logo

> [!CAUTION]
> **Status: UNSTABLE** — New package, moved from `apps/ledger-live-desktop`.

Animated Ledger logo for web: a Lottie that collapses and expands the wordmark, in light and dark. Played through `@shared/lottie/web`.

Used by Ledger Wallet Desktop (sidebar, lock screen) and the DevTools Browser workspace.

```tsx
import { AnimatedLogo } from "@shared/ui-animated-logo/web";

<AnimatedLogo collapsed={collapsed} theme="dark" />;
```

Props: `collapsed`, `theme` (`"light" | "dark"`, resolve a system theme before passing it), optional `width`, `height` and `disabled` (never plays, used for E2E).
