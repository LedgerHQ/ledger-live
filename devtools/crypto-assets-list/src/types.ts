export interface CryptoAssetUnit {
  readonly name: string;
  readonly code: string;
  readonly magnitude: number;
}

/** The fields of a token the tool shows. The host maps its own token to it. */
export interface CryptoAssetToken {
  readonly id: string;
  readonly name: string;
  readonly ticker: string;
  readonly delisted: boolean;
  readonly contractAddress?: string;
  readonly tokenType?: string;
  /** Name and ticker of the coin the token lives on, ready to display. */
  readonly parentCurrency?: string;
  readonly ledgerSignature?: string;
  readonly units?: readonly CryptoAssetUnit[];
}

/** What the options of the tool ask the list for. The host owns it and reads the list with it. */
export interface CryptoAssetsListQuery {
  readonly networkFamily: string;
  readonly pageSize: string;
  /** The maximum of results, as typed: empty means no limit. */
  readonly limit: string;
  /** The CAL reference, as typed: empty means the default one. */
  readonly ref: string;
  /** The output fields to request: none means the default ones. */
  readonly output: readonly string[];
}

export interface CryptoAssetsListToolProps {
  readonly query: CryptoAssetsListQuery;
  readonly setQuery: (patch: Partial<CryptoAssetsListQuery>) => void;
  readonly resetQuery: () => void;
  /** The fields a read can ask for. */
  readonly outputFields: readonly string[];
  readonly tokens: readonly CryptoAssetToken[];
  readonly isLoading: boolean;
  readonly error?: string;
  /** Absent when there is no next page. */
  readonly loadNext?: () => void;
  /** Whether a read was asked for: the host does not read the list before. */
  readonly hasRead: boolean;
  /** Starts the first read, then asks the same read again. */
  readonly read: () => void;
  readonly copyToClipboard: (text: string) => void;
}
