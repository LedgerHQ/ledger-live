import { StackActions } from "@react-navigation/native";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";
import { NavigatorName, ScreenName } from "~/const";

function getRootNavigation(navigation: NavigationProp<ParamListBase>) {
  let root = navigation;
  let parent = root.getParent();
  while (parent) {
    root = parent;
    parent = root.getParent();
  }
  return root;
}

/**
 * Replaces the onboarding with a fresh device selection: the screens behind the sync, like a
 * finished pairing, still hold the device as it was before its repair.
 */
export function leaveToDeviceSelection(navigation: NavigationProp<ParamListBase>) {
  const root = getRootNavigation(navigation);
  const { routes } = root.getState();
  const onboardingIndex = routes.findIndex(route => route.name === NavigatorName.BaseOnboarding);

  if (onboardingIndex > 0) {
    root.dispatch(StackActions.pop(routes.length - onboardingIndex));
    root.dispatch(
      StackActions.push(NavigatorName.BaseOnboarding, {
        screen: NavigatorName.Onboarding,
        params: { screen: ScreenName.OnboardingDeviceSelection },
      }),
    );
    return;
  }

  root.reset({
    index: 0,
    routes: [
      {
        name: NavigatorName.BaseOnboarding,
        state: {
          routes: [
            {
              name: NavigatorName.Onboarding,
              state: {
                routes: [
                  { name: ScreenName.OnboardingWelcome },
                  { name: ScreenName.OnboardingPostWelcomeSelection },
                  { name: ScreenName.OnboardingDeviceSelection },
                ],
              },
            },
          ],
        },
      },
    ],
  });
}
