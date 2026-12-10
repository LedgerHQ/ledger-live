import { ALWAYS_ON_CATEGORY_ID } from "LLD/features/DynamicContent/utils/constants";
import {
  buildDefaultHardwareCarouselValues,
  buildRandomLedgerImageUrl,
  type HardwareCarouselBuilderValues,
} from "../../hardwareCarouselDebug";
import { useLocalBrazeCards } from "../../useLocalBrazeCards";
import { useTextForm } from "../useTextForm";
import type { HardwareCarouselBuilderViewProps } from "./HardwareCarouselBuilderView";

export function useHardwareCarouselBuilderViewModel(): HardwareCarouselBuilderViewProps {
  const {
    values: formData,
    field,
    setField,
    reset,
  } = useTextForm<keyof HardwareCarouselBuilderValues>(buildDefaultHardwareCarouselValues());
  const { addLocalHardwareCarouselCard, seedHardwareCarouselSample, dismissLocalCards } =
    useLocalBrazeCards();

  const onCreateCard = () => {
    addLocalHardwareCarouselCard(formData);
    reset({
      ...buildDefaultHardwareCarouselValues(),
      categoryTitle: formData.categoryTitle,
      categoryCta: formData.categoryCta,
      categoryLink: formData.categoryLink,
      productTitle: formData.productTitle,
      subDescription: formData.subDescription,
      tag: formData.tag,
      order: String(Number(formData.order) + 1),
    });
  };

  return {
    description: `Same workflow as mobile Content Cards QA: one small_square child card at a time under the shared ${ALWAYS_ON_CATEGORY_ID} category.`,
    containerSection: {
      title: "Container (section header — empty = cards only)",
      fields: [
        field("categoryTitle", "Container title", 'e.g. "Touchscreen offers"'),
        field("categoryCta", "Container CTA", "Optional header CTA"),
        field("categoryLink", "Container link", "Used when container CTA is set"),
      ],
    },
    cardSection: {
      title: "Card",
      fields: [
        field("productTitle", "Product title", "e.g. Nano Pod"),
        field("subDescription", "Price (subDescription)", 'e.g. "$50"'),
        field("tag", "Tag", 'e.g. "30% off"'),
        field("mediaUrl", "Media URL", "Bundled device image (from ~/renderer/images/devices/)"),
        field("link", "Link", "Optional product link"),
        field("order", "Order", "0", "number"),
      ],
    },
    actions: [
      { id: "create", label: "Create card", appearance: "accent", onPress: onCreateCard },
      {
        id: "preset",
        label: "Load mobile preset",
        appearance: "gray",
        onPress: () => reset(buildDefaultHardwareCarouselValues()),
      },
      {
        id: "randomMedia",
        label: "Random media",
        appearance: "gray",
        onPress: () => setField("mediaUrl", buildRandomLedgerImageUrl()),
      },
      {
        id: "seed",
        label: "Seed 3 sample cards",
        appearance: "gray",
        onPress: seedHardwareCarouselSample,
      },
      {
        id: "dismiss",
        label: "Dismiss all local cards",
        appearance: "red",
        onPress: dismissLocalCards,
      },
    ],
    previewTitle: "Live preview",
  };
}
