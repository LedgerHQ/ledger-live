# ElementHandle — Design Notes

`ElementHandle` adds custom indexing, parent checks, and wait loops on top of WebdriverIO to work around behaviours that otherwise cause hidden `waitforTimeout` stalls or crashes.

## Out-of-range positive index (`$$().at(n)` / `elements[n]`)

- Calling `.at(n)` on an out-of-range positive index polls `$$` for `waitforTimeout` before resolving to a not-found element.
- Awaiting `$$()` still returns WDIO's `ElementArray` proxy: reading `elements[n]` when `n >= elements.length` starts the same `waitforTimeout` poll.
- **Workaround:** Non-waiting checks verify the index is in bounds before reading an element, and waiting/assertion paths wait for the indexed slot to exist under the caller's single timeout rather than stacking `waitforTimeout`.

## Negative indices (counting from the end)

- WDIO's `.at(-n)` counts from the end of the list, never polls, and returns `undefined` if the list is empty or shorter than `n`.
- **Workaround:** Non-waiting checks map negative indices from the end and return `false` when out of bounds. Actions and assertions wait for the list (including any negative-indexed ancestor) to reach the required length before resolving.

## Missing parent or grandparent (`parent.$(child)` / `parent.$$(child)`)

- `$` and `$$` are not in WDIO's `implicitWait` skip list. Querying a child when any ancestor is missing waits for `waitforTimeout` and throws `Can't call $ on element ... because element wasn't found`.
- **Workaround:** Non-waiting checks verify ancestors first and return `false` immediately if any ancestor is missing. Assertions wait for ancestors under the caller's timeout and pass only the remaining budget to the matcher.

## Stale-id stall in `waitForDisplayed({ reverse: true })`

- Calling `isDisplayed()` on a stored `elementId` whose node was removed mid-wait can stall Appium and trigger WDIO's stale-element refetch.
- **Workaround:** Wait loops re-resolve and poll visibility/existence directly via `driver.waitUntil` under a single timeout instead of polling a stored element id.

## Absent target in text assertions (`toHaveText` / `getText()`)

- `getText()` is not in WDIO's `implicitWait` skip list. Calling `toHaveText` on an absent unindexed element triggers WDIO's `implicitWait` and waits `waitforTimeout` regardless of the matcher's `wait` option.
- **Workaround:** Text assertions pre-wait for the target to exist under the caller's timeout and pass only the remaining budget to the matcher.

## Context switching and strict-selector errors during waits

- Switching into a webview can take some time; doing it inside the wait timer or inside a poll loop eats into the caller's timeout budget and risks retrying a switch failure.
- `driver.waitUntil` retries thrown errors until timeout, which would mask duplicate-selector bugs (`StrictSelectorError`) as slow timeouts.
- **Workaround:** Context switching happens before the wait or assertion timer starts, and wait loops abort immediately on `StrictSelectorError` instead of retrying.
