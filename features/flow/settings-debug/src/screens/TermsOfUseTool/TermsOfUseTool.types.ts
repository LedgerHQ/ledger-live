import type { ReactNode } from "react";

export type TermsOfUseToolProps = Readonly<{
  /** Marks the terms of use as not accepted. */
  onReset: () => void;
  /** The app's terms of use update modal, shown while the terms are not accepted. */
  termsOfUseUpdate: ReactNode;
}>;
