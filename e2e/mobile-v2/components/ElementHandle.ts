import { isDeepStrictEqual } from "node:util";
import type { StrictSelectorError } from "webdriverio";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { Webview } from "@e2e-mobile/context/SwitchToWebview";
import { ensureContext } from "@e2e-mobile/context/EnsureContext";
import { androidSwipe, androidTap } from "@e2e-mobile/utils/AndroidInput";
import { idMatchingSelector, idSelector, textSelector, webTestIdSelector } from "./Selectors";

export type ElementHandleOptions = {
  parent?: ElementHandle;
  webview?: Webview;
  index?: number;
};

export type ExpectOptions = {
  /** Timeout for the expectation in milliseconds */
  timeout?: number;
};

export type ExpectTextOptions = ExpectOptions & {
  /** Any run of whitespace, non-breaking spaces included, counts as one space; zero-width spaces and edges are dropped. */
  normaliseWhitespace?: boolean;
  /** All whitespace is dropped from both texts, e.g. an address the screen wraps over two lines. */
  ignoreWhitespace?: boolean;
  /** The element's text contains `text` instead of being equal to it. */
  containing?: boolean;
  /** Letter case is ignored, e.g. a checksummed EVM address against a lowercase fixture. */
  ignoreCase?: boolean;
};

export type ReplaceTextOptions = {
  incremental?: boolean;
  /** Presses the keyboard's return key after typing, which submits the field. */
  submit?: boolean;
};

export type ScrollToOptions = {
  maxSwipes?: number;
  /** Share of the container each swipe covers. WDIO's 95% default starts at the screen edge on full-screen lists, which gesture navigation reads as Home. */
  swipePercent?: number;
};

export type TapOptions = {
  /** Scrolls this list until the element is inside it and clear of a floating tab bar or footer. */
  scrollIn?: ElementHandle;
};

export type IndexedElementHandle = Omit<
  ElementHandle,
  "atIndex" | "first" | "count" | "expectCount" | "getAllTexts"
>;

const getTimeOut = () => driver.options.waitforTimeout ?? TIMEOUT.medium;

const isStrictSelectorError = (err: unknown): err is StrictSelectorError =>
  err instanceof Error && err.name === "StrictSelectorError";

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

/**
 * Always use this handle to guarantee correct handling of context, indexing, parent checks, and waits.
 * See ./README.md for why indexing, parent checks, and waits bypass WDIO defaults.
 */
export class ElementHandle {
  private readonly selector: string;
  private readonly parent?: ElementHandle;
  private readonly webview?: Webview;
  private readonly index?: number;

  constructor(selector: string, { parent, webview, index }: ElementHandleOptions = {}) {
    this.selector = selector;
    this.parent = parent;
    this.webview = webview ?? parent?.webview;
    this.index = index;
  }

  private get searchRoot(): WebdriverIO.Browser | ReturnType<WebdriverIO.Browser["$"]> {
    return this.parent?.wdioElement ?? browser;
  }

  private get wdioElement(): ReturnType<WebdriverIO.Browser["$"]> {
    if (this.isIndexed) {
      return this.wdioElements.at(this.index!);
    }
    const options = this.index === 0 ? { strict: false } : {};
    return this.searchRoot.$(this.selector, options);
  }

  private get wdioElements(): ReturnType<WebdriverIO.Browser["$$"]> {
    return this.searchRoot.$$(this.selector);
  }

  private get isIndexed(): boolean {
    return this.index !== undefined && this.index !== 0;
  }

  private resolvePosition(length: number): number | undefined {
    const index = this.index ?? 0;
    const position = index < 0 ? length + index : index;
    return position >= 0 && position < length ? position : undefined;
  }

  private async getElement({
    wait = "auto",
    timeout = getTimeOut(),
  }: { wait?: "auto" | "exist" | "none"; timeout?: number } = {}) {
    await ensureContext(this.webview);
    const start = Date.now();
    const remaining = () => Math.max(0, timeout - (Date.now() - start));
    // Pre-wait avoids WDIO's waitforTimeout .at()/implicitWait stacking and undefined on negative .at()
    if (wait === "exist" || (wait === "auto" && this.isIndexed)) {
      await this.waitExist(remaining());
    } else if (wait === "auto" && this.parent) {
      await this.parent.waitExist(remaining());
    }
    const element = await this.wdioElement;
    return { element, remaining: remaining() };
  }

