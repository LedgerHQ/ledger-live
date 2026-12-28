import React from "react";
import {
  DescriptionItem,
  DescriptionItemLabel,
  DescriptionItemLeading,
  DescriptionItemTrailing,
  DescriptionItemValue,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuGroup,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuItem,
  TooltipTrigger,
  TooltipContent,
  Tooltip,
  Spinner,
} from "@ledgerhq/lumen-ui-react";
import { ChevronDown, Information, Check } from "@ledgerhq/lumen-ui-react/symbols";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import { useTranslation } from "react-i18next";
import { useSendFlowData } from "../../../../context/SendFlowContext";
import { sendFeatures } from "@ledgerhq/live-common/bridge/descriptor/send/features";
import {
  getAccountCurrency,
  getMainAccount,
} from "@ledgerhq/ledger-wallet-framework/account/helpers";
import type { FeeSelectorOption, SponsoredFeeDisplay } from "../../types";
import { SponsoredFeeNudge, type SponsoredFeeNudgeProps } from "./SponsoredFeeNudge";

type FeesDisplay = Readonly<{
  label: string;
  value: string;
  /** Native fee amount shown after `value`, set only when fees are read-only. */
  secondaryValue: string | null;
  strategyLabel: string;
}>;

type FeesSelector = Readonly<{
  options: readonly FeeSelectorOption[];
  selectedId: string;
  canOpen: boolean;
}>;

type NetworkFeesMenuProps = Readonly<{
  display: FeesDisplay;
  feeSelector: FeesSelector;
  sponsoredNudge?: SponsoredFeeNudgeProps;
  sponsoredFee?: SponsoredFeeDisplay | null;
  /** The eligibility check is out: a spinner replaces the value and the row stays closed. */
  feesPending?: boolean;
}>;

function SponsoredFeeValue({ fee }: Readonly<{ fee: SponsoredFeeDisplay }>) {
  return (
    <span className="flex items-center gap-4">
      {fee.feeAsset ? (
        <CryptoIcon ledgerId={fee.feeAsset.ledgerId} ticker={fee.feeAsset.ticker} size={16} />
      ) : null}
      {fee.originalValue ? (
        <span
          className="body-3 text-muted line-through"
          data-testid="send-sponsored-fee-original-value"
        >
          {fee.originalValue}
        </span>
      ) : null}
      <span className="body-3-semi-bold text-base" data-testid="send-sponsored-fee-value">
        {fee.value}
      </span>
      {fee.secondaryValue ? (
        <span className="body-3 text-muted" data-testid="send-sponsored-fee-secondary-value">
          {fee.secondaryValue}
        </span>
      ) : null}
    </span>
  );
}

type FeesValueRowProps = Readonly<{
  label: string;
  informationIcon: React.ReactNode;
  value: string;
  secondaryValue: string | null;
  sponsoredNudge?: SponsoredFeeNudgeProps;
  sponsoredFee?: SponsoredFeeDisplay | null;
  feesPending?: boolean;
}>;

function FeeAmount({
  value,
  secondaryValue,
  sponsoredFee,
}: Readonly<{
  value: string;
  secondaryValue: string | null;
  sponsoredFee?: SponsoredFeeDisplay | null;
}>) {
  if (sponsoredFee) {
    return <SponsoredFeeValue fee={sponsoredFee} />;
  }

  return (
    <>
      <span className="body-3-semi-bold text-base">{value}</span>
      {secondaryValue ? <span className="body-3 text-muted">{secondaryValue}</span> : null}
    </>
  );
}

function StaticFeeValue({
  value,
  secondaryValue,
  sponsoredFee,
  feesPending,
}: Readonly<{
  value: string;
  secondaryValue: string | null;
  sponsoredFee?: SponsoredFeeDisplay | null;
  feesPending?: boolean;
}>) {
  if (feesPending) {
    return (
      <span data-testid="send-network-fees-spinner" className="flex items-center">
        <Spinner size={16} />
      </span>
    );
  }
  if (sponsoredFee) {
    return <SponsoredFeeValue fee={sponsoredFee} />;
  }
  return (
    <>
      <DescriptionItemValue>{value}</DescriptionItemValue>
      {secondaryValue ? <span className="body-3 text-muted">{secondaryValue}</span> : null}
    </>
  );
}

function FeesValueRow({
  label,
  informationIcon,
  value,
  secondaryValue,
  sponsoredNudge,
  sponsoredFee,
  feesPending,
}: FeesValueRowProps) {
  return (
    <DescriptionItem size="sm" data-testid="send-network-fees-row" className="items-center py-16">
      <DescriptionItemLeading>
        <DescriptionItemLabel>{label}</DescriptionItemLabel>
        {informationIcon}
      </DescriptionItemLeading>
      <DescriptionItemTrailing>
        {sponsoredNudge?.available ? (
          <button
            type="button"
            onClick={sponsoredNudge.onOpen}
            className="flex cursor-pointer flex-col items-end gap-4 transition-colors hover:opacity-70"
            data-testid="send-fee-payment-entry"
          >
            <SponsoredFeeNudge {...sponsoredNudge} />
            <span className="flex items-center gap-4">
              <FeeAmount
                value={value}
                secondaryValue={secondaryValue}
                sponsoredFee={sponsoredFee}
              />
              <ChevronDown size={16} className="text-muted" />
            </span>
          </button>
        ) : (
          <StaticFeeValue
            value={value}
            secondaryValue={secondaryValue}
            sponsoredFee={sponsoredFee}
            feesPending={feesPending}
          />
        )}
      </DescriptionItemTrailing>
    </DescriptionItem>
  );
}

