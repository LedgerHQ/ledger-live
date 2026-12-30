import React, { useState } from "react";
import { Image, Pressable, RefreshControl, ScrollView, View } from "react-native";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardContentTitle,
  CardFooter,
  CardHeader,
  CardLeading,
  Link,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  Spot,
  Subheader,
  SubheaderTitle,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { Copy, Flex, QrCodeScanner, ShieldCheck } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";
import { AgentPromptExamples, HeaderBackdrop } from "@features/platform-agent-intent/native";
import type { AgentsEmptyViewProps } from "./types";
import { AgentLogoCollage } from "./AgentLogoCollage";
import { ExistingAgentsSheets } from "./ExistingAgentsSheets";
import halftoneSource from "../../assets/agentsHalftone.webp";

const COLLAPSED_PROMPT_LINES = 3;
const COLLAGE_PADDING = 10.5;

const GUIDE_ROWS = [
  { key: "approval", icon: Flex },
  { key: "threats", icon: QrCodeScanner },
  { key: "registeredAgents", icon: ShieldCheck },
] as const;

function Halftone() {
  return (
    <Box
      pointerEvents="none"
      style={{ position: "absolute", top: 0, right: 0, width: "92.23%", aspectRatio: 380 / 704 }}
      lx={{ overflow: "hidden" }}
    >
      <Image
        source={halftoneSource}
        resizeMode="stretch"
        style={{
          position: "absolute",
          top: "-54.11%",
          left: "-115.84%",
          width: "231.64%",
          height: "154.11%",
          opacity: 0.6,
        }}
      />
    </Box>
  );
}

function Hero({
  prompt,
  isPromptExpanded,
  onTogglePrompt,
  onCopyPrompt,
  onOpenExistingAgents,
}: Pick<AgentsEmptyViewProps, "prompt" | "isPromptExpanded" | "onTogglePrompt" | "onCopyPrompt"> &
  Readonly<{ onOpenExistingAgents: () => void }>) {
  const { t } = useTranslation();
  return (
    <Box lx={{ gap: "s24" }}>
      <Box lx={{ gap: "s12" }}>
        <Text typography="heading3SemiBold" lx={{ color: "base", textAlign: "center" }}>
          {t("agentIntent.hub.empty.title")}
        </Text>
        <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
          {t("agentIntent.hub.empty.intro")}
        </Text>
      </Box>
      <View style={{ paddingVertical: COLLAGE_PADDING }}>
        <AgentLogoCollage />
      </View>
      <Box lx={{ gap: "s16" }}>
        <Box
          lx={{
            gap: "s8",
            padding: "s16",
            borderRadius: "lg",
            backgroundColor: "mutedTransparent",
          }}
        >
          <Text
            typography="body2"
            lx={{ color: "base" }}
            numberOfLines={isPromptExpanded ? undefined : COLLAPSED_PROMPT_LINES}
            testID="agent-intent-empty-prompt"
          >
            {prompt}
          </Text>
          <Pressable
            onPress={onTogglePrompt}
            accessibilityRole="button"
            accessibilityState={{ expanded: isPromptExpanded }}
            hitSlop={8}
            testID="agent-intent-empty-prompt-toggle"
          >
            <Text typography="body4SemiBold" lx={{ color: "muted" }}>
              {t(
                isPromptExpanded
                  ? "agentIntent.hub.empty.showLess"
                  : "agentIntent.hub.empty.showMore",
              )}
            </Text>
          </Pressable>
        </Box>
        <Button
          appearance="base"
          size="lg"
          icon={Copy}
          isFull
          onPress={onCopyPrompt}
          testID="agent-intent-copy-prompt"
        >
          {t("agentIntent.hub.empty.copy")}
        </Button>
        <Link
          size="sm"
          onPress={onOpenExistingAgents}
          lx={{ alignSelf: "center" }}
          testID="agent-intent-existing-agents-link"
        >
          {t("agentIntent.hub.existingAgents.link")}
        </Link>
      </Box>
    </Box>
  );
}

function Examples() {
  const { t } = useTranslation();
  return (
    <Box lx={{ gap: "s12" }}>
      <Subheader>
        <SubheaderTitle>{t("agentIntent.hub.empty.examples.title")}</SubheaderTitle>
      </Subheader>
      <AgentPromptExamples />
    </Box>
  );
}

