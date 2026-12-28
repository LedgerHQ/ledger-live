let enabledInFirebase = false;

export const setZcashShieldedFlagInFirebase = (enabled: boolean) => {
  enabledInFirebase = enabled;
};

export const featureFlagsModuleWithFirebaseValue = () => {
  const actual = jest.requireActual("@features/platform-feature-flags");
  return {
    ...actual,
    useFeature: (id: string) =>
      id === "zcashShieldedMobile" ? { enabled: enabledInFirebase } : actual.useFeature(id),
  };
};
