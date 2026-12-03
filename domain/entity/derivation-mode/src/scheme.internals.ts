import { z } from "zod";
import { getCryptoCurrencyById, type CryptoCurrency } from "@domain/entity-currency-crypto";
import type { DerivationPath } from "./derivationPath";
import { AccountPathSchema, AddressPathSchema, type AccountPath, type AddressPath } from "./paths";

type Placeholder = "coin_type" | "account" | "node" | "address";
type SchemeSegment = `${number}` | `${number}'` | `<${Placeholder}>` | `<${Placeholder}>'`;

/** `S` when each `/`-separated segment is an index or a placeholder, hardened or not; `never` otherwise. */
type ValidScheme<S extends string> = S extends `${infer Head}/${infer Tail}`
  ? Head extends SchemeSegment
    ? [ValidScheme<Tail>] extends [never]
      ? never
      : S
    : never
  : S extends SchemeSegment
    ? S
    : never;

const SEGMENT = String.raw`(?:\d+|<(?:coin_type|account|node|address)>)'?`;

/** A path template, e.g. `44'/<coin_type>'/<account>'/<node>/<address>`, as `derivation.ts` spells it. */
const DerivationSchemeSchema = z
  .string()
  .regex(new RegExp(`^${SEGMENT}(?:/${SEGMENT})*$`), "Not a derivation scheme")
  .brand<"DerivationScheme">();

export type DerivationScheme = z.infer<typeof DerivationSchemeSchema>;

/** A scheme checked when written: a typo in a segment fails the typecheck. */
export const derivationScheme = <const S extends string>(scheme: S & ValidScheme<S>) =>
  DerivationSchemeSchema.parse(scheme);

/** The BIP44 scheme of a purpose, on the coin type of `forkedFrom` for an unsplit mode. */
export function standardScheme(
  purpose: number,
  forkedFrom: CryptoCurrency["forkedFrom"],
): DerivationScheme {
  const coinType = forkedFrom ? getCryptoCurrencyById(forkedFrom).coinType : "<coin_type>";
  return DerivationSchemeSchema.parse(`${purpose}'/${coinType}'/<account>'/<node>/<address>`);
}

/** The scheme filled for an account's first address, as `runDerivationScheme`. */
export function addressPathOf(
  scheme: DerivationScheme,
  coinType: number,
  index: number,
): AddressPath {
  return AddressPathSchema.parse(
    `m/${scheme
      .replace("<coin_type>", String(coinType))
      .replace("<account>", String(index))
      .replace("<node>", "0")
      .replace("<address>", "0")}`,
  );
}

/** The account part of the scheme filled, as `runAccountDerivationScheme` without its placeholder segments. */
export function accountPathOf(
  scheme: DerivationScheme,
  coinType: number,
  index: number,
): AccountPath {
  const segments = scheme
    .replace("<coin_type>", String(coinType))
    .replace("<account>", String(index))
    .split("/");
  // The segments after the account level, a node or an address, hardened or not (Polkadot's `<address>'`).
  while (segments.length > 0 && /<(node|address)>/.test(segments.at(-1) ?? "")) {
    segments.pop();
  }
  return AccountPathSchema.parse(`m/${segments.join("/")}`);
}

const stripHardened = (segment: string, marker: string) =>
  segment.endsWith(marker) ? segment.slice(0, -1) : segment;

export function matchScheme(
  scheme: DerivationScheme,
  coinType: number,
  path: DerivationPath,
): { index: number | null } | null {
  const schemeSegments = scheme.split("/");
  const pathSegments = path.slice("m/".length).split("/");

  let accountLength = schemeSegments.length;
  while (accountLength > 0 && /<(node|address)>/.test(schemeSegments[accountLength - 1])) {
    accountLength--;
  }

  if (pathSegments.length !== schemeSegments.length && pathSegments.length !== accountLength) {
    return null;
  }

  let accountIndex: number | null = null;
  for (const [i, pathSegment] of pathSegments.entries()) {
    const schemeSegment = schemeSegments[i];
    const schemeHardened = schemeSegment.endsWith("'");
    const pathHardened = pathSegment.endsWith("h");
    if (schemeHardened !== pathHardened) return null;

    const schemeBase = stripHardened(schemeSegment, "'");
    const pathBase = stripHardened(pathSegment, "h");

    if (schemeBase === "<coin_type>") {
      if (Number.parseInt(pathBase, 10) !== coinType) return null;
    } else if (schemeBase === "<account>") {
      accountIndex = Number.parseInt(pathBase, 10);
    } else if (schemeBase !== "<node>" && schemeBase !== "<address>" && schemeBase !== pathBase) {
      return null;
    }
  }

  return { index: accountIndex };
}
