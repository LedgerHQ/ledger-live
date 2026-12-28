import React from "react";
import { Box, Button } from "@ledgerhq/lumen-ui-rnative";
import { TrackScreen } from "@shared/analytics-react";
import Alert from "~/components/Alert";
import SafeAreaView from "~/components/SafeAreaView";
import type { UfvkViewModel } from "./useUfvkViewModel";

export function UfvkView({ t, onContinue, trackScreen }: Readonly<UfvkViewModel>) {
  return (
    <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
      <TrackScreen {...trackScreen} />
      <Box lx={{ flex: 1, padding: "s16" }}>
        <Alert type="primary" title={t("zcash.activation.ufvk.text")} />
      </Box>
      <Box lx={{ padding: "s16" }}>
        <Button
          appearance="base"
          size="lg"
          isFull
          onPress={onContinue}
          testID="zcash-ufvk-continue"
        >
          {t("common.continue")}
        </Button>
      </Box>
    </SafeAreaView>
  );
}
