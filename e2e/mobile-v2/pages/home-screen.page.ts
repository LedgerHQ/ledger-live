import { by } from "@e2e-mobile/components/ElementHandle";
import { step } from "@wdio/allure-reporter";

export type AddWidgetOptions = {
  appName: string;
  widgetName: string;
  /** Position of the widget size among the app's previews in the iOS gallery, from 0. */
  iosGalleryPage: number;
};

const ANDROID_HOME_KEYCODE = 3;
const SPRINGBOARD_BUNDLE_ID = "com.apple.springboard";
const LONG_PRESS_MS = 1_500;

const iosButtonSelector = (label: string) =>
  `-ios predicate string:type == "XCUIElementTypeButton" AND label == "${label}"`;

const textSelector = (text: string) =>
  driver.isAndroid
    ? `android=new UiSelector().text("${text}")`
    : `-ios predicate string:label == "${text}"`;

export class HomeScreenPage {
  private readonly androidWidgetsMenuItem = by(textSelector("Widgets"));
  private readonly androidWidgetSearchField = by(
    `android=new UiSelector().resourceIdMatches(".*:id/widgets_search_bar_edit_text")`,
  );
  private readonly iosEditButton = by(iosButtonSelector("Edit"));
  private readonly iosAddWidgetButton = by(
    `-ios predicate string:type == "XCUIElementTypeButton" AND label ENDSWITH "Add Widget"`,
  );
  private readonly iosWidgetSearchField = by(
    `-ios predicate string:type == "XCUIElementTypeSearchField"`,
  );
  private readonly iosDoneButton = by(iosButtonSelector("Done"));

  private readonly androidAppSection = (appName: string) =>
    by(`android=new UiSelector().resourceIdMatches(".*:id/app_title").text("${appName}")`);
  private readonly androidWidgetCell = (widgetName: string) =>
    by(`android=new UiSelector().descriptionStartsWith("${widgetName} widget")`);
  private readonly androidAddWidgetButton = (widgetName: string) =>
    by(`android=new UiSelector().description("Add ${widgetName} widget")`);
  private readonly iosAppResult = (appName: string) =>
    by(`-ios predicate string:type == "XCUIElementTypeCell" AND label == "${appName}"`);
  private readonly iosWidgetTitle = (widgetName: string) =>
    by(`-ios predicate string:type == "XCUIElementTypeStaticText" AND label == "${widgetName}"`);
  private readonly iosWidgetPreviews = (appName: string) =>
    by(
      `-ios class chain:**/XCUIElementTypeScrollView[$type == "XCUIElementTypeButton" AND label BEGINSWITH "${appName}, "$][-1]`,
    );
  private readonly widgetLabel = (text: string) =>
    by(
      driver.isAndroid
        ? `android=new UiSelector().text("${text}")`
        : `-ios predicate string:type == "XCUIElementTypeStaticText" AND label BEGINSWITH "${text}"`,
    );
  private readonly widgetButton = (label: string) =>
    by(driver.isAndroid ? textSelector(label) : iosButtonSelector(label));

  async goToHomeScreen() {
    await step("Go to the home screen", async () => {
      if (driver.isAndroid) {
        await driver.execute("mobile: pressKey", { keycode: ANDROID_HOME_KEYCODE });
      } else {
        await driver.execute("mobile: activateApp", { bundleId: SPRINGBOARD_BUNDLE_ID });
      }
    });
  }

  async addWidget({ appName, widgetName, iosGalleryPage }: AddWidgetOptions) {
    await step(`Add the ${widgetName} widget of ${appName}`, async () => {
      await this.longPressEmptyArea();
      if (driver.isAndroid) {
        await this.androidWidgetsMenuItem.tap();
        await this.androidWidgetSearchField.replaceText(appName);
        await this.androidAppSection(appName).tap();
        await this.androidWidgetCell(widgetName).tap();
        await this.androidAddWidgetButton(widgetName).tap();
      } else {
        await this.iosEditButton.tap();
        await this.iosAddWidgetButton.tapAtCenter();
        await this.iosWidgetSearchField.replaceText(appName);
        await this.iosAppResult(appName).tapAtCenter();
        for (let page = 0; page < iosGalleryPage; page++) {
          await this.iosWidgetPreviews(appName).swipe("left");
        }
        await this.iosWidgetTitle(widgetName).expectVisible();
        await this.iosAddWidgetButton.tapAtCenter();
        await this.iosDoneButton.tap();
      }
    });
  }

  async expectWidgetButton(label: string) {
    await step(`Expect a widget to show the "${label}" button`, async () => {
      await this.widgetButton(label).expectVisible();
    });
  }

  async tapWidgetButton(label: string) {
    await step(`Tap the "${label}" button of the widget`, async () => {
      await this.widgetButton(label).tapAtCenter();
    });
  }

  async expectWidgetLabel(text: string) {
    await step(`Expect a widget to show "${text}"`, async () => {
      await this.widgetLabel(text).expectVisible();
    });
  }

  async tapWidgetLabel(text: string) {
    await step(`Tap "${text}" on the widget`, async () => {
      await this.widgetLabel(text).tap();
    });
  }

  private async longPressEmptyArea() {
    const { width, height } = await driver.getWindowSize();
    const x = Math.round(width / 2);
    const y = Math.round(height * 0.6);
    if (driver.isAndroid) {
      await driver.execute("mobile: longClickGesture", { x, y, duration: LONG_PRESS_MS });
    } else {
      await driver.execute("mobile: touchAndHold", { x, y, duration: LONG_PRESS_MS / 1_000 });
    }
  }
}
