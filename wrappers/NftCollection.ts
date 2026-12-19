import {
  Address,
  beginCell,
  Cell,
  Contract,
  contractAddress,
  ContractProvider,
  Sender,
  SendMode,
} from '@ton/core';

export type NftCollectionConfig = {
  ownerAddress: Address;
  collectionContentUrl: string;
  itemMetadataBaseUrl: string;
  itemCode: Cell;
  mintPriceNano: bigint;
  proceedsAddress: Address;
  maxSupply: number;
  royaltyBasisPoints: number;
  royaltyAddress: Address;
};

export function nftCollectionConfigToCell(config: NftCollectionConfig): Cell {
  const collectionContent = beginCell()
    .storeUint(1, 8)
    .storeBuffer(Buffer.from(config.collectionContentUrl, 'utf8'))
    .endCell();
  const commonContent = beginCell()
    .storeBuffer(Buffer.from(config.itemMetadataBaseUrl, 'utf8'))
    .endCell();
  const royaltyParams = beginCell()
    .storeUint(config.royaltyBasisPoints, 16)
    .storeUint(10_000, 16)
    .storeAddress(config.royaltyAddress)
    .endCell();

  return beginCell()
    .storeAddress(config.ownerAddress)
    .storeUint(0, 64)
    .storeRef(collectionContent)
    .storeRef(commonContent)
    .storeRef(config.itemCode)
    .storeRef(royaltyParams)
    .storeUint(config.mintPriceNano, 64)
    .storeAddress(config.proceedsAddress)
    .storeUint(config.maxSupply, 64)
    .storeUint(1, 1)
    .endCell();
}

export class NftCollection implements Contract {
  constructor(
    readonly address: Address,
    readonly init?: { code: Cell; data: Cell },
  ) {}

  static createFromConfig(config: NftCollectionConfig, code: Cell, workchain = 0) {
    const data = nftCollectionConfigToCell(config);
    const init = { code, data };
    return new NftCollection(contractAddress(workchain, init), init);
  }

  async sendDeploy(provider: ContractProvider, via: Sender, value: bigint) {
    await provider.internal(via, {
      value,
      sendMode: SendMode.PAY_GAS_SEPARATELY,
      body: beginCell().endCell(),
    });
  }

  async sendMint(provider: ContractProvider, via: Sender, value: bigint, queryId = 0n) {
    await provider.internal(via, {
      value,
      sendMode: SendMode.PAY_GAS_SEPARATELY,
      body: beginCell().storeUint(1, 32).storeUint(queryId, 64).endCell(),
    });
  }

  async sendSetMintEnabled(
    provider: ContractProvider,
    via: Sender,
    enabled: boolean,
    queryId = 0n,
  ) {
    await provider.internal(via, {
      value: 50_000_000n,
      sendMode: SendMode.PAY_GAS_SEPARATELY,
      body: beginCell()
        .storeUint(4, 32)
        .storeUint(queryId, 64)
        .storeBit(enabled)
        .endCell(),
    });
  }

  async getCollectionData(provider: ContractProvider) {
    const result = await provider.get('get_collection_data', []);
    return {
      nextItemIndex: result.stack.readNumber(),
      content: result.stack.readCell(),
      ownerAddress: result.stack.readAddress(),
    };
  }

  async getNftAddressByIndex(provider: ContractProvider, index: number) {
    const result = await provider.get('get_nft_address_by_index', [
      { type: 'int', value: BigInt(index) },
    ]);
    return result.stack.readAddress();
  }

  async getNftContent(provider: ContractProvider, index: number, individualContent: Cell) {
    const result = await provider.get('get_nft_content', [
      { type: 'int', value: BigInt(index) },
      { type: 'cell', cell: individualContent },
    ]);
    return result.stack.readCell();
  }

  async getRoyaltyParams(provider: ContractProvider) {
    const result = await provider.get('royalty_params', []);
    return {
      numerator: result.stack.readNumber(),
      denominator: result.stack.readNumber(),
      destination: result.stack.readAddress(),
    };
  }

  async getMintConfig(provider: ContractProvider) {
    const result = await provider.get('get_mint_config', []);
    return {
      nextItemIndex: result.stack.readNumber(),
      mintPriceNano: result.stack.readBigNumber(),
      maxSupply: result.stack.readNumber(),
      proceedsAddress: result.stack.readAddress(),
      mintEnabled: result.stack.readNumber() !== 0,
    };
  }
}
