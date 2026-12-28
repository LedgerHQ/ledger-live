import React from "react";
import { NavBarTitle } from "@ledgerhq/lumen-ui-rnative";
import { parseAgentIconRef } from "@features/platform-agent-intent";
import {
  type AgentPageScroll,
  AgentTopBarButton,
  AgentTopBarTitle,
} from "@features/platform-agent-intent/native";
import type { LumenNavBarScreenOptions } from "LLM/components/Navigation";
import HeaderBackButton from "LLM/components/Navigation/HeaderBackButton";

export function collapsingBackButton(scrollY: AgentPageScroll): LumenNavBarScreenOptions {
  return {
    renderLeading: () => (
      <AgentTopBarButton scrollY={scrollY}>
        <HeaderBackButton testID="navigation-header-back-button" />
      </AgentTopBarButton>
    ),
  };
}

export function collapsingAgentTitle(
  scrollY: AgentPageScroll,
  iconRef: string | undefined,
): LumenNavBarScreenOptions {
  return {
    renderCenter: ({ title }) => (
      <AgentTopBarTitle avatar={parseAgentIconRef(iconRef)} scrollY={scrollY}>
        <NavBarTitle testID="navigation-header-title" style={{ flexShrink: 1 }}>
          {title}
        </NavBarTitle>
      </AgentTopBarTitle>
    ),
  };
}
