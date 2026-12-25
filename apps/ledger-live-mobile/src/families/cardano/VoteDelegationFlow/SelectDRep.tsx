import React, { useCallback } from "react";
import { FlatList, type ListRenderItem } from "react-native";
import {
  Banner,
  Box,
  Button,
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  SearchInput,
  Spinner,
  Tag,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import type { DRep } from "@ledgerhq/live-common/families/cardano/drep";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { useTranslation } from "~/context/Locale";
import { useFormatDate } from "~/hooks/useDateFormatter";
import { VOTE_DELEGATION_CATEGORY, VOTE_DELEGATION_TRACKING } from "./analytics";
import { useSelectDRepViewModel } from "./useSelectDRepViewModel";

type CardProps = Readonly<{ dRep: DRep; isCurrent: boolean; onSelect: (dRep: DRep) => void }>;

const keyExtractor = ({ dRepId }: DRep) => dRepId;

function DRepCard({ dRep, isCurrent, onSelect }: CardProps) {
  const { t } = useTranslation();
  const formatDate = useFormatDate();

  return (
    <Card
      outlined={isCurrent}
      disabled={isCurrent}
      onPress={() => onSelect(dRep)}
      testID={`cardano-drep-${dRep.dRepId}`}
      dd-action-name="DRep card"
    >
      <CardHeader>
        <CardLeading>
          <CardContent>
            <CardContentTitle>
              {dRep.name ?? t("cardano.voteDelegation.flow.dRep.unnamed")}
            </CardContentTitle>
            <CardContentDescription numberOfLines={0}>{dRep.dRepId}</CardContentDescription>
            <CardContentDescription>
              {dRep.lastActivity
                ? t("cardano.voteDelegation.flow.dRep.lastActive", {
                    date: formatDate(dRep.lastActivity),
                  })
                : t("cardano.voteDelegation.flow.dRep.lastActivityUnavailable")}
            </CardContentDescription>
          </CardContent>
        </CardLeading>
        {isCurrent ? (
          <CardTrailing>
            <Tag label={t("cardano.voteDelegation.current")} appearance="accent" size="sm" />
          </CardTrailing>
        ) : null}
      </CardHeader>
    </Card>
  );
}

function NoResult() {
  const { t } = useTranslation();

  return (
    <Box lx={{ gap: "s4", paddingVertical: "s24" }} testID="cardano-drep-empty">
      <Text typography="body2SemiBold" lx={{ color: "base", textAlign: "center" }}>
        {t("cardano.voteDelegation.flow.dRep.noResult")}
      </Text>
      <Text typography="body3" lx={{ color: "muted", textAlign: "center" }}>
        {t("cardano.voteDelegation.flow.dRep.noResultHint")}
      </Text>
    </Box>
  );
}

export default function SelectDRep() {
  const { t } = useTranslation();
  const { dReps, search, setSearch, isLoading, hasError, loadMore, retry, isCurrent, onSelect } =
    useSelectDRepViewModel();

  const renderItem: ListRenderItem<DRep> = useCallback(
    ({ item }) => <DRepCard dRep={item} isCurrent={isCurrent(item)} onSelect={onSelect} />,
    [isCurrent, onSelect],
  );

  const renderFooter = () => {
    if (isLoading) {
      return (
        <Box lx={{ alignItems: "center", paddingVertical: "s24" }} testID="cardano-drep-loading">
          <Spinner />
        </Box>
      );
    }
    if (hasError) {
      return (
        <Banner
          appearance="error"
          title={t("cardano.voteDelegation.flow.dRep.loadError")}
          primaryAction={
            <Button appearance="gray" size="sm" onPress={retry}>
              {t("common.retry")}
            </Button>
          }
          testID="cardano-drep-error"
        />
      );
    }
    return null;
  };

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <TrackScreen category={VOTE_DELEGATION_CATEGORY} name="DRep" {...VOTE_DELEGATION_TRACKING} />
      <Box lx={{ paddingHorizontal: "s16", paddingVertical: "s8" }}>
        <SearchInput
          value={search}
          onChangeText={setSearch}
          placeholder={t("cardano.voteDelegation.flow.dRep.search")}
          autoCorrect={false}
          autoCapitalize="none"
          testID="cardano-drep-search"
        />
      </Box>
      <FlatList
        data={dReps}
        renderItem={renderItem}
        keyExtractor={keyExtractor}
        contentContainerStyle={{ padding: 16, gap: 12 }}
        ListEmptyComponent={isLoading || hasError ? null : NoResult}
        ListFooterComponent={renderFooter()}
        onEndReached={loadMore}
        onEndReachedThreshold={0.5}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        testID="cardano-drep-list"
      />
    </SafeAreaView>
  );
}
