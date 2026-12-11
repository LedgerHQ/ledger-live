import type { CryptoCurrency } from "@domain/entity-currency-crypto";
import type { AccountPath, AddressPath, DerivationPath } from "@domain/entity-derivation-path";
import type { LegacyDerivationMode } from "./legacyMode";
import {
  DERIVATION_MODES,
  LEGACY_MODES,
  MANDATORY_EMPTY_ACCOUNT_SKIP_BY_CURRENCY,
  WITH_TAPROOT,
  WITHOUT_BIP44,
  type DerivationModeSpec,
} from "./modes.internals";
import {
  accountPathOf,
  addressPathOf,
  matchScheme,
  standardScheme,
  type DerivationScheme,
} from "./scheme.internals";
import type { DerivationTag } from "./tag";

export type DerivationModesOptions = {
  /** Also the modes marked `isInvalid`, paths Ledger never offered. */
  readonly includeInvalid?: boolean;
};

export type ModeSpec = {
  readonly startsAt: number;
  readonly isIterable: boolean;
  /** Consecutive empty accounts tolerated before the scan of the mode stops. */
  readonly gapLimit: number;
  readonly supportsIndex: (index: number) => boolean;
};

const isInvalid = (spec: DerivationModeSpec) => spec.isInvalid === true;

/** The modes a currency is scanned with, in scan order. By convention the last is the standard one. */
export function derivationModesOf(
  currency: CryptoCurrency,
  { includeInvalid = false }: DerivationModesOptions = {},
): LegacyDerivationMode[] {
  const modes: LegacyDerivationMode[] = [...(LEGACY_MODES.get(currency.id) ?? [])];
  if (currency.forkedFrom) {
    modes.push("unsplit");
    if (currency.supportsSegwit) modes.push("segwit_unsplit");
  }
  if (currency.supportsNativeSegwit) modes.push("native_segwit");
  if (WITH_TAPROOT.has(currency.id)) modes.push("taproot");
  if (currency.supportsSegwit) modes.push("segwit");
  if (!WITHOUT_BIP44.has(currency.id)) modes.push("");
  if (includeInvalid) return modes;
  return modes.filter(mode => !isInvalid(DERIVATION_MODES[mode]));
}

export function modeSpecOf(currency: CryptoCurrency, mode: LegacyDerivationMode): ModeSpec {
  const spec: DerivationModeSpec = DERIVATION_MODES[mode];
  return {
    startsAt: spec.startsAt ?? 0,
    isIterable: !spec.isNonIterable,
    gapLimit: Math.max(
      spec.mandatoryEmptyAccountSkip ?? 0,
      MANDATORY_EMPTY_ACCOUNT_SKIP_BY_CURRENCY.get(currency.id) ?? 0,
    ),
    supportsIndex: index => !(spec.skipFirst && index === 0),
  };
}

/** The scheme of a mode, as `getDerivationScheme`. */
function derivationSchemeOf(
  currency: CryptoCurrency,
  mode: LegacyDerivationMode,
): DerivationScheme {
  const spec: DerivationModeSpec = DERIVATION_MODES[mode];
  return (
    spec.overridesDerivation ??
    standardScheme(spec.purpose ?? 44, spec.isUnsplit ? currency.forkedFrom : undefined)
  );
}

/** The account path and the path of its first address, at an account index of a mode. */
export function pathsOf(
  currency: CryptoCurrency,
  mode: LegacyDerivationMode,
  index: number,
): { readonly accountPath: AccountPath; readonly addressPath: AddressPath } {
  const scheme = derivationSchemeOf(currency, mode);
  return {
    accountPath: accountPathOf(scheme, currency.coinType, index),
    addressPath: addressPathOf(scheme, currency.coinType, index),
  };
}

/** As `getTagDerivationMode`: the tag of the mode, else "custom" for an invalid path, else "legacy" next to segwit modes. */
function tagOf(currency: CryptoCurrency, mode: LegacyDerivationMode): DerivationTag | null {
  const spec = DERIVATION_MODES[mode];
  if ("tag" in spec) return spec.tag;
  if (isInvalid(spec)) return "custom";
  return currency.supportsSegwit ? "legacy" : null;
}

export type PathDerivation = {
  readonly tag: DerivationTag | null;
  /** Null when the scheme has no `<account>` segment. */
  readonly index: number | null;
};

/** The derivation tag and account index matching a descriptor path, or null when no mode of the currency does. */
export function derivationFromPath(
  currency: CryptoCurrency,
  path: DerivationPath,
): PathDerivation | null {
  for (const mode of derivationModesOf(currency)) {
    const match = matchScheme(derivationSchemeOf(currency, mode), currency.coinType, path);
    if (!match) continue;
    const spec = modeSpecOf(currency, mode);
    const effectiveIndex = match.index ?? 0;
    if (effectiveIndex < spec.startsAt || !spec.supportsIndex(effectiveIndex)) continue;
    return { tag: tagOf(currency, mode), index: match.index };
  }
  return null;
}
