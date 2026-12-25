import type { ReactNode } from "react";

export type AddAccountToolCurrency = Readonly<{
  id: string;
  name: string;
}>;

/** What the app provides to the Add Account tool, desktop only. */
export type AddAccountToolPort = Readonly<{
  /** The currencies the tool offers, in display order. */
  currencies: readonly AddAccountToolCurrency[];
}>;

export type AddAccountToolFlowProps = Readonly<{
  currencyId: string;

  onComplete: (addedCount: number) => void;
  /** The flow was left without adding: the tool closes it. */
  onCancel: () => void;
}>;

export type AddAccountToolProps = Readonly<{
  port: AddAccountToolPort;
  /** The app mounts the Add Account flow of a currency with its own device and account integrations. */
  renderFlow: (flow: AddAccountToolFlowProps) => ReactNode;
  testID?: string;
}>;
