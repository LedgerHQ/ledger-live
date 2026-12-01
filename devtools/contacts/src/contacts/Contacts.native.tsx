import { ScrollView } from "react-native";
import type { ContactsToolProps } from "../types";
import { ActionsSection } from "../components/ActionsSection/ActionsSection";
import { FlagSection } from "../components/FlagSection/FlagSection";
import { JsonSection } from "../components/JsonSection/JsonSection";
import { ListSection } from "../components/ListSection/ListSection";
import { ToggleSection } from "../components/ToggleSection/ToggleSection";
import { copy } from "./copy";
import { useContactsScreenViewModel } from "./useContactsScreenViewModel";

export default function Contacts(props: ContactsToolProps) {
  const { flag, newBadge, introductionDismissed, actions } = props;
  const {
    isLocked,
    familiesSection,
    excludedSection,
    presets,
    isJsonShown,
    toggleJson,
    json,
    scrollEscapesHostPadding,
    contentStyle,
  } = useContactsScreenViewModel(props);

  return (
    <ScrollView
      alwaysBounceVertical={false}
      keyboardShouldPersistTaps="handled"
      style={scrollEscapesHostPadding}
      contentContainerStyle={contentStyle}
    >
      <FlagSection flag={flag} />
      <ToggleSection
        title={copy.newBadgeTitle}
        description={copy.newBadgeDescription}
        label={copy.newBadgeLabel}
        checked={flag.enabled && newBadge.value}
        disabled={isLocked}
        onChange={newBadge.setValue}
      />
      <ListSection model={familiesSection} presets={presets} />
      <ListSection model={excludedSection} />
      <ToggleSection
        title={copy.introTitle}
        description={copy.introDescription}
        label={copy.introLabel}
        checked={!introductionDismissed.value}
        onChange={shown => introductionDismissed.setValue(!shown)}
      />
      <ActionsSection actions={actions} />
      <JsonSection json={json} isShown={isJsonShown} onToggle={toggleJson} />
    </ScrollView>
  );
}
