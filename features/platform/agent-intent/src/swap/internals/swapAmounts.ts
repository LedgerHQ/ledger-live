const PLAIN_DECIMAL = /^(0|[1-9]\d*)(?:\.(\d+))?$/;

type ParsedDecimal = { whole: string; fraction: string };

export function decimalToUnits(amount: string, decimals: number): bigint {
  const { whole, fraction } = parseDecimal(amount);
  const significantFraction = withoutTrailingZeros(fraction);
  if (significantFraction.length > decimals) {
    throw new RangeError(`"${amount}" has more than ${decimals} decimal places.`);
  }
  return BigInt(`${whole}${significantFraction.padEnd(decimals, "0")}`);
}

export function numberToDecimal(value: number): string {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError("Expected a non-negative finite amount.");
  }
  const text = String(value);
  if (!/e/i.test(text)) return text;

  const [mantissa = "", exponentText = "0"] = text.toLowerCase().split("e");
  const exponent = Number(exponentText);
  const [whole = "0", fraction = ""] = mantissa.split(".");
  const digits = `${whole}${fraction}`;
  const pointIndex = whole.length + exponent;
  if (pointIndex <= 0) {
    const leadingZeros = "0".repeat(-pointIndex);
    return withoutTrailingZeros(`0.${leadingZeros}${digits}`) || "0";
  }
  if (pointIndex >= digits.length) return digits.padEnd(pointIndex, "0");
  return `${digits.slice(0, pointIndex)}.${digits.slice(pointIndex)}`;
}

function parseDecimal(amount: string): ParsedDecimal {
  const match = PLAIN_DECIMAL.exec(amount);
  if (!match) throw new TypeError(`"${amount}" is not a plain decimal amount.`);
  return { whole: match[1] ?? "0", fraction: match[2] ?? "" };
}

function withoutTrailingZeros(digits: string): string {
  let end = digits.length;
  while (end > 0 && digits[end - 1] === "0") end -= 1;
  return digits.slice(0, end);
}
