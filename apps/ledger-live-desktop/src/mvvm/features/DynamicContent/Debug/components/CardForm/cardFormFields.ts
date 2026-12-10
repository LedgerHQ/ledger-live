import type { CardFormKind } from "../../BrazeToolsDialog.types";

export const INITIAL_CARD_FORM_VALUES = {
  title: "Dummy Title",
  description: "Dummy Description",
  order: "",
  image:
    "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQec1piP0de4iTT4LlWAg_SSU8DRv12XEfqwQ&s",
  image_background: "",
  icon: "Settings",
  mainCta: "Dummy Main CTA",
  link: "https://www.ledger.com/",
  secondaryCta: "Dummy Dismiss CTA",
  cta: "Dummy CTA",
  tag: "",
  picto: "",
  url: "https://www.ledger.com/",
  path: "https://www.ledger.com/",
};

export type CardFormField = keyof typeof INITIAL_CARD_FORM_VALUES;

/** A label comes from the catalog (`labelKey`) or is literal, like the legacy tool. */
export type CardFormFieldSpec = Readonly<{
  field: CardFormField;
  placeholder: string;
  labelKey?: string;
  label?: string;
  type?: "number";
}>;

const COMMON_FIELDS: readonly CardFormFieldSpec[] = [
  { field: "title", placeholder: "Title", labelKey: "title" },
  { field: "description", placeholder: "Description", labelKey: "description" },
  { field: "order", placeholder: "Order", labelKey: "order", type: "number" },
];

const portfolioFields = (
  placeholders: Readonly<{ image: string; imageBackground: string; icon: string }>,
): readonly CardFormFieldSpec[] => [
  { field: "image", placeholder: placeholders.image, labelKey: "image" },
  {
    field: "image_background",
    placeholder: placeholders.imageBackground,
    label: "Image background",
  },
  { field: "icon", placeholder: placeholders.icon, label: "Icon" },
  { field: "url", placeholder: "URL", labelKey: "url" },
  { field: "path", placeholder: "In-app path (deep link)", labelKey: "path" },
  { field: "cta", placeholder: "CTA", labelKey: "cta" },
  { field: "tag", placeholder: "TAG", labelKey: "tag" },
  { field: "picto", placeholder: "e.g. bitcoin", labelKey: "picto" },
];

const KIND_FIELDS: Record<CardFormKind, readonly CardFormFieldSpec[]> = {
  PortfolioContentCard: portfolioFields({
    image: "Image URL (carousel / ContentBanner fallback)",
    imageBackground: "Image background URL (Lumen MediaBanner when brazePlacement on)",
    icon: "Icon name for ContentBanner variant (e.g. Settings, Wallet)",
  }),
  BottomPortfolioContentCard: portfolioFields({
    image: "Image URL",
    imageBackground: "Image background URL (optional)",
    icon: "Icon name (optional)",
  }),
  ActionContentCard: [
    { field: "image", placeholder: "Image URL", labelKey: "image" },
    {
      field: "image_background",
      placeholder: "Image background URL (MediaBanner variant)",
      label: "Image background",
    },
    { field: "icon", placeholder: "Icon name (e.g. Settings, Wallet)", label: "Icon" },
    { field: "mainCta", placeholder: "Main CTA", labelKey: "mainCta" },
    { field: "link", placeholder: "Link", labelKey: "link" },
    { field: "secondaryCta", placeholder: "Secondary CTA", labelKey: "secondaryCta" },
  ],
  NotificationContentCard: [
    { field: "cta", placeholder: "CTA", labelKey: "cta" },
    { field: "url", placeholder: "URL", labelKey: "url" },
    { field: "path", placeholder: "Path", labelKey: "path" },
  ],
};

export const getCardFormFields = (kind: CardFormKind): readonly CardFormFieldSpec[] => [
  ...COMMON_FIELDS,
  ...KIND_FIELDS[kind],
];
