import { Text } from "react-native";
import { useSharedValue } from "react-native-reanimated";
import { ScrollContainer } from "@ledgerhq/native-ui";

export const Fixture = () => {
  const offset = useSharedValue(0);
  return (
    <ScrollContainer mx={2} scrollEnabled={false}>
      <Text>content</Text>
    </ScrollContainer>
  );
};
