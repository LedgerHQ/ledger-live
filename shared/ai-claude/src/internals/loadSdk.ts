export const loadSdk = () => import("@anthropic-ai/sdk");

export type Sdk = Awaited<ReturnType<typeof loadSdk>>;
