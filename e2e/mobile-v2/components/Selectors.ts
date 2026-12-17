export const webTestIdSelector = (id: string) => `[data-testid="${id}"]`;

export const idSelector = (id: string) =>
  driver.isAndroid ? `android=new UiSelector().resourceId("${id}")` : `~${id}`;

export const textSelector = (text: string) =>
  driver.isAndroid
    ? `android=new UiSelector().text("${text}")`
    : `-ios class chain:**/XCUIElementTypeStaticText[\`label == "${text}"\`][1]`;

export const idMatchingSelector = (pattern: RegExp) => {
  const unsupportedFlags = pattern.flags.replace("i", "");
  if (unsupportedFlags) {
    throw new Error(`byIdMatching only supports the "i" flag, got "${pattern.flags}"`);
  }

  const shouldIgnoreCase = pattern.flags.includes("i");

  if (driver.isAndroid) {
    const androidCaseFlag = shouldIgnoreCase ? "(?i)" : "";
    // UiAutomator2 only unescapes \", leaving backslashes untouched
    const androidSource = pattern.source.replaceAll('"', String.raw`\"`);
    return `android=new UiSelector().resourceIdMatches("${androidCaseFlag}${androidSource}")`;
  } else {
    const iosCaseFlag = shouldIgnoreCase ? "[c]" : "";
    // NSPredicate unescapes both \\ and \" inside double quotes
    const iosSource = pattern.source
      .replaceAll("\\", String.raw`\\`)
      .replaceAll('"', String.raw`\"`);
    return `-ios predicate string:name MATCHES${iosCaseFlag} "${iosSource}"`;
  }
};
