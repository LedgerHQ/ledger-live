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

export interface AccountStakingToolProps {
  readonly accounts: readonly AccountStakingToolAccount[];
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
}
