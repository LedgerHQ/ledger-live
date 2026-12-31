import Color from "color";

import { fontFamilies } from "./theme";

export const rgba = (c: string, a: number): string => Color(c).alpha(a).rgb().toString();

export const ff = (v: string) => {
  const [font, type = "Regular"] = v.split("|");
  // @ts-expect-error FIXME
  const { style, weight } = fontFamilies[font][type];
  // @ts-expect-error FIXME
  const fallback: string = fontFamilies[font].fallback ?? "Arial";

  return {
    fontFamily: `${font}, ${fallback}`,
    fontWeight: weight,
    fontStyle: style,
  };
};
