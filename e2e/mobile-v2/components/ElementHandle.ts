import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { switchToWebview, Webview } from "./SwitchToWebview";
import { switchToNativeApp } from "@e2e-mobile/utils/DriverUtils";

import logger from "@wdio/logger";

const elementHandleLogger = logger("ElementHandle");

const DEFAULT_TIMEOUT = TIMEOUT.xxlarge;

export type ElementHandleOptions = {
  parent?: ElementHandle;
  webview?: Webview;
  index?: number;
};

export type ExpectTextOptions = {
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

const webTestIdSelector = (id: string) => `[data-testid="${id}"]`;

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

  private queryOne(parentScope?: WebdriverIO.Element) {
    const options = this.index === 0 ? { strict: false } : undefined;
    return parentScope ? parentScope.$(this.selector, options) : $(this.selector, options);
  }

  private queryAll(parentScope?: WebdriverIO.Element) {
    return parentScope ? parentScope.$$(this.selector) : $$(this.selector);
  }

  private async ensureContext() {
    const { switchedWebview } = driver.capabilities["custom:state"];
    if (this.webview && this.webview.title === switchedWebview?.title) return; // Already in the target webview; do nothing
    if (switchedWebview) await switchToNativeApp(); // Leave the current webview first
    if (this.webview) await switchToWebview(this.webview); // Switch to the target webview if specified
  }

  private async getWdioElement(): Promise<WebdriverIO.Element> {
    await this.ensureContext();
    const parentScope = this.parent ? await this.parent.getWdioElement() : undefined;
    if (this.index) {
      return await this.queryAll(parentScope).at(this.index);
    }
    return await this.queryOne(parentScope);
  }

  private async getWdioElements(): Promise<WebdriverIO.ElementArray> {
    await this.ensureContext();
    const parentScope = this.parent ? await this.parent.getWdioElement() : undefined;
    return await this.queryAll(parentScope);
  }

  private async resolveIfPresent(): Promise<WebdriverIO.Element | undefined> {
    await this.ensureContext();
    const parentScope = this.parent ? await this.parent.resolveIfPresent() : undefined;
    if (this.parent && !parentScope) return undefined;
    if (this.index) {
      const elements = await this.queryAll(parentScope);
      return elements[this.index];
    }
    const element = await this.queryOne(parentScope);
    return element.elementId ? element : undefined;
  }

  nestedBy(selector: string) {
    return new ElementHandle(selector, { parent: this });
  }

  nestedById(id: string) {
    const selector = byId(id).selector;
    return new ElementHandle(selector, { parent: this });
  }

  nestedWebById(id: string) {
    const selector = webTestIdSelector(id);
    return new ElementHandle(selector, { parent: this });
  }

  atIndex(index: number) {
    if (!Number.isInteger(index) || index < 0) {
      throw new RangeError(`atIndex requires a non-negative integer index, got ${index}`);
    }
    return new ElementHandle(this.selector, {
      parent: this.parent,
      webview: this.webview,
      index,
    });
  }

  get first() {
    return this.atIndex(0);
  }

  async isVisible() {
    const element = await this.resolveIfPresent();
    if (!element) return false;
    try {
      return await element.isDisplayed();
    } catch (error) {
      elementHandleLogger.error(`Error checking visibility of '${this.selector}': ${error}`);
      return false;
    }
  }

  async waitVisible(timeout = DEFAULT_TIMEOUT) {
    await driver.waitUntil(() => this.isVisible(), {
      timeout,
      timeoutMsg: `${this.selector} not visible after ${timeout}ms`,
    });
  }

  async waitNotVisible(timeout = DEFAULT_TIMEOUT) {
    await driver.waitUntil(async () => !(await this.isVisible()), {
      timeout,
      timeoutMsg: `${this.selector} still visible after ${timeout}ms`,
    });
  }

  async waitExist(timeout = DEFAULT_TIMEOUT) {
    await driver.waitUntil(async () => Boolean(await this.resolveIfPresent()), {
      timeout,
      timeoutMsg: `${this.selector} does not exist after ${timeout}ms`,
    });
  }

  async waitNotExist(timeout = DEFAULT_TIMEOUT) {
    await driver.waitUntil(async () => !(await this.resolveIfPresent()), {
      timeout,
      timeoutMsg: `${this.selector} still exists after ${timeout}ms`,
    });
  }

  async tap() {
    const element = await this.getWdioElement();
    await element.tap();
  }

  async getText() {
    const element = await this.getWdioElement();
    return await element.getText();
  }

  async getAllTexts() {
    const elements = await this.getWdioElements();
    return await elements.map(element => element.getText());
  }

  async count() {
    const elements = await this.getWdioElements();
    return elements.length;
  }

  async replaceText(text: string, options: ReplaceTextOptions = {}) {
    const element = await this.getWdioElement();
    await element.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });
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

  async expectVisible(timeout = DEFAULT_TIMEOUT) {
    const element = await this.getWdioElement();
    await expect(element).toBeDisplayed({ wait: timeout });
  }

  async expectText(text: string, options: ExpectTextOptions = {}) {
    const { containing, ignoreCase } = options;
    if (options.normaliseWhitespace) {
      text = text.replaceAll(/\s+/g, " ").replaceAll("\u200B", "").trim();
    }
    const element = await this.getWdioElement();
    await element.waitForDisplayed({ timeout: DEFAULT_TIMEOUT });
    await expect(element).toHaveText(text, { containing, ignoreCase });
  }

  async expectTextMatching(pattern: RegExp, timeout = DEFAULT_TIMEOUT) {
    const element = await this.getWdioElement();
    await expect(element).toHaveText(pattern, { wait: timeout });
  }
}

export const by = (selector: string) => {
  return new ElementHandle(selector);
};

export const byId = (id: string) => {
  const selector = driver.isAndroid ? `android=new UiSelector().resourceId("${id}")` : `~${id}`;
  return new ElementHandle(selector);
};

export const byIdMatching = (pattern: RegExp) => {
  const unsupportedFlags = pattern.flags.replace("i", "");
  if (unsupportedFlags) {
    throw new Error(`byIdMatching only supports the "i" flag, got "${pattern.flags}"`);
  }

  const shouldIgnoreCase = pattern.flags.includes("i");

  if (driver.isAndroid) {
    const androidCaseFlag = shouldIgnoreCase ? "(?i)" : "";
    // UiAutomator2 only unescapes \", leaving backslashes untouched
    const androidSource = pattern.source.replaceAll('"', '\\"');
    return new ElementHandle(
      `android=new UiSelector().resourceIdMatches("${androidCaseFlag}${androidSource}")`,
    );
  } else {
    const iosCaseFlag = shouldIgnoreCase ? "[c]" : "";
    // NSPredicate unescapes both \\ and \" inside double quotes
    const iosSource = pattern.source.replaceAll("\\", "\\\\").replaceAll('"', '\\"');
    return new ElementHandle(`-ios predicate string:name MATCHES${iosCaseFlag} "${iosSource}"`);
  }
};

export const webBy = (selector: string, webview: Webview) => {
  return new ElementHandle(selector, { webview });
};

export const webById = (id: string, webview: Webview) => {
  const selector = webTestIdSelector(id);
  return new ElementHandle(selector, { webview });
};
