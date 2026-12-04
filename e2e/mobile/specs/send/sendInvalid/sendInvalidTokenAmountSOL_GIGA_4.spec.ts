import { TokenAccount } from "@ledgerhq/live-e2e-shared/enum/Account";
import { runSendInvalidTokenAmountTest } from "@e2e/specs/send/send";

const transaction = new Transaction({
  accountToDebit: TokenAccount.SOL_GIGA_4,
  accountToCredit: TokenAccount.SOL_GIGA_1,
  amount: "0.5",
  memoTag: "noTag",
});
runSendInvalidTokenAmountTest({
  transaction,
  expectedErrorMessage: new RegExp(
    String.raw`Add \d+\.\d+ SOL to pay the \d+\.\d+ SOL fee, with \d+\.\d+ SOL kept in reserve\.`,
  ),
  tmsLinks: ["B2CQA-3058"],
  tags: ["@NanoSP", "@LNS", "@NanoX", "@Stax", "@Flex", "@NanoGen5", "@solana", "@family-solana"],
});
