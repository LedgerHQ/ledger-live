import { useState } from "react";
import { useMockAccountsToolLabels } from "../../copy/useMockAccountsToolLabels";
import { filterMockAccountsCurrencies, parseTokenIds } from "../../logic/mockAccountsTool";
import {
  MOCK_ACCOUNTS_PRESETS,
  type MockAccountsPreset,
  type MockAccountsRequest,
  RANDOM_MOCK_ACCOUNTS_COUNT,
} from "../../model/mockAccountsToolVocabulary";
import type { MockAccountsToolProps } from "./MockAccountsTool.types";
import { MOCK_ACCOUNTS_TOOL_TEST_IDS as TEST_IDS } from "./mockAccountsToolTestIds";
import type { MockAccountsToolViewProps } from "./MockAccountsToolView.types";

type MockAccountsGeneration =
  | Readonly<{ kind: "idle" | "generating" | "error" }>
  | Readonly<{ kind: "confirming"; request: MockAccountsRequest }>
  | Readonly<{ kind: "success"; count: number }>;

const IDLE: MockAccountsGeneration = { kind: "idle" };

type PresetButton = Readonly<{
  label: string;
  request: MockAccountsRequest;
  isUnavailable?: boolean;
}>;

export function useMockAccountsToolViewModel({
  port,
  onBack,
  testID = TEST_IDS.screen,
}: MockAccountsToolProps): MockAccountsToolViewProps {
  const labels = useMockAccountsToolLabels();
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(() => new Set());
  const [tokenIdsText, setTokenIdsText] = useState("");
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [generation, setGeneration] = useState<MockAccountsGeneration>(IDLE);

  const isGenerating = generation.kind === "generating";
  const selected = port.currencies.filter(({ id }) => selectedIds.has(id));
  const selectedCurrencyIds = selected.map(({ id }) => id);
  const { stockAccounts } = port;

  const request = (generationRequest: MockAccountsRequest) =>
    setGeneration({ kind: "confirming", request: generationRequest });
  const reset = () => setGeneration(IDLE);

  const toggleCurrency = (currencyId: string) =>
    setSelectedIds(previous => {
      const next = new Set(previous);
      if (!next.delete(currencyId)) next.add(currencyId);
      return next;
    });

  const generate = async (confirmed: MockAccountsRequest) => {
    setGeneration({ kind: "generating" });
    try {
      setGeneration({ kind: "success", count: await port.generate(confirmed) });
      if (confirmed.kind === "custom") setSelectedIds(new Set());
    } catch {
      setGeneration({ kind: "error" });
    }
  };

  const presetButtons: Record<MockAccountsPreset, PresetButton> = {
    random: {
      label: labels.presets.random.button,
      request: { kind: "random", count: RANDOM_MOCK_ACCOUNTS_COUNT },
    },
    empty: { label: labels.presets.empty.button, request: { kind: "empty" } },
    stablecoins: {
      label: labels.presets.stablecoins.button(port.stablecoinAccountsCount),
      request: { kind: "stablecoins" },
    },
    stocks: {
      label: stockAccounts.isLoading
        ? labels.presets.stocks.loading
        : labels.presets.stocks.button(stockAccounts.count),
      request: { kind: "stocks" },
      isUnavailable: stockAccounts.isLoading || stockAccounts.count === 0,
    },
  };

  const result =
    generation.kind === "success" || generation.kind === "error"
      ? {
          appearance: generation.kind,
          message:
            generation.kind === "success"
              ? labels.result.success(generation.count)
              : labels.result.error,
          closeLabel: labels.result.close,
          onDismiss: reset,
        }
      : undefined;

  return {
    header: onBack && { title: labels.title, backLabel: labels.back, onBack },
    description: labels.description,
    result,
    groups: [
      {
        id: "custom",
        title: labels.groups.custom,
        rows: [
          {
            id: TEST_IDS.currencies,
            title: labels.currencies.title,
            description: labels.currencies.description,
            trailing: {
              type: "picker",
              label: labels.currencies.summary(selected.map(({ name }) => name)),
              onSelect: () => setIsPickerOpen(true),
            },
            disabled: isGenerating,
            testID: TEST_IDS.currencies,
          },
          {
            id: TEST_IDS.tokenIds,
            title: labels.tokenIds.title,
            description: labels.tokenIds.description,
            trailing: {
              type: "textInput",
              value: tokenIdsText,
              placeholder: labels.tokenIds.placeholder,
              onValueChange: setTokenIdsText,
              submit: {
                appearance: "gray",
                label: labels.tokenIds.generate(selectedCurrencyIds.length),
                disabled: selectedCurrencyIds.length === 0,
                onSelect: () =>
                  request({
                    kind: "custom",
                    currencyIds: selectedCurrencyIds,
                    tokenIds: parseTokenIds(tokenIdsText),
                  }),
              },
            },
            disabled: isGenerating,
            testID: TEST_IDS.tokenIds,
          },
        ],
      },
      {
        id: "presets",
        title: labels.groups.presets,
        rows: MOCK_ACCOUNTS_PRESETS.map(preset => {
          const button = presetButtons[preset];
          return {
            id: TEST_IDS.preset(preset),
            title: labels.presets[preset].title,
            description: labels.presets[preset].description,
            trailing: {
              type: "button",
              label: button.label,
              onSelect: () => request(button.request),
            },
            disabled: isGenerating || button.isUnavailable === true,
            testID: TEST_IDS.preset(preset),
          };
        }),
      },
    ],
    picker: {
      isOpen: isPickerOpen,
      title: labels.picker.title,
      query,
      searchPlaceholder: labels.picker.searchPlaceholder,
      emptyLabel: labels.picker.empty,
      doneLabel: labels.picker.done,
      currencies: filterMockAccountsCurrencies(port.currencies, query).map(currency => ({
        ...currency,
        isSelected: selectedIds.has(currency.id),
        onToggle: () => toggleCurrency(currency.id),
        testID: TEST_IDS.pickerCurrency(currency.id),
      })),
      onQueryChange: setQuery,
      onClose: () => {
        setIsPickerOpen(false);
        setQuery("");
      },
    },
    confirm: {
      isOpen: generation.kind === "confirming" || isGenerating,
      labels: labels.confirm,
      isConfirming: isGenerating,
      onConfirm: () => {
        if (generation.kind === "confirming") void generate(generation.request);
      },
      onCancel: reset,
    },
    testID,
  };
}
