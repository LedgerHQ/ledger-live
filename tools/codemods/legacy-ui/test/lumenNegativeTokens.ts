import type { LumenStyleSheetTheme } from "@ledgerhq/lumen-ui-rnative/styles";
import type { SPACING_NAMES } from "../src/tokens.ts";

type NegatedSpacingToken = `-${(typeof SPACING_NAMES)[number]}`;

export const everyNegatedSpacingTokenIsALumenToken: NegatedSpacingToken extends keyof LumenStyleSheetTheme["spacings"]
  ? true
  : never = true;
