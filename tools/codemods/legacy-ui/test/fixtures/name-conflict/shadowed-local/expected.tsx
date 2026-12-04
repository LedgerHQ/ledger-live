import { ScrollContainer } from "@ledgerhq/native-ui";
import styled from "styled-components/native";

export const Outer = () => <ScrollContainer mt={2} />;

export const Inner = () => {
  const ScrollContainer = styled.ScrollView``;
  return <ScrollContainer mt={2} />;
};
