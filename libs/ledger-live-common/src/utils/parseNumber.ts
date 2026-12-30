export const parseNumber = (value: unknown): number | undefined => {
  const parsed = typeof value === "string" ? Number.parseInt(value, 10) : value;
  return typeof parsed === "number" && Number.isInteger(parsed) ? parsed : undefined;
};
