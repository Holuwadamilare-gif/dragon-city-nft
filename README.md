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

The deployment script is Testnet-only and refuses to deploy until `collection.json` has a public HTTPS image and all 1,000 item JSON files have public HTTPS images. Upload artwork and metadata to a stable public host before deployment; update `collectionContentUrl` and `itemMetadataBaseUrl` in `config.json` if you use a different host.

Install and build:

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

`npm run validate:metadata` checks the collection configuration and available item metadata. Testnet deployment and minting require a funded Testnet wallet; never put seed phrases or private keys in the repository.
