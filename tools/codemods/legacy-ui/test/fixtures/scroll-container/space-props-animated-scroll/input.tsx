import { Text } from "react-native";
import { useAnimatedScrollHandler, useSharedValue } from "react-native-reanimated";
import { ScrollContainer } from "@ledgerhq/native-ui";

export const Fixture = () => {
  const offset = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(event => {
    offset.value = event.contentOffset.y;
  });
  return (
    <ScrollContainer
      mt={3}
      px={6}
      mb={-2}
      testID="list"
      accessibilityLabel="scrolling list"
      showsVerticalScrollIndicator={false}
      horizontal={false}
      onScroll={onScroll}
    >
      <Text>content</Text>
    </ScrollContainer>
  );
};
