const PLAIN_DECIMAL = /^(\d+)(?:\.(\d+))?$/;

const GROUP_SIZE = 3;

function groupThousands(whole: string): string {
  const firstGroupEnd = whole.length % GROUP_SIZE || GROUP_SIZE;
  const groups = [whole.slice(0, firstGroupEnd)];
  for (let start = firstGroupEnd; start < whole.length; start += GROUP_SIZE) {
    groups.push(whole.slice(start, start + GROUP_SIZE));
  }
  return groups.join(",");
}

function trimTrailingZeros(digits: string): string {
  let end = digits.length;
  while (end > 0 && digits[end - 1] === "0") end -= 1;
  return digits.slice(0, end);
}

export function formatDecimal(value: string): string | undefined {
  const match = PLAIN_DECIMAL.exec(value);
  if (!match) return undefined;
  const [, whole = "0", fraction = ""] = match;
  const trimmedFraction = trimTrailingZeros(fraction);
  const groupedWhole = groupThousands(whole.replace(/^0+(?=\d)/, ""));
  return trimmedFraction ? `${groupedWhole}.${trimmedFraction}` : groupedWhole;
}

export function baseUnitsToDecimal(amount: string, decimals: number): string | undefined {
  if (!/^\d+$/.test(amount)) return undefined;
  const digits = amount.padStart(decimals + 1, "0");
  const whole = digits.slice(0, digits.length - decimals);
  const fraction = digits.slice(digits.length - decimals);
  return fraction ? `${whole}.${fraction}` : whole;
}

export function formatBaseUnits(
  amount: string,
  decimals: number,
  maxFractionDigits = decimals,
): string | undefined {
  const decimal = baseUnitsToDecimal(amount, decimals);
  return decimal === undefined
    ? undefined
    : formatDecimal(truncateFraction(decimal, maxFractionDigits));
}

function truncateFraction(decimal: string, maxFractionDigits: number): string {
  const [whole, fraction = ""] = decimal.split(".");
  const kept = fraction.slice(0, maxFractionDigits);
  return kept ? `${whole}.${kept}` : whole;
}
