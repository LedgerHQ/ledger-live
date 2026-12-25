import React from "react";
import { ProfileSectionView } from "./ProfileSectionView";
import { useProfileSectionViewModel } from "./useProfileSectionViewModel";

export function ProfileSection() {
  return <ProfileSectionView {...useProfileSectionViewModel()} />;
}
