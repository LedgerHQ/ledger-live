import { ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { ModularDrawerToolProps } from "../types";
import { ActionsSection } from "../components/ActionsSection/ActionsSection";
import { Control } from "../components/Control/Control";
import { ElementsSection } from "../components/ElementsSection/ElementsSection";
import { FlagSection } from "../components/FlagSection/FlagSection";
import { Section } from "../components/Section/Section";
import { copy } from "./copy";
import { useModularDrawerViewModel } from "./useModularDrawerViewModel";

export default function ModularDrawer(props: ModularDrawerToolProps) {
  const { flag, controls } = props;
  const { pickers, buttons } = useModularDrawerViewModel(props);
  const { bottom } = useSafeAreaInsets();

  return (
    <ScrollView
      alwaysBounceVertical={false}
      // The host pads every tool by the bottom inset: run the scroll to the screen edge instead.
      style={{ marginBottom: -bottom }}
      contentContainerStyle={{ paddingBottom: bottom }}
    >
      <FlagSection flag={flag} />
      {controls.length > 0 && (
        <Section title={copy.controlsTitle} description={copy.controlsDescription}>
          {controls.map(control => (
            <Control key={control.id} control={control} />
          ))}
        </Section>
      )}
      <ElementsSection pickers={pickers} />
      <ActionsSection buttons={buttons} />
    </ScrollView>
  );
}
