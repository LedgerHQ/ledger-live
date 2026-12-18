import React from "react";
import { Box } from "@ledgerhq/lumen-ui-rnative";
import { UserAvatar } from "LLM/components/UserAvatar";
import { AvatarPicker } from "@features/flow-avatar-picker";
import type { ProfileSectionViewProps } from "./useProfileSectionViewModel";

export function ProfileSectionView({
  isAvatarEnabled,
  isPickerOpen,
  editLabel,
  onOpenPicker,
  onClosePicker,
}: Readonly<ProfileSectionViewProps>) {
  return (
    <Box lx={{ alignItems: "center", alignSelf: "stretch" }}>
      {isAvatarEnabled ? (
        <>
          <UserAvatar
            size="xl"
            showEditBadge
            onPress={onOpenPicker}
            accessibilityLabel={editLabel}
          />
          <AvatarPicker isOpen={isPickerOpen} onClose={onClosePicker} />
        </>
      ) : (
        <UserAvatar size="xl" />
      )}
    </Box>
  );
}
