/** Whether `value` is an object with its own property `key`, whatever that property holds. */
export function hasOwnKey<Key extends PropertyKey>(
  value: unknown,
  key: Key,
): value is Readonly<Record<Key, unknown>> {
  return typeof value === "object" && value !== null && Object.hasOwn(value, key);
}
