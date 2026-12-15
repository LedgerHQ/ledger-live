import React from "react";
import { Text } from "react-native";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { I18nWrapper, STAKE_POSITION_COPY } from "../../__tests__/i18nWrapper";
import type { StakePositionState } from "../../types";
import { StakePositionDetails } from "./StakePositionDetails";
import type { StakePositionDetailsProps } from "./StakePositionDetails.types";

type DataProps = Omit<
  StakePositionDetailsProps,
  "onEarnMore" | "onReactivate" | "onSelectExitAction"
>;

const PROPS: DataProps = {
  ticker: "SOL",
  status: "active",
  totalRewards: { crypto: "0.42 SOL", fiat: "$63.00" },
  currentBalance: { crypto: "12.5 SOL", fiat: "$1,875.00" },
  initialDepositCrypto: "12.08 SOL",
  initialDepositFiat: "$1,812.00",
  apy: { value: "7.12%", type: "APY" },
  apyAppearance: "success",
  validator: { name: "Ledger by Figment", imageUrl: "https://validators.example/ledger.png" },
  accountName: "Solana 1",
  exitAction: "deactivate",
  isExitActionPending: false,
  notice: null,
  showEarnMore: true,
  showReactivate: false,
};

function renderDetails(
  overrides: Partial<DataProps> = {},
  { hasReactivateFlow = false }: Readonly<{ hasReactivateFlow?: boolean }> = {},
) {
  const onEarnMore = jest.fn();
  const onReactivate = jest.fn();
  const onSelectExitAction = jest.fn();
  render(
    <StakePositionDetails
      {...PROPS}
      {...overrides}
      onEarnMore={onEarnMore}
      onReactivate={hasReactivateFlow ? onReactivate : undefined}
      onSelectExitAction={onSelectExitAction}
      testID="stake-position-details"
    />,
    { wrapper: I18nWrapper },
  );
  return { onEarnMore, onReactivate, onSelectExitAction };
}

const button = (name: string) => screen.getByRole("button", { name });
const queryButton = (name: string) => screen.queryByRole("button", { name });
const hostsOfType = (type: string) => screen.UNSAFE_root.findAll(node => node.type === type);
const validatorImage = () => screen.getByTestId("stake-position-validator-image").props;
const REWARDS_HEADLINE = { value: 63, formatter: jest.fn(), hidden: false };

