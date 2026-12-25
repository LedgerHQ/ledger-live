import React from "react";
import { useTranslation } from "react-i18next";
import {
  Banner,
  Button,
  DialogBodyStickyContent,
  ListItem,
  ListItemContent,
  ListItemContentRow,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  SearchInput,
  Spinner,
  Tag,
} from "@ledgerhq/lumen-ui-react";
import { isVoteAlreadyInForce, type DRep } from "@ledgerhq/live-common/families/cardano/drep";
import type { useDRepList } from "@ledgerhq/live-common/families/cardano/react";
import type { CardanoAccount } from "@ledgerhq/live-common/families/cardano/types";
import { TrackScreen } from "@shared/analytics-react";
import { useInfiniteScroll } from "LLD/hooks/useInfiniteScroll";
import { dayFormat, useDateFormatter } from "~/renderer/hooks/useDateFormatter";
import { getVoteProperties } from "../../governanceAnalytics";
import { StepScreen } from "../components/StepScreen";

const TRACKING_PROPERTIES = getVoteProperties({ type: "drep" });

type Props = Readonly<{
  account: CardanoAccount;
  list: ReturnType<typeof useDRepList>;
  onSelect: (dRep: DRep) => void;
  onBack: () => void;
  onClose: () => void;
}>;

type RowProps = Readonly<{ dRep: DRep; isCurrent: boolean; onSelect: (dRep: DRep) => void }>;

function DRepRow({ dRep, isCurrent, onSelect }: RowProps) {
  const { t } = useTranslation();
  const formatDate = useDateFormatter(dayFormat);

  return (
    <ListItem
      className="h-auto py-12"
      disabled={isCurrent}
      onClick={() => onSelect(dRep)}
      data-testid={`cardano-drep-${dRep.dRepId}`}
      data-dd-action-name="DRep row"
    >
      <ListItemLeading>
        <ListItemContent>
          <ListItemContentRow>
            <ListItemTitle>
              {dRep.name ?? t("cardano.voteDelegation.flow.dRep.unnamed")}
            </ListItemTitle>
            {isCurrent ? (
              <Tag size="sm" label={t("cardano.voteDelegation.flow.select.current")} />
            ) : null}
          </ListItemContentRow>
          <ListItemDescription className="break-all whitespace-normal">
            {dRep.dRepId}
          </ListItemDescription>
          <ListItemDescription>
            {dRep.lastActivity
              ? t("cardano.voteDelegation.flow.dRep.lastActive", {
                  date: formatDate(dRep.lastActivity),
                })
              : t("cardano.voteDelegation.flow.dRep.lastActivityUnavailable")}
          </ListItemDescription>
        </ListItemContent>
      </ListItemLeading>
    </ListItem>
  );
}

export function SelectDRep({ account, list, onSelect, onBack, onClose }: Props) {
  const { t } = useTranslation();
  const sentinelRef = useInfiniteScroll(list.loadMore, list.canLoadMore);
  const hasNoResult = list.dReps.length === 0 && !list.isLoading && !list.hasError;

  return (
    <StepScreen
      title={t("cardano.voteDelegation.flow.dRep.title")}
      onBack={onBack}
      onClose={onClose}
    >
      <TrackScreen category="Vote delegation" name="DRep" {...TRACKING_PROPERTIES} />
      <div className="flex min-h-320 shrink-0 flex-col gap-8">
        <DialogBodyStickyContent className="z-1">
          <SearchInput
            value={list.search}
            placeholder={t("cardano.voteDelegation.flow.dRep.search")}
            aria-label={t("cardano.voteDelegation.flow.dRep.search")}
            onChange={event => list.setSearch(event.target.value)}
            data-testid="cardano-drep-search"
          />
        </DialogBodyStickyContent>
        <div className="-mx-8 flex flex-col">
          {list.dReps.map(dRep => (
            <DRepRow
              key={dRep.dRepId}
              dRep={dRep}
              isCurrent={isVoteAlreadyInForce(account, { type: "drep", dRepId: dRep.dRepId })}
              onSelect={onSelect}
            />
          ))}
        </div>
        {hasNoResult ? (
          <div className="flex flex-col gap-4 py-24 text-center" data-testid="cardano-drep-empty">
            <span className="body-2-semi-bold text-base">
              {t("cardano.voteDelegation.flow.dRep.noResult")}
            </span>
            <span className="body-3 text-muted">
              {t("cardano.voteDelegation.flow.dRep.noResultHint")}
            </span>
          </div>
        ) : null}
        {list.isLoading ? (
          <div className="flex justify-center py-24" data-testid="cardano-drep-loading">
            <Spinner size={24} />
          </div>
        ) : null}
        {list.hasError ? (
          <Banner
            appearance="error"
            title={t("cardano.voteDelegation.flow.dRep.loadError")}
            primaryAction={
              <Button appearance="transparent" size="sm" onClick={list.retry}>
                {t("common.retry")}
              </Button>
            }
            data-testid="cardano-drep-error"
          />
        ) : null}
        {list.canLoadMore ? <div ref={sentinelRef} className="h-1 shrink-0" /> : null}
      </div>
    </StepScreen>
  );
}
