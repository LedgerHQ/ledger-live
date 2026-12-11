import { track } from "@shared/analytics";
import { act, renderHook } from "@tests/test-renderer";
import { getCryptoCurrencyById } from "@domain/entity-currency-crypto";
import type { DistributionItem } from "@ledgerhq/types-live";
import { useAssetDetailNavigation } from "LLM/features/AssetDetail/hooks/useAssetDetailNavigation";
import { useNonBlacklistedDistribution } from "~/hooks/useNonBlacklistedDistribution";
import { useDetailedAllocationViewModel } from "../useDetailedAllocationViewModel";

jest.mock("~/hooks/useNonBlacklistedDistribution", () => ({
  useNonBlacklistedDistribution: jest.fn(),
}));
jest.mock("LLM/features/AssetDetail/hooks/useAssetDetailNavigation", () => ({
  useAssetDetailNavigation: jest.fn(),
}));

const bitcoin = getCryptoCurrencyById("bitcoin");
const ethereum = getCryptoCurrencyById("ethereum");
const cardano = getCryptoCurrencyById("cardano");
const litecoin = getCryptoCurrencyById("litecoin");

const distributionOf = (...shares: [DistributionItem["currency"], number][]): DistributionItem[] =>
  shares.map(([currency, distribution]) => ({
    currency,
    distribution,
    amount: 100_000_000,
    countervalue: 5_000,
    accounts: [],
  }));

const openFromAsset = jest.fn();
const onClose = jest.fn();

function renderViewModel(distribution = distributionOf([bitcoin, 0.7], [ethereum, 0.3])) {
  jest.mocked(useNonBlacklistedDistribution).mockReturnValue(distribution);
  return renderHook(() => useDetailedAllocationViewModel({ onClose }));
}

const withTinyAssets = () =>
  distributionOf([bitcoin, 0.7], [ethereum, 0.2993], [cardano, 0.0004], [litecoin, 0.0003]);

