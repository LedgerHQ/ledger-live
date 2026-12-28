---
"@ledgerhq/hw-app-algorand": minor
"@ledgerhq/live-common": minor
---

Fix Algorand generic bridge history (opt-in and opt-out rows, app call fees, fees paid by others, merged legs), keep accounts on token list updates and add the config_algorand_generic_bridge flag (off by default). Throw UserRefusedOnDevice when signing is refused and UserRefusedAddress when the address check is refused on the device.
