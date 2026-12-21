import { encodeTokenAccountId } from "@ledgerhq/ledger-wallet-framework/account/index";
import { Scenario, ScenarioTransaction } from "@ledgerhq/coin-tester/main";
import { forbidRemoteRequests } from "@ledgerhq/coin-tester/localOnly";
import { accountModuleCurrencies } from "@ledgerhq/coin-tester/accountModule";
import { setAccountModuleCurrencies } from "@ledgerhq/live-common/bridge/generic-coin-framework/account-module/config";
import { startSandbox } from "@ledgerhq/coin-tester/sandbox";
import type { Sandbox } from "@ledgerhq/coin-tester/sandbox";
import { sandboxVersions } from "@ledgerhq/coin-tester/versions";
import { Account } from "@ledgerhq/types-live";
import BigNumber from "bignumber.js";
import { ethers } from "ethers";
import { makeAccount } from "../fixtures";
import { atlasOf, swapTokens } from "../sandboxEvm";
import type { EvmConfigInfo } from "@ledgerhq/coin-evm/config";
import { ethereum, expectAddressInList, getBridges, VITALIK } from "../helpers";
import { LiveConfig } from "@ledgerhq/live-config/LiveConfig";
import { USDC_ON_ETHEREUM } from "../tokenFixtures";
import { buildSigner } from "../signer";
import type { GenericTransaction } from "@ledgerhq/live-common/bridge/generic-coin-framework/types";

type EthereumScenarioTransaction = ScenarioTransaction<GenericTransaction, Account>;

const makeScenarioTransactions = ({
  address,
}: {
  address: string;
}): EthereumScenarioTransaction[] => {
  const scenarioSendEthTransaction: EthereumScenarioTransaction = {
    name: "Send 1 ETH",
    amount: new BigNumber(1e18),
    recipient: VITALIK,
    expect: (previousAccount, currentAccount) => {
      const [latestOperation] = currentAccount.operations;
      expect(currentAccount.operations.length - previousAccount.operations.length).toBe(1);
      expect(latestOperation.type).toBe("OUT");
      expect(latestOperation.value.toFixed()).toBe(latestOperation.fee.plus(1e18).toFixed());
      expect(currentAccount.balance.toFixed()).toBe(
        previousAccount.balance.minus(latestOperation.value).toFixed(),
      );
      expectAddressInList(latestOperation.senders, currentAccount.freshAddress);
      expectAddressInList(latestOperation.recipients, VITALIK);
    },
  };

  const scenarioSendUSDCTransaction: EthereumScenarioTransaction = {
    name: "Send USDC",
    amount: new BigNumber(ethers.parseUnits("80", USDC_ON_ETHEREUM.units[0].magnitude).toString()),
    recipient: VITALIK,
    subAccountId: encodeTokenAccountId(`js:2:ethereum:${address}:`, USDC_ON_ETHEREUM),
    expect: (previousAccount, currentAccount) => {
      const [latestOperation] = currentAccount.operations;
      expect(currentAccount.operations.length - previousAccount.operations.length).toBe(1);
      expect(latestOperation.type).toBe("FEES");
      expect(latestOperation.value.toFixed()).toBe(latestOperation.fee.toFixed());
      expect(latestOperation.subOperations?.[0].type).toBe("OUT");
      expect(latestOperation.subOperations?.[0].value.toFixed()).toBe(
        ethers.parseUnits("80", USDC_ON_ETHEREUM.units[0].magnitude).toString(),
      );
      expect(currentAccount.subAccounts?.[0].balance.toFixed()).toBe(
        ethers.parseUnits("20", USDC_ON_ETHEREUM.units[0].magnitude).toString(),
      );
      expectAddressInList(latestOperation.senders, currentAccount.freshAddress);
      expectAddressInList(latestOperation.recipients, USDC_ON_ETHEREUM.contractAddress);
      const subOp = latestOperation.subOperations?.[0];
      expectAddressInList(subOp?.senders, currentAccount.freshAddress);
      expectAddressInList(subOp?.recipients, VITALIK);
    },
  };

  const scenarioSendMaxEthTransaction: EthereumScenarioTransaction = {
    name: "Send Max ETH",
    useAllAmount: true,
    recipient: VITALIK,
    expect: (previousAccount, currentAccount) => {
      const [latestOperation] = currentAccount.operations;
      expect(currentAccount.operations.length - previousAccount.operations.length).toBe(1);
      expect(latestOperation.type).toBe("OUT");
      expect(currentAccount.balance.toFixed()).toBe(
        previousAccount.balance.minus(latestOperation.value).toFixed(),
      );
      expectAddressInList(latestOperation.senders, currentAccount.freshAddress);
      expectAddressInList(latestOperation.recipients, VITALIK);
    },
  };

  return [scenarioSendEthTransaction, scenarioSendUSDCTransaction, scenarioSendMaxEthTransaction];
};

