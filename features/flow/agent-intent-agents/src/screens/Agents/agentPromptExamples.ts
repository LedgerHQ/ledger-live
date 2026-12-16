import {
  Chart1,
  ChartPie,
  CoinsAddPlus,
  DollarConvert,
  Gift,
  Invoice,
} from "@ledgerhq/lumen-ui-rnative/symbols";

export type AgentPromptExample = Readonly<{
  id: string;
  icon: typeof Gift;
  needsApproval: boolean;
}>;

export const AGENT_PROMPT_EXAMPLES: readonly AgentPromptExample[] = [
  { id: "analyzePortfolio", icon: ChartPie, needsApproval: false },
  { id: "swapOnPriceMove", icon: Chart1, needsApproval: true },
  { id: "recurringBuy", icon: DollarConvert, needsApproval: true },
  { id: "topUpPayShAgent", icon: CoinsAddPlus, needsApproval: true },
  { id: "payInvoices", icon: Invoice, needsApproval: true },
  { id: "buyGiftCard", icon: Gift, needsApproval: true },
];

export const AGENT_SOURCES_SHOWCASE = [
  "claude-code",
  "codex",
  "muse",
  "grok-bot",
  "openclaw",
  "hermes",
  "cursor",
] as const;
