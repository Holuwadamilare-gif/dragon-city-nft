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

## Verified sources

This source code compiles to the same exact bytecode that is found on-chain. Verification was carried out using the verification tool.

## Contracts and deployment

The FunC collection and item contracts implement the TEP-62 NFT getters, NFT ownership transfers, royalty discovery, sequential minting, a 1,000-item cap, and owner-controlled mint pausing. Each paid mint creates the next NFT for the buyer, sends 0.1 TON to the proceeds/royalty wallet, and returns remaining attached value after fees.

The mint transaction must attach at least 0.25 TON: 0.1 TON mint price, 0.05 TON item deployment value, and a 0.1 TON fee reserve. Unused value is returned to the buyer. Network fees can change; test each mint on Testnet before a public launch.

`packages.json` and `attributes.json` define the edition and trait counts. The 1,000 editions use all requested categories (rarity, package, dragon color, breath, wings, eyes, horns, background, city district, aura, power level, and generation). The unique `1/1 Genesis` / `The First Dragon` edition is item 1000. Generate `1.json` through `1000.json` deterministically from those distributions:

```sh
npm run generate:items
```

The generated editions use the matching public image URL pattern `assets/items/1.png` through `assets/items/1000.png`; upload those artwork files before deployment. The Testnet-only deployment script runs the validator and refuses to proceed unless all 1,000 metadata files, exact trait totals, and corresponding artwork files are present.

After uploading matching artwork files as `assets/items/1.png` through `assets/items/1000.png`, verify the full collection:

```sh
npm run validate:metadata
```

The validator checks edition files, exact rarity/package/trait counts, image URLs, and the local artwork files. `npm run validate:metadata` intentionally fails until all 1,000 PNG images are present.

Install dependencies and build:

```sh
npm install
npm run build
```

Deploy from a Testnet wallet using Blueprint:

```sh
npm run deploy:testnet
```

The connected wallet becomes collection owner. Mint from a connected Testnet wallet after deployment:

```sh
DRAGON_CITY_COLLECTION_ADDRESS=<deployed-address> npm run mint:testnet
```

Testnet deployment and minting require a funded Testnet wallet; never put seed phrases or private keys in the repository.
