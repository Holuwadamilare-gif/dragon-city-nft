# Dragon City NFT

A 1,000-item fantasy dragon city NFT collection for the TON Testnet.

## Collection details

| Field | Value |
| --- | --- |
| Name | Dragon City |
| Supply | 1,000 |
| Network | TON Testnet |
| Mint price | 0.1 TON |
| Royalty | 5% |
| Creator | Holuwadamilare-gif |
| Proceeds wallet | `UQAJyBsSVwRTVzJgrqlQ6EgDtb6Y8gQ-_ktaJuZITH9tayNW` |
| Telegram | [@tinabil20](https://t.me/tinabil20) |

## Project layout

- `collection.json` - collection-level TEP-62/SBT-compatible metadata
- `assets/items/` - per-item metadata
- `contracts/` - NFT collection and item contract stubs
- `scripts/validate-collection.mjs` - validates supply, metadata, and configuration
- `tonconnect-manifest.json` - Testnet app manifest

## Validation

```sh
node scripts/validate-collection.mjs
```

Before deploying, replace the placeholder image values, add all 1,000 item files, verify the wallet address on Testnet, and use a TON deployment tool such as Blueprint.
