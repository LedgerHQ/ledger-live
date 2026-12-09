/* eslint-disable @typescript-eslint/no-redeclare */

import { Infer, enums, array, type, nullable, string } from "superstruct";
import { IntegerFromRpc } from "../validators/numeric";
import { PublicKeyFromString } from "../validators/pubkey";

export type VoteAccountType = Infer<typeof VoteAccountType>;
export const VoteAccountType = enums(["vote"]);

export type AuthorizedVoter = Infer<typeof AuthorizedVoter>;
export const AuthorizedVoter = type({
  authorizedVoter: PublicKeyFromString,
  epoch: IntegerFromRpc,
});

export type PriorVoter = Infer<typeof PriorVoter>;
export const PriorVoter = type({
  authorizedPubkey: PublicKeyFromString,
  epochOfLastAuthorizedSwitch: IntegerFromRpc,
  targetEpoch: IntegerFromRpc,
});

export type EpochCredits = Infer<typeof EpochCredits>;
export const EpochCredits = type({
  epoch: IntegerFromRpc,
  credits: string(),
  previousCredits: string(),
});

export type Vote = Infer<typeof Vote>;
export const Vote = type({
  slot: IntegerFromRpc,
  confirmationCount: IntegerFromRpc,
});

export type VoteAccountInfo = Infer<typeof VoteAccountInfo>;
export const VoteAccountInfo = type({
  authorizedVoters: array(AuthorizedVoter),
  authorizedWithdrawer: PublicKeyFromString,
  commission: IntegerFromRpc,
  epochCredits: array(EpochCredits),
  lastTimestamp: type({
    slot: IntegerFromRpc,
    timestamp: IntegerFromRpc,
  }),
  nodePubkey: PublicKeyFromString,
  priorVoters: array(PriorVoter),
  rootSlot: nullable(IntegerFromRpc),
  votes: array(Vote),
});

export type VoteAccount = Infer<typeof VoteAccount>;
export const VoteAccount = type({
  type: VoteAccountType,
  info: VoteAccountInfo,
});
