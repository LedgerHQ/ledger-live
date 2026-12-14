import { StrictSelectorError } from "webdriverio";
import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { Webview } from "@e2e-mobile/context/SwitchToWebview";
import { ensureContext } from "@e2e-mobile/context/EnsureContext";
import { idMatchingSelector, idSelector, webTestIdSelector } from "./Selectors";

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
  /** The element's text contains `text` instead of being equal to it. */
  containing?: boolean;
  /** Letter case is ignored, e.g. a checksummed EVM address against a lowercase fixture. */
  ignoreCase?: boolean;
};

export type ReplaceTextOptions = {
  incremental?: boolean;
};

export type IndexedElementHandle = Omit<
  ElementHandle,
  "atIndex" | "first" | "count" | "getAllTexts"
>;

const getTimeOut = () => driver.options.waitforTimeout ?? TIMEOUT.medium;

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
          if (err instanceof StrictSelectorError) {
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
    // Poll isVisible() directly: waitForDisplayed({ reverse: true }) stalls on stale removed nodes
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

  async tap() {
    const { element } = await this.getElement();
    await element.tap();
  }

  async scrollTo(container: ElementHandle) {
    await this.ensureContext();
    if (driver.isAndroid) {
      const uiSelector = (handle: ElementHandle) => handle.selector.replace(/^android=/, "");
      const scrollable = `new UiScrollable(${uiSelector(container)})`;
      await $(`android=${scrollable}.scrollIntoView(${uiSelector(this)})`).waitForExist({
        timeout: TIMEOUT.xxlarge,
      });
    } else {
      const predicate = this.selector.startsWith("~")
        ? `name == "${this.selector.slice(1)}"`
        : this.selector.replace(/^-ios predicate string:/, "");
      const scrollView = await container.wdioElement;
      await scrollView.waitForExist({ timeout: TIMEOUT.xxlarge });
      await driver.execute("mobile: scroll", {
        elementId: scrollView.elementId,
        predicateString: predicate,
      });
    }
  }

  async getText() {
    const { element } = await this.getElement();
    return await element.getText();
  }

  async getIdentifier() {
    await this.waitVisible();
    const attribute = driver.isAndroid ? "resource-id" : "name";
    const identifier = await this.wdioElement.getAttribute(attribute);
    if (!identifier) {
      throw new Error(`Element "${this.selector}" has no "${attribute}" attribute`);
    }
    return identifier;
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
  }

  async expectVisible({ timeout = getTimeOut() }: ExpectOptions = {}) {
    const { element, remaining } = await this.getElement({ timeout });
    await expect(element).toBeDisplayed({ wait: remaining });
  }

  async expectText(text: string, options: ExpectTextOptions = {}) {
    const { containing, ignoreCase, timeout = getTimeOut() } = options;
    if (options.normaliseWhitespace) {
      text = text.replaceAll(/\s+/g, " ").replaceAll("\u200B", "").trim();
    }
    const { element, remaining } = await this.getElement({ wait: "exist", timeout });
    await expect(element).toHaveText(text, { containing, ignoreCase, wait: remaining });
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
  const selector = driver.isAndroid
    ? `android=new UiSelector().text("${text}")`
    : `-ios predicate string:label == "${text}"`;
  return new ElementHandle(selector);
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
