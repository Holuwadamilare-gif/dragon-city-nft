import { readFileSync } from 'node:fs';
import { Address } from '@ton/core';
import { NetworkProvider } from '@ton/blueprint';
import { NftCollection } from '../wrappers/NftCollection';

type ProjectConfig = {
  network: string;
  mintPriceNano: string;
};

export async function run(provider: NetworkProvider) {
  const config = JSON.parse(readFileSync('config.json', 'utf8')) as ProjectConfig;
  if (config.network !== 'testnet' || provider.network() !== 'testnet') {
    throw new Error('This mint script is restricted to TON Testnet.');
  }
  const collectionAddress = process.env.DRAGON_CITY_COLLECTION_ADDRESS;
  if (!collectionAddress) {
    throw new Error('Set DRAGON_CITY_COLLECTION_ADDRESS to the deployed collection address.');
  }

  const value =
    BigInt(config.mintPriceNano) +
    50_000_000n +
    100_000_000n;
  const collection = provider.open(
    new NftCollection(Address.parse(collectionAddress)),
  );
  await collection.sendMint(provider.sender(), value);
  await provider.waitForLastTransaction();
  console.log(`Mint request sent to ${collectionAddress}`);
}
