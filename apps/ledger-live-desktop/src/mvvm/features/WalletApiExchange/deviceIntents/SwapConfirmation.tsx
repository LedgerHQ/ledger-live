import React, { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useFeature } from "@features/platform-feature-flags";
import { CryptoIcon } from "@ledgerhq/crypto-icons";
import type { CompleteExchangeIntentJobState } from "@ledgerhq/live-common/exchange/intents/index";
import { getNoticeType, getProviderName } from "@ledgerhq/live-common/exchange/swap/utils/index";
import { isExchangeSwap } from "@ledgerhq/live-common/exchange/types";
import { getProviderIconUrl } from "@ledgerhq/live-common/icons/providers/providers";
import { TrackScreen } from "@shared/analytics-react";
import { DeviceActionContent } from "LLD/components/DeviceActionContent";
import { urls } from "~/config/urls";
import { useGetSwapTrackingProperties } from "~/renderer/screens/exchange/Swap2/utils";
import { ExchangeLink, SwapTermsFooter } from "./SwapTermsFooter";
import { useSwapSummaryViewModel, type SwapSummaryProps } from "./useSwapSummaryViewModel";
import type { ExchangeExtraProps } from "./definitions";

type Field =
  | "amountSent"
  | "amountReceived"
  | "fees"
  | "sourceAccount"
  | "targetAccount"
  | "provider";

function SummaryRow({
  field,
  value,
  icon,
}: Readonly<{ field: Field; value: string; icon?: ReactNode }>) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-12">
      <dt className="shrink-0 body-2 text-muted">{t(`DeviceAction.swap2.${field}`)}</dt>
      <dd
        className="flex min-w-0 items-center gap-4 text-end body-2-semi-bold text-base"
        data-testid={field}
      >
        {icon}
        <span className="break-all" title={value}>
          {value}
        </span>
      </dd>
    </div>
  );
}

function SwapSummary(props: SwapSummaryProps) {
  const {
    exchange: { fromCurrency, toCurrency },
    provider,
  } = props;
  const { amountSent, amountReceived, fees, sourceAccount, targetAccount } =
    useSwapSummaryViewModel(props);
  return (
    <dl className="flex w-full flex-col gap-12" data-testid="device-swap-summary">
      <SummaryRow field="amountSent" value={amountSent} />
      {amountReceived && <SummaryRow field="amountReceived" value={amountReceived} />}
      <SummaryRow
        field="provider"
        value={getProviderName(provider) || provider}
        icon={
          <img
            className="size-24"
            alt=""
            src={getProviderIconUrl({ name: provider, boxed: true })}
          />
        }
      />
      <SummaryRow field="fees" value={fees} />
      <SummaryRow
        field="sourceAccount"
        value={sourceAccount}
        icon={<CryptoIcon ledgerId={fromCurrency.id} ticker={fromCurrency.ticker} size={24} />}
      />
      <SummaryRow
        field="targetAccount"
        value={targetAccount}
        icon={<CryptoIcon ledgerId={toCurrency.id} ticker={toCurrency.ticker} size={24} />}
      />
    </dl>
  );
}

type Props = ExchangeExtraProps &
  Readonly<{
    state: Extract<CompleteExchangeIntentJobState, { type: "awaiting-confirmation" }>;
  }>;

export function SwapConfirmation({ state, request }: Props) {
  const { t } = useTranslation();
  const tracking = useGetSwapTrackingProperties();
  const flag = useFeature("ptxSwapDetailedView");
  const detailed = !!flag?.enabled;
  const exchange = request && isExchangeSwap(request.exchange) ? request.exchange : undefined;
  const { deviceModelId, estimatedFees, sponsored } = state;
  const provider = state.provider.toLowerCase();
  const notice = getNoticeType(provider);
  const noticeKey = detailed ? "notice" : "simpleViewNotice";

  return (
    <div className="flex w-full flex-col items-center gap-24 overflow-y-auto">
      <TrackScreen
        category="Swap"
        name="ModalStep-summary"
        sourcecurrency={exchange?.fromCurrency.name}
        targetcurrency={exchange?.toCurrency.name}
        provider={provider}
        ptxSwapDetailedViewVariant={
          flag?.params?.variant === "B" ? "ptxNoDrawerDetails" : "ptxDrawerDetails"
        }
        {...tracking}
      />
      <DeviceActionContent
        action="continue"
        deviceModelId={deviceModelId}
        title={t("DeviceAction.swap.confirm")}
        description={
          <>
            {t(`DeviceAction.swap.${noticeKey}.${notice.message}`, {
              providerName: getProviderName(provider),
            })}
            {detailed && notice.learnMore && (
              <>
                {" "}
                <ExchangeLink href={urls.swap.learnMore}>{t("common.learnMore")}</ExchangeLink>
              </>
            )}
          </>
        }
        testID="wallet-api-exchange-confirm-prompt"
      />
      {detailed && exchange && request && (
        <SwapSummary
          exchange={exchange}
          provider={provider}
          transaction={request.transaction}
          amountExpectedTo={request.amountExpectedTo}
          estimatedFees={estimatedFees}
        />
      )}
      <SwapTermsFooter
        key={provider}
        provider={provider}
        detailed={detailed}
        sponsored={sponsored}
      />
    </div>
  );
}
