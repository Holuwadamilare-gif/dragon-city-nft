import {
  Address,
  beginCell,
  Cell,
  Contract,
  ContractProvider,
  Sender,
  SendMode,
} from '@ton/core';

export class NftItem implements Contract {
  constructor(readonly address: Address, readonly init?: { code: Cell; data: Cell }) {}

  async sendTransfer(
    provider: ContractProvider,
    via: Sender,
    opts: {
      newOwner: Address;
      responseDestination: Address;
      value: bigint;
      queryId?: bigint;
    },
  ) {
    await provider.internal(via, {
      value: opts.value,
      sendMode: SendMode.PAY_GAS_SEPARATELY,
      body: beginCell()
        .storeUint(0x5fcc3d14, 32)
        .storeUint(opts.queryId ?? 0n, 64)
        .storeAddress(opts.newOwner)
        .storeAddress(opts.responseDestination)
        .storeBit(0)
        .storeCoins(0)
        .storeBit(0)
        .endCell(),
    });
  }

  async getNftData(provider: ContractProvider) {
    const result = await provider.get('get_nft_data', []);
    return {
      initialized: result.stack.readNumber() !== 0,
      index: result.stack.readNumber(),
      collectionAddress: result.stack.readAddress(),
      ownerAddress: result.stack.readAddress(),
      content: result.stack.readCell(),
    };
  }
}
