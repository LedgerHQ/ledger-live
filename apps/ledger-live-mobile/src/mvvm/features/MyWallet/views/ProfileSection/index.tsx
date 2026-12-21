import React from "react";
import { ProfileSectionView } from "./ProfileSectionView";
import { useProfileSectionViewModel } from "./useProfileSectionViewModel";

export function ProfileSection() {
  const viewModel = useProfileSectionViewModel();

  return <ProfileSectionView {...viewModel} />;
}
