import { getInitializeInstructionDataEncoder, STAKE_PROGRAM_ADDRESS } from "@solana-program/stake";
import { getCreateAccountInstruction, SYSTEM_PROGRAM_ADDRESS } from "@solana-program/system";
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

const STAKE_ACCOUNT_SPACE = 200n;
const SYSVAR_RENT_ADDRESS = toAddress("SysvarRent111111111111111111111111111111111");
const NO_LOCKUP = { unixTimestamp: 0n, epoch: 0n, custodian: SYSTEM_PROGRAM_ADDRESS };
const CONFIRMATION_POLL_INTERVAL_MS = 500;
const CONFIRMATION_MAX_POLLS = 120;

// The RPC of the coin-sandbox instance, known once it is up
let rpcUrl: string | undefined;

export function setSolanaRpc(url: string): void {
  rpcUrl = url;
}

function getRpc() {
  if (rpcUrl === undefined) throw new Error("the Solana RPC is not set: is the sandbox up?");
  return createSolanaRpc(rpcUrl);
}

export let STAKE_ACCOUNT: KeyPairSigner | null = null;
export let VOTE_ACCOUNT: { votePubkey: string } | null = null;

export async function initVoteAccount() {
  const voteAccounts = await getRpc().getVoteAccounts({ commitment: "confirmed" }).send();
  VOTE_ACCOUNT = voteAccounts.current[0];
}

async function waitForConfirmation(rpc: ReturnType<typeof getRpc>, signature: Signature) {
  for (let poll = 0; poll < CONFIRMATION_MAX_POLLS; poll++) {
    const { value } = await rpc.getSignatureStatuses([signature]).send();
    const [status] = value;
    if (status?.err) throw new Error(`transaction ${signature} failed`);
    if (status?.confirmationStatus === "confirmed" || status?.confirmationStatus === "finalized") {
      return;
    }
    await new Promise(resolve => setTimeout(resolve, CONFIRMATION_POLL_INTERVAL_MS));
  }
  throw new Error(`transaction ${signature} was not confirmed`);
}

// Creates the stake account `address` can activate: initialized, not delegated, `address` is staker
// and withdrawer. `payer` funds it and pays the fees.
export async function initStakeAccount(payer: KeyPairSigner, address: string, amount: number) {
  const rpc = getRpc();
  const stakeAccount = await generateKeyPairSigner();
  STAKE_ACCOUNT = stakeAccount;
  const authority = toAddress(address);

  const { value: latest } = await rpc.getLatestBlockhash({ commitment: "confirmed" }).send();
  const message = pipe(
    createTransactionMessage({ version: "legacy" }),
    transactionMessage => setTransactionMessageFeePayerSigner(payer, transactionMessage),
    transactionMessage => setTransactionMessageLifetimeUsingBlockhash(latest, transactionMessage),
    transactionMessage => {
      return appendTransactionMessageInstructions(
        [
          getCreateAccountInstruction({
            payer,
            newAccount: stakeAccount,
            lamports: amount,
            space: STAKE_ACCOUNT_SPACE,
            programAddress: STAKE_PROGRAM_ADDRESS,
          }),
          {
            programAddress: STAKE_PROGRAM_ADDRESS,
            accounts: [
              { address: stakeAccount.address, role: AccountRole.WRITABLE },
              { address: SYSVAR_RENT_ADDRESS, role: AccountRole.READONLY },
            ],
            data: getInitializeInstructionDataEncoder().encode({
              arg0: { staker: authority, withdrawer: authority },
              arg1: NO_LOCKUP,
            }),
          },
        ],
        transactionMessage,
      );
    },
  );
  const transaction = await signTransactionMessageWithSigners(message);
  await rpc
    .sendTransaction(getBase64EncodedWireTransaction(transaction), { encoding: "base64" })
    .send();
  await waitForConfirmation(rpc, getSignatureFromTransaction(transaction));
}
