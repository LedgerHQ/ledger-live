import { isGenericCoinFrameworkFamily } from "../bridge/generic-coin-framework/genericCoinFrameworkFamilies";
import type { CoinModuleLoader, FamilySetup } from "./types";
import { aleoLegacyAccountContext } from "../families/aleo/legacyAccountContext";
import { hederaAccountKey } from "../families/hedera/accountKey";

export const createCardanoLoader = (
  getKeychainObservableRange?: () => number | undefined,
): CoinModuleLoader => ({
  family: "cardano",
  supportedCoins: ["cardano", "cardano_testnet"],
  accountDescriptorType: "utxo",
  loadSetup: () =>
    import("../families/cardano/setup").then(m => m.createSetup(getKeychainObservableRange)),
  loadLocalApi: () =>
    import("../families/cardano/coinModuleApi").then(m => m.createLocalCardanoApi),
  loadTransaction: () => import("@ledgerhq/coin-cardano/transaction").then(m => m.default),
  loadDeviceTxConfig: () =>
    import("@ledgerhq/coin-cardano/deviceTransactionConfig").then(m => m.default),
  loadAccount: () => import("@ledgerhq/coin-cardano/account").then(m => m.default),
  loadMockBridge: () => import("../families/cardano/bridge/mock").then(m => m.default),
  loadBridgeApi: () => import("../families/cardano/bridge/api").then(m => m.default),
});

