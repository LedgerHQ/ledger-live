# @features/platform-account-private-info

> [!CAUTION]
> **Status: UNSTABLE** — New package, in active development; API may change.

Keeps the private info of each account out of the plain app storage, on Ledger Wallet Mobile. The
private info of an account holds what must never sit in plaintext on the device, such as the Zcash
viewing key and the decrypted shielded history.

The store keeps one JSON entry per account id in an AES-256 encrypted MMKV file. Its key is created
on first use and kept in the Keychain, readable only on this device after the first unlock. When the
key is gone, the file can no longer be decrypted, so the store deletes it and starts again empty;
the next sync rebuilds the private info.

The file never goes into a backup. On iOS it lives in `Library/Application Support/account-private-info/`,
which the app's `BackupExcludedDirectoryModule` excludes from iCloud and computer backups; without that
module the store is unavailable. Android keeps MMKV's default location. The app sets
`android:allowBackup="false"`, and its `android:dataExtractionRules` exclude all app data from cloud
backup and from device-to-device transfer, which `allowBackup="false"` alone does not stop on some
Android 12+ devices.

The mobile app reads and writes account records through this store, so the plain record of an
account never holds its private info.
