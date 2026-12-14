import { renderHook } from "@testing-library/react";
import { receiveTestWrapper } from "../__tests__/receiveTestStore";
import { useReceiveAddressCopy } from "./useReceiveAddressCopy";

describe("useReceiveAddressCopy", () => {
  it("should name the asset received and its network", () => {
    const { result } = renderHook(
      () => useReceiveAddressCopy({ assetTicker: "USDC", networkName: "Ethereum" }),
      { wrapper: receiveTestWrapper() },
    );

    expect(result.current).toEqual({
      title: "Receive USDC",
      networkLabel: "Ethereum network",
      closeLabel: "Close",
      backLabel: "Back",
      selectAddressTitle: "Select address",
      addressOptionLabels: { transparent: "Public address", shielded: "Private address" },
      errorTitle: "We couldn't load this address",
      errorDescription: "Check your internet connection, then try again.",
      retryLabel: "Retry",
      copyLabel: "Copy",
      copiedLabel: "Copied",
      shareLabel: "Share",
      verifyLabel: "Verify",
      verifyHintMessage: "Verify your address on your Ledger device before sharing",
      verifyHintGotIt: "Got it",
      noticeTexts: {
        utxo: "For privacy reasons, a new address is generated after each transaction. The previous ones remain valid.",
        taproot: "Make sure the sender supports Taproot addresses before sending.",
        dashStaking: "Don't use this address to receive staking rewards.",
        tronInactiveAccount: "Send at least 0.1 TRX to this address first to activate it.",
        tezosDelegation:
          "Funds received on a delegated account are added to the staked amount. Choose another account if you want to avoid this.",
        zcashPrivateNotEnabled:
          "Private (shielded) receiving isn't enabled on this account yet. Enable it from the account page to get a private address.",
        hederaTokenAssociation:
          "In order to receive HTS tokens, your account needs to be associated. If you did not already associate your account with the HTS token that you want to receive, start the token association flow.",
        xrpAddToken: "To receive a new XRPL token, add it to your account first.",
        unverifiableAddress:
          "Your Ledger device can't display this address. Check it on the explorer before sharing it.",
      },
      gateActionLabels: {
        associateToken: "Associate token",
        addToken: "Add token",
      },
      learnMoreLabel: "Learn more",
      continueLabel: "Continue",
      helpCardTitle: "Need support? Get help",
      helpTitle: "Get help",
      helpQuestions: {
        receiveFromExchange: "How to receive from exchanges?",
        receiveSecurely: "How to receive securely?",
      },
      memoTitle: "Need a Tag/Memo?",
      memoDescription:
        "You might need a Tag/Memo for receiving this asset from an exchange. You can use any combination of numbers like 1234.",
      memoGotIt: "Got it",
      gates: {
        onboarding: {
          title: "Set up your account first",
          description:
            "Your account must be onboarded on the Ethereum network before it can receive funds.",
          actionLabel: "Onboard account",
        },
        activation: {
          title: "Add USDC to your account first",
          description:
            "Your account must enable USDC on the Ethereum network before it can receive it. This may cost a small network fee.",
          actionLabel: "Add USDC",
        },
      },
      sanctionedTitle: "Keeping you safe",
      sanctionedDescription: expect.any(Function),
    });
  });

  it("should name the sanctioned address in its description", () => {
    const { result } = renderHook(
      () => useReceiveAddressCopy({ assetTicker: "USDC", networkName: "Ethereum" }),
      { wrapper: receiveTestWrapper() },
    );

    expect(result.current.sanctionedDescription("0xabc")).toBe(
      "This transaction involves a sanctioned wallet address and cannot be processed.\n0xabc",
    );
  });
});