let sandbox: Sandbox | undefined;
let closeGuard: (() => void) | null = null;
// Puts the token store of the other scenarios of the run back
let restoreTokens: (() => void) | null = null;
let provider: ethers.JsonRpcProvider;
let atlas: ReturnType<typeof atlasOf>;

/** Whole units airdropped to the scenario's account: the chain starts with the dealer only. */
const ETH_AIRDROP = "10000";
const USDC_AIRDROP = "100";

export const scenarioEthereum: Scenario<GenericTransaction, Account> = {
  name: "Ledger Live Basic ETH Transactions",
  setup: async () => {
    const signer = await buildSigner();
    sandbox = await startSandbox(
      { family: "evm", network: "ethereum" },
      sandboxVersions("ethereum"),
    );
    const { node: rpc, indexer: explorer } = sandbox.endpoints;
    if (rpc === undefined || explorer === undefined) {
      throw new Error("the sandbox instance has no node or indexer endpoint");
    }
    atlas = atlasOf(explorer, "eth");

    const info: EvmConfigInfo = {
      status: {
        type: "active",
      },
      chainId: 1,
      name: "Ethereum",
      unit: { name: "ether", code: "ETH", magnitude: 18 },
      gasTracker: {
        type: "ledger",
        compatibility: { eip1559: true },
        explorerId: "eth",
      },
      node: {
        type: "external",
        uri: rpc,
      },
      explorer: {
        type: "ledger",
        explorerId: "eth",
      },
      // The `ledger` explorer and gas tracker are the sandbox's Atlas
      ledgerExplorerUri: explorer,
      supportedTokens: ["erc721", "erc1155"],
    };
    LiveConfig.setConfig({
      config_currency_ethereum: {
        type: "object",
        default: info,
      },
    });
    setAccountModuleCurrencies(() => accountModuleCurrencies(ethereum.id));

    // USDC is the mainnet token the sandbox preloads at its address
    restoreTokens = swapTokens(ethereum.id, [USDC_ON_ETHEREUM]);

    closeGuard = forbidRemoteRequests();

    const { currencyBridge, accountBridge, getAddress } = await getBridges(signer);
    const { address } = await getAddress("", {
      path: "44'/60'/0'/0/0",
      currency: ethereum,
      derivationMode: "",
    });

    const scenarioAccount = makeAccount(address, ethereum);

    provider = new ethers.JsonRpcProvider(rpc);

    // The chain starts with the dealer only: the account gets its ETH and its USDC (a preloaded mainnet token) by airdrop
    await sandbox.airdrop(address, ETH_AIRDROP);
    await sandbox.airdrop(address, USDC_AIRDROP, USDC_ON_ETHEREUM.contractAddress);
    // The first sync must see both airdrops, and the first transaction a gas tracker that has seen them
    await atlas.waitForBlock(await provider.getBlockNumber());
    await atlas.waitForGasTracker();

    return {
      currencyBridge,
      accountBridge,
      account: scenarioAccount,
    };
  },
  beforeAll: account => {
    expect(account.balance.toFixed()).toBe(ethers.parseEther("10000").toString());
    expect(account.subAccounts?.[0].type).toBe("TokenAccount");
    expect(account.subAccounts?.[0].balance.toFixed()).toBe(
      ethers.parseUnits("100", USDC_ON_ETHEREUM.units[0].magnitude).toString(),
    );
    expect(account.nfts?.length).toBe(0);
  },
  getTransactions: address => makeScenarioTransactions({ address }),
  mockIndexer: async (_account, optimistic) => {
    const receipt = await provider.waitForTransaction(optimistic.hash, 1, 60_000);
    if (receipt === null) throw new Error(`${optimistic.hash} is not in a block after 60 s`);
    await atlas.waitForBlock(receipt.blockNumber);
  },
  afterAll: account => {
    expect(account.subAccounts?.length).toBe(1);
    expect(account.subAccounts?.[0].balance.toFixed()).toBe(
      ethers.parseUnits("20", USDC_ON_ETHEREUM.units[0].magnitude).toString(),
    );
    expect(account.nfts?.length).toBe(0);
    // The ETH airdrop (IN), the USDC airdrop (NONE on the parent account), then the three sends
    expect(account.operations.length).toBe(5);
  },
  teardown: async () => {
    closeGuard?.();
    closeGuard = null;
    restoreTokens?.();
    restoreTokens = null;
    await sandbox?.down();
    sandbox = undefined;
  },
};
