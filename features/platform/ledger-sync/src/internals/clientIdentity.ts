const identities = new WeakMap<object, number>();
let lastIdentity = 0;

/**
 * A number for each client object, as long as it lives. It tells a client rebuilt after an
 * environment change from the one it replaces, in a cache key that cannot hold the client itself.
 */
export function clientIdentityOf(client: object): number {
  const known = identities.get(client);
  if (known !== undefined) return known;
  lastIdentity += 1;
  identities.set(client, lastIdentity);
  return lastIdentity;
}