export function NetworkFeesMenu({
  display,
  feeSelector,
  sponsoredNudge,
  sponsoredFee,
  feesPending,
}: NetworkFeesMenuProps) {
  const {
    label: feesLabel,
    value: feesValue,
    secondaryValue: feesSecondaryValue,
    strategyLabel: feesStrategyLabel,
  } = display;
  const { options, selectedId, canOpen } = feeSelector;
  const { t } = useTranslation();
  const { state } = useSendFlowData();
  const { account, parentAccount } = state.account;
  const { transaction, status } = state.transaction;

  if (!account || !transaction) {
    return null;
  }

  const mainAccount = getMainAccount(account, parentAccount ?? undefined);
  const currency = getAccountCurrency(mainAccount);

  const strategyOptions = options.filter(
    option => option.kind === "preset" || option.kind === "default",
  );
  const customOption = options.find(option => option.kind === "custom");
  const coinControlOption = options.find(option => option.kind === "coinControl");

  const networkFeesInfo = sendFeatures.getNetworkFeesInfo(currency, { transaction, status });
  const networkFeesDescription = networkFeesInfo
    ? t(`newSendFlow.${networkFeesInfo.translationKey}.description`, networkFeesInfo.values)
    : t("newSendFlow.feesPaid");

  const informationIcon = (
    <Tooltip>
      <TooltipTrigger asChild>
        <Information size={16} className="text-muted" />
      </TooltipTrigger>
      <TooltipContent>
        <p>{sponsoredFee ? sponsoredFee.description : networkFeesDescription}</p>
      </TooltipContent>
    </Tooltip>
  );

  // A sponsored fee is priced by its provider, so the strategy presets don't apply to it; while
  // one is offered, the fee value opens the fee payment step instead of the strategy menu.
  if (!canOpen || feesPending || sponsoredFee || sponsoredNudge?.available) {
    return (
      <FeesValueRow
        label={feesLabel}
        informationIcon={informationIcon}
        value={feesValue}
        secondaryValue={feesSecondaryValue}
        sponsoredNudge={sponsoredNudge}
        sponsoredFee={sponsoredFee}
        feesPending={feesPending}
      />
    );
  }

  return (
    <DescriptionItem size="sm" data-testid="send-network-fees-row" className="items-center py-16">
      <DescriptionItemLeading>
        <DescriptionItemLabel>{feesLabel}</DescriptionItemLabel>
        {informationIcon}
      </DescriptionItemLeading>
      <DescriptionItemTrailing>
        <Menu>
          <MenuTrigger
            render={
              <button
                type="button"
                className="flex items-center gap-4 transition-colors hover:opacity-70 cursor-pointer"
                data-testid="send-network-fees-menu-trigger"
              >
                <span className="body-3-semi-bold text-base">
                  {feesValue} • <span>{feesStrategyLabel}</span>
                </span>
                <ChevronDown size={16} className="text-muted" />
              </button>
            }
          />
          <MenuContent className="pointer-events-auto w-256" side="top">
            <MenuGroup>
              <MenuLabel>{feesLabel}</MenuLabel>
              {strategyOptions.length > 0 ? (
                <MenuRadioGroup
                  value={selectedId}
                  onValueChange={id => {
                    const option = options.find(o => o.id === id);
                    option?.onSelect();
                  }}
                >
                  {strategyOptions.map(option => (
                    <MenuRadioItem
                      key={option.id}
                      value={option.id}
                      closeOnClick
                      className="cursor-pointer"
                      data-testid={`send-fees-preset-${option.id}`}
                    >
                      <div className="flex flex-col">
                        <span className="text-base">{option.label}</span>
                        {option.sublabel ? (
                          <span className="body-3 text-muted">{option.sublabel}</span>
                        ) : null}
                      </div>
                    </MenuRadioItem>
                  ))}
                </MenuRadioGroup>
              ) : null}
              {strategyOptions.length > 0 && (customOption || coinControlOption) ? (
                <MenuSeparator />
              ) : null}
              {customOption ? (
                <MenuItem
                  className="cursor-pointer"
                  data-testid="send-custom-fees-menu-item"
                  onClick={() => {
                    customOption.onSelect();
                  }}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-base">{customOption.label}</span>
                    {customOption.selected ? <Check size={16} /> : null}
                  </div>
                </MenuItem>
              ) : null}
              {coinControlOption ? (
                <MenuItem
                  className="cursor-pointer"
                  data-testid="send-coin-control-fees-menu-item"
                  onClick={() => {
                    coinControlOption.onSelect();
                  }}
                >
                  {coinControlOption.label}
                </MenuItem>
              ) : null}
            </MenuGroup>
          </MenuContent>
        </Menu>
      </DescriptionItemTrailing>
    </DescriptionItem>
  );
}