export const coinModuleLoaders: CoinModuleLoader[] = [
  {
    family: "aleo",
    supportedCoins: ["aleo", "aleo_testnet"],
    accountCompletion: { kind: "viewKey" },
    accountDescriptorType: "address",
    legacyAccountContext: aleoLegacyAccountContext,
    loadSetup: () => import("../families/aleo/setup"),
    loadLocalApi: () => import("../families/aleo/coinModuleApi").then(m => m.createLocalAleoApi),
    loadTransaction: () => import("@ledgerhq/coin-aleo/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-aleo/deviceTransactionConfig").then(m => m.default),
  },
  {
    family: "algorand",
    supportedCoins: ["algorand"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/algorand/setup"),
    loadAssetGate: () => import("../families/algorand/assetGate").then(m => m.default),
    loadLocalApi: () =>
      import("../families/algorand/coinModuleApi").then(m => m.createLocalAlgorandApi),
    loadTransaction: () => import("@ledgerhq/coin-algorand/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-algorand/deviceTransactionConfig").then(m => m.default),
    loadMockBridge: () => import("../families/algorand/bridge/mock").then(m => m.default),
    loadMockAccount: () => import("@ledgerhq/coin-algorand/mock").then(m => m.default),
    loadSigner: () => import("../families/algorand/signer").then(m => m.default),
    loadBridgeApi: () => import("../families/algorand/bridge/api").then(m => m.default),
    loadAccountRawAssign: () =>
      import("../families/algorand/accountRawAssign").then(m => m.default),
    loadBridgeExtensions: () =>
      import("../families/algorand/bridgeExtensions").then(m => m.default),
  },
  {
    family: "aptos",
    supportedCoins: ["aptos", "aptos_testnet"],
    accountDescriptorType: "address",
    loadAddressFromKey: () => import("../families/aptos/addressFromKey").then(m => m.default),
    loadSetup: () => import("../families/aptos/setup"),
    loadTransaction: () => import("@ledgerhq/coin-aptos/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-aptos/deviceTransactionConfig").then(m => m.default),
  },
  {
    family: "bitcoin",
    supportedCoins: [
      "bitcoin",
      "litecoin",
      "bitcoin_cash",
      "dogecoin",
      "dash",
      "decred",
      "digibyte",
      "qtum",
      "bitcoin_gold",
      "komodo",
      "bitcoin_testnet",
      "bitcoin_regtest",
      "bitcoin_signet",
    ],
    accountDescriptorType: "utxo",
    loadSetup: () => import("../families/bitcoin/setup"),
    loadLocalApi: () =>
      import("../families/bitcoin/coinModuleApi").then(m => m.createLocalBitcoinApi),
    loadTransaction: () => import("@ledgerhq/coin-bitcoin/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-bitcoin/deviceTransactionConfig").then(m => m.default),
    loadWalletApiAdapter: () => import("../families/bitcoin/walletApiAdapter").then(m => m.default),
    loadPlatformAdapter: () => import("../families/bitcoin/platformAdapter").then(m => m.default),
    loadAccount: () => import("@ledgerhq/coin-bitcoin/account").then(m => m.default),
    loadMockBridge: () => import("../families/bitcoin/bridge/mock").then(m => m.default),
    loadBridgeApi: () => import("../families/bitcoin/bridge/api").then(m => m.default),
    loadBridgeExtensions: () => import("../families/bitcoin/bridgeExtensions").then(m => m.default),
  },
  {
    family: "canton",
    supportedCoins: ["canton_network", "canton_network_devnet", "canton_network_testnet"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/canton/setup"),
    loadAccountReceive: () => import("../families/canton/accountReceive").then(m => m.default),
    loadAccountGate: () => import("../families/canton/accountGate").then(m => m.default),
    loadLocalApi: () =>
      import("../families/canton/coinModuleApi").then(m => m.createLocalCantonApi),
    loadTransaction: () => import("@ledgerhq/coin-canton/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-canton/deviceTransactionConfig").then(m => m.default),
    loadMockBridge: () => import("../families/canton/bridge/mock").then(m => m.default),
    loadBridgeExtensions: () => import("../families/canton/bridgeExtensions").then(m => m.default),
  },
  createCardanoLoader(),
  {
    family: "casper",
    supportedCoins: ["casper"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/casper/setup"),
    loadLocalApi: () =>
      import("../families/casper/coinModuleApi").then(m => m.createLocalCasperApi),
    loadTransaction: () => import("../families/casper/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/casper/deviceTransactionConfig").then(m => m.default),
    loadMockBridge: () => import("../families/casper/bridge/mock").then(m => m.default),
    loadSigner: () => import("../families/casper/signer").then(m => m.default),
    loadBridgeExtensions: () => import("../families/casper/bridgeExtensions").then(m => m.default),
  },
  {
    family: "celo",
    supportedCoins: ["celo"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/celo/setup"),
    loadLocalApi: () => import("../families/celo/coinModuleApi").then(m => m.createLocalCeloApi),
    loadTransaction: () => import("@ledgerhq/coin-celo/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-celo/deviceTransactionConfig").then(m => m.default),
    loadBridgeApi: () => import("../families/celo/bridge/api").then(m => m.default),
  },
  {
    family: "concordium",
    supportedCoins: ["concordium", "concordium_testnet"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/concordium/setup"),
    loadAccountReceive: () => import("../families/concordium/accountReceive").then(m => m.default),
    loadAccountGate: () => import("../families/concordium/accountGate").then(m => m.default),
    loadLocalApi: () =>
      import("../families/concordium/coinModuleApi").then(m => m.createLocalConcordiumApi),
    loadTransaction: () => import("@ledgerhq/coin-concordium/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-concordium/deviceTransactionConfig").then(m => m.default),
  },
  {
    family: "cosmos",
    supportedCoins: [
      "axelar",
      "secret_network",
      "desmos",
      "dydx",
      "persistence",
      "cosmos",
      "crypto_org",
      "crypto_org_croeseid",
      "osmosis",
      "coreum",
      "injective",
      "mantra",
      "xion",
      "babylon",
      "gonka",
    ],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/cosmos/setup"),
    loadTransaction: () => import("@ledgerhq/coin-cosmos/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-cosmos/deviceTransactionConfig").then(m => m.default),
    loadWalletApiAdapter: () => import("../families/cosmos/walletApiAdapter").then(m => m.default),
    loadMockBridge: () => import("../families/cosmos/bridge/mock").then(m => m.default),
    loadMockAccount: () => import("@ledgerhq/coin-cosmos/mock").then(m => m.default),
    loadBridgeExtensions: () => import("../families/cosmos/bridgeExtensions").then(m => m.default),
    loadAccountRawAssign: () => import("../families/cosmos/accountRawAssign").then(m => m.default),
    loadLocalApi: () =>
      import("../families/cosmos/coinModuleApi").then(m => m.createLocalCosmosApi),
    loadBridgeApi: () => import("../families/cosmos/bridge/api").then(m => m.default),
    loadSigner: () => import("../families/cosmos/signer").then(m => m.default),
  },
  {
    family: "evm",
    supportedCoins: [
      "avalanche_c_chain",
      "avalanche_c_chain_fuji",
      "ethereum",
      "bsc",
      "polygon",
      "polygon_amoy",
      "ethereum_classic",
      "ethereum_sepolia",
      "ethereum_hoodi",
      "core",
      "cronos",
      "songbird",
      "flare",
      "adi",
      "optimism",
      "optimism_sepolia",
      "arbitrum",
      "arbitrum_sepolia",
      "rsk",
      "bittorrent",
      "energy_web",
      "astar",
      "metis",
      "mantle",
      "mantle_sepolia",
      "boba",
      "syscoin",
      "bitlayer",
      "klaytn",
      "klaytn_baobab",
      "base",
      "base_sepolia",
      "telos_evm",
      "sei_evm",
      "berachain",
      "hyperevm",
      "arc",
      "arc_testnet",
      "robinhood",
      "robinhood_testnet",
      "lukso",
      "linea",
      "linea_sepolia",
      "scroll",
      "shape",
      "story",
      "etherlink",
      "zksync",
      "zksync_sepolia",
      "sonic",
      "monad",
      "monad_testnet",
      "somnia",
      "zero_gravity",
      "unichain",
      "unichain_sepolia",
      "alpen",
      "alpen_testnet",
    ],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/evm/setup"),
    loadLocalApi: () => import("../families/evm/coinModuleApi").then(m => m.createLocalEvmApi),
    loadTransaction: () => import("../families/evm/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/evm/deviceTransactionConfig").then(m => m.default),
    loadWalletApiAdapter: () => import("../families/evm/walletApiAdapter").then(m => m.default),
    loadPlatformAdapter: () => import("../families/evm/platformAdapter").then(m => m.default),
    loadMockBridge: () => import("../families/evm/bridge/mock").then(m => m.default),
    loadSigner: () => import("../families/evm/signer").then(m => m.default),
    loadBridgeApi: () => import("../families/evm/bridge/api").then(m => m.default),
    loadAccountRawAssign: () =>
      import("../bridge/generic-coin-framework/accountRawAssign").then(m => m.default),
    loadBridgeExtensions: () => import("../families/evm/bridgeExtensions").then(m => m.default),
  },
  {
    family: "filecoin",
    supportedCoins: ["filecoin"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/filecoin/setup"),
    loadTransaction: () => import("../families/filecoin/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/filecoin/deviceTransactionConfig").then(m => m.default),
    loadSigner: () => import("../families/filecoin/signer").then(m => m.default),
    loadBridgeExtensions: () =>
      import("../families/filecoin/bridgeExtensions").then(m => m.default),
    loadLocalApi: () =>
      import("../families/filecoin/coinModuleApi").then(m => m.createLocalFilecoinApi),
    loadBridgeApi: () => import("../families/filecoin/bridge/api").then(m => m.default),
    // Applies to both bridges: the LiveConfig key does not roll it back.
    localApiServesAccountData: true,
  },
  {
    family: "hedera",
    supportedCoins: ["hedera", "hedera_testnet"],
    accountDescriptorType: "address",
    compositeAccountKey: hederaAccountKey,
    loadSetup: () => import("../families/hedera/setup"),
    loadAccountReceive: () => import("../families/hedera/accountReceive").then(m => m.default),
    loadAssetGate: () => import("../families/hedera/assetGate").then(m => m.default),
    loadTransaction: () =>
      isGenericCoinFrameworkFamily("hedera")
        ? import("../families/hedera/transaction").then(m => m.default)
        : import("@ledgerhq/coin-hedera/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      isGenericCoinFrameworkFamily("hedera")
        ? import("../families/hedera/deviceTransactionConfig").then(m => m.default)
        : import("@ledgerhq/coin-hedera/deviceTransactionConfig").then(m => m.default),
    loadSigner: () => import("../families/hedera/signer").then(m => m.default),
    loadLocalApi: () =>
      import("../families/hedera/coinModuleApi").then(m => m.createLocalHederaApi),
    loadBridgeApi: () => import("../families/hedera/bridge/api").then(m => m.default),
    loadAccountRawAssign: () => import("../families/hedera/accountRawAssign").then(m => m.default),
    loadBridgeExtensions: () => import("../families/hedera/bridgeExtensions").then(m => m.default),
    loadWalletApiAdapter: () => import("../families/hedera/walletApiAdapter").then(m => m.default),
  },
  {
    // HyperCore (generic framework): eth-format address, no send. setup/signer only derive the
    // address (reuse the EVM getAddress resolver, not the whole EVM family). getBalance,
    // listOperations and validateAddress are backed by coin-hypercore.
    family: "hypercore",
    supportedCoins: ["hypercore"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/hypercore/setup"),
    loadLocalApi: () =>
      import("../families/hypercore/coinModuleApi").then(m => m.createLocalHypercoreApi),
    loadTransaction: () => import("../families/hypercore/transaction").then(m => m.default),
    loadSigner: () => import("../families/hypercore/signer").then(m => m.default),
  },
  {
    family: "internet_computer",
    supportedCoins: ["internet_computer"],
    accountDescriptorType: "address",
    loadAddressFromKey: () =>
      import("../families/internet_computer/addressFromKey").then(m => m.default),
    loadSetup: () => import("../families/internet_computer/setup"),
    loadTransaction: () =>
      import("@ledgerhq/coin-internet_computer/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-internet_computer/deviceTransactionConfig").then(m => m.default),
  },
  {
    family: "kaspa",
    supportedCoins: ["kaspa"],
    accountDescriptorType: "utxo",
    loadSetup: () => import("../families/kaspa/setup"),
    loadAccountExistence: () => import("../families/kaspa/accountExistence").then(m => m.default),
    loadTransaction: () => import("@ledgerhq/coin-kaspa/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-kaspa/deviceTransactionConfig").then(m => m.default),
    loadLocalApi: () => import("../families/kaspa/coinModuleApi").then(m => m.createLocalKaspaApi),
  },
  {
    family: "mina",
    supportedCoins: ["mina"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/mina/setup"),
    loadTransaction: () => import("@ledgerhq/coin-mina/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-mina/deviceTransactionConfig").then(m => m.default),
  },
  {
    family: "multiversx",
    supportedCoins: ["elrond"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/multiversx/setup"),
    loadLocalApi: () =>
      import("../families/multiversx/coinModuleApi").then(m => m.createLocalMultiversxApi),
    loadTransaction: () => import("@ledgerhq/coin-multiversx/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-multiversx/deviceTransactionConfig").then(m => m.default),
    loadMockBridge: () => import("../families/multiversx/bridge/mock").then(m => m.default),
    loadSigner: () => import("../families/multiversx/signer").then(m => m.default),
    loadBridgeApi: () => import("../families/multiversx/bridge/api").then(m => m.default),
  },
  {
    family: "near",
    supportedCoins: ["near"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/near/setup"),
    loadLocalApi: () => import("../families/near/coinModuleApi").then(m => m.createLocalNearApi),
    loadBridgeApi: () => import("../families/near/bridge/api").then(m => m.default),
    loadSigner: () => import("../families/near/signer").then(m => m.default),
    loadAccountRawAssign: () => import("../families/near/accountRawAssign").then(m => m.default),
    loadBridgeExtensions: () => import("../families/near/bridgeExtensions").then(m => m.default),
    loadTransaction: () => import("@ledgerhq/coin-near/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-near/deviceTransactionConfig").then(m => m.default),
    loadAccount: () => import("@ledgerhq/coin-near/account").then(m => m.default),
    loadMockBridge: () => import("../families/near/bridge/mock").then(m => m.default),
  },
  {
    family: "polkadot",
    supportedCoins: ["polkadot", "westend", "assethub_westend", "assethub_polkadot"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/polkadot/setup"),
    localApiServesAccountData: false,
    loadLocalApi: () =>
      import("../families/polkadot/coinModuleApi").then(m => m.createLocalPolkadotApi),
    loadBridgeApi: () => import("../families/polkadot/bridge/api").then(m => m.default),
    loadSigner: () => import("../families/polkadot/signer").then(m => m.default),
    loadAccountRawAssign: () =>
      import("../families/polkadot/accountRawAssign").then(m => m.default),
    loadTransaction: () => import("@ledgerhq/coin-polkadot/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-polkadot/deviceTransactionConfig").then(m => m.default),
    loadWalletApiAdapter: () =>
      import("../families/polkadot/walletApiAdapter").then(m => m.default),
    loadPlatformAdapter: () => import("../families/polkadot/platformAdapter").then(m => m.default),
    loadMockBridge: () => import("../families/polkadot/bridge/mock").then(m => m.default),
    loadBridgeExtensions: () =>
      import("../families/polkadot/bridgeExtensions").then(m => m.default),
  },
  {
    family: "solana",
    supportedCoins: ["solana", "solana_testnet", "solana_devnet"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/solana/setup"),
    loadLocalApi: () =>
      import("../families/solana/coinModuleApi").then(m => m.createLocalSolanaApi),
    loadTransaction: () => import("../families/solana/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/solana/deviceTransactionConfig").then(m => m.default),
    loadWalletApiAdapter: () => import("../families/solana/walletApiAdapter").then(m => m.default),
    loadMockBridge: () => import("../families/solana/bridge/mock").then(m => m.default),
    loadSigner: () => import("../families/solana/signer").then(m => m.default),
    loadBridgeApi: () => import("../families/solana/bridge/api").then(m => m.default),
    loadAccountRawAssign: () => import("../families/solana/accountRawAssign").then(m => m.default),
    loadBridgeExtensions: () => import("../families/solana/bridgeExtensions").then(m => m.default),
    loadStakeDepositEstimate: () =>
      import("../families/solana/estimateStakeDeposit").then(m => m.default),
  },
  {
    family: "stacks",
    supportedCoins: ["stacks"],
    accountDescriptorType: "address",
    loadAddressFromKey: () => import("../families/stacks/addressFromKey").then(m => m.default),
    loadSetup: () => import("../families/stacks/setup"),
    loadTransaction: () => import("@ledgerhq/coin-stacks/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-stacks/deviceTransactionConfig").then(m => m.default),
    loadLocalApi: () =>
      import("../families/stacks/coinModuleApi").then(m => m.createLocalStacksApi),
    loadBridgeApi: () => import("../families/stacks/bridge/api").then(m => m.default),
    loadSigner: () => import("../families/stacks/signer").then(m => m.default),
    loadBridgeExtensions: () => import("../families/stacks/bridgeExtensions").then(m => m.default),
    loadAccountRawAssign: () => import("../families/stacks/accountRawAssign").then(m => m.default),
  },
  {
    family: "stellar",
    supportedCoins: ["stellar"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/stellar/setup"),
    loadAssetGate: () => import("../families/stellar/assetGate").then(m => m.default),
    loadLocalApi: () =>
      import("../families/stellar/coinModuleApi").then(m => m.createLocalStellarApi),
    loadTransaction: () => import("../families/stellar/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/stellar/deviceTransactionConfig").then(m => m.default),
    loadMockBridge: () => import("../families/stellar/bridge/mock").then(m => m.default),
    loadSigner: () => import("../families/stellar/signer").then(m => m.default),
    loadBridgeApi: () => import("../families/stellar/bridge/api").then(m => m.default),
    loadBridgeExtensions: () => import("../families/stellar/bridgeExtensions").then(m => m.default),
  },
  {
    family: "sui",
    supportedCoins: ["sui", "sui_testnet"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/sui/setup"),
    loadTransaction: () => import("@ledgerhq/coin-sui/transaction").then(m => m.default),
    // No loadDeviceTxConfig: sui has no deviceTransactionConfig
  },
  {
    family: "tezos",
    loadAccountReceiveNotices: () =>
      import("../families/tezos/bakers").then(m => m.toAccountReceiveNotices),
    supportedCoins: ["tezos"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/tezos/setup"),
    loadLocalApi: () => import("../families/tezos/coinModuleApi").then(m => m.createLocalTezosApi),
    loadTransaction: () => import("../families/tezos/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/tezos/deviceTransactionConfig").then(m => m.default),
    loadMockBridge: () => import("../families/tezos/bridge/mock").then(m => m.default),
    loadSigner: () => import("../families/tezos/signer").then(m => m.default),
    loadBridgeApi: () => import("../families/tezos/bridge/api").then(m => m.default),
    loadAccountRawAssign: () => import("../families/tezos/accountRawAssign").then(m => m.default),
    loadBridgeExtensions: () => import("../families/tezos/bridgeExtensions").then(m => m.default),
  },
  {
    family: "ton",
    supportedCoins: ["ton"],
    accountDescriptorType: "address",
    loadAddressFromKey: () => import("../families/ton/addressFromKey").then(m => m.default),
    loadSetup: () => import("../families/ton/setup"),
    loadLocalApi: () => import("../families/ton/coinModuleApi").then(m => m.createLocalTonApi),
    loadTransaction: () => import("@ledgerhq/coin-ton/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/ton/deviceTransactionConfig").then(m => m.default),
  },
  {
    family: "tron",
    supportedCoins: ["tron", "tron_testnet"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/tron/setup"),
    loadLocalApi: () => import("../families/tron/coinModuleApi").then(m => m.createLocalTronApi),
    loadSponsoredApi: () =>
      import("../families/tron/coinModuleApi").then(m => m.createLocalTronSponsoredApi),
    loadTransaction: () => import("../families/tron/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/tron/deviceTransactionConfig").then(m => m.default),
    loadWalletApiAdapter: () => import("../families/tron/walletApiAdapter").then(m => m.default),
    loadPlatformAdapter: () => import("../families/tron/platformAdapter").then(m => m.default),
    loadMockBridge: () => import("../families/tron/bridge/mock").then(m => m.default),
    loadSigner: () => import("../families/tron/signer").then(m => m.default),
    loadBridgeApi: () => import("../families/tron/bridge/api").then(m => m.default),
    loadAccountRawAssign: () => import("../families/tron/accountRawAssign").then(m => m.default),
    loadBridgeExtensions: () => import("../families/tron/bridgeExtensions").then(m => m.default),
  },
  {
    family: "vechain",
    supportedCoins: ["vechain"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/vechain/setup") as object as Promise<FamilySetup>,
    loadTransaction: () => import("@ledgerhq/coin-vechain/transaction").then(m => m.default),
    // No loadDeviceTxConfig: vechain has no deviceTransactionConfig
    loadAccount: () => import("@ledgerhq/coin-vechain/account").then(m => m.default),
    loadMockAccount: () => import("@ledgerhq/coin-vechain/mock").then(m => m.default),
    loadBridgeExtensions: () => import("../families/vechain/bridgeExtensions").then(m => m.default),
    loadAccountExistence: () => import("../families/vechain/accountExistence").then(m => m.default),
    loadLocalApi: () =>
      import("../families/vechain/coinModuleApi").then(m => m.createLocalVechainApi),
    loadBridgeApi: () => import("../families/vechain/bridge/api").then(m => m.default),
  },
  {
    family: "xrp",
    supportedCoins: ["ripple", "ripple_testnet", "ripple_devnet"],
    accountDescriptorType: "address",
    loadSetup: () => import("../families/xrp/setup"),
    loadAssetGate: () => import("../families/xrp/assetGate").then(m => m.default),
    loadLocalApi: () => import("../families/xrp/coinModuleApi").then(m => m.createLocalXrpApi),
    loadTransaction: () => import("../families/xrp/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("../families/xrp/deviceTransactionConfig").then(m => m.default),
    loadWalletApiAdapter: () => import("../families/xrp/walletApiAdapter").then(m => m.default),
    loadPlatformAdapter: () => import("../families/xrp/platformAdapter").then(m => m.default),
    loadMockBridge: () => import("../families/xrp/bridge/mock").then(m => m.default),
    loadSigner: () => import("../families/xrp/signer").then(m => m.default),
    loadBridgeApi: () => import("../families/xrp/bridge/api").then(m => m.default),
    loadAccountRawAssign: () => import("../families/xrp/accountRawAssign").then(m => m.default),
    loadBridgeExtensions: () => import("../families/xrp/bridgeExtensions").then(m => m.default),
  },
  {
    // Bespoke loader for the standalone @ledgerhq/coin-zcash coin-module (not
    // added to genericCoinFrameworkFamilies.json).
    family: "zcash",
    supportedCoins: ["zcash", "zcash_testnet"],
    accountDescriptorType: "utxo",
    loadSetup: () => import("../families/zcash/setup"),
    loadAccount: () => import("@ledgerhq/coin-zcash/account").then(m => m.default),
    loadAccountReceive: () => import("../families/zcash/accountReceive").then(m => m.default),
    loadWalletApiAdapter: () => import("../families/zcash/walletApiAdapter").then(m => m.default),
    loadPlatformAdapter: () => import("../families/zcash/platformAdapter").then(m => m.default),
    loadTransaction: () => import("@ledgerhq/coin-zcash/transaction").then(m => m.default),
    loadDeviceTxConfig: () =>
      import("@ledgerhq/coin-zcash/deviceTransactionConfig").then(m => m.default),
    loadMockBridge: () => import("../families/zcash/bridge/mock").then(m => m.default),
  },
];
