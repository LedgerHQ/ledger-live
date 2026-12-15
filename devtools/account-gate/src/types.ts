/** How the last read of a kind went. */
export interface AccountGateToolRead {
  readonly reading: boolean;
  readonly error?: string;
  readonly sourceId?: string;
  readonly readAt?: number;
}

export interface AccountGateToolAsset extends AccountGateToolRead {
  readonly assetId: string;
  /** The asset gate, `none` when there is none; absent until a first read answered. */
  readonly gate?: string;
  /** What stops the account receiving the asset: its onboarding first, then the asset gate. */
  readonly receiveGate?: string;
}

export interface AccountGateToolAccount extends AccountGateToolRead {
  readonly accountUUID: string;
  /** The account descriptor as JSON, disclosed under the UUID. */
  readonly descriptor?: string;
  /** Absent until a first read answered. */
  readonly gate?: string;
  readonly sendGate?: string;
  readonly assets: readonly AccountGateToolAsset[];
}

export interface AccountGateToolProps {
  readonly accounts: readonly AccountGateToolAccount[];
  /** Reads the account gate again, whatever its age. */
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
  /** Reads the gate of one asset of the account, a token id or the native coin id. */
  readonly onReadAsset: (accountUUID: string, assetId: string) => void;
}
