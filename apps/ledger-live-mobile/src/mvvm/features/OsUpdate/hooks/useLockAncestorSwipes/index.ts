import { useCallback } from "react";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NavigationProp, ParamListBase } from "@react-navigation/native";

/** The iOS swipe on a nested screen pops its ancestor routes, which would skip the flow's close confirmation. */
export function useLockAncestorSwipes(enabled = true) {
  const navigation = useNavigation();

  useFocusEffect(
    useCallback(() => {
      if (!enabled) return;
      const ancestors: NavigationProp<ParamListBase>[] = [];
      for (let parent = navigation.getParent(); parent; parent = parent.getParent()) {
        ancestors.push(parent);
      }
      ancestors.forEach(ancestor => ancestor.setOptions({ gestureEnabled: false }));
      return () =>
        ancestors.forEach(ancestor => ancestor.setOptions({ gestureEnabled: undefined }));
    }, [enabled, navigation]),
  );
}
