export const swapUserIPHeader = (userIP?: string) =>
  userIP ? { "X-Forwarded-For": userIP } : undefined;
