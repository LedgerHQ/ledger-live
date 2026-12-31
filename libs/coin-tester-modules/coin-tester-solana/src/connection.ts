import {
  AccountRole,
  address as toAddress,
  appendTransactionMessageInstructions,
  createSolanaRpc,
  createTransactionMessage,
  generateKeyPairSigner,
  getBase64EncodedWireTransaction,
  getSignatureFromTransaction,
  pipe,
  setTransactionMessageFeePayerSigner,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransactionMessageWithSigners,
  type KeyPairSigner,
  type Signature,
} from "@solana/kit";
import { getCreateAccountInstruction } from "@solana-program/system";
import { getInitializeInstructionDataEncoder, STAKE_PROGRAM_ADDRESS } from "@solana-program/stake";

type VoteAccount = { votePubkey: string };

const STAKE_ACCOUNT_SPACE = 200;
const SYSVAR_RENT_ADDRESS = toAddress("SysvarRent111111111111111111111111111111111");
const SYSTEM_PROGRAM_ADDRESS = toAddress("11111111111111111111111111111111");
const CONFIRMATION_POLL_MS = 500;
const CONFIRMATION_ATTEMPTS = 60;

// The RPC of the coin-sandbox instance, known once it is up
let rpcUrl: string | undefined;

export function setSolanaRpc(url: string): void {
  rpcUrl = url;
}

// A fresh client per call, so no blockhash outlives a validator restart
function getRpc() {
  if (rpcUrl === undefined) throw new Error("the Solana RPC is not set: is the sandbox up?");
  return createSolanaRpc(rpcUrl);
}

export let STAKE_ACCOUNT: KeyPairSigner | null = null;
export let VOTE_ACCOUNT: VoteAccount | null = null;

export async function initVoteAccount() {
  const voteAccounts = await getRpc().getVoteAccounts().send();
  VOTE_ACCOUNT = voteAccounts.current[0];
}

async function waitForConfirmation(signature: Signature) {
  const rpc = getRpc();
  for (let attempt = 0; attempt < CONFIRMATION_ATTEMPTS; attempt++) {
    const {
      value: [status],
    } = await rpc.getSignatureStatuses([signature]).send();
    if (status?.err) throw new Error(`transaction ${signature} failed: ${String(status.err)}`);
    if (status?.confirmationStatus === "confirmed" || status?.confirmationStatus === "finalized") {
      return;
    }
    await new Promise(resolve => setTimeout(resolve, CONFIRMATION_POLL_MS));
  }
  throw new Error(`transaction ${signature} was not confirmed`);
}

// Creates the stake account `address` can activate: initialized, not delegated, `address` is staker
// and withdrawer. `payer` funds it and pays the fees.
export async function initStakeAccount(payer: KeyPairSigner, address: string, amount: number) {
  const rpc = getRpc();
  const stakeAccount = await generateKeyPairSigner();
  const authority = toAddress(address);

  const createAccount = getCreateAccountInstruction({
    payer,
    newAccount: stakeAccount,
    lamports: amount,
    space: STAKE_ACCOUNT_SPACE,
    programAddress: STAKE_PROGRAM_ADDRESS,
  });
  const initialize = {
    programAddress: STAKE_PROGRAM_ADDRESS,
    accounts: [
      { address: stakeAccount.address, role: AccountRole.WRITABLE },
      { address: SYSVAR_RENT_ADDRESS, role: AccountRole.READONLY },
    ],
    data: getInitializeInstructionDataEncoder().encode({
      arg0: { staker: authority, withdrawer: authority },
      arg1: { unixTimestamp: 0, epoch: 0, custodian: SYSTEM_PROGRAM_ADDRESS },
    }),
  };

  const { value: latestBlockhash } = await rpc.getLatestBlockhash().send();
  const transaction = await signTransactionMessageWithSigners(
    pipe(
      createTransactionMessage({ version: "legacy" }),
      message => setTransactionMessageFeePayerSigner(payer, message),
      message => setTransactionMessageLifetimeUsingBlockhash(latestBlockhash, message),
      message => appendTransactionMessageInstructions([createAccount, initialize], message),
    ),
  );

  await rpc
    .sendTransaction(getBase64EncodedWireTransaction(transaction), { encoding: "base64" })
    .send();
  await waitForConfirmation(getSignatureFromTransaction(transaction));
  STAKE_ACCOUNT = stakeAccount;
}
