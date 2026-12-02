const PLAIN_DECIMAL = /^(\d+)(?:\.(\d+))?$/;

function groupThousands(whole: string): string {
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

export function formatDecimal(value: string): string | undefined {
  const match = PLAIN_DECIMAL.exec(value);
  if (!match) return undefined;
  const [, whole = "0", fraction = ""] = match;
  const trimmedFraction = fraction.replace(/0+$/, "");
  const groupedWhole = groupThousands(whole.replace(/^0+(?=\d)/, ""));
  return trimmedFraction ? `${groupedWhole}.${trimmedFraction}` : groupedWhole;
}

export function formatBaseUnits(amount: string, decimals: number): string | undefined {
  if (!/^\d+$/.test(amount)) return undefined;
  const digits = amount.padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals);
  return formatDecimal(fraction ? `${whole}.${fraction}` : whole);
}
