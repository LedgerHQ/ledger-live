# ElementHandle — Design Notes

`ElementHandle` adds custom indexing, parent checks, and wait loops on top of WebdriverIO to work around behaviours that otherwise stall, crash, hide the real error, or overrun the caller's timeout.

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

## Waits (`waitVisible` / `waitNotVisible` / `waitExist` / `waitNotExist` / `expectNotVisible`)

- `waitNotVisible`: `waitForDisplayed({ reverse: true })` calls `isDisplayed()` on a stored `elementId`. If the node is removed mid-wait, this can stall Appium and trigger WDIO's stale-element refetch.
- `waitForDisplayed` and `waitForExist` resolve through WDIO's own retry, which stacks `waitforTimeout` on top of the caller's timeout for indexed elements and missing ancestors (see the index and parent sections above).
- `expect(el).not.toBeDisplayed()` resolves the element first: a missing parent throws and an out-of-range index passes `undefined` to the matcher, so a disappearance check fails on an element that is gone.
- **Workaround:** Every `wait*` method re-resolves and polls `isVisible()` or `isExisting()` through `driver.waitUntil` under the caller's single timeout, instead of polling a stored element id. `expectNotVisible` is `waitNotVisible`, so a missing element counts as not visible.

## Absent target in text assertions (`toHaveText` / `getText()`)

- `getText()` is not in WDIO's `implicitWait` skip list. Calling `toHaveText` on an absent unindexed element triggers WDIO's `implicitWait` and waits `waitforTimeout` regardless of the matcher's `wait` option.
- **Workaround:** Text assertions pre-wait for the target to exist under the caller's timeout and pass only the remaining budget to the matcher.

## Context switching during waits

- Switching into a webview can take some time; doing it inside the wait timer or inside a poll loop eats into the caller's timeout budget and risks retrying a switch failure.
- **Workaround:** Context switching happens before the wait or assertion timer starts.

## Duplicate-selector errors during waits

- `driver.waitUntil` retries thrown errors until timeout, which would mask duplicate-selector bugs (`StrictSelectorError`) as slow timeouts.
- **Workaround:** Wait loops abort immediately on `StrictSelectorError` instead of retrying.

## Strict mode and index 0 (`first` / `atIndex(0)`)

- WDIO's `$` is strict: a selector that matches several elements throws `StrictSelectorError`. That is the right default for an unindexed handle, but `first` and `atIndex(0)` ask for the first match on purpose.
- **Workaround:** Index 0 resolves through `$` with `{ strict: false }`, so it takes the first match instead of throwing. Other indices go through `$$().at(n)`, and unindexed handles stay strict.

## Element tap position on iOS (`tap()`)

- An element `tap()` always sends `mobile: tap` with `{ x: 0, y: 0, elementId }`. WebDriverAgent reads `x`/`y` from the element's top-left corner, so the tap lands on its corner pixel and can miss small targets. The `x`/`y` tap options are for screen taps only: an element tap ignores them.
- **Workaround:** On iOS, outside webviews, `tap()` reads the element's size and sends `mobile: tap` with the centre as offsets. Webview taps keep WDIO's default.

## Missing element in `tap()` triggers an auto-scroll

- WDIO's native `tap()` does not wait when the element has no id yet. It catches the "no such element" error and calls `scrollIntoView()` on the first `//android.widget.ScrollView`. During a screen transition the target is often not mounted yet, so this fallback runs.
- On Android with gesture navigation, that scroll swipes from `0.95` of the ScrollView height to `0.05`, and `tap()` offers no option to change the percentage. On a full-screen ScrollView both ends fall inside the system gesture insets, so the swipe opens Recents, backgrounds the app, and the tap fails with "couldn't find the default scrollable element".
- **Workaround:** `tap()` waits for the element to exist, up to the default `waitforTimeout`, before calling the native `tap()`, so the auto-scroll never runs.

## Scrolling a list (`scrollTo` / `tap({ scrollIn })`)

- `scrollIntoView({ scrollableElement })` swipes 95% of the container. On a full-screen list the swipe starts at the screen edge, which Android gesture navigation reads as Home.
- It reuses the container's element id from the first lookup, which goes stale when a React Native list re-renders.
- On iOS, `isDisplayed()` returns `false` for list rows and containers that are on screen.
- **Workaround:** `scrollTo` waits for the container, swipes the middle half of it, looks it up again before each swipe, and stops when the element's rect is inside the container's. `tap({ scrollIn: container })` scrolls the same way, then drags 200 px further if the element is within 200 px of the container's bottom, so a floating tab bar or footer cannot take the tap.
- **Decision:** The container is required. Without one, `swipe()` falls back to WDIO's default scrollable element, which many screens lack, and there is no rect to check against. If a spec needs a container-less scroll, default to the window rect (`driver.getWindowRect()`), not WDIO's default.
- **Decision:** A tap names its container in `scrollIn` instead of `tap()` looking for one. A virtualized list has not rendered an off-screen row yet, so there is nothing to start the search from.

## Sliding drawers (`waitFullyVisible`)

- Appium can report a drawer as displayed while it is still sliding. WDIO's `waitForStable` only supports browsers.
- **Workaround** — `waitFullyVisible` waits for the visible container to have the same nonempty bounds inside the window on two consecutive polls.
