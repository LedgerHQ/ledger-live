# Context handling

Webdriverio runs in either native or webview context, in order to find the desired element it must switch to the appropriate context first. Read more about context handling in the [WebdriverIO Hybrid App docs](https://webdriver.io/docs/api/mobile#hybrid-apps).

## Declare the webview on the page object

Every page object that declares a web component MUST declare the webview that renders it:

```ts
// pages/swap-live-app.page.ts
private readonly swapWebview = webview({ title: "swap" });
private readonly fromSelector = webById("from-account-coin-selector", this.swapWebview);
private readonly mainContainer = webBy("main", this.swapWebview);
```

- Create the webview once per page object with `webview({ title, hostId? })`, and pass that same object to every `webBy` and `webById`. Both functions require the argument, so the type checker enforces it.
- `title` is matched as a case-insensitive regex (`RegExp(title, "i")`) against the context title.
- `hostId` defaults to `wallet-api-webview`. `switchToWebview` waits for this native element to be visible before it switches. Set `hostId` when another native element hosts the webview.

## Pitfalls

- Do not call `driver.switchContext` or `driver.switchAppiumContext` directly, and do not use raw `$` or `$$` on a webview. Both skip the recorded state, so later actions can run in the wrong context. ALWAYS use the helpers or handles instead.
