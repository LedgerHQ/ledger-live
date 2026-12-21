import { TrackScreen } from "@shared/analytics-react";
import { useICPPrincipal } from "@ledgerhq/live-common/families/internet_computer/react";
import { BaseInput, Flex, Text } from "@ledgerhq/native-ui";
import React, { useCallback, useContext, useState } from "react";
import { KeyboardAvoidingView } from "react-native";
import { HeaderHeightContext } from "@react-navigation/elements";
import SafeAreaView from "~/components/SafeAreaView";
import type { StackNavigatorProps } from "~/components/RootNavigator/types/helpers";
import { ScreenName } from "~/const";
import { useTranslation } from "~/context/Locale";
import CopyButton from "LLM/components/CopyButton";
import ActionFooter from "../components/ActionFooter";
import { useNeuronAction } from "./useNeuronAction";
import MissingNeuron from "./MissingNeuron";
import type { InternetComputerNeuronManageFlowParamList } from "./types";

type Props = StackNavigatorProps<
  InternetComputerNeuronManageFlowParamList,
  ScreenName.InternetComputerNeuronAddHotKey
>;

/**
 * Grants another principal hot-key access to the neuron: it may vote and set following, but cannot
 * move the stake. The bridge validates the principal, so the field is free text here.
 *
 * The account's own principal is shown because nothing else in the app does, which left the field
 * asking for an identifier the user had no way to see or recognize.
 */
export default function AddHotKey({ navigation, route }: Props) {
  const headerHeight = useContext(HeaderHeightContext) ?? 0;
  const { t } = useTranslation();
  const {
    account,
    neuron,
    backToList,
    transaction,
    updateTransaction,
    status,
    bridgePending,
    continueToDevice,
  } = useNeuronAction(navigation, route);
  const principal = useICPPrincipal(account);

  // Held locally so the field does not wait on a bridge round-trip; see SetDissolveDelay for why a
  // transaction-backed value loses keystrokes typed faster than the status refresh.
  const [hotKey, setHotKey] = useState(() => transaction?.hotKeyToAdd ?? "");

  const onChange = useCallback(
    (hotKeyToAdd: string) => {
      setHotKey(hotKeyToAdd);
      updateTransaction(tx => ({ ...tx, hotKeyToAdd }));
    },
    [updateTransaction],
  );

  if (!neuron) return <MissingNeuron onBackToList={backToList} />;

  return (
    <SafeAreaView edges={["left", "right", "bottom"]} isFlex>
      <TrackScreen
        category="Manage Neurons ICP Flow"
        name="AddHotKey"
        flow="stake"
        action="add_hot_key"
      />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior="padding"
        keyboardVerticalOffset={headerHeight}
      >
        <Flex flex={1} p={6} style={{ gap: 16 }}>
          <Text variant="body" color="neutral.c70">
            {t("internetComputer.manageNeuronFlow.addHotKey.description")}
          </Text>
          <Flex style={{ gap: 8 }}>
            <Text variant="small" fontWeight="semiBold" color="neutral.c70">
              {t("internetComputer.manageNeuronFlow.addHotKey.principal")}
            </Text>
            <BaseInput
              value={hotKey}
              onChange={onChange}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="aaaaa-aa"
              testID="icp-hot-key-input"
            />
          </Flex>
          {principal ? (
            <Flex style={{ gap: 8 }}>
              <Text variant="small" fontWeight="semiBold" color="neutral.c70">
                {t("internetComputer.manageNeuronFlow.addHotKey.ownPrincipal")}
              </Text>
              <Flex flexDirection="row" alignItems="center" style={{ gap: 8 }}>
                <Flex flex={1}>
                  <Text variant="body" color="neutral.c100" testID="icp-own-principal">
                    {principal}
                  </Text>
                </Flex>
                <CopyButton text={principal} size="small" />
              </Flex>
              <Text variant="small" color="neutral.c70">
                {t("internetComputer.manageNeuronFlow.addHotKey.ownPrincipalHint")}
              </Text>
            </Flex>
          ) : null}
        </Flex>
        <ActionFooter
          status={status}
          bridgePending={bridgePending}
          onContinue={continueToDevice}
          canContinue={!!hotKey}
          pristineField={hotKey ? undefined : "transaction"}
        />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
