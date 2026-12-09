const PLAIN_DECIMAL = /^(0|[1-9][0-9]*)(?:\.([0-9]+))?$/;

type ParsedDecimal = { whole: string; fraction: string };

export function decimalToUnits(amount: string, decimals: number): bigint {
  const parsed = parseDecimal(amount);
  if (parsed.fraction.length > decimals) {
    throw new RangeError(`"${amount}" has more than ${decimals} decimal places.`);
  }
  return BigInt(`${parsed.whole}${parsed.fraction.padEnd(decimals, "0")}`);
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
  if (pointIndex <= 0) return `0.${"0".repeat(-pointIndex)}${digits}`.replace(/0+$/, "") || "0";
  if (pointIndex >= digits.length) return digits.padEnd(pointIndex, "0");
  return `${digits.slice(0, pointIndex)}.${digits.slice(pointIndex)}`;
}

function parseDecimal(amount: string): ParsedDecimal {
  const match = PLAIN_DECIMAL.exec(amount);
  if (!match) throw new TypeError(`"${amount}" is not a plain decimal amount.`);
  return { whole: match[1] ?? "0", fraction: match[2] ?? "" };
}
