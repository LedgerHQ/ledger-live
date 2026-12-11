import { TIMEOUT } from "@ledgerhq/live-e2e-shared/timeouts";
import { switchToWebview, Webview } from "./SwitchToWebview";
import { switchToNativeApp } from "@e2e-mobile/utils/DriverUtils";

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

  /**
   * Get the WebdriverIO element corresponding to this handle.
   * Refactoring this could have an impact on performance.
   * Consult the docs and minimise driver calls and tree lookups.
   */
  private get wdioElement(): ReturnType<WebdriverIO.Browser["$"]> {
    if (this.index !== undefined && this.index !== 0) {
      return this.wdioElements.at(this.index);
    }
    const parentScope = this.parent?.wdioElement;
    if (this.index === 0) {
      // return the first match without collecting all matches
      const options = { strict: false };
      return parentScope ? parentScope.$(this.selector, options) : $(this.selector, options);
    }
    // return the unique element
    return parentScope ? parentScope.$(this.selector) : $(this.selector);
  }

  private get wdioElements(): ReturnType<WebdriverIO.Browser["$$"]> {
    return this.parent ? this.parent.wdioElement.$$(this.selector) : $$(this.selector);
  }

  private async ensureContext() {
    const { switchedWebview } = driver.capabilities["custom:state"];
    if (this.webview && this.webview.title === switchedWebview?.title) return; // Already in the target webview; do nothing
    if (switchedWebview) await switchToNativeApp(); // Leave the current webview first
    if (this.webview) await switchToWebview(this.webview); // Switch to the target webview if specified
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
    return new ElementHandle(this.selector, {
      parent: this.parent,
      webview: this.webview,
      index,
    });
  }

  get first() {
    return this.atIndex(0);
  }

  async waitVisible(timeout = TIMEOUT.xxlarge) {
    await this.ensureContext();
    await this.wdioElement.waitForDisplayed({ timeout });
  }

  async waitNotVisible(timeout = TIMEOUT.xxlarge) {
    await this.ensureContext();
    await this.wdioElement.waitForDisplayed({ timeout, reverse: true });
  }

  async waitExist(timeout = TIMEOUT.xxlarge) {
    await this.ensureContext();
    await this.wdioElement.waitForExist({ timeout });
  }

  async waitNotExist(timeout = TIMEOUT.xxlarge) {
    await this.ensureContext();
    await this.wdioElement.waitForExist({ timeout, reverse: true });
  }

  async tap() {
    await this.ensureContext();
    await this.wdioElement.tap();
  }

  async getText() {
    await this.ensureContext();
    return await this.wdioElement.getText();
  }

  async getAllTexts() {
    await this.ensureContext();
    return await this.wdioElements.map(element => element.getText());
  }

  async count() {
    await this.ensureContext();
    return (await this.wdioElements).length;
  }

  async replaceText(text: string, options: ReplaceTextOptions = {}) {
    await this.ensureContext();
    await this.waitVisible();
    await this.wdioElement.clearValue();
    if (options.incremental) {
      for (const char of text) {
        await this.wdioElement.addValue(char);
        // oxlint-disable-next-line wdio/no-pause - allow time for input to register
        await driver.pause(100);
      }
    } else {
      await this.wdioElement.addValue(text);
    }
  }

  async isVisible() {
    await this.ensureContext();
    return await this.wdioElement.isDisplayed();
  }

  async expectVisible(timeout = TIMEOUT.xxlarge) {
    await this.ensureContext();
    await expect(this.wdioElement).toBeDisplayed({ wait: timeout });
  }

  async expectText(text: string, options: ExpectTextOptions = {}) {
    const { containing, ignoreCase } = options;
    if (options.normaliseWhitespace) {
      text = text.replaceAll(/\s+/g, " ").replaceAll("\u200B", "").trim();
    }
    await this.ensureContext();
    await this.waitVisible();
    await expect(this.wdioElement).toHaveText(text, { containing, ignoreCase });
  }

  async expectTextMatching(pattern: RegExp, timeout = TIMEOUT.xxlarge) {
    await this.ensureContext();
    await expect(this.wdioElement).toHaveText(pattern, { wait: timeout });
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
