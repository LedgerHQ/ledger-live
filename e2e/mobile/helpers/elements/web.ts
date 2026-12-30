import { by, expect as detoxExpect, log, web } from "detox";
import type { WebElement, WebMatcher } from "detox/detox";
import { retryUntilTimeout } from "@e2e/utils/retry";
import { INTERVAL, TIMEOUT } from "@e2e/utils/timeouts";
import { compareText, type ExpectTextOptions } from "./compareText";
import type { ElementHandle } from "./elementHandle";
import { isHardTimeout, waitHardTimeout, withHardTimeout } from "./hardTimeout";

/** Reads a `runScript` result as text: Android returns some results wrapped as `{ result }`. */
const scriptText = (value: unknown): string =>
  String(value != null && typeof value === "object" && "result" in value ? value.result : value);

/** On Android a tap waits for the app to go idle, and a tap that opens a device flow keeps it busy. */
const TAP_HARD_TIMEOUT = TIMEOUT.xlarge;

const TAP_MAX_ATTEMPTS = 3;

const TEXT_SETTLE_TIMEOUT = TIMEOUT.large;

const isDetachedElementError = (error: unknown): boolean =>
  String(error).includes("Element is no longer attached to the DOM");

/**
 * An element inside a webview (Live App), declared once with its match strategy.
 * Every action waits up to `timeout` (default 60s) for the element, then acts.
 * Build one with {@link webById} or {@link webByXPath}.
 */
export class WebHandle implements ElementHandle {
  private readonly createMatcher: () => WebMatcher;
  private readonly description: string;

  constructor(createMatcher: () => WebMatcher, description: string) {
    this.createMatcher = createMatcher;
    this.description = description;
  }

  /** The Detox web element, with no wait and no hard timeout. */
  private get raw(): WebElement {
    return web.element(this.createMatcher());
  }

  /** Waits until the element exists in the webview and its text can be read (webviews have no visibility check). */
  async waitVisible(timeout = TIMEOUT.xxlarge): Promise<void> {
    await withHardTimeout(
      retryUntilTimeout({
        fn: () => this.raw.runScript(el => el.innerText),
        timeout,
        interval: INTERVAL.long,
        messageOnError: `${this.description} not found after ${timeout}ms`,
      }),
      waitHardTimeout(timeout),
    );
  }

  /** Waits until the element no longer exists in the webview (webviews have no visibility check). */
  async waitNotVisible(timeout = TIMEOUT.xxlarge): Promise<void> {
    await withHardTimeout(
      retryUntilTimeout({
        fn: () => detoxExpect(this.raw).not.toExist(),
        timeout,
        interval: INTERVAL.long,
        messageOnError: `${this.description} still exists after ${timeout}ms`,
      }),
      waitHardTimeout(timeout),
    );
  }

  /** Waits for the element, then until it has neither `disabled` nor `aria-disabled="true"`. */
  async waitEnabled(timeout = TIMEOUT.xxlarge): Promise<void> {
    await this.waitVisible(timeout);
    await withHardTimeout(
      retryUntilTimeout({
        fn: async () => {
          if (!(await this.isEnabled())) throw new Error(`${this.description} is disabled`);
        },
        timeout,
        interval: INTERVAL.long,
        messageOnError: `${this.description} did not become enabled within ${timeout}ms`,
      }),
      waitHardTimeout(timeout),
    );
  }

  /** Waits until the element's text matches `pattern`, e.g. an amount that fills in once quotes load. */
  async waitTextMatching(pattern: RegExp, timeout = TIMEOUT.xxlarge): Promise<void> {
    await withHardTimeout(
      retryUntilTimeout({
        fn: async () => {
          const text = scriptText(
            await this.raw.runScript(el => (el.innerText || el.textContent || "").trim()),
          );
          if (!new RegExp(pattern).test(text)) {
            throw new Error(`${this.description} text "${text}" does not match ${pattern}`);
          }
        },
        timeout,
        interval: INTERVAL.long,
        messageOnError: `${this.description} text did not match ${pattern} within ${timeout}ms`,
      }),
      waitHardTimeout(timeout),
    );
  }

  /** Scrolls the webview until the element is in view. */
  async scrollTo(timeout = TIMEOUT.xxlarge): Promise<void> {
    await withHardTimeout(
      retryUntilTimeout({
        fn: () =>
          this.raw.runScript((el: HTMLElement | null) => {
            if (!el?.isConnected) throw new Error("element not ready");
            el.scrollIntoView({ behavior: "smooth" });
          }),
        timeout,
        interval: INTERVAL.long,
        messageOnError: `Failed to scroll to ${this.description}`,
      }),
      waitHardTimeout(timeout),
    );
  }

  /** Waits for the element, then taps it. */
  async tap(timeout = TIMEOUT.xxlarge): Promise<void> {
    await this.waitVisible(timeout);
    await withHardTimeout(this.raw.tap(), TAP_HARD_TIMEOUT);
  }

