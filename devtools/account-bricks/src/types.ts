// The data each account entity shows, shared by the Account tool and the tool of each entity.

export interface AccountBalanceToolRow {
  readonly assetId: string;
  /** Formatted in the asset's unit when known, else the raw amount. */
  readonly balance: string;
  /** Only when it differs from `balance`. */
  readonly spendableBalance?: string;
  readonly empty: boolean;
}

export interface AccountBalanceToolAccount {
  readonly accountUUID: string;
  /** The account descriptor as JSON, revealed by clicking the UUID. */
  readonly descriptor?: string;
  readonly reading: boolean;
  readonly error?: string;
  readonly sourceId?: string;
  readonly readAt?: number;
  /** Absent until a first read answered. */
  readonly rows?: readonly AccountBalanceToolRow[];
}

export interface AccountStakingToolSummary {
  readonly delegated: string;
  readonly activating: string;
  readonly unbonding: string;
  readonly withdrawable: string;
  readonly inactive: string;
  readonly pendingRewards: string;
}

export interface AccountStakingToolPosition {
  readonly id: string;
  readonly assetId: string;
  readonly validator?: string;
  readonly state: string;
  readonly amount: string;
  readonly pendingRewards?: string;
  readonly actions: readonly string[];
  readonly completionDate?: string;
}

export interface AccountStakingToolRedelegation {
  readonly validatorSrcAddress: string;
  readonly validatorDstAddress: string;
  readonly amount: string;
  readonly completionDate: string;
}

export interface AccountStakingToolAccount {
  readonly accountUUID: string;
  readonly descriptor?: string;
  readonly reading: boolean;
  readonly error?: string;
  readonly sourceId?: string;
  readonly readAt?: number;
  readonly summary?: AccountStakingToolSummary;
  readonly positions?: readonly AccountStakingToolPosition[];
  readonly redelegations?: readonly AccountStakingToolRedelegation[];
}

export interface AccountOperationToolRow {
  readonly id: string;
  readonly hash: string;
  readonly type: string;
  readonly assetId: string;
  /** Formatted in the asset's unit when known, else the raw amount. */
  readonly value: string;
  readonly fee: string;
  readonly date: string;
  readonly pending: boolean;
  readonly failed: boolean;
  /** A token, sub or internal operation, shown under its parent. */
  readonly child: boolean;
  /** Each fiat value the row carries, formatted, e.g. `$12.34`. */
  readonly countervalues?: readonly string[];
}

/** The options of a read, each one optional: unset reads the default window. */
export interface AccountOperationToolQuery {
  /** Values the rows in the app's fiat, the one its rates are loaded for. */
  readonly countervalue?: boolean;
  readonly limit?: number;
  /** An asset id of the account, e.g. `ethereum/erc20/usd__coin`. */
  readonly filterAsset?: string;
}

/** The loaded window of one query of an account. */
export interface AccountOperationToolWindow {
  /** As `accountDataQueryKey` writes it: `""` for no query. */
  readonly queryKey: string;
  /** The query's options for humans, e.g. `limit 50`. */
  readonly label: string;
  readonly reading: boolean;
  readonly error?: string;
  readonly sourceId?: string;
  readonly readAt?: number;
  /** Whether the source handed out a cursor for a next page. */
  readonly hasMore: boolean;
  /** Absent until a first read answered. */
  readonly rows?: readonly AccountOperationToolRow[];
}

export interface AccountOperationToolAccount {
  readonly accountUUID: string;
  /** The account descriptor as JSON, revealed by clicking the UUID. */
  readonly descriptor?: string;
  /** The no-query window first, then every other query read for the account. */
  readonly windows: readonly AccountOperationToolWindow[];
}

export interface AccountBalanceHistoryToolSeries {
  readonly assetId: string;
  readonly pointCount: number;
  readonly firstDate?: string;
  readonly lastDate?: string;
  /** Formatted in the asset's unit when known, else the raw amount. */
  readonly firstBalance?: string;
  readonly lastBalance?: string;
  /** Oldest first, in any unit: only their shape is drawn. */
  readonly values: readonly number[];
  /** With the fiat checked: the points valued in it, out of `pointCount`. */
  readonly valuedCount?: number;
  /** With the fiat checked: the last valued point, formatted in the fiat. */
  readonly lastCountervalue?: string;
  /** With the fiat checked: the valued points, oldest first, drawn instead of `values`. */
  readonly countervalues?: readonly number[];
}

export interface AccountBalanceHistoryToolAccount {
  readonly accountUUID: string;
  /** The account descriptor as JSON, revealed by clicking the UUID. */
  readonly descriptor?: string;
  /** Of the last read, whatever its range. */
  readonly reading: boolean;
  readonly error?: string;
  readonly sourceId?: string;
  readonly readAt?: number;
  /** Of the selected range; absent until a read of it answered. */
  readonly series?: readonly AccountBalanceHistoryToolSeries[];
}

export interface AccountReceiveToolAddress {
  readonly address: string;
  /** Its type and path, then the address or key the device confirms; absent when it cannot. */
  readonly verification?: string;
}

export interface AccountReceiveToolAccount {
  readonly accountUUID: string;
  /** The account descriptor as JSON, revealed by clicking the UUID. */
  readonly descriptor?: string;
  readonly reading: boolean;
  readonly error?: string;
  readonly sourceId?: string;
  readonly readAt?: number;
  /** Absent until a first read answered. */
  readonly receive?: AccountReceiveToolAddress;
  readonly shielded?: AccountReceiveToolAddress;
}

export interface AccountExistenceToolAccount {
  readonly accountUUID: string;
  /** The account descriptor as JSON, disclosed under the UUID. */
  readonly descriptor?: string;
  /** Absent until a first read answered. */
  readonly used?: boolean;
  readonly reading: boolean;
  readonly error?: string;
  readonly sourceId?: string;
  readonly readAt?: number;
}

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
