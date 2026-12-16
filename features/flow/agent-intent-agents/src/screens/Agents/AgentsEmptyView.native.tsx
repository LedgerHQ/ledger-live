import React from "react";
import { Image, Pressable, RefreshControl, ScrollView } from "react-native";
import {
  Box,
  Button,
  Card,
  CardContent,
  CardContentTitle,
  CardFooter,
  CardHeader,
  CardLeading,
  IconButton,
  ListItem,
  ListItemContent,
  ListItemDescription,
  ListItemLeading,
  ListItemTitle,
  Spot,
  Subheader,
  SubheaderDescription,
  SubheaderTitle,
  Tag,
  Text,
} from "@ledgerhq/lumen-ui-rnative";
import { Copy, Flex, QrCodeScanner, ShieldCheck } from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";
import { agentSourceLabel } from "@features/platform-agent-intent";
import { AgentSourceLogo } from "@features/platform-agent-intent/native";
import type { AgentsEmptyViewProps } from "./types";
import {
  AGENT_PROMPT_EXAMPLES,
  AGENT_SOURCES_SHOWCASE,
  type AgentPromptExample,
} from "./agentPromptExamples";
import halftoneSource from "../../assets/agentsHalftone.webp";

const COLLAPSED_PROMPT_LINES = 3;
const EXAMPLE_CARD_WIDTH = 280;
const SCREEN_PADDING = 16;

const GUIDE_ROWS = [
  { key: "approval", icon: Flex },
  { key: "threats", icon: QrCodeScanner },
  { key: "registeredAgents", icon: ShieldCheck },
] as const;

function Halftone() {
  return (
    <Box
      pointerEvents="none"
      style={{ position: "absolute", top: 0, left: 0, right: 0, aspectRatio: 380 / 704 }}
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

function AgentSourceTile({
  source,
}: Readonly<{ source: (typeof AGENT_SOURCES_SHOWCASE)[number] }>) {
  return (
    <Box lx={{ alignItems: "center", gap: "s8" }}>
      <Box
        lx={{
          width: "s64",
          height: "s64",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "lg",
          backgroundColor: "canvas",
          boxShadow: "sm",
        }}
      >
        <AgentSourceLogo source={source} size={40} />
      </Box>
      <Text typography="body3" lx={{ color: "base", textAlign: "center" }}>
        {agentSourceLabel(source)}
      </Text>
    </Box>
  );
}

function Hero({
  prompt,
  isPromptExpanded,
  onTogglePrompt,
  onCopyPrompt,
}: Pick<AgentsEmptyViewProps, "prompt" | "isPromptExpanded" | "onTogglePrompt" | "onCopyPrompt">) {
  const { t } = useTranslation();
  return (
    <Box
      lx={{
        gap: "s24",
        padding: "s24",
        borderRadius: "2xl",
        backgroundColor: "disabled",
        overflow: "hidden",
      }}
    >
      <Halftone />
      <Box lx={{ gap: "s12" }}>
        <Text typography="heading4SemiBold" lx={{ color: "base", textAlign: "center" }}>
          {t("agentIntent.hub.empty.title")}
        </Text>
        <Text typography="body2" lx={{ color: "muted", textAlign: "center" }}>
          {t("agentIntent.hub.empty.intro")}
        </Text>
      </Box>
      <Box
        lx={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: "s12" }}
        testID="agent-intent-empty-sources"
      >
        {AGENT_SOURCES_SHOWCASE.map(source => (
          <AgentSourceTile key={source} source={source} />
        ))}
      </Box>
      <Box lx={{ gap: "s12" }}>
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
      </Box>
    </Box>
  );
}

function ExampleCard({
  example: { id, icon, needsApproval },
  onCopyExample,
}: Readonly<{ example: AgentPromptExample; onCopyExample: (prompt: string) => void }>) {
  const { t } = useTranslation();
  const title = t(`agentIntent.hub.empty.examples.${id}.title`);
  const prompt = t(`agentIntent.hub.empty.examples.${id}.prompt`);
  return (
    <Box
      style={{ width: EXAMPLE_CARD_WIDTH }}
      lx={{ gap: "s12", padding: "s16", borderRadius: "xl", backgroundColor: "surface" }}
      testID={`agent-intent-example-${id}`}
    >
      <Box lx={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Spot icon={icon} size={48} />
        <IconButton
          icon={Copy}
          appearance="gray"
          size="md"
          accessibilityLabel={t("agentIntent.hub.empty.examples.copy", { title })}
          onPress={() => onCopyExample(prompt)}
        />
      </Box>
      <Text typography="body1SemiBold" lx={{ color: "base" }}>
        {title}
      </Text>
      <Box lx={{ flexDirection: "row" }}>
        <Tag
          size="sm"
          appearance={needsApproval ? "accent-subtle" : "gray"}
          label={t(
            needsApproval
              ? "agentIntent.hub.empty.examples.needsApproval"
              : "agentIntent.hub.empty.examples.readOnly",
          )}
        />
      </Box>
      <Text typography="body2" lx={{ color: "muted" }}>
        {prompt}
      </Text>
    </Box>
  );
}

function Examples({ onCopyExample }: Pick<AgentsEmptyViewProps, "onCopyExample">) {
  const { t } = useTranslation();
  return (
    <Box lx={{ gap: "s12" }}>
      <Subheader>
        <SubheaderTitle>{t("agentIntent.hub.empty.examples.title")}</SubheaderTitle>
        <SubheaderDescription>
          {t("agentIntent.hub.empty.examples.description")}
        </SubheaderDescription>
      </Subheader>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -SCREEN_PADDING }}
        contentContainerStyle={{ gap: 12, paddingHorizontal: SCREEN_PADDING }}
      >
        {AGENT_PROMPT_EXAMPLES.map(example => (
          <ExampleCard key={example.id} example={example} onCopyExample={onCopyExample} />
        ))}
      </ScrollView>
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
        <SubheaderDescription>{t("agentIntent.hub.empty.guide.description")}</SubheaderDescription>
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
  onCopyExample,
  onHowItWorks,
  expandedGuideCard,
  onToggleGuideCard,
  isRefreshing,
  onRefresh,
}: AgentsEmptyViewProps) {
  return (
    <Box lx={{ flex: 1, backgroundColor: "canvas" }} testID="agent-intent-empty-page">
      <ScrollView
        contentContainerStyle={{
          paddingTop: 16,
          paddingHorizontal: SCREEN_PADDING,
          paddingBottom: 32,
        }}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} />}
        testID="agent-intent-empty"
      >
        <Box lx={{ gap: "s40" }}>
          <Hero
            prompt={prompt}
            isPromptExpanded={isPromptExpanded}
            onTogglePrompt={onTogglePrompt}
            onCopyPrompt={onCopyPrompt}
          />
          <Examples onCopyExample={onCopyExample} />
          <Guide
            onHowItWorks={onHowItWorks}
            expandedGuideCard={expandedGuideCard}
            onToggleGuideCard={onToggleGuideCard}
          />
        </Box>
      </ScrollView>
    </Box>
  );
}
