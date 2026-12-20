import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Address, toNano } from '@ton/core';
import { compile, NetworkProvider } from '@ton/blueprint';
import { NftCollection } from '../wrappers/NftCollection';

type ProjectConfig = {
  network: string;
  supply: number;
  mintPriceNano: string;
  royaltyBasisPoints: number;
  royaltyDestination: string;
  collectionContentUrl: string;
  itemMetadataBaseUrl: string;
};

export function assertMetadataReady() {
  const validation = spawnSync(process.execPath, ['scripts/validate-collection.mjs'], {
    encoding: 'utf8',
  });
  if (validation.stdout) process.stdout.write(validation.stdout);
  if (validation.stderr) process.stderr.write(validation.stderr);
  if (validation.error) throw validation.error;
  if (validation.status !== 0) {
    throw new Error(validation.stderr.trim() || 'Collection metadata validation failed.');
  }
}

export async function run(provider: NetworkProvider) {
  const config = JSON.parse(readFileSync('config.json', 'utf8')) as ProjectConfig;
  if (config.network !== 'testnet' || provider.network() !== 'testnet') {
    throw new Error('This deployment script is restricted to TON Testnet.');
  }
  if (config.supply !== 1000 || BigInt(config.mintPriceNano) <= 0n) {
    throw new Error('Expected the configured 1,000-item supply and a positive mint price.');
  }
  if (
    !/^https:\/\//.test(config.collectionContentUrl) ||
    !/^https:\/\//.test(config.itemMetadataBaseUrl) ||
    !config.itemMetadataBaseUrl.endsWith('/')
  ) {
    throw new Error('Collection and item metadata URLs must be public HTTPS URLs; the item base URL must end in /.');
  }
  if (config.royaltyBasisPoints < 0 || config.royaltyBasisPoints > 10_000) {
    throw new Error('Royalty basis points must be between 0 and 10,000.');
  }
  const ownerAddress = provider.sender().address;
  if (!ownerAddress) {
    throw new Error('Connect a Testnet wallet to set the collection owner.');
  }
  assertMetadataReady();

  const royaltyAddress = Address.parse(config.royaltyDestination);
  const proceedsAddress = Address.parse(config.royaltyDestination);
  const collection = provider.open(
    NftCollection.createFromConfig(
      {
        ownerAddress,
        collectionContentUrl: config.collectionContentUrl,
        itemMetadataBaseUrl: config.itemMetadataBaseUrl,
        itemCode: await compile('NftItem'),
        mintPriceNano: BigInt(config.mintPriceNano),
        proceedsAddress,
        maxSupply: config.supply,
        royaltyBasisPoints: config.royaltyBasisPoints,
        royaltyAddress,
      },
      await compile('NftCollection'),
    ),
  );

  await collection.sendDeploy(provider.sender(), toNano('0.3'));
  await provider.waitForDeploy(collection.address);
  console.log(`Dragon City collection deployed at ${collection.address.toString()}`);
}
