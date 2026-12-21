// The app prints every amount as "FIL " followed by all 18 decimals, trailing zeros kept.
const FIL_DECIMALS = 18;

// A paginated field repeats its title with the page: "Value [1/2]" on Nano, "Value (1/2)" on touch.
const PAGE_SUFFIX = String.raw`(?:\s*(?:\[(\d+)/(\d+)\]|\((\d+)/(\d+)\)))?`;

// NBGL touch screens (Stax, Flex, NanoGen5) draw a footer button and page counter on every review page.
const TOUCH_CHROME = /^(?:Reject|\d+ of \d+)$/;

type ReadFieldOptions = {
  events: string[];
  title: string;
  // The field the app shows next: any other text after this field is unexpected.
  nextTitle: string;
  isValuePart: (text: string) => boolean;
};

type Page = { index: number; total: number; parts: string[] };

/**
 * Joins, without whitespace, the pages of a field. Every page the title announces must be shown,
 * in order, with valid text, so a match on the first page cannot hide a missing or wrong one.
 */
export function readFilecoinField({
  events,
  title,
  nextTitle,
  isValuePart,
}: ReadFieldOptions): string {
  const titlePattern = new RegExp(`^${title}${PAGE_SUFFIX}$`);
  const nextTitlePattern = new RegExp(`^${nextTitle}${PAGE_SUFFIX}$`);
  const texts = events.map(event => event.trim()).filter(Boolean);
  const start = texts.findIndex(text => titlePattern.test(text));
  if (start === -1) {
    throw new Error(`Field "${title}" not found on the device screens: ${texts.join(" | ")}`);
  }

  const pages: Page[] = [];
  let endsOnNextField = false;
  for (const text of texts.slice(start)) {
    const titleMatch = titlePattern.exec(text);
    if (titleMatch) {
      const index = Number(titleMatch[1] ?? titleMatch[3] ?? 1);
      const total = Number(titleMatch[2] ?? titleMatch[4] ?? 1);
      pages.push({ index, total, parts: [] });
    } else if (isValuePart(text)) {
      pages[pages.length - 1].parts.push(text.replace(/\s/g, ""));
    } else if (nextTitlePattern.test(text)) {
      endsOnNextField = true;
      break;
    } else if (TOUCH_CHROME.test(text)) {
      continue;
    } else {
      throw new Error(`Field "${title}" shows unexpected text "${text}"`);
    }
  }
  if (!endsOnNextField) {
    throw new Error(`Field "${title}" is not followed by the "${nextTitle}" field`);
  }

  const total = pages[0].total;
  pages.forEach((page, position) => {
    if (page.index !== position + 1 || page.total !== total) {
      throw new Error(
        `Field "${title}" shows page ${page.index}/${page.total} where ${position + 1}/${total} was expected`,
      );
    }
    if (page.parts.length === 0) {
      throw new Error(`Field "${title}" page ${page.index}/${total} has no valid text`);
    }
  });
  if (pages.length !== total) {
    throw new Error(`Field "${title}" shows ${pages.length} of its ${total} pages`);
  }
  return pages.flatMap(page => page.parts).join("");
}

export function formatFilecoinDeviceAmount(amount: string): string {
  if (!/^\d+(?:\.\d+)?$/.test(amount)) {
    throw new Error(`Amount ${amount} is not a decimal number`);
  }
  const [integer, fraction = ""] = amount.split(".");
  if (fraction.length > FIL_DECIMALS) {
    throw new Error(`Amount ${amount} has more than ${FIL_DECIMALS} decimals`);
  }
  return `FIL${integer}.${fraction.padEnd(FIL_DECIMALS, "0")}`;
}

function expectField(title: string, shown: string, expected: string) {
  if (shown !== expected) {
    throw new Error(
      `Expected the device "${title}" field to be ${expected}, got ${shown || "nothing"}`,
    );
  }
}

export function expectFilecoinAmountOnDevice(amount: string, events: string[]) {
  const shown = readFilecoinField({
    events,
    title: "Value",
    nextTitle: "Gas Limit",
    isValuePart: text => /^(?:FIL)?[\d.]+$/.test(text.replace(/\s/g, "")) || text === "FIL",
  });
  expectField("Value", shown, formatFilecoinDeviceAmount(amount));
}

export function expectFilecoinRecipientOnDevice(address: string, events: string[]) {
  const shown = readFilecoinField({
    events,
    title: "To",
    nextTitle: "From",
    isValuePart: text => /^[\da-z]+$/.test(text),
  });
  expectField("To", shown, address);
}
