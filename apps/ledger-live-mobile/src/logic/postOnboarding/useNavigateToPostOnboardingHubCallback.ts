import { useNavigation } from "@react-navigation/native";
import { useCallback } from "react";
import { useFeature } from "@features/platform-feature-flags";
import type { NavigateToPostOnboardingHubOptions } from "@ledgerhq/live-common/postOnboarding/PostOnboardingProvider";
import { setHasBeenRedirectedToPostOnboarding } from "~/actions/settings";
import { RootNavigation } from "~/components/RootNavigator/types/helpers";
import { NavigatorName, ScreenName } from "~/const";
import { useDispatch } from "~/context/hooks";
import { openPostOnboardingHubDrawer } from "~/reducers/postOnboardingHubDrawer";

const mainPortfolioParams = {
  screen: NavigatorName.Portfolio,
  params: { screen: ScreenName.Portfolio },
} as const;

export function useNavigateToPostOnboardingHubCallback() {
  const navigation = useNavigation<RootNavigation>();
  const dispatch = useDispatch();
  const onboardingWidgetFeature = useFeature("onboardingWidget");
  const shouldDisplayOnboardingWidget = onboardingWidgetFeature?.enabled ?? false;

  return useCallback(
    (resetNavigationStack?: boolean, options?: NavigateToPostOnboardingHubOptions) => {
      if (shouldDisplayOnboardingWidget) {
        if (resetNavigationStack) {
          navigation.reset({
            index: 0,
            routes: [
              {
                name: NavigatorName.Base,
                state: {
                  routes: [
                    {
                      name: NavigatorName.Main,
                      params: mainPortfolioParams,
                    },
                  ],
                },
              },
            ],
          });
        } else {
          navigation.navigate(NavigatorName.Base, {
            screen: NavigatorName.Main,
            params: mainPortfolioParams,
          });
        }
        if (options?.isAutomaticRedirect) {
          dispatch(setHasBeenRedirectedToPostOnboarding(true));
          return;
        }
        dispatch(openPostOnboardingHubDrawer());
        return;
      }

      if (resetNavigationStack) {
        navigation.reset({
          index: 0,
          routes: [
            {
              name: NavigatorName.Base,
              state: {
                routes: [
                  {
                    name: NavigatorName.Main,
                  },
                  {
                    name: NavigatorName.PostOnboarding,
                    state: {
                      routes: [
                        {
                          name: ScreenName.PostOnboardingHub,
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        });
      } else {
        navigation.navigate(NavigatorName.Base, {
          screen: NavigatorName.PostOnboarding,
          params: {
            screen: ScreenName.PostOnboardingHub,
          },
        });
      }
    },
    [dispatch, navigation, shouldDisplayOnboardingWidget],
  );
}
