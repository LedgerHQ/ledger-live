---
"@ledgerhq/wallet-cli": minor
---

Prepare the agent plugin for the Anthropic and OpenAI plugin directories: the Apache-2.0 license of wallet-cli, an icon named in both manifests, listing metadata for both directories (documentation, support, privacy and terms links, an OpenAI long description and starter prompts), and skill wording that puts the human's explicit instructions first, recommends no validator, asks before installing wallet-cli or leaving the host sandbox, and no longer hands over to the skill embedded in a newer wallet-cli or loads references through the binary. `DO_NOT_TRACK=1` turns off wallet-cli's usage analytics, which no longer send a staking product, swap currency or malformed staking amount before wallet-cli has checked it, and report a rejected earn amount only as `invalid_amount`