  private async getElements() {
    await ensureContext(this.webview);
    return this.wdioElements;
  }

  private async pollUntil(condition: () => Promise<boolean>, timeout: number, timeoutMsg: string) {
    await ensureContext(this.webview);
    let strictError: StrictSelectorError | undefined;
    await driver.waitUntil(
      async () => {
        try {
          return await condition();
        } catch (err) {
          if (isStrictSelectorError(err)) {
            strictError = err;
            return true;
          }
          throw err;
        }
      },
      { timeout, timeoutMsg },
    );
    if (strictError) throw strictError;
  }

  nestedBy(selector: string) {
    return new ElementHandle(selector, { parent: this });
  }

  nestedById(id: string) {
    return new ElementHandle(idSelector(id), { parent: this });
  }

  nestedWebById(id: string) {
    const selector = webTestIdSelector(id);
    return new ElementHandle(selector, { parent: this });
  }

  atIndex(index: number): IndexedElementHandle {
    return new ElementHandle(this.selector, {
      parent: this.parent,
      webview: this.webview,
      index,
    });
  }

  get first(): IndexedElementHandle {
    return this.atIndex(0);
  }

  async isExisting(): Promise<boolean> {
    // Check ancestors first to avoid waitforTimeout when querying a child of a missing parent
    if (this.parent && !(await this.parent.isExisting())) return false;
    if (this.isIndexed) {
      const elements = await this.getElements();
      return this.resolvePosition(elements.length) !== undefined;
    }
    const { element } = await this.getElement({ wait: "none" });
    return await element.isExisting();
  }

  async isVisible() {
    // Check ancestors first to avoid waitforTimeout when querying a child of a missing parent
    if (this.parent && !(await this.parent.isExisting())) return false;
    if (this.isIndexed) {
      const elements = await this.getElements();
      const position = this.resolvePosition(elements.length);
      // Read only in-range positions to avoid waitforTimeout polls from out-of-range reads
      return position !== undefined ? await elements[position].isDisplayed() : false;
    }
    const { element } = await this.getElement({ wait: "none" });
    return await element.isDisplayed();
  }

  async waitVisible(timeout = getTimeOut()) {
    await this.pollUntil(
      () => this.isVisible(),
      timeout,
      `'${this.selector}' not visible after ${timeout}ms`,
    );
  }

  async waitNotVisible(timeout = getTimeOut()) {
    await this.pollUntil(
      async () => !(await this.isVisible()),
      timeout,
      `'${this.selector}' still visible after ${timeout}ms`,
    );
  }

  async waitExist(timeout = getTimeOut()) {
    await this.pollUntil(
      () => this.isExisting(),
      timeout,
      `'${this.selector}' does not exist after ${timeout}ms`,
    );
  }

  async waitNotExist(timeout = getTimeOut()) {
    await this.pollUntil(
      async () => !(await this.isExisting()),
      timeout,
      `'${this.selector}' still exists after ${timeout}ms`,
    );
  }

  async tap({ scrollIn }: TapOptions = {}) {
    if (scrollIn) await this.revealForTap(scrollIn);
    const { element } = await this.getElement({ wait: "exist" });
    if (driver.isIOS && !this.webview) {
      // WDIO's iOS tap sends x/y 0, which WDA reads from the element's top-left corner
      const { width, height } = await element.getSize();
      await driver.execute("mobile: tap", {
        elementId: element.elementId,
        x: width / 2,
        y: height / 2,
      });
      return;
    }
    if (driver.isAndroid && !this.webview) {
      await androidTap(element);
      return;
    }
    await element.tap();
  }

  async scrollTo(
    container: ElementHandle,
    { maxSwipes = 10, swipePercent = 0.5 }: ScrollToOptions = {},
  ) {
    await ensureContext(this.webview);
    await container.waitExist();
    for (let swipes = 0; swipes < maxSwipes; swipes++) {
      if (await this.isInside(container)) return;
      // A fresh container query per swipe: React Native lists re-render and stale a cached element id
      if (driver.isAndroid && !this.webview) {
        await this.swipeUpOnAndroid(container, swipePercent);
        continue;
      }
      await driver.swipe({
        direction: "up",
        percent: swipePercent,
        scrollableElement: container.wdioElement,
      });
    }
    if (await this.isInside(container)) return;
    throw new Error(
      (await this.isExisting())
        ? `'${this.selector}' is still outside '${container.selector}' after ${maxSwipes} swipes`
        : `'${this.selector}' not found after ${maxSwipes} swipes in '${container.selector}'`,
    );
  }

