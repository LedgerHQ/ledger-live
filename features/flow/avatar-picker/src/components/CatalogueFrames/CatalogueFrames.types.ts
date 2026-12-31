import type { ReactNode } from "react";

export type CatalogueFrameProps = Readonly<{
  children: ReactNode;
  /** Accessible name of the group; leave it out for a decorative placeholder. */
  label?: string;
  testID?: string;
}>;
