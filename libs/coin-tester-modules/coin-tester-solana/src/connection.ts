import {
  Authorized,
  Connection,
  Keypair,
  PublicKey,
  StakeProgram,
  VoteAccountInfo,
} from "@solana/web3.js";

// The RPC of the coin-sandbox instance, known once it is up
let rpcUrl: string | undefined;

export function setSolanaRpc(url: string): void {
  rpcUrl = url;
}

// Fresh Connection per call to avoid stale blockhash cache across validator restarts
function getConnection() {
  if (rpcUrl === undefined) throw new Error("the Solana RPC is not set: is the sandbox up?");
  return new Connection(rpcUrl, "confirmed");
}
export let STAKE_ACCOUNT: Keypair | null = null;
export let VOTE_ACCOUNT: VoteAccountInfo | null = null;

export async function initVoteAccount() {
  const voteAccounts = await getConnection().getVoteAccounts();
  VOTE_ACCOUNT = voteAccounts.current[0];
}

// Creates the stake account `address` can activate: initialized, not delegated, `address` is staker
// and withdrawer. `payer` funds it and pays the fees.
export async function initStakeAccount(payer: Keypair, address: string, amount: number) {
  const connection = getConnection();
  const stakeAccount = await Keypair.generate();
  STAKE_ACCOUNT = stakeAccount;
  const authority = new PublicKey(address);
  const transaction = StakeProgram.createAccount({
    fromPubkey: payer.publicKey,
    stakePubkey: stakeAccount.publicKey,
    authorized: new Authorized(authority, authority),
    lamports: BigInt(amount),
  });
  const latest = await connection.getLatestBlockhash();
  transaction.feePayer = payer.publicKey;
  transaction.recentBlockhash = latest.blockhash;
  transaction.lastValidBlockHeight = latest.lastValidBlockHeight;
  await transaction.sign(payer, stakeAccount);
  const signature = await connection.sendRawTransaction(
    Buffer.from(await transaction.serialize({ verifySignatures: false })),
  );
  await connection.confirmTransaction({ signature, ...latest });
}