  private async swipeUpOnAndroid(container: ElementHandle, swipePercent: number) {
    const list = await container.wdioElement;
    const { x, y } = await list.getLocation();
    const { width, height } = await list.getSize();
    const margin = (height * (1 - swipePercent)) / 2;
    const centerX = x + width / 2;
    // 1500 ms is the driver.swipe default
    await androidSwipe({ x: centerX, y: y + height - margin }, { x: centerX, y: y + margin }, 1500);
  }

  private async revealForTap(container: ElementHandle) {
    await this.scrollTo(container);
    // Room for a floating tab bar or footer over the bottom of the list
    const clearance = 200;
    const [elementRect, containerRect] = await this.getRects(container);
    const containerBottom = containerRect.y + containerRect.height;
    if (containerBottom - (elementRect.y + elementRect.height) >= clearance) return;
    const centerX = Math.round(containerRect.x + containerRect.width / 2);
    const centerY = Math.round(containerRect.y + containerRect.height / 2);
    const from = { x: centerX, y: centerY + clearance / 2 };
    const to = { x: centerX, y: centerY - clearance / 2 };
    // A slow drag scrolls by its length instead of flinging further
    if (driver.isAndroid && !this.webview) {
      await androidSwipe(from, to, 1000);
      return;
    }
    await driver.swipe({ from, to, duration: 1000 });
  }

  // Geometry instead of isDisplayed(): iOS reports list rows and containers as hidden while on screen
  private async isInside(container: ElementHandle) {
    if (!(await this.isExisting())) return false;
    const [elementRect, containerRect] = await this.getRects(container);
    return (
      elementRect.y >= containerRect.y &&
      elementRect.y + elementRect.height <= containerRect.y + containerRect.height
    );
  }

  private async getRects(container: ElementHandle) {
    const element = await this.wdioElement;
    const scrollView = await container.wdioElement;
    return await Promise.all([
      driver.getElementRect(element.elementId),
      driver.getElementRect(scrollView.elementId),
    ]);
  }

  async getIdentifier() {
    const { element } = await this.getElement();
    const attribute = driver.isAndroid ? "resource-id" : "name";
    const identifier = await element.getAttribute(attribute);
    if (!identifier) {
      throw new Error(`'${this.selector}' has no ${attribute} attribute`);
    }
    return identifier;
  }

  async getText() {
    const { element } = await this.getElement();
    return await element.getText();
  }

  async getAllTexts() {
    const elements = await this.getElements();
    return await elements.map(element => element.getText());
  }

  async count() {
    const elements = await this.getElements();
    return elements.length;
  }

  async replaceText(text: string, options: ReplaceTextOptions = {}) {
    const { element } = await this.getElement();
    await element.clearValue();
    if (options.incremental) {
      for (const char of text) {
        await element.addValue(char);
        // oxlint-disable-next-line wdio/no-pause - allow time for input to register
        await driver.pause(100);
      }
    } else {
      await element.addValue(text);
    }
    if (options.submit) {
      if (driver.isAndroid) {
        await driver.execute("mobile: performEditorAction", { action: "done" });
      } else {
        await element.addValue("\n");
      }
    }
  }

  /** Taps the field first, so it keeps the focus and the keyboard stays open. */
  async replaceTextKeepKeyboard(text: string) {
    await this.tap();
    await this.replaceText(text);
  }

  async expectVisible({ timeout = getTimeOut() }: ExpectOptions = {}) {
    const { element, remaining } = await this.getElement({ timeout });
    await expect(element).toBeDisplayed({ wait: remaining });
  }

  /** Through `isVisible()`, so a missing parent or an out-of-range index counts as not visible. */
  async expectNotVisible({ timeout = getTimeOut() }: ExpectOptions = {}) {
    await this.waitNotVisible(timeout);
  }

