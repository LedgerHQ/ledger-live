// The app prints every amount as "FIL " followed by all 18 decimals, trailing zeros kept.
const FIL_DECIMALS = 18;

// A paginated field repeats its title with the page: "Value [1/2]" on Nano, "Value (1/2)" on touch.
const PAGE_SUFFIX = String.raw`(?:\s*(?:\[\d+/\d+\]|\(\d+/\d+\)))?`;

type ReadFieldOptions = { events: string[]; title: string; isValuePart: (text: string) => boolean };

/** Joins, without whitespace, the screens that follow the field title up to the next field. */
export function readFilecoinField({ events, title, isValuePart }: ReadFieldOptions): string {
  const titlePattern = new RegExp(`^${title}${PAGE_SUFFIX}$`);
  const texts = events.map(event => event.trim());
  const start = texts.findIndex(text => titlePattern.test(text));
  if (start === -1) {
    throw new Error(`Field "${title}" not found on the device screens: ${texts.join(" | ")}`);
  }
  const parts: string[] = [];
  for (const text of texts.slice(start + 1)) {
    if (titlePattern.test(text)) continue;
    if (!isValuePart(text)) break;
    parts.push(text.replace(/\s/g, ""));
  }
  return parts.join("");
}

export function formatFilecoinDeviceAmount(amount: string): string {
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
    isValuePart: text => /^(?:FIL)?[\d.]+$/.test(text.replace(/\s/g, "")) || text === "FIL",
  });
  expectField("Value", shown, formatFilecoinDeviceAmount(amount));
}

export function expectFilecoinRecipientOnDevice(address: string, events: string[]) {
  const shown = readFilecoinField({
    events,
    title: "To",
    isValuePart: text => /^[\da-z]+$/.test(text),
  });
  expectField("To", shown, address);
}
