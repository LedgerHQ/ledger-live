import { Text } from "react-native";
import styled from "styled-components/native";
import { ScrollContainer } from "@ledgerhq/native-ui";

const Screen = styled(ScrollContainer)`
  flex: 1;
`;

export const Fixture = () => (
  <Screen>
    <Text>content</Text>
  </Screen>
);
