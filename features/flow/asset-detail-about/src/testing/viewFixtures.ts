export const VIEW_PROPS = {
  title: "About",
  description: "Bitcoin is a currency. ",
  toggleLabel: "Show more",
  links: [
    { id: "website", label: "Website", url: "https://bitcoin.org" },
    { id: "whitepaper", label: "White paper", url: "https://bitcoin.org/bitcoin.pdf" },
  ],
} as const;

export function createViewHandlers() {
  return { onToggleDescription: jest.fn(), onOpenLink: jest.fn() };
}
