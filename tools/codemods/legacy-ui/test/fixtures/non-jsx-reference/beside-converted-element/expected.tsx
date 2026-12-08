import { Text } from "react-native";
import Animated from "react-native-reanimated";
import { ScrollContainer } from "@ledgerhq/native-ui";

const AnimatedScroll = Animated.createAnimatedComponent(ScrollContainer);

export const Fixture = () => (
  <>
    <AnimatedScroll>
      <Text>content</Text>
    </AnimatedScroll>
    <Animated.ScrollView style={{ marginTop: 4 }}>
      <Text>content</Text>
    </Animated.ScrollView>
  </>
);
