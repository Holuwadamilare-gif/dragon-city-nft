import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { before, test } from 'node:test';
import { compile } from '@ton/blueprint';
import { Address, Cell, toNano } from '@ton/core';
import { Blockchain } from '@ton/sandbox';
import { assertMetadataReady } from '../scripts/deployNftCollection';
import { NftCollection } from '../wrappers/NftCollection';
import { NftItem } from '../wrappers/NftItem';

let itemCode: Cell;
let collectionCode: Cell;

before(async () => {
  [itemCode, collectionCode] = await Promise.all([
    compile('NftItem'),
    compile('NftCollection'),
  ]);
});

async function createCollection(maxSupply = 1000) {
  const blockchain = await Blockchain.create();
  const owner = await blockchain.treasury('owner');
  const buyer = await blockchain.treasury('buyer');
  const proceeds = await blockchain.treasury('proceeds');
  const collection = blockchain.openContract(
    NftCollection.createFromConfig(
      {
        ownerAddress: owner.address,
        collectionContentUrl: 'https://example.com/collection.json',
        itemMetadataBaseUrl: 'https://example.com/items/',
        itemCode,
        mintPriceNano: 100_000_000n,
        proceedsAddress: proceeds.address,
        maxSupply,
        royaltyBasisPoints: 500,
        royaltyAddress: proceeds.address,
      },
      collectionCode,
    ),
  );
  await collection.sendDeploy(owner.getSender(), toNano('0.3'));
  return { blockchain, owner, buyer, proceeds, collection };
}

test('deploys and mints sequential TEP-62 NFT items', async () => {
  const { blockchain, owner, buyer, proceeds, collection } = await createCollection();
  const initialProceeds = (await blockchain.getContract(proceeds.address)).balance;

  const initial = await collection.getCollectionData();
  assert.equal(initial.nextItemIndex, 0);
  assert(initial.ownerAddress.equals(owner.address));

  await collection.sendMint(buyer.getSender(), 250_000_000n);

  const mintConfig = await collection.getMintConfig();
  assert.equal(mintConfig.nextItemIndex, 1);
  assert.equal(mintConfig.mintPriceNano, 100_000_000n);
  assert.equal(mintConfig.maxSupply, 1000);
  const proceedsIncrease =
    (await blockchain.getContract(proceeds.address)).balance - initialProceeds;
  assert(proceedsIncrease > 99_000_000n);
  assert(proceedsIncrease <= 100_000_000n);

  const royalty = await collection.getRoyaltyParams();
  assert.equal(royalty.numerator, 500);
  assert.equal(royalty.denominator, 10_000);
  assert(royalty.destination.equals(proceeds.address));

  const itemAddress = await collection.getNftAddressByIndex(0);
  const item = blockchain.openContract(new NftItem(itemAddress));
  const nftData = await item.getNftData();
  assert(nftData.initialized);
  assert.equal(nftData.index, 0);
  assert(nftData.collectionAddress.equals(collection.address));
  assert(nftData.ownerAddress.equals(buyer.address));

  const fullContent = await collection.getNftContent(0, nftData.content);
  const contentSlice = fullContent.beginParse();
  assert.equal(contentSlice.loadUint(8), 1);
  assert.equal(
    contentSlice.loadBuffer(contentSlice.remainingBits / 8).toString('utf8'),
    'https://example.com/items/',
  );
  assert.equal(
    contentSlice.loadRef().beginParse().loadBuffer(6).toString('utf8'),
    '1.json',
  );

  const attacker = await blockchain.treasury('attacker');
  await item.sendTransfer(attacker.getSender(), {
    newOwner: attacker.address,
    responseDestination: attacker.address,
    value: 100_000_000n,
  });
  assert((await item.getNftData()).ownerAddress.equals(buyer.address));

  const recipient = await blockchain.treasury('recipient');
  await item.sendTransfer(buyer.getSender(), {
    newOwner: recipient.address,
    responseDestination: buyer.address,
    value: 100_000_000n,
  });
  const transferred = await item.getNftData();
  assert(transferred.ownerAddress.equals(recipient.address));
});

test('paused sale rejects minting without advancing the index', async () => {
  const { owner, buyer, collection } = await createCollection();
  await collection.sendSetMintEnabled(owner.getSender(), false);
  await collection.sendMint(buyer.getSender(), 250_000_000n);

  const mintConfig = await collection.getMintConfig();
  assert.equal(mintConfig.nextItemIndex, 0);
  assert.equal(mintConfig.mintEnabled, false);
});

test('minting cannot exceed the configured supply', async () => {
  const { buyer, collection } = await createCollection(1);
  await collection.sendMint(buyer.getSender(), 250_000_000n);
  await collection.sendMint(buyer.getSender(), 250_000_000n);

  const mintConfig = await collection.getMintConfig();
  assert.equal(mintConfig.nextItemIndex, 1);
  assert.equal(mintConfig.maxSupply, 1);
});

test('deployment preflight blocks until item artwork is present', () => {
  assert.throws(
    () => assertMetadataReady(),
    /Missing 1000 item artwork PNG/,
  );
});

test('generated metadata matches the published trait distributions', () => {
  const packages = JSON.parse(readFileSync('packages.json', 'utf8')) as {
    rarity: string;
    name: string;
    count: number;
  }[];
  const traits = JSON.parse(readFileSync('attributes.json', 'utf8')) as Record<
    string,
    { value: string; count: number }[]
  >;
  const counts = new Map<string, number>();

  for (let edition = 1; edition <= 1000; edition += 1) {
    const item = JSON.parse(
      readFileSync(`assets/items/${edition}.json`, 'utf8'),
    ) as { attributes: { trait_type: string; value: string | number }[] };
    for (const { trait_type, value } of item.attributes) {
      const key = `${trait_type}\0${value}`;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const powerLevel = item.attributes.find(
      ({ trait_type }) => trait_type === 'Power Level',
    )?.value;
    assert(
      typeof powerLevel === 'number' && powerLevel >= 1 && powerLevel <= 10_000,
    );
  }

  for (const pack of packages) {
    assert.equal(counts.get(`Package\0${pack.name}`), pack.count);
    assert.equal(counts.get(`Rarity\0${pack.rarity}`), pack.count);
  }
  for (const [trait, values] of Object.entries(traits)) {
    for (const { value, count } of values) {
      assert.equal(counts.get(`${trait}\0${value}`), count, `${trait}: ${value}`);
    }
  }
  assert.equal(counts.get('Generation\0Genesis'), 1000);
  assert.equal(counts.get('Rarity\u00001/1 Genesis'), 1);
});
