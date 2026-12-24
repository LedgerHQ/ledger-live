import { expectSpeculosEventsContainExactly } from "../speculos";

// The app prints every amount as "FIL " followed by all 18 decimals, trailing zeros kept.
const FIL_DECIMALS = 18;

export function formatFilecoinDeviceAmount(amount: string): string {
  if (!/^\d+(?:\.\d+)?$/.test(amount)) {
    throw new Error(`Amount ${amount} is not a decimal number`);
  }
  const [integer, fraction = ""] = amount.split(".");
  if (fraction.length > FIL_DECIMALS) {
    throw new Error(`Amount ${amount} has more than ${FIL_DECIMALS} decimals`);
  }
  return `FIL ${integer}.${fraction.padEnd(FIL_DECIMALS, "0")}`;
}

export function expectFilecoinAmountOnDevice(amount: string, events: string[]) {
  expectSpeculosEventsContainExactly({
    substring: `Value ${formatFilecoinDeviceAmount(amount)}`,
    events,
  });
}

export function expectFilecoinRecipientOnDevice(address: string, events: string[]) {
  // Closed by the next field title, so a longer address cannot match.
  expectSpeculosEventsContainExactly({ substring: `To ${address}From `, events });
}
