// The app prints every amount as "FIL " followed by all 18 decimals, trailing zeros kept.
const FIL_DECIMALS = 18;

export function formatFilecoinDeviceAmount(amount: string): string {
  const [integer, fraction = ""] = amount.split(".");
  if (fraction.length > FIL_DECIMALS) {
    throw new Error(`Amount ${amount} has more than ${FIL_DECIMALS} decimals`);
  }
  return `FIL${integer}.${fraction.padEnd(FIL_DECIMALS, "0")}`;
}

/**
 * Checks the whole amount the device shows, so no digit can be skipped. A long amount can be
 * split over several pages, so the screens holding amount text are joined without whitespace.
 */
export function expectFilecoinAmountOnDevice(amount: string, events: string[]) {
  const amountScreens = events
    .map(event => event.replace(/\s/g, ""))
    .filter(event => /^(FIL)?[\d.]+$/.test(event) || event === "FIL")
    .join("");
  const expected = formatFilecoinDeviceAmount(amount);
  if (!amountScreens.includes(expected)) {
    throw new Error(
      `Expected the device to show ${expected}. Amount screens: ${amountScreens || "none"}`,
    );
  }
}
