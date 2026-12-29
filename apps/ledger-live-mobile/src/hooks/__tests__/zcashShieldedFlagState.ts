let enabledInFirebase = false;

export const setZcashShieldedFlagInFirebase = (enabled: boolean) => {
  enabledInFirebase = enabled;
};

// Resolves like the real flag: a debug-menu override wins over the Firebase value.
export const featureFlagsModuleWithFirebaseValue = () => {
  const actual = jest.requireActual("@features/platform-feature-flags");
  const { useSelector } = jest.requireActual("~/context/hooks");
  const { featureFlagsOverridesSelector } = jest.requireActual("@shared/feature-flags");
  return {
    ...actual,
    useFeature: (id: string) => {
      const override = useSelector((state: never) => featureFlagsOverridesSelector(state)[id]);
      if (id !== "zcashShieldedMobile") return actual.useFeature(id);
      return override ?? { enabled: enabledInFirebase };
    },
  };
};
