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

export interface AccountExistenceToolProps {
  readonly accounts: readonly AccountExistenceToolAccount[];
  /** Reads the account existence again, whatever its age. */
  readonly onRead: (accountUUID: string) => void;
  readonly onReadAll: () => void;
}
