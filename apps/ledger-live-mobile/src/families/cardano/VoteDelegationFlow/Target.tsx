import React from "react";
import { ScrollView } from "react-native";
import {
  Card,
  CardContent,
  CardContentDescription,
  CardContentTitle,
  CardHeader,
  CardLeading,
  CardTrailing,
  Tag,
} from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import SafeAreaView from "~/components/SafeAreaView";
import { useTranslation } from "~/context/Locale";
import { VOTE_DELEGATION_CATEGORY, VOTE_DELEGATION_TRACKING } from "./analytics";
import { useTargetViewModel } from "./useTargetViewModel";

export default function Target() {
  const { t } = useTranslation();
  const { targets, onSelect, isDRepCurrent, onSelectDRep } = useTargetViewModel();

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <TrackScreen
        category={VOTE_DELEGATION_CATEGORY}
        name="Target"
        {...VOTE_DELEGATION_TRACKING}
      />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Card outlined={isDRepCurrent} onPress={onSelectDRep} testID="cardano-vote-target-drep">
          <CardHeader>
            <CardLeading>
              <CardContent>
                <CardContentTitle>{t("cardano.voteDelegation.flow.target.dRep")}</CardContentTitle>
                <CardContentDescription numberOfLines={0}>
                  {t("cardano.voteDelegation.flow.target.dRepDetails")}
                </CardContentDescription>
              </CardContent>
            </CardLeading>
            {isDRepCurrent ? (
              <CardTrailing>
                <Tag label={t("cardano.voteDelegation.current")} appearance="accent" size="sm" />
              </CardTrailing>
            ) : null}
          </CardHeader>
        </Card>
        {targets.map(({ type, title, description, isCurrent }) => (
          <Card
            key={type}
            outlined={isCurrent}
            disabled={isCurrent}
            onPress={() => onSelect(type)}
            testID={`cardano-vote-target-${type}`}
          >
            <CardHeader>
              <CardLeading>
                <CardContent>
                  <CardContentTitle>{title}</CardContentTitle>
                  <CardContentDescription numberOfLines={0}>{description}</CardContentDescription>
                </CardContent>
              </CardLeading>
              {isCurrent ? (
                <CardTrailing>
                  <Tag label={t("cardano.voteDelegation.current")} appearance="accent" size="sm" />
                </CardTrailing>
              ) : null}
            </CardHeader>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
