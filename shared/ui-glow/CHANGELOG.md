# @shared/ui-glow

## 0.3.0

### Minor Changes

- [#26367](https://github.com/LedgerHQ/ledger-live/pull/26367) [`c786651`](https://github.com/LedgerHQ/ledger-live/commit/c786651ad7947d053ad7f7c081f16f6f17af4598) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the web `Glow` (`@shared/ui-glow/web`): a WebGL canvas that runs the glow shader, with the same props as the native one

- [#26405](https://github.com/LedgerHQ/ledger-live/pull/26405) [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add `DESKTOP_GLOW_PARAMS`, the one Desktop glow look shared by every screen. Make the web glow use about 6 times less GPU: the canvas draws 1 pixel per point (the browser scales it up with no visible change), and 30 frames a second while no fade runs

## 0.3.0-next.0

### Minor Changes

- [#26367](https://github.com/LedgerHQ/ledger-live/pull/26367) [`c786651`](https://github.com/LedgerHQ/ledger-live/commit/c786651ad7947d053ad7f7c081f16f6f17af4598) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the web `Glow` (`@shared/ui-glow/web`): a WebGL canvas that runs the glow shader, with the same props as the native one

- [#26405](https://github.com/LedgerHQ/ledger-live/pull/26405) [`f85201e`](https://github.com/LedgerHQ/ledger-live/commit/f85201e596c1e2042035e1440468aca2979f1f1a) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add `DESKTOP_GLOW_PARAMS`, the one Desktop glow look shared by every screen. Make the web glow use about 6 times less GPU: the canvas draws 1 pixel per point (the browser scales it up with no visible change), and 30 frames a second while no fade runs

## 0.2.0

### Minor Changes

- [#24915](https://github.com/LedgerHQ/ledger-live/pull/24915) [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2) Thanks [@tonykhaov](https://github.com/tonykhaov)! - End an unseeded device restore on the success karaoke, and show the karaoke glow in light mode

- [#24808](https://github.com/LedgerHQ/ledger-live/pull/24808) [`5e4f9c9`](https://github.com/LedgerHQ/ledger-live/commit/5e4f9c9e446cd6a4af98039c65c3468947cf97b7) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the animated GPU glow (`@shared/ui-glow`) to the karaoke: it moves to the bottom when the action shows, or once the final screen is read

- [#25095](https://github.com/LedgerHQ/ledger-live/pull/25095) [`7566bdf`](https://github.com/LedgerHQ/ledger-live/commit/7566bdfec2a8433895e7c254ffefb5900516d836) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the GPU glow at once when it first appears, and show the karaoke bottom glow on every device setup stepper screen

## 0.2.0-next.0

### Minor Changes

- [#24915](https://github.com/LedgerHQ/ledger-live/pull/24915) [`f04c3ec`](https://github.com/LedgerHQ/ledger-live/commit/f04c3ec7af3bfec56b14facc2a103d5d496492e2) Thanks [@tonykhaov](https://github.com/tonykhaov)! - End an unseeded device restore on the success karaoke, and show the karaoke glow in light mode

- [#24808](https://github.com/LedgerHQ/ledger-live/pull/24808) [`5e4f9c9`](https://github.com/LedgerHQ/ledger-live/commit/5e4f9c9e446cd6a4af98039c65c3468947cf97b7) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Add the animated GPU glow (`@shared/ui-glow`) to the karaoke: it moves to the bottom when the action shows, or once the final screen is read

- [#25095](https://github.com/LedgerHQ/ledger-live/pull/25095) [`7566bdf`](https://github.com/LedgerHQ/ledger-live/commit/7566bdfec2a8433895e7c254ffefb5900516d836) Thanks [@tonykhaov](https://github.com/tonykhaov)! - Show the GPU glow at once when it first appears, and show the karaoke bottom glow on every device setup stepper screen
