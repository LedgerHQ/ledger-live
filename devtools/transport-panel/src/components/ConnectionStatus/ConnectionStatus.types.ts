import type { MessageMap, Transport } from "@devtools/transport";

export interface ConnectionStatusProps<M extends MessageMap> {
  readonly transport: Transport<M>;
  readonly target?: string;
}