  /** Like {@link tap}, for an element the page replaces on a timer. Retries only if it was detached before the click. */
  async tapRefreshingElement(timeout = TIMEOUT.xxlarge): Promise<void> {
    for (let attempt = 1; ; attempt++) {
      try {
        await this.tap(timeout);
        return;
      } catch (error) {
        if (attempt === TAP_MAX_ATTEMPTS || !isDetachedElementError(error)) throw error;
        log.warn(
          `[web-tap] ${this.description} was detached before the click, retrying (attempt ${attempt} of ${TAP_MAX_ATTEMPTS} failed)`,
        );
      }
    }
  }

  /** Waits until the element is enabled, scrolls it into view, then taps it, e.g. a Live App button below the fold. */
  async scrollToAndTap(timeout = TIMEOUT.xxlarge): Promise<void> {
    await this.waitEnabled(timeout);
    await this.scrollTo();
    await this.tap();
  }

  /** Waits for the input, then sets its value and fires an `input` event so the page's React state updates. */
  async replaceText(text: string, timeout = TIMEOUT.xxlarge): Promise<void> {
    await this.waitVisible(timeout);
    await withHardTimeout(
      this.raw.runScript(
        (el: HTMLInputElement, val: string) => {
          const setValue = Object.getOwnPropertyDescriptor(
            HTMLInputElement.prototype,
            "value",
          )?.set;
          if (setValue) setValue.call(el, val);
          else el.value = val;
          el.dispatchEvent(new Event("input", { bubbles: true }));
        },
        [text],
      ),
      TIMEOUT.medium,
    );
  }

  /** Waits for the element, then returns its trimmed text. */
  async getText(timeout = TIMEOUT.xxlarge): Promise<string> {
    await this.waitVisible(timeout);
    const text = await withHardTimeout(
      this.raw.runScript(el => (el.innerText || el.textContent || "").trim()),
      TIMEOUT.medium,
    );
    return scriptText(text);
  }

  /** Waits for the element, then returns the trimmed, non-empty texts of its descendants matching `cssSelector`. */
  async getChildTexts(cssSelector: string, timeout = TIMEOUT.xxlarge): Promise<string[]> {
    await this.waitVisible(timeout);
    const raw = await withHardTimeout(
      this.raw.runScript(
        (el: HTMLElement, selector: string) =>
          JSON.stringify(
            Array.from(el.querySelectorAll<HTMLElement>(selector)).map(node =>
              (node.innerText || node.textContent || "").trim(),
            ),
          ),
        [cssSelector],
      ),
      TIMEOUT.medium,
    );
    const texts: string[] = JSON.parse(scriptText(raw));
    return texts.filter(Boolean);
  }

  /** Waits for the input, then returns its `value`. */
  async getValue(timeout = TIMEOUT.xxlarge): Promise<string> {
    await this.waitVisible(timeout);
    const value = await withHardTimeout(
      this.raw.runScript((el: HTMLInputElement) => el.value),
      TIMEOUT.medium,
    );
    return scriptText(value);
  }

  /** Waits for the element, then returns its `data-testid`, e.g. which one a combined selector matched. */
  async getIdentifier(timeout = TIMEOUT.xxlarge): Promise<string> {
    await this.waitVisible(timeout);
    const id = await withHardTimeout(
      this.raw.runScript((el: HTMLElement) => el.dataset.testid ?? ""),
      TIMEOUT.medium,
    );
    return scriptText(id);
  }

  /** Waits for the element, then until its text compares as the options say: equal by default. */
  async expectText(text: string, options: ExpectTextOptions = {}): Promise<void> {
    await this.waitVisible();
    await this.retryUntilSettled(async () =>
      compareText({ actual: await this.getText(TIMEOUT.small), expected: text, ...options }),
    );
  }

  /** Waits for the element, then until its text matches `pattern`. */
  async expectTextMatching(pattern: RegExp, timeout = TIMEOUT.xxlarge): Promise<void> {
    await this.waitVisible(timeout);
    await this.retryUntilSettled(async () =>
      jestExpect(await this.getText(TIMEOUT.small)).toMatch(pattern),
    );
  }

  /** Waits for the input, then until its `value` compares as the options say: equal by default. */
  async expectValue(text: string, options: ExpectTextOptions = {}): Promise<void> {
    await this.waitVisible();
    await this.retryUntilSettled(async () =>
      compareText({ actual: await this.getValue(TIMEOUT.small), expected: text, ...options }),
    );
  }

  /** Waits for the input, then until its `value` matches `pattern`. */
  async expectValueMatching(pattern: RegExp, timeout = TIMEOUT.xxlarge): Promise<void> {
    await this.waitVisible(timeout);
    await this.retryUntilSettled(async () =>
      jestExpect(await this.getValue(TIMEOUT.small)).toMatch(pattern),
    );
  }