describe("useDetailedAllocationViewModel", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useAssetDetailNavigation).mockReturnValue({
      openFromAsset,
      openFromMarket: jest.fn(),
      hideNetwork: true,
    });
  });

  it("titles the sheet", () => {
    const { result } = renderViewModel();

    expect(result.current.title).toBe("Asset allocation");
  });

  it("lists every asset of the distribution with the matching donut segments", () => {
    const { result } = renderViewModel();

    expect(result.current.rows.map(({ id }) => id)).toEqual([bitcoin.id, ethereum.id]);
    expect(result.current.segments.map(({ id }) => id)).toEqual([bitcoin.id, ethereum.id]);
    expect(result.current.assetsCount).toBe(2);
  });

  describe("small values", () => {
    it("groups the assets below 0.1% into one others segment", () => {
      const { result } = renderViewModel(withTinyAssets());

      const { segments } = result.current;
      expect(segments.map(({ id }) => id)).toEqual([bitcoin.id, ethereum.id, "others"]);
      expect(segments[2].label).toBe("Other");
      expect(segments[2].value).toBeCloseTo(0.0007, 6);
    });

    it("lists the grouped assets as one other row after the others", () => {
      const { result } = renderViewModel(withTinyAssets());

      expect(result.current.rows.map(({ id }) => id)).toEqual([bitcoin.id, ethereum.id, "others"]);
    });

    it("describes the other row with its name, asset count and total share", () => {
      const { result } = renderViewModel(withTinyAssets());

      expect(result.current.rows[2]).toEqual(
        expect.objectContaining({
          name: "Other",
          description: "2 assets",
          percentLabel: "0.07%",
          currency: undefined,
        }),
      );
    });

    it("counts the grouped assets", () => {
      const { result } = renderViewModel(withTinyAssets());

      expect(result.current.assetsCount).toBe(4);
    });
  });

  describe("selection", () => {
    it("starts without any selection", () => {
      const { result } = renderViewModel();

      expect(result.current.activeId).toBeNull();
    });

    it("selects the asset of a segment of the donut", () => {
      const { result } = renderViewModel();

      act(() => result.current.onActiveIdChange(ethereum.id));

      expect(result.current.activeId).toBe(ethereum.id);
    });

    it("selects the asset of a pressed row", () => {
      const { result } = renderViewModel();

      act(() => result.current.onRowPress(result.current.rows[1]));

      expect(result.current.activeId).toBe(ethereum.id);
    });

    it("clears the selection when the selected row is pressed again", () => {
      const { result } = renderViewModel();
      act(() => result.current.onRowPress(result.current.rows[1]));

      act(() => result.current.onRowPress(result.current.rows[1]));

      expect(result.current.activeId).toBeNull();
    });

    it("moves the selection to another row", () => {
      const { result } = renderViewModel();
      act(() => result.current.onRowPress(result.current.rows[0]));

      act(() => result.current.onRowPress(result.current.rows[1]));

      expect(result.current.activeId).toBe(ethereum.id);
    });

    it("describes each asset for the center of the donut", () => {
      const { result } = renderViewModel();

      expect(result.current.centers.get(ethereum.id)).toEqual(
        expect.objectContaining({ label: "Ethereum", percentLabel: "30%" }),
      );
    });

    it("describes an asset with the same percentage as its row", () => {
      const { result } = renderViewModel(distributionOf([bitcoin, 0.9996], [ethereum, 0.0004]));

      expect(result.current.centers.get(bitcoin.id)?.percentLabel).toBe("99.96%");
    });

    it("selects the others segment when the other row is pressed", () => {
      const { result } = renderViewModel(withTinyAssets());

      act(() => result.current.onRowPress(result.current.rows[2]));

      expect(result.current.activeId).toBe("others");
    });

    it("describes the others segment with the total share of the grouped assets", () => {
      const { result } = renderViewModel(withTinyAssets());

      expect(result.current.centers.get("others")).toEqual({
        label: "Other",
        percentLabel: "0.07%",
        onPress: expect.any(Function),
      });
    });

    it("notifies the parent when the sheet starts to close, and keeps the selection", () => {
      const { result } = renderViewModel();
      act(() => result.current.onActiveIdChange(ethereum.id));

      act(() => result.current.onClose());

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(result.current.activeId).toBe(ethereum.id);
    });

    it("clears the selection once the sheet is hidden", () => {
      const { result } = renderViewModel();
      act(() => result.current.onActiveIdChange(ethereum.id));

      act(() => result.current.onModalHide());

      expect(result.current.activeId).toBeNull();
    });
  });

  describe("when the center of the selected asset is pressed", () => {
    const pressCenter = (viewModel: ReturnType<typeof renderViewModel>["result"]) =>
      act(() => viewModel.current.centers.get(ethereum.id)?.onPress?.());

    it("tracks the press", () => {
      const { result } = renderViewModel();
      act(() => result.current.onActiveIdChange(ethereum.id));

      pressCenter(result);

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "View Account",
        page: "Detailed Allocation",
      });
    });

    it("closes the sheet and opens the asset detail", () => {
      const { result } = renderViewModel();
      act(() => result.current.onActiveIdChange(ethereum.id));

      pressCenter(result);

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(openFromAsset).toHaveBeenCalledWith({
        currency: ethereum,
        source: "detailed_allocation",
      });
    });

    it("keeps the selection while the sheet closes", () => {
      const { result } = renderViewModel();
      act(() => result.current.onActiveIdChange(ethereum.id));

      pressCenter(result);

      expect(result.current.activeId).toBe(ethereum.id);
    });

    it("clears the selection once the sheet is hidden", () => {
      const { result } = renderViewModel();
      act(() => result.current.onActiveIdChange(ethereum.id));
      pressCenter(result);

      act(() => result.current.onModalHide());

      expect(result.current.activeId).toBeNull();
    });
  });

  it("opens nothing when a row is pressed", () => {
    const { result } = renderViewModel();

    act(() => result.current.onRowPress(result.current.rows[0]));

    expect(openFromAsset).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  describe("analytics of the selection", () => {
    const selectionEvent = [
      "button_clicked",
      { button: "Select Asset", page: "Detailed Allocation" },
    ];

    it("tracks the selection of an asset from the donut", () => {
      const { result } = renderViewModel();

      act(() => result.current.onActiveIdChange(ethereum.id));

      expect(track).toHaveBeenCalledWith(...selectionEvent);
    });

    it("tracks the selection of an asset from its row", () => {
      const { result } = renderViewModel();

      act(() => result.current.onRowPress(result.current.rows[1]));

      expect(track).toHaveBeenCalledWith(...selectionEvent);
    });

    it("tracks the selection of the other segment", () => {
      const { result } = renderViewModel(withTinyAssets());

      act(() => result.current.onRowPress(result.current.rows[2]));

      expect(track).toHaveBeenCalledWith(...selectionEvent);
    });

    it("does not track when the selection is cleared from the donut", () => {
      const { result } = renderViewModel();
      act(() => result.current.onActiveIdChange(ethereum.id));
      jest.mocked(track).mockClear();

      act(() => result.current.onActiveIdChange(null));

      expect(track).not.toHaveBeenCalled();
    });

    it("does not track when the selected row is pressed again", () => {
      const { result } = renderViewModel();
      act(() => result.current.onRowPress(result.current.rows[1]));
      jest.mocked(track).mockClear();

      act(() => result.current.onRowPress(result.current.rows[1]));

      expect(track).not.toHaveBeenCalled();
    });

    it("tracks each new selection", () => {
      const { result } = renderViewModel();

      act(() => result.current.onRowPress(result.current.rows[0]));
      act(() => result.current.onRowPress(result.current.rows[1]));

      expect(track).toHaveBeenCalledTimes(2);
    });
  });

  describe("other assets page", () => {
    const openOthersPage = (viewModel: ReturnType<typeof renderViewModel>["result"]) =>
      act(() => viewModel.current.centers.get("others")?.onPress?.());

    it("starts on the allocation", () => {
      const { result } = renderViewModel(withTinyAssets());

      expect(result.current.isOthersPageOpen).toBe(false);
      expect(result.current.title).toBe("Asset allocation");
    });

    it("opens when the center of the other segment is pressed", () => {
      const { result } = renderViewModel(withTinyAssets());

      openOthersPage(result);

      expect(result.current.isOthersPageOpen).toBe(true);
    });

    it("is titled Other", () => {
      const { result } = renderViewModel(withTinyAssets());

      openOthersPage(result);

      expect(result.current.title).toBe("Other");
    });

    it("lists the grouped assets with their own values", () => {
      const { result } = renderViewModel(withTinyAssets());

      expect(result.current.othersRows.map(({ id }) => id)).toEqual([cardano.id, litecoin.id]);
      expect(result.current.othersRows[0].currency).toBe(cardano);
    });

    it("has no grouped asset to list when nothing is grouped", () => {
      const { result } = renderViewModel();

      expect(result.current.othersRows).toEqual([]);
    });

    it("tracks the opening of the page", () => {
      const { result } = renderViewModel(withTinyAssets());

      openOthersPage(result);

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "View Other Assets",
        page: "Detailed Allocation",
      });
    });

    it("goes back to the allocation and keeps the other segment selected", () => {
      const { result } = renderViewModel(withTinyAssets());
      act(() => result.current.onActiveIdChange("others"));
      openOthersPage(result);

      act(() => result.current.onBack());

      expect(result.current.isOthersPageOpen).toBe(false);
      expect(result.current.activeId).toBe("others");
    });

    it("opens the asset detail when a grouped asset is pressed", () => {
      const { result } = renderViewModel(withTinyAssets());
      openOthersPage(result);

      act(() => result.current.onOthersRowPress(result.current.othersRows[0]));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(openFromAsset).toHaveBeenCalledWith({
        currency: cardano,
        source: "detailed_allocation",
      });
    });

    it("tracks the press of a grouped asset", () => {
      const { result } = renderViewModel(withTinyAssets());
      openOthersPage(result);

      act(() => result.current.onOthersRowPress(result.current.othersRows[1]));

      expect(track).toHaveBeenCalledWith("button_clicked", {
        button: "View Account",
        page: "Detailed Allocation",
      });
    });

    it("comes back to the allocation once the sheet is closed", () => {
      const { result } = renderViewModel(withTinyAssets());
      openOthersPage(result);

      act(() => result.current.onClose());

      expect(result.current.isOthersPageOpen).toBe(false);
      expect(result.current.activeId).toBeNull();
    });

    it("stays on the allocation when the other assets are gone", () => {
      const { result, rerender } = renderViewModel(withTinyAssets());
      openOthersPage(result);

      jest.mocked(useNonBlacklistedDistribution).mockReturnValue(distributionOf([bitcoin, 1]));
      rerender({});

      expect(result.current.isOthersPageOpen).toBe(false);
    });
  });
});