function Guide({
  onHowItWorks,
  expandedGuideCard,
  onToggleGuideCard,
}: Pick<AgentsEmptyViewProps, "onHowItWorks" | "expandedGuideCard" | "onToggleGuideCard">) {
  const { t } = useTranslation();
  return (
    <Box lx={{ gap: "s12" }}>
      <Subheader>
        <SubheaderTitle>{t("agentIntent.hub.empty.guide.title")}</SubheaderTitle>
      </Subheader>
      <Box lx={{ gap: "s24" }}>
        <Box
          lx={{
            gap: "s4",
            paddingHorizontal: "s4",
            paddingVertical: "s8",
            borderRadius: "lg",
            backgroundColor: "surface",
          }}
        >
          {GUIDE_ROWS.map(({ key, icon }) => (
            <ListItem key={key}>
              <ListItemLeading>
                <Spot icon={icon} size={48} />
                <ListItemContent>
                  <ListItemTitle>{t(`agentIntent.hub.empty.guide.${key}.title`)}</ListItemTitle>
                  <ListItemDescription>
                    {t(`agentIntent.hub.empty.guide.${key}.description`)}
                  </ListItemDescription>
                </ListItemContent>
              </ListItemLeading>
            </ListItem>
          ))}
        </Box>
        <Box lx={{ gap: "s8" }}>
          <Card
            type="expandable"
            expanded={expandedGuideCard === "securityModel"}
            onPress={() => onToggleGuideCard("securityModel")}
            testID="agent-intent-guide-security-model"
          >
            <CardHeader>
              <CardLeading>
                <CardContent>
                  <CardContentTitle>
                    {t("agentIntent.hub.empty.guide.securityModel")}
                  </CardContentTitle>
                </CardContent>
              </CardLeading>
            </CardHeader>
            {expandedGuideCard === "securityModel" ? (
              <CardFooter appearance="no-background">
                <Box lx={{ gap: "s8", alignItems: "flex-start" }}>
                  <Text typography="body3" lx={{ color: "muted" }}>
                    {t("agentIntent.hub.empty.description")}
                  </Text>
                  <Button
                    appearance="gray"
                    size="sm"
                    onPress={onHowItWorks}
                    testID="agent-intent-how-it-works"
                  >
                    {t("agentIntent.hub.empty.howItWorks")}
                  </Button>
                </Box>
              </CardFooter>
            ) : null}
          </Card>
          <Card
            type="expandable"
            expanded={expandedGuideCard === "ledgerSync"}
            onPress={() => onToggleGuideCard("ledgerSync")}
            testID="agent-intent-guide-ledger-sync"
          >
            <CardHeader>
              <CardLeading>
                <CardContent>
                  <CardContentTitle>
                    {t("agentIntent.hub.empty.guide.ledgerSync.title")}
                  </CardContentTitle>
                </CardContent>
              </CardLeading>
            </CardHeader>
            {expandedGuideCard === "ledgerSync" ? (
              <CardFooter appearance="no-background">
                <Box lx={{ gap: "s12" }}>
                  <Text typography="body3" lx={{ color: "muted" }}>
                    {t("agentIntent.hub.empty.guide.ledgerSync.description")}
                  </Text>
                  {(["activated", "firstTime"] as const).map(key => (
                    <Box key={key}>
                      <Text typography="body3SemiBold" lx={{ color: "base" }}>
                        {t(`agentIntent.hub.empty.guide.ledgerSync.${key}.title`)}
                      </Text>
                      <Text typography="body3" lx={{ color: "muted" }}>
                        {t(`agentIntent.hub.empty.guide.ledgerSync.${key}.description`)}
                      </Text>
                    </Box>
                  ))}
                </Box>
              </CardFooter>
            ) : null}
          </Card>
        </Box>
      </Box>
    </Box>
  );
}

export function AgentsEmptyView({
  prompt,
  isPromptExpanded,
  onTogglePrompt,
  onCopyPrompt,
  onHowItWorks,
  expandedGuideCard,
  onToggleGuideCard,
  existingAgents,
  isRefreshing,
  onRefresh,
  headerHeight,
}: AgentsEmptyViewProps & Readonly<{ headerHeight: number }>) {
  const [isContentUnderHeader, setIsContentUnderHeader] = useState(false);
  return (
    <Box lx={{ flex: 1, backgroundColor: "canvas" }} testID="agent-intent-empty-page">
      <ScrollView
        scrollEventThrottle={16}
        onScroll={event => setIsContentUnderHeader(event.nativeEvent.contentOffset.y > 0)}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={onRefresh}
            progressViewOffset={headerHeight}
          />
        }
        testID="agent-intent-empty"
      >
        <Halftone />
        <Box
          style={{ marginTop: headerHeight }}
          lx={{ gap: "s32", paddingHorizontal: "s16", paddingBottom: "s32" }}
        >
          <Hero
            prompt={prompt}
            isPromptExpanded={isPromptExpanded}
            onTogglePrompt={onTogglePrompt}
            onCopyPrompt={onCopyPrompt}
            onOpenExistingAgents={existingAgents.onOpenIntro}
          />
          <Examples />
          <Guide
            onHowItWorks={onHowItWorks}
            expandedGuideCard={expandedGuideCard}
            onToggleGuideCard={onToggleGuideCard}
          />
        </Box>
      </ScrollView>
      <HeaderBackdrop height={headerHeight} isVisible={isContentUnderHeader} />
      <ExistingAgentsSheets {...existingAgents} />
    </Box>
  );
}