  /** A Live App renders a placeholder first (e.g. "Choose asset" before the default account), so a check is retried. */
  private async retryUntilSettled(check: () => Promise<void>): Promise<void> {
    let hardTimeout: unknown;
    await withHardTimeout(
      retryUntilTimeout({
        fn: () =>
          check().catch(error => {
            if (!isHardTimeout(error)) throw error;
            hardTimeout = error;
          }),
        timeout: TEXT_SETTLE_TIMEOUT,
        interval: INTERVAL.long,
        messageOnError: `${this.description} did not show the expected text within ${TEXT_SETTLE_TIMEOUT}ms`,
      }),
      waitHardTimeout(TEXT_SETTLE_TIMEOUT),
    );
    if (hardTimeout) throw hardTimeout;
  }

  /** Asserts the element exists in the webview now. A Detox expect: it does not wait. */
  async expectExist(): Promise<void> {
    await withHardTimeout(detoxExpect(this.raw).toExist());
  }

  /** Asserts the element is not in the webview now. A Detox expect: it does not wait. */
  async expectNotExist(): Promise<void> {
    await withHardTimeout(detoxExpect(this.raw).not.toExist());
  }

  /** Returns whether the element appears within `timeout`, for one that may not show (an optional button). A hung app still throws. */
  async isVisible(timeout = TIMEOUT.xxsmall): Promise<boolean> {
    try {
      await this.waitVisible(timeout);
      return true;
    } catch (error) {
      if (isHardTimeout(error)) throw error;
      return false;
    }
  }

  private async isEnabled(): Promise<boolean> {
    // Returned as a string: the same check and result type on both platforms.
    const disabled = await this.raw.runScript((el: HTMLButtonElement | HTMLInputElement) =>
      String(el.disabled === true || el.getAttribute("aria-disabled") === "true"),
    );
    return scriptText(disabled) !== "true";
  }
}

/** Matches a webview element whose `data-testid` equals `id`. */
export const webById = (id: string): WebHandle =>
  new WebHandle(() => by.web.cssSelector(`[data-testid="${id}"]`), `data-testid "${id}"`);

/** Matches a webview element by XPath, for elements without a usable `data-testid`. */
export const webByXPath = (xpath: string): WebHandle =>
  new WebHandle(() => by.web.xpath(xpath), `xpath ${xpath}`);

/** Matches a webview element by CSS selector, for one without a `data-testid`. */
export const webByCss = (selector: string): WebHandle =>
  new WebHandle(() => by.web.cssSelector(selector), `css "${selector}"`);

const readUrl = (tag: string) => web.element(by.web.tag(tag)).runScript(() => window.location.href);

/** Waits until the current webview URL contains `fragment` (case-insensitive), then returns it. */
export async function waitForWebviewUrl(
  fragment: string,
  timeout = TIMEOUT.medium,
): Promise<string> {
  return withHardTimeout(
    retryUntilTimeout({
      fn: async () => {
        const url = scriptText(await readUrl("body").catch(() => readUrl("html")));
        if (!url.toLowerCase().includes(fragment.toLowerCase())) {
          throw new Error(`Webview URL ${url} does not contain "${fragment}"`);
        }
        return url;
      },
      timeout,
      interval: INTERVAL.long,
    }),
    waitHardTimeout(timeout),
  );
}

/** Removes `keys` from the webview's `localStorage`, e.g. a Live App's saved selection between tests. */
export async function removeWebviewStorageItems(keys: string[]): Promise<void> {
  await withHardTimeout(
    web.element(by.web.tag("body")).runScript((_el: HTMLElement, ...storageKeys: string[]) => {
      storageKeys.forEach(key => localStorage.removeItem(key));
    }, keys),
    TIMEOUT.medium,
  );
}

type WebviewContent = { height: number; textLength: number; contentElements: number };

/**
 * Waits until the webview is not blank: its `<body>` has a height and either at least 20 characters
 * of text or one content element (iframe, input, button, form, image, link).
 */
export async function waitForWebviewContent(timeout = TIMEOUT.xxlarge): Promise<WebviewContent> {
  return withHardTimeout(
    retryUntilTimeout({
      fn: async () => {
        const raw = await web.element(by.web.tag("body")).runScript(() => {
          const body = document.body;
          if (!body) return JSON.stringify({ height: 0, textLength: 0, contentElements: 0 });
          const height = Math.round(body.getBoundingClientRect().height);
          const textLength = (body.innerText || body.textContent || "").trim().length;
          const contentElements = document.querySelectorAll(
            "iframe, input, button, form, img, a[href], [role='button']",
          ).length;
          return JSON.stringify({ height, textLength, contentElements });
        });
        const json = scriptText(raw);
        let content: WebviewContent;
        try {
          content = JSON.parse(json);
        } catch {
          throw new Error(`Unexpected webview content payload (not JSON): ${json}`);
        }
        const rendered =
          content.height > 0 && (content.textLength >= 20 || content.contentElements >= 1);
        if (!rendered) {
          throw new Error(`Webview appears blank (no content rendered): ${json}`);
        }
        return content;
      },
      timeout,
      interval: INTERVAL.long,
      messageOnError: `Webview content did not render within ${timeout}ms`,
    }),
    waitHardTimeout(timeout),
  );
}
