import type { DERIVATION_MODES } from "./modes.internals";

type TagOf<Spec> = Spec extends { readonly tag: infer Tag } ? Tag : never;

/** The label that tells an account from another of the same currency: segwit, taproot, metamask... As `getTagDerivationMode` of the framework gives it. */
export type DerivationTag =
  | TagOf<(typeof DERIVATION_MODES)[keyof typeof DERIVATION_MODES]>
  | "custom"
  | "legacy";