describe("StakePositionDetails (native)", () => {
  it.each<[StakePositionState, string]>([
    ["active", "Active"],
    ["activating", "Activating"],
    ["deactivating", "Deactivating"],
    ["inactive", "Deactivated"],
  ])("should show the %s status as %p", (status, label) => {
    renderDetails({ status });

    expect(screen.getByText(label)).toBeTruthy();
  });

  it("should show the rewards, the balance, the APY, the account and the validator", () => {
    renderDetails({ accountIcon: <Text>account-icon</Text> });

    expect(screen.getByText(STAKE_POSITION_COPY.details.totalRewards)).toBeTruthy();
    expect(screen.getByText("0.42 SOL")).toBeTruthy();
    expect(screen.getByText("12.5 SOL")).toBeTruthy();
    expect(screen.getByText(STAKE_POSITION_COPY.details.currentBalance)).toBeTruthy();
    expect(screen.getByText("7.12% APY")).toBeTruthy();
    expect(screen.getByText("Solana 1")).toBeTruthy();
    expect(screen.getByText("account-icon")).toBeTruthy();
    expect(screen.getByText("Ledger by Figment")).toBeTruthy();
  });

  it("should show no initial deposit row, like its design, even when the backend sends it", () => {
    renderDetails();

    expect(screen.queryByText(STAKE_POSITION_COPY.details.initialDeposit)).toBeNull();
    expect(screen.queryByText("12.08 SOL")).toBeNull();
  });

  it("should hide the APY row when the position has no rate", () => {
    renderDetails({ apy: undefined });

    expect(screen.queryByText(STAKE_POSITION_COPY.details.apy)).toBeNull();
  });

  it("should name the type of the rate the backend sends", () => {
    renderDetails({ apy: { value: "5.45%", type: "APR" } });

    expect(screen.getByText("5.45% APR")).toBeTruthy();
    expect(screen.queryByText("5.45% APY")).toBeNull();
  });

  it("should hide the rewards when they are unknown", () => {
    renderDetails({ totalRewards: undefined });

    expect(screen.queryByText(STAKE_POSITION_COPY.details.totalRewards)).toBeNull();
  });

  it("should hide the account and the validator rows without them", () => {
    renderDetails({ accountName: undefined, validator: undefined });

    expect(screen.queryByText(STAKE_POSITION_COPY.details.account)).toBeNull();
    expect(screen.queryByText(STAKE_POSITION_COPY.details.validator)).toBeNull();
  });

  it("should offer to deactivate the position next to Earn more", () => {
    renderDetails({ exitAction: "deactivate" });

    expect(button("Deactivate")).toBeEnabled();
    expect(button("Earn more")).toBeEnabled();
    expect(queryButton("Withdraw")).toBeNull();
  });

  it("should offer to withdraw the position, without Earn more when it is not offered", () => {
    renderDetails({ status: "inactive", exitAction: "withdraw", showEarnMore: false });

    expect(button("Withdraw")).toBeEnabled();
    expect(queryButton("Deactivate")).toBeNull();
    expect(queryButton("Earn more")).toBeNull();
  });

  it("should disable the exit, but not Earn more, while the exit waits", () => {
    renderDetails({ isExitActionPending: true });

    expect(button("Deactivate")).toBeDisabled();
    expect(button("Earn more")).toBeEnabled();
  });

  it("should hand the exit of the position to the app", () => {
    const { onSelectExitAction, onEarnMore } = renderDetails();

    fireEvent.press(button("Deactivate"));

    expect(onSelectExitAction).toHaveBeenCalledWith("deactivate");
    expect(onEarnMore).not.toHaveBeenCalled();
  });

  it("should hand Earn more to the app", () => {
    const { onSelectExitAction, onEarnMore } = renderDetails();

    fireEvent.press(button("Earn more"));

    expect(onEarnMore).toHaveBeenCalledTimes(1);
    expect(onSelectExitAction).not.toHaveBeenCalled();
  });

  describe("Reactivate", () => {
    const deactivated = {
      status: "inactive",
      exitAction: "withdraw",
      showEarnMore: false,
      showReactivate: true,
    } as const;

    it("should offer to reactivate a deactivated position next to Withdraw", () => {
      renderDetails(deactivated, { hasReactivateFlow: true });

      expect(button("Reactivate")).toBeEnabled();
      expect(button("Withdraw")).toBeEnabled();
    });

    it("should hand Reactivate to the app", () => {
      const { onReactivate, onSelectExitAction } = renderDetails(deactivated, {
        hasReactivateFlow: true,
      });

      fireEvent.press(button("Reactivate"));

      expect(onReactivate).toHaveBeenCalledTimes(1);
      expect(onSelectExitAction).not.toHaveBeenCalled();
    });

    it("should not offer it when the app has no flow to reactivate", () => {
      renderDetails(deactivated);

      expect(queryButton("Reactivate")).toBeNull();
    });

    it("should not offer it on a position that is not deactivated", () => {
      renderDetails({ showReactivate: false }, { hasReactivateFlow: true });

      expect(queryButton("Reactivate")).toBeNull();
    });
  });

  it("should lead with the rewards in counter value, with the crypto amount below", () => {
    renderDetails({ rewardsHeadline: REWARDS_HEADLINE });

    expect(hostsOfType("AmountDisplay")[0]?.props).toMatchObject({ value: 63, hidden: false });
    expect(screen.getByText("0.42 SOL")).toBeTruthy();
  });

  it("should lead with the rewards in crypto when there is no counter value", () => {
    renderDetails({ totalRewards: { crypto: "0.42 SOL" }, rewardsHeadline: undefined });

    expect(screen.getByText(STAKE_POSITION_COPY.details.totalRewards)).toBeTruthy();
    expect(screen.getByText("0.42 SOL")).toBeTruthy();
    expect(hostsOfType("AmountDisplay")).toHaveLength(0);
  });

  it("should keep the exit when the backend sends no balance", () => {
    renderDetails({ currentBalance: undefined });

    expect(screen.queryByText(STAKE_POSITION_COPY.details.currentBalance)).toBeNull();
    expect(button("Deactivate")).toBeEnabled();
  });

  it.each(["success", "gray"] as const)(
    "should show the rate in the %s appearance",
    apyAppearance => {
      renderDetails({ apyAppearance });

      expect(hostsOfType("Tag")[0]?.props).toMatchObject({
        label: "7.12% APY",
        appearance: apyAppearance,
      });
    },
  );

  it("should show the initial of a validator without a logo", () => {
    renderDetails({ validator: { name: "26pV97…c53dJx" } });

    expect(screen.getByText("26pV97…c53dJx")).toBeTruthy();
    expect(validatorImage()).toMatchObject({ src: undefined, fallback: "2" });
  });

  it("should show a disabled Deactivation ongoing button, and no exit, on a deactivating position", () => {
    renderDetails({ status: "deactivating", exitAction: null, notice: null, showEarnMore: false });

    expect(button("Deactivation ongoing")).toBeDisabled();
    expect(queryButton("Deactivate")).toBeNull();
    expect(queryButton("Withdraw")).toBeNull();
    expect(queryButton("Earn more")).toBeNull();
    expect(screen.queryByText(/Deactivation in progress/)).toBeNull();
  });

  it("should show the logo of a validator over https", () => {
    renderDetails({
      validator: { name: "Ledger by Figment", imageUrl: "https://validators.example/ledger.png" },
    });

    expect(validatorImage()).toMatchObject({
      src: "https://validators.example/ledger.png",
      fallback: "L",
    });
  });

  it.each([
    ["an http URL", "http://validators.example/ledger.png"],
    ["a javascript URL", "javascript:alert(1)"],
    ["a data URL", "data:image/png;base64,iVBORw0KGgo="],
    ["a protocol-relative URL", "//validators.example/ledger.png"],
    ["a URL with credentials", "https://user:secret@validators.example/ledger.png"],
  ])("should fall back to the initial of the validator for %s", (_kind, imageUrl) => {
    renderDetails({ validator: { name: "Ledger by Figment", imageUrl } });

    expect(validatorImage()).toMatchObject({ src: undefined, fallback: "L" });
  });

  it.each([
    [
      "missingAuthority",
      "You can't change this position from this account. Another wallet may control it, or a lockup may apply.",
    ],
    ["updating", "This position is updating. Some details may be out of date."],
  ] as const)("should explain the %s notice", (notice, text) => {
    renderDetails({ exitAction: null, notice });

    expect(screen.getByText(text)).toBeTruthy();
  });
});
