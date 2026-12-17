import React from "react";
import { ScrollView } from "react-native";
import { Box, IconButton, Spot, Tag, Text } from "@ledgerhq/lumen-ui-rnative";
import {
  Chart1,
  ChartPie,
  CoinsAddPlus,
  Copy,
  DollarConvert,
  Gift,
  Invoice,
} from "@ledgerhq/lumen-ui-rnative/symbols";
import { useTranslation } from "@shared/i18n";

type AgentPromptExample = Readonly<{
  id: string;
  icon: typeof Gift;
  needsApproval: boolean;
}>;

const AGENT_PROMPT_EXAMPLES: readonly AgentPromptExample[] = [
  { id: "analyzePortfolio", icon: ChartPie, needsApproval: false },
  { id: "swapOnPriceMove", icon: Chart1, needsApproval: true },
  { id: "recurringBuy", icon: DollarConvert, needsApproval: true },
  { id: "topUpPayShAgent", icon: CoinsAddPlus, needsApproval: true },
  { id: "payInvoices", icon: Invoice, needsApproval: true },
  { id: "buyGiftCard", icon: Gift, needsApproval: true },
];

const EXAMPLE_CARD_WIDTH = 280;
const SCREEN_PADDING = 16;

type AgentPromptExamplesProps = Readonly<{ onCopyExample?: (prompt: string) => void }>;

function ExampleCard({
  example: { id, icon, needsApproval },
  onCopyExample,
}: AgentPromptExamplesProps & Readonly<{ example: AgentPromptExample }>) {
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
        {onCopyExample ? (
          <IconButton
            icon={Copy}
            appearance="gray"
            size="md"
            accessibilityLabel={t("agentIntent.hub.empty.examples.copy", { title })}
            onPress={() => onCopyExample(prompt)}
          />
        ) : null}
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

export function AgentPromptExamples({ onCopyExample }: AgentPromptExamplesProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -SCREEN_PADDING }}
      contentContainerStyle={{ gap: 12, paddingHorizontal: SCREEN_PADDING }}
      testID="agent-intent-prompt-examples"
    >
      {AGENT_PROMPT_EXAMPLES.map(example => (
        <ExampleCard key={example.id} example={example} onCopyExample={onCopyExample} />
      ))}
    </ScrollView>
  );
}
