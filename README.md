# Dragon City NFT

A 1,000-item fantasy dragon city NFT collection for the TON Testnet.

## Browser drum machine

Open `index.html` in a modern browser to use the standalone drum machine. It uses the Web Audio API to synthesize drum sounds, so no audio files or additional dependencies are needed. Click steps to build a 16-step loop, adjust tempo, swing, and volume, or use the keyboard shortcuts shown in the interface.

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

Source verification is pending live on-chain confirmation.

- Repository collection address: `EQCIt_40qQlMb-kJos_wKZvfT_Xnq-xceKXZLNzFUsP-hW91`
- GetGems collection: [EQDhlVq6cknyPk_SCGZUoXZRbZixNODfcBMCZ3wDfDWLFze7](https://getgems.io/collection/EQDhlVq6cknyPk_SCGZUoXZRbZixNODfcBMCZ3wDfDWLFze7)

The supplied BOC did not match the repository's compiled `NftCollection` or `NftItem` code hashes, so it has not been marked as verified.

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

host: api.getgems.io
collectionAddress: EQBum6h2dUZ9c2gKByIzvcaE5iptJaBYBPxnqY8sDTn1ztg6
authorization: 1797801677189-mainnet-51052-a-Lp3VDpgqfvmJg0WEkP4ET8Ec59L0LVTSsqVrHUuqcXCIUxUX

host: api.getgems.io
collectionAddress: EQAhFgPuuzas3geGR6AQ0MuI-0bY_Uf7Wt5AKsGRSzpumIw-
authorization: 1797683153279-mainnet-50953-a-cHjocQhetLL9JRzbS3VgshnSSqXEb2d15sEWOmFG7mR5SjlW
`npm run validate:metadata` checks the collection configuration and available item metadata. Testnet deployment and minting require a funded Testnet wallet; never put seed phrases or private keys in the repository.
