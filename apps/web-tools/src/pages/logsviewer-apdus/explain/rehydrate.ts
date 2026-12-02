import { placeholderPattern } from "./redaction/placeholders";

export const rehydrate = (text: string, values: ReadonlyMap<string, string>): string =>
  text.replace(placeholderPattern(), placeholder => values.get(placeholder) ?? placeholder);
