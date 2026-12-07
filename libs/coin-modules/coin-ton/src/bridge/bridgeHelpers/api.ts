import network from "@ledgerhq/live-network";
import { Address } from "@ton/ton";
import type { TonCoinConfig } from "../../config";
import { getMaxTxQuery, getNodeUrl } from "../../tuning";
import {
  TonAccountInfo,
  TonFee,
  TonJettonTransfer,
  TonJettonWallet,
  TonResponseAccountInfo,
  TonResponseEstimateFee,
  TonResponseJettonTransfer,
  TonResponseJettonWallets,
  TonResponseMasterchainInfo,
  TonResponseMessage,
  TonResponseWalletInfo,
  TonTransactionsList,
} from "./api.types";

const fetch = async <T>(config: TonCoinConfig, path: string): Promise<T> => {
  const url = `${getNodeUrl(config)}${path}`;

  const { data } = await network<T>({
    method: "GET",
    url,
  });

  return data;
};

const send = async <T>(config: TonCoinConfig, path: string, data: Record<string, unknown>) => {
  const url = `${getNodeUrl(config)}${path}`;

  const { data: dataResponse } = await network<T>({
    method: "POST",
    url,
    data: JSON.stringify(data),
    headers: { "Content-Type": "application/json" },
  });

  return dataResponse;
};

export async function fetchLastBlockNumber(config: TonCoinConfig): Promise<number> {
  const data = await fetch<TonResponseMasterchainInfo>(config, "/masterchainInfo");
  return data.last.seqno;
}

export async function fetchTransactions(
  config: TonCoinConfig,
  addr: string,
  opts?: { startLt?: string; endLt?: string },
): Promise<TonTransactionsList> {
  const address = Address.parse(addr);
  const urlAddr = address.toString({ bounceable: false, urlSafe: true });
  let url = `/transactions?account=${urlAddr}&limit=${getMaxTxQuery(config)}`;
  if (opts?.startLt) url += `&start_lt=${opts.startLt}`;
  if (opts?.endLt) url += `&end_lt=${opts.endLt}`;
  return await fetch<TonTransactionsList>(config, url);
}

export async function fetchAccountInfo(
  config: TonCoinConfig,
  addr: string,
): Promise<TonAccountInfo> {
  const address = Address.parse(addr);
  const urlAddr = address.toString({ bounceable: false, urlSafe: true });
  const data = await fetch<TonResponseAccountInfo>(config, `/account?address=${urlAddr}`);
  if (data.status === "uninit" || data.status === "nonexist") {
    return {
      balance: data.balance,
      last_transaction_lt: data.last_transaction_lt,
      last_transaction_hash: data.last_transaction_hash,
      status: data.status,
      seqno: 0,
    };
  }
  const { seqno } = await fetch<TonResponseWalletInfo>(config, `/wallet?address=${urlAddr}`);
  return {
    balance: data.balance,
    last_transaction_lt: data.last_transaction_lt,
    last_transaction_hash: data.last_transaction_hash,
    status: data.status,
    seqno: seqno || 0,
  };
}

export async function fetchJettonTransactions(
  config: TonCoinConfig,
  addr: string,
  opts?: {
    jettonMaster?: string;
    startLt?: string;
    endLt?: string;
  },
): Promise<TonJettonTransfer[]> {
  const address = Address.parse(addr);
  const urlAddr = address.toString({ bounceable: false, urlSafe: true });
  let url = `/jetton/transfers?address=${urlAddr}&limit=${getMaxTxQuery(config)}`;
  if (opts?.jettonMaster) url += `&jetton_master=${opts.jettonMaster}`;
  if (opts?.startLt) url += `&start_lt=${opts.startLt}`;
  if (opts?.endLt) url += `&end_lt=${opts.endLt}`;
  return (await fetch<TonResponseJettonTransfer>(config, url)).jetton_transfers;
}

export async function fetchJettonWallets(
  config: TonCoinConfig,
  opts?: {
    address?: string;
    jettonMaster?: string;
  },
): Promise<TonJettonWallet[]> {
  let url = `/jetton/wallets?limit=${getMaxTxQuery(config)}`;
  if (opts?.jettonMaster) url += `&jetton_address=${opts.jettonMaster}`;
  if (opts?.address) {
    const address = Address.parse(opts.address);
    const urlAddr = address.toString({ bounceable: false, urlSafe: true });
    url += `&owner_address=${urlAddr}`;
  }
  return (await fetch<TonResponseJettonWallets>(config, url)).jetton_wallets;
}

export async function estimateFee(
  config: TonCoinConfig,
  address: string,
  body: string,
  initCode?: string,
  initData?: string,
): Promise<TonFee> {
  return (
    await send<TonResponseEstimateFee>(config, "/estimateFee", {
      address,
      body,
      init_code: initCode,
      init_data: initData,
      ignore_chksig: true,
    })
  ).source_fees;
}

export async function broadcastTx(config: TonCoinConfig, bocBase64: string): Promise<string> {
  return (await send<TonResponseMessage>(config, "/message", { boc: bocBase64 })).message_hash;
}

export async function fetchAdjacentTransactions(
  config: TonCoinConfig,
  txHash: string,
  dir: "in" | "out" = "in",
): Promise<TonTransactionsList> {
  const url = `/adjacentTransactions?hash=${encodeURIComponent(txHash)}&direction=${dir}`;
  return await fetch<TonTransactionsList>(config, url);
}