  /** A switch is on (`true`) or off: Android reads its `checked` attribute, iOS its `value` ("1" or "0"). */
  async expectToggleValue(value: boolean, { timeout = getTimeOut() }: ExpectOptions = {}) {
    const { element, remaining } = await this.getElement({ wait: "exist", timeout });
    const [attribute, expected] = driver.isAndroid
      ? ["checked", String(value)]
      : ["value", value ? "1" : "0"];
    await expect(element).toHaveAttribute(attribute, expected, { wait: remaining });
  }

  /**
   * What VoiceOver and TalkBack read: Android's `content-desc`, iOS's `label`.
   * A string matches anywhere in it, ignoring case.
   */
  async expectAccessibilityLabel(
    expected: string | RegExp,
    { timeout = getTimeOut() }: ExpectOptions = {},
  ) {
    const { element, remaining } = await this.getElement({ timeout });
    const start = Date.now();
    await expect(element).toBeDisplayed({ wait: remaining });
    const attribute = driver.isAndroid ? "content-desc" : "label";
    const left = Math.max(0, remaining - (Date.now() - start));
    const textOptions = typeof expected === "string" ? { containing: true, ignoreCase: true } : {};
    await expect(element).toHaveAttribute(attribute, expected, { wait: left, ...textOptions });
  }

  async expectCount(count: number, { timeout = getTimeOut() }: ExpectOptions = {}) {
    await ensureContext(this.webview);
    await expect(this.wdioElements).toBeElementsArrayOfSize(count, { wait: timeout });
  }

  async expectDisabled({ timeout = getTimeOut() }: ExpectOptions = {}) {
    const { element, remaining } = await this.getElement({ timeout });
    await expect(element).toBeDisabled({ wait: remaining });
  }

  async expectEnabled({ timeout = getTimeOut() }: ExpectOptions = {}) {
    const { element, remaining } = await this.getElement({ timeout });
    await expect(element).toBeEnabled({ wait: remaining });
  }

  async expectExist({ timeout = getTimeOut() }: ExpectOptions = {}) {
    const { element, remaining } = await this.getElement({ timeout });
    await expect(element).toExist({ wait: remaining });
  }

  /** Polls until the element's text is JSON whose top-level `property` deep-equals `value`. */
  async expectJsonProperty(
    property: string,
    value: unknown,
    { timeout = getTimeOut() }: ExpectOptions = {},
  ) {
    await this.pollUntil(
      async () => {
        if (!(await this.isExisting())) return false;
        const parsed = parseJson(await this.wdioElement.getText());
        return (
          typeof parsed === "object" &&
          parsed !== null &&
          property in parsed &&
          isDeepStrictEqual(Reflect.get(parsed, property), value)
        );
      },
      timeout,
      `'${this.selector}' JSON has no "${property}": ${JSON.stringify(value)} after ${timeout}ms`,
    );
  }

  async expectText(text: string, options: ExpectTextOptions = {}) {
    const { containing, ignoreCase, ignoreWhitespace, timeout = getTimeOut() } = options;
    if (options.normaliseWhitespace) {
      text = text.replaceAll(/\s+/g, " ").replaceAll("\u200B", "").trim();
    }
    if (ignoreWhitespace) {
      text = text.replaceAll(/\s+/g, "");
    }
    const replace: [RegExp, string] | undefined = ignoreWhitespace ? [/\s+/g, ""] : undefined;
    const { element, remaining } = await this.getElement({ wait: "exist", timeout });
    await expect(element).toHaveText(text, { containing, ignoreCase, replace, wait: remaining });
  }

  async expectTextMatching(pattern: RegExp, { timeout = getTimeOut() }: ExpectOptions = {}) {
    const { element, remaining } = await this.getElement({ wait: "exist", timeout });
    await expect(element).toHaveText(pattern, { wait: remaining });
  }
}

export const by = (selector: string) => {
  return new ElementHandle(selector);
};

export const byId = (id: string) => {
  return new ElementHandle(idSelector(id));
};

export const byText = (text: string) => {
  return new ElementHandle(textSelector(text));
};

export const byIdMatching = (pattern: RegExp) => {
  return new ElementHandle(idMatchingSelector(pattern));
};

export const webBy = (selector: string, webview: Webview) => {
  return new ElementHandle(selector, { webview });
};

export const webById = (id: string, webview: Webview) => {
  const selector = webTestIdSelector(id);
  return new ElementHandle(selector, { webview });
};
